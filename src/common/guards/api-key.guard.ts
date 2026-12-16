// src/common/guards/api-key.guard.ts
import {
  Inject,
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  ForbiddenException,
  HttpException,
} from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import type { Redis } from 'ioredis';


function monthKey(d = new Date()) {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

function startOfMonthUtc(d = new Date()) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
}

function startOfNextMonthUtc(d = new Date()) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1));
}

function midnightUtc(d = new Date()) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(
    @Inject('PRISMA') private readonly prisma: PrismaClient,
    @Inject('REDIS') private readonly redis: Redis,
  ) {}

  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest();

    // 1) ключ
    const key = req.header('x-api-key');
    if (!key) throw new UnauthorizedException('missing_api_key');

    const apiKey = await this.prisma.apiKey.findUnique({ where: { key } });
    if (!apiKey || !apiKey.isActive) throw new UnauthorizedException('invalid_api_key');

    // 2) allowlist для browser-ключей
    if (apiKey.type === 'browser') {
      const allow = (apiKey.allowlist as unknown as string[] | null) || [];
      const origin = req.header('origin') || '';
      const referer = req.header('referer') || '';

      const inList = (url: string) => {
        try {
          return allow.includes(new URL(url).origin);
        } catch {
          return false;
        }
      };

      if (allow.length > 0) {
        const pass = (origin && inList(origin)) || (referer && inList(referer));
        if (!pass) throw new ForbiddenException('origin_not_allowed');
      }
      // если allowlist пустой — считаем что разрешено всё
    }

    // 3) лимиты по плану (месячная квота в Redis)
    const planConfig = await this.prisma.planConfig.findUnique({ where: { plan: apiKey.plan } });
    const limit = planConfig?.monthlyLimit ?? 1000;
    const now = new Date();
    const keyMonth = `usage:${apiKey.id}:${monthKey(now)}`;
    const monthStart = startOfMonthUtc(now);
    const nextMonthStart = startOfNextMonthUtc(now);
    const expireAt = Math.floor(nextMonthStart.getTime() / 1000);
    const cachedUsage = await this.redis.get(keyMonth);
    let usage = cachedUsage ? Number.parseInt(cachedUsage, 10) : Number.NaN;

    if (cachedUsage === null || Number.isNaN(usage)) {
      const aggregate = await this.prisma.apiKeyUsageDaily.aggregate({
        _sum: { count: true },
        where: {
          apiKeyId: apiKey.id,
          date: {
            gte: monthStart,
            lt: nextMonthStart,
          },
        },
      });

      usage = aggregate._sum?.count ?? 0;

      await this.redis
        .multi()
        .set(keyMonth, usage.toString())
        .expireat(keyMonth, expireAt)
        .exec();
    }

    if (usage >= limit) throw new HttpException({ error: 'quota_exceeded', limit }, 402);

    await this.redis
      .multi()
      .incr(keyMonth)
      .expireat(keyMonth, expireAt)
      .exec();

    // 4) инкремент счётчиков в Postgres (не блокируем запрос)
    const apiKeyId = apiKey.id;
    const today = midnightUtc();
    void this.prisma
      .$transaction([
        this.prisma.apiKey.update({
          where: { id: apiKeyId },
          data: { usageTotal: { increment: 1 } },
          select: { id: true },
        }),
        this.prisma.apiKeyUsageDaily.upsert({
          where: { apiKeyId_date: { apiKeyId, date: today } },
          create: { apiKeyId, date: today, count: 1 },
          update: { count: { increment: 1 } },
          select: { id: true },
        }),
      ])
      .catch((e) => {
        // логируем, но не валим запрос
        // eslint-disable-next-line no-console
        console.error('[usage increment failed]', e?.message || e);
      });

    // 5) прокинем инфу в хендлер
    (req as any).apiKey = { id: apiKey.id, plan: apiKey.plan, type: apiKey.type };

    return true;
  }
}
