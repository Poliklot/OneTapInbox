import { Injectable, Inject, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaClient, Plan } from '@prisma/client';
import type Redis from 'ioredis';

function monthKey(d = new Date()) {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

@Injectable()
export class AdminService {
  constructor(
    @Inject('PRISMA') private prisma: PrismaClient,
    @Inject('REDIS')  private redis: Redis,
  ) {}

  // USERS
  listUsers(params: { q?: string; take?: number; skip?: number }) {
    const { q, take = 20, skip = 0 } = params;
    return this.prisma.user.findMany({
      where: q ? { email: { contains: q, mode: 'insensitive' } } : {},
      orderBy: { createdAt: 'desc' },
      take: Math.min(take, 100),
      skip,
      select: { id: true, email: true, isAdmin: true, createdAt: true },
    });
  }

  async setAdmin(userId: string, value: boolean) {
    const user = await this.prisma.user.update({ where: { id: userId }, data: { isAdmin: !!value }, select: { id: true, email: true, isAdmin: true } });
    return user;
  }

  // API KEYS
  listApiKeys(params: { userId?: string }) {
    const { userId } = params;
    return this.prisma.apiKey.findMany({
      where: userId ? { userId } : {},
      orderBy: { createdAt: 'desc' },
      select: { id: true, key: true, type: true, plan: true, isActive: true, allowlist: true, userId: true, createdAt: true },
    });
  }

  async setKeyActive(id: string, isActive: boolean) {
    const updated = await this.prisma.apiKey.update({ where: { id }, data: { isActive } }).catch(() => null);
    if (!updated) throw new NotFoundException('api_key_not_found');
    return { id: updated.id, isActive: updated.isActive };
  }

  async setKeyPlan(id: string, plan: Plan) {
    if (!['free', 'starter', 'growth', 'scale'].includes(plan as any)) throw new BadRequestException('invalid_plan');
    const updated = await this.prisma.apiKey.update({ where: { id }, data: { plan } }).catch(() => null);
    if (!updated) throw new NotFoundException('api_key_not_found');
    return { id: updated.id, plan: updated.plan };
  }

  // USAGE
  async getUsage(apiKeyId: string, when = new Date()) {
    const key = `usage:${apiKeyId}:${monthKey(when)}`;
    const usage = parseInt((await this.redis.get(key)) || '0', 10);
    return { apiKeyId, month: monthKey(when), usage };
  }
}
