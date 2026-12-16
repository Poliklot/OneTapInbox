import { once } from 'events';
import net from 'net';
import tls from 'tls';

export type SmtpSecurity = 'ssl' | 'starttls' | 'none';

interface SmtpConnectionOptions {
  host: string;
  port: number;
  security: SmtpSecurity;
  timeoutMs: number;
}

interface SmtpResponse {
  code: number;
  lines: string[];
}

interface PendingResponse {
  resolve: (value: SmtpResponse) => void;
  reject: (reason?: unknown) => void;
}

export interface SmtpMessage {
  from: string;
  to: string[];
  data: string;
}

export class SmtpConnection {
  private socket: net.Socket | tls.TLSSocket | null = null;
  private readonly options: SmtpConnectionOptions;
  private buffer = '';
  private partialLines: string[] = [];
  private pending: PendingResponse | null = null;
  private responses: SmtpResponse[] = [];
  private closed = false;

  constructor(options: SmtpConnectionOptions) {
    this.options = options;
  }

  private handleData = (chunk: string | Buffer) => {
    this.buffer += chunk.toString();
    this.processBuffer();
  };

  private handleError = (err: Error) => {
    if (this.pending) {
      const { reject } = this.pending;
      this.pending = null;
      reject(err);
    }
  };

  private handleClose = () => {
    this.closed = true;
    if (this.pending) {
      const { reject } = this.pending;
      this.pending = null;
      reject(new Error('SMTP connection closed unexpectedly'));
    }
  };

  private handleTimeout = () => {
    if (this.socket && !this.socket.destroyed) {
      this.socket.destroy(new Error('SMTP connection timed out'));
    }
  };

  private attachSocket(socket: net.Socket | tls.TLSSocket) {
    socket.setEncoding('utf8');
    socket.setTimeout(this.options.timeoutMs);
    socket.on('data', this.handleData);
    socket.on('error', this.handleError);
    socket.on('close', this.handleClose);
    socket.on('timeout', this.handleTimeout);
    this.socket = socket;
  }

  private detachSocket(socket: net.Socket | tls.TLSSocket) {
    socket.off('data', this.handleData);
    socket.off('error', this.handleError);
    socket.off('close', this.handleClose);
    socket.off('timeout', this.handleTimeout);
  }

  private processBuffer() {
    let newlineIndex = this.buffer.indexOf('\n');
    while (newlineIndex >= 0) {
      let line = this.buffer.slice(0, newlineIndex);
      this.buffer = this.buffer.slice(newlineIndex + 1);
      if (line.endsWith('\r')) line = line.slice(0, -1);
      if (line.length === 0 && this.partialLines.length === 0) {
        newlineIndex = this.buffer.indexOf('\n');
        continue;
      }
      this.partialLines.push(line);
      if (/^\d{3} /u.test(line)) {
        const response: SmtpResponse = {
          code: Number(line.slice(0, 3)),
          lines: this.partialLines,
        };
        this.partialLines = [];
        if (this.pending) {
          const { resolve } = this.pending;
          this.pending = null;
          resolve(response);
        } else {
          this.responses.push(response);
        }
      }
      newlineIndex = this.buffer.indexOf('\n');
    }
  }

  private async readResponse() {
    if (this.responses.length > 0) {
      return this.responses.shift()!;
    }
    if (this.pending) {
      throw new Error('Already waiting for SMTP response');
    }
    return await new Promise<SmtpResponse>((resolve, reject) => {
      this.pending = { resolve, reject };
      this.processBuffer();
    });
  }

  private async writeRaw(payload: string) {
    if (!this.socket) throw new Error('SMTP socket is not connected');
    if (!this.socket.write(payload)) {
      await once(this.socket, 'drain');
    }
  }

  private async sendCommand(command: string) {
    await this.writeRaw(`${command}\r\n`);
    return await this.readResponse();
  }

  async connect() {
    if (this.socket) throw new Error('SMTP connection already opened');
    const { host, port, security } = this.options;
    const socket = security === 'ssl'
      ? tls.connect({ host, port, servername: host })
      : net.createConnection({ host, port });
    this.attachSocket(socket);
    const event = security === 'ssl' ? 'secureConnect' : 'connect';
    await once(socket, event);
    const greeting = await this.readResponse();
    if (greeting.code !== 220) {
      throw new Error(`SMTP greeting failed: ${greeting.lines.join(' ')}`);
    }
  }

  async startTls() {
    if (!this.socket || this.options.security !== 'starttls') return;
    const plainSocket = this.socket;
    if (plainSocket instanceof tls.TLSSocket) return;
    const response = await this.sendCommand('STARTTLS');
    if (response.code !== 220) {
      throw new Error(`SMTP STARTTLS rejected: ${response.lines.join(' ')}`);
    }
    this.detachSocket(plainSocket);
    const secureSocket = tls.connect({
      socket: plainSocket,
      host: this.options.host,
      servername: this.options.host,
    });
    this.attachSocket(secureSocket);
    await once(secureSocket, 'secureConnect');
  }

