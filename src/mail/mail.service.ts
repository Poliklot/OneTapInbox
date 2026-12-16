import { Injectable, Logger } from '@nestjs/common';
import os from 'os';
import { randomBytes } from 'crypto';
import { SmtpClient, SmtpClientConfig, SmtpSecurity } from './smtp-client';

interface MailConfig {
  smtp: SmtpClientConfig;
  fromHeader: string;
  envelopeFrom: string;
  domain: string;
}

function parseSecurity(input: string | undefined): SmtpSecurity {
  const value = (input || '').trim().toLowerCase();
  if (!value) return 'ssl';
  if (['ssl', 'tls', 'secure', 'true', '1'].includes(value)) return 'ssl';
  if (['starttls', 'start_tls', 'start-tls', '2'].includes(value)) return 'starttls';
  if (['none', 'false', '0', 'plain'].includes(value)) return 'none';
  return 'ssl';
}

function extractAddress(address: string) {
  const match = address.match(/<([^>]+)>/u);
  return (match ? match[1] : address).trim();
}

function encodeHeader(value: string) {
  const clean = value.replace(/[\r\n]+/gu, ' ').trim();
  if (/^[\x00-\x7F]*$/u.test(clean)) return clean;
  const encoded = Buffer.from(clean, 'utf8').toString('base64');
  return `=?UTF-8?B?${encoded}?=`;
}

function chunkBase64(value: string) {
  const base64 = Buffer.from(value, 'utf8').toString('base64');
  const chunks: string[] = [];
  for (let i = 0; i < base64.length; i += 76) {
    chunks.push(base64.slice(i, i + 76));
  }
  return chunks.join('\r\n');
}

function sanitizeUrl(url: string) {
  return url.replace(/[\r\n]+/gu, '');
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly config: MailConfig | null;
  private readonly isProduction = process.env.NODE_ENV === 'production';
  private warnedMissingConfig = false;

  constructor() {
    this.config = this.loadConfig();
    if (!this.config && this.isProduction) {
      throw new Error('SMTP configuration is required in production environment');
    }
  }

  private loadConfig(): MailConfig | null {
    const host = (process.env.SMTP_HOST || '').trim();
    const portRaw = (process.env.SMTP_PORT || '').trim();
    const from = (process.env.MAIL_FROM || '').trim();
    if (!host || !portRaw || !from) {
      return null;
    }
    const port = Number.parseInt(portRaw, 10);
    if (!Number.isFinite(port) || port <= 0) {
      throw new Error('Invalid SMTP_PORT value');
    }
    const username = (process.env.SMTP_USERNAME || process.env.SMTP_USER || '').trim();
    const password = (process.env.SMTP_PASSWORD || process.env.SMTP_PASS || '').trim();
    const timeoutRaw = (process.env.SMTP_TIMEOUT_MS || '').trim();
    const timeoutMs = timeoutRaw ? Number.parseInt(timeoutRaw, 10) : undefined;
    if (timeoutMs !== undefined && (!Number.isFinite(timeoutMs) || timeoutMs <= 0)) {
      throw new Error('Invalid SMTP_TIMEOUT_MS value');
    }
    const security = parseSecurity(process.env.SMTP_SECURITY);
    const clientName = (process.env.SMTP_CLIENT_NAME || '').trim() || os.hostname() || 'localhost';
    const envelopeFrom = extractAddress(from);
    const domain = envelopeFrom.includes('@') ? envelopeFrom.split('@')[1] : 'localhost';

    const smtp: SmtpClientConfig = {
      host,
      port,
      security,
      username: username || undefined,
      password: password || undefined,
      timeoutMs,
      clientName,
    };

    return { smtp, fromHeader: from, envelopeFrom, domain };
  }

  private ensureConfig() {
    if (this.config) return this.config;
    if (!this.isProduction) {
      if (!this.warnedMissingConfig) {
        this.logger.warn('SMTP configuration is missing; emails will not be sent.');
        this.warnedMissingConfig = true;
      }
      return null;
    }
    throw new Error('SMTP configuration is not available');
  }

  private buildMessage(to: string[], subject: string, text: string, html: string, domain: string, fromHeader: string) {
    const boundary = `----=_InboxJump_${randomBytes(12).toString('hex')}`;
    const safeTo = to.map(recipient => recipient.replace(/[\r\n]+/gu, ' '));
    const safeSubject = encodeHeader(subject);
    const textEncoded = chunkBase64(text);
    const htmlEncoded = chunkBase64(html);
    const messageId = `<${randomBytes(16).toString('hex')}@${domain}>`;
    const headers = [
      `From: ${fromHeader}`,
      `To: ${safeTo.join(', ')}`,
      `Subject: ${safeSubject}`,
      `Date: ${new Date().toUTCString()}`,
      `Message-ID: ${messageId}`,
      'MIME-Version: 1.0',
      'X-Mailer: InboxJump',
      `Content-Type: multipart/alternative; boundary="${boundary}"`,
      '',
    ];

    const body = [
      `--${boundary}`,
      'Content-Type: text/plain; charset="UTF-8"',
      'Content-Transfer-Encoding: base64',
      '',
      textEncoded,
      '',
      `--${boundary}`,
      'Content-Type: text/html; charset="UTF-8"',
      'Content-Transfer-Encoding: base64',
      '',
      htmlEncoded,
      '',
      `--${boundary}--`,
      '',
    ];

    return [...headers, ...body].join('\r\n');
  }

  async sendMagicLink(to: string, loginUrl: string) {
    const config = this.ensureConfig();
    if (!config) return false;

    const sanitizedUrl = sanitizeUrl(loginUrl);
    const recipients = [to];
    const envelopeRecipients = recipients.map(extractAddress);

    const subject = 'InboxJump: ссылка для входа';
    const text = `Привет!\n\nВот ссылка для входа в InboxJump: ${sanitizedUrl}\nОна действует 15 минут. Если вы не запрашивали письмо, просто проигнорируйте его.\n`;
    const html = [
      '<p>Привет!</p>',
      `<p>Вот ваша ссылка для входа в <strong>InboxJump</strong>:</p>`,
      `<p><a href="${sanitizedUrl}">${sanitizedUrl}</a></p>`,
      '<p>Ссылка активна в течение 15 минут. Если вы не запрашивали письмо, просто проигнорируйте его.</p>',
      '<p>— команда InboxJump</p>',
    ].join('');

    const message = this.buildMessage(recipients, subject, text, html, config.domain, config.fromHeader);
    const client = new SmtpClient(config.smtp);
    try {
      await client.send({ from: config.envelopeFrom, to: envelopeRecipients, data: message });
      this.logger.log(`Magic link email sent to ${to}`);
      return true;
    } catch (error) {
      const messageText = error instanceof Error ? error.message : String(error);
      this.logger.error(`Failed to send magic link email to ${to}: ${messageText}`, error instanceof Error ? error.stack : undefined);
      throw error;
    }
  }
}
