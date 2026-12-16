import { Inject, Injectable, InternalServerErrorException, UnauthorizedException } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { JwtService } from '@nestjs/jwt';
import type { Redis } from 'ioredis';
import { randomBytes } from 'crypto';
import * as argon2 from 'argon2';
import { MailService } from '../mail/mail.service';

interface MagicSessionPayload {
  userId: string;
  email: string;
  createdAt: number;
}

function sessionKey(id: string) {
  return `magic:${id}`;
}

@Injectable()
export class MagicAuthService {
  constructor(
    @Inject('PRISMA') private readonly prisma: PrismaClient,
    @Inject('REDIS') private readonly redis: Redis,
    private readonly jwt: JwtService,
    private readonly mail: MailService,
  ) {}

  private baseUrl() {
    return (process.env.USER_PORTAL_URL || 'https://user.onetapinbox.local').replace(/\/$/u, '');
  }

  private async ensureUser(email: string) {
    const normalized = email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email: normalized } });
    if (existing) return existing;

    const randomPassword = randomBytes(16).toString('hex');
    const passwordHash = await argon2.hash(randomPassword);
    return this.prisma.user.create({ data: { email: normalized, passwordHash } });
  }

  async requestLink(email: string) {
    const user = await this.ensureUser(email);
    const token = randomBytes(32).toString('base64url');
    const payload: MagicSessionPayload = { userId: user.id, email: user.email, createdAt: Date.now() };

    await this.redis.set(sessionKey(token), JSON.stringify(payload), 'EX', 15 * 60);

    const loginUrl = `${this.baseUrl()}/?token=${token}`;
    if (process.env.NODE_ENV !== 'test') {
      // eslint-disable-next-line no-console
      console.log(`[MagicAuth] login link for ${user.email}: ${loginUrl}`);
    }

    try {
      const sent = await this.mail.sendMagicLink(user.email, loginUrl);
      if (!sent && process.env.NODE_ENV === 'production') {
        throw new Error('email_not_sent');
      }
      if (!sent && process.env.NODE_ENV !== 'test') {
        // eslint-disable-next-line no-console
        console.warn(`[MagicAuth] email delivery skipped for ${user.email} (SMTP not configured)`);
      }
    } catch (error) {
      if (process.env.NODE_ENV !== 'test') {
        // eslint-disable-next-line no-console
        console.error('[MagicAuth] failed to send magic link email', { email: user.email, error });
      }
      throw new InternalServerErrorException('email_failed');
    }

    const response: Record<string, unknown> = { ok: true, message: 'link_sent' };
    if (process.env.NODE_ENV !== 'production') {
      response.debug = { token, url: loginUrl };
    }
    return response;
  }

  async consumeToken(token: string) {
    if (!token) throw new UnauthorizedException('invalid_token');
    const raw = await this.redis.get(sessionKey(token));
    if (!raw) throw new UnauthorizedException('invalid_token');

    await this.redis.del(sessionKey(token));
    let data: MagicSessionPayload | null = null;
    try {
      data = JSON.parse(raw) as MagicSessionPayload;
    } catch {
      throw new UnauthorizedException('invalid_token');
    }

    const user = await this.prisma.user.findUnique({ where: { id: data.userId } });
    if (!user) throw new UnauthorizedException('invalid_token');

    const jwt = await this.jwt.signAsync({ sub: user.id });
    return { token: jwt };
  }
}
