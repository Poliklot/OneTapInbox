// src/apikeys/apikeys.service.ts
import { Injectable, Inject, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaClient, KeyType, Plan } from '@prisma/client';
import crypto from 'crypto';

function startOfMonthUtc(d = new Date()) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
}

function startOfNextMonthUtc(d = new Date()) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1));
}

@Injectable()
export class ApiKeysService {
  constructor(@Inject('PRISMA') private readonly prisma: PrismaClient) {} // ✅

  private genKey() {
    return 'k_' + crypto.randomBytes(24).toString('base64url');
  }

  private normalizeAllowlist(list: string[] = []) {
    const normalized: string[] = [];
    for (const item of list) {
      if (!item) continue;
      try {
        const url = new URL(item);
        normalized.push(url.origin);
      } catch {
        throw new BadRequestException('invalid_allowlist_url');
      }
    }
    return normalized;
  }

  async create(userId: string, type: KeyType, allowlist: string[] = []) {
    const normalized = this.normalizeAllowlist(allowlist);
    return this.prisma.apiKey.create({
      data: { userId, type, plan: 'free' as Plan, key: this.genKey(), allowlist: normalized as any },
      select: { id: true, key: true, type: true, plan: true, allowlist: true, isActive: true },
    });
  }

  list(userId: string) {
    return this.prisma.apiKey.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
  }

  async rotate(userId: string, id: string) {
    const key = await this.prisma.apiKey.findFirst({ where: { id, userId } });
    if (!key) throw new NotFoundException();
    const newKey = this.genKey();
    await this.prisma.apiKey.update({ where: { id }, data: { key: newKey } });
    return { id, key: newKey };
  }

  async updateAllowlist(userId: string, id: string, list: string[]) {
    const normalized = this.normalizeAllowlist(list);
    const key = await this.prisma.apiKey.findFirst({ where: { id, userId } });
    if (!key) throw new NotFoundException();
    await this.prisma.apiKey.update({ where: { id }, data: { allowlist: normalized as any } });
    return { id: key.id, allowlist: normalized };
  }

  async updatePlan(userId: string, id: string, planValue: string) {
    const plan = planValue as Plan;
    const availablePlans: Plan[] = ['free', 'starter', 'growth', 'scale'];
    if (!availablePlans.includes(plan)) throw new BadRequestException('unknown_plan');

    const key = await this.prisma.apiKey.findFirst({ where: { id, userId } });
    if (!key) throw new NotFoundException();
    if (key.plan === plan) return { id, plan };

    await this.prisma.apiKey.update({ where: { id }, data: { plan } });
    return { id, plan };
  }

  async usage(userId: string, id: string) {
    const apiKey = await this.prisma.apiKey.findFirst({ where: { id, userId } });
    if (!apiKey) throw new NotFoundException();

    const planConfig = await this.prisma.planConfig.findUnique({ where: { plan: apiKey.plan } });
    const limit = planConfig?.monthlyLimit ?? 0;
    const now = new Date();
    const monthStart = startOfMonthUtc(now);
    const nextMonthStart = startOfNextMonthUtc(now);

    const monthlyUsage = await this.prisma.apiKeyUsageDaily.aggregate({
      _sum: { count: true },
      where: { apiKeyId: id, date: { gte: monthStart, lt: nextMonthStart } },
    });

    const daily = await this.prisma.apiKeyUsageDaily.findMany({
      where: { apiKeyId: id },
      orderBy: { date: 'desc' },
      take: 30,
    });

    return {
      id,
      plan: apiKey.plan,
      usageTotal: apiKey.usageTotal,
      month: {
        start: monthStart.toISOString(),
        end: nextMonthStart.toISOString(),
        used: monthlyUsage._sum?.count ?? 0,
        limit,
      },
      daily: daily
        .map((item) => ({
          date: item.date.toISOString(),
          count: item.count,
        }))
        .reverse(),
    };
  }
}