  async ehlo(clientName: string) {
    const response = await this.sendCommand(`EHLO ${clientName}`);
    if (response.code !== 250) {
      throw new Error(`SMTP EHLO failed: ${response.lines.join(' ')}`);
    }
    return response.lines.map(line => line.replace(/^\d{3}[ -]/u, '').trim()).filter(Boolean);
  }

  async helo(clientName: string) {
    const response = await this.sendCommand(`HELO ${clientName}`);
    if (response.code !== 250) {
      throw new Error(`SMTP HELO failed: ${response.lines.join(' ')}`);
    }
  }

  async authLogin(username: string, password: string) {
    let response = await this.sendCommand('AUTH LOGIN');
    if (response.code !== 334) {
      throw new Error(`SMTP AUTH LOGIN not accepted: ${response.lines.join(' ')}`);
    }
    response = await this.sendCommand(Buffer.from(username, 'utf8').toString('base64'));
    if (response.code !== 334) {
      throw new Error(`SMTP username rejected: ${response.lines.join(' ')}`);
    }
    response = await this.sendCommand(Buffer.from(password, 'utf8').toString('base64'));
    if (response.code !== 235) {
      throw new Error(`SMTP password rejected: ${response.lines.join(' ')}`);
    }
  }

  async mailFrom(address: string) {
    const response = await this.sendCommand(`MAIL FROM:<${address}>`);
    if (response.code !== 250) {
      throw new Error(`SMTP MAIL FROM failed: ${response.lines.join(' ')}`);
    }
  }

  async rcptTo(address: string) {
    const response = await this.sendCommand(`RCPT TO:<${address}>`);
    if (response.code !== 250 && response.code !== 251) {
      throw new Error(`SMTP RCPT TO failed: ${response.lines.join(' ')}`);
    }
  }

  async data(message: string) {
    const response = await this.sendCommand('DATA');
    if (response.code !== 354) {
      throw new Error(`SMTP DATA command rejected: ${response.lines.join(' ')}`);
    }
    const normalized = message.replace(/\r?\n/gu, '\r\n').replace(/\r\n\./gu, '\r\n..');
    await this.writeRaw(`${normalized}\r\n.\r\n`);
    const finalResponse = await this.readResponse();
    if (finalResponse.code !== 250) {
      throw new Error(`SMTP message not accepted: ${finalResponse.lines.join(' ')}`);
    }
  }

  async quit() {
    if (!this.socket || this.closed) return;
    try {
      const response = await this.sendCommand('QUIT');
      if (response.code !== 221) {
        throw new Error(`SMTP QUIT failed: ${response.lines.join(' ')}`);
      }
    } catch {
      // ignore errors on quit
    }
    this.closed = true;
    this.socket.end();
  }

  async close() {
    if (this.socket) {
      this.detachSocket(this.socket);
      if (!this.socket.destroyed) {
        this.socket.destroy();
      }
      this.socket = null;
    }
    this.closed = true;
  }
}

export interface SmtpClientConfig {
  host: string;
  port: number;
  security: SmtpSecurity;
  username?: string;
  password?: string;
  timeoutMs?: number;
  clientName?: string;
}

export class SmtpClient {
  private readonly config: SmtpClientConfig;

  constructor(config: SmtpClientConfig) {
    this.config = { ...config };
  }

  async send(message: SmtpMessage) {
    const connection = new SmtpConnection({
      host: this.config.host,
      port: this.config.port,
      security: this.config.security,
      timeoutMs: this.config.timeoutMs ?? 30000,
    });

    try {
      await connection.connect();
      const clientName = this.config.clientName || 'localhost';
      let capabilities: string[] = [];
      try {
        capabilities = await connection.ehlo(clientName);
      } catch (error) {
        if (this.config.security === 'starttls') {
          throw error;
        }
        await connection.helo(clientName);
      }
      if (this.config.security === 'starttls') {
        if (!capabilities.some(cap => cap.toUpperCase() === 'STARTTLS')) {
          throw new Error('SMTP server does not support STARTTLS');
        }
        await connection.startTls();
        capabilities = await connection.ehlo(clientName);
      }
      if (this.config.username && this.config.password) {
        await connection.authLogin(this.config.username, this.config.password);
      }
      await connection.mailFrom(message.from);
      for (const recipient of message.to) {
        await connection.rcptTo(recipient);
      }
      await connection.data(message.data);
      await connection.quit();
    } finally {
      await connection.close();
    }
  }
}
