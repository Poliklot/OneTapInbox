import { Inject, Injectable, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaClient, Plan } from '@prisma/client';
import type { Redis } from 'ioredis';
import { randomBytes } from 'crypto';
import { PLAN_METADATA, PLAN_ORDER } from './plan-metadata';

interface BillingSessionPayload {
  userId: string;
  apiKeyId: string;
  plan: Plan;
  createdAt: number;
}

const SESSION_TTL_SECONDS = 30 * 60;

function sessionKey(id: string) {
  return `billing:${id}`;
}

@Injectable()
export class BillingService {
  constructor(
    @Inject('PRISMA') private readonly prisma: PrismaClient,
    @Inject('REDIS') private readonly redis: Redis,
  ) {}

  async listPlans() {
    const configs = await this.prisma.planConfig.findMany();
    return configs
      .map((cfg) => ({
        id: cfg.plan,
        monthlyLimit: cfg.monthlyLimit,
        ...PLAN_METADATA[cfg.plan],
        order: PLAN_ORDER.indexOf(cfg.plan),
      }))
      .sort((a, b) => a.order - b.order)
      .map(({ order, ...rest }) => rest);
  }

  private async ensureApiKey(userId: string, apiKeyId: string) {
    const key = await this.prisma.apiKey.findFirst({ where: { id: apiKeyId, userId } });
    if (!key) throw new NotFoundException('api_key_not_found');
    return key;
  }

  async createSession(userId: string, apiKeyId: string, plan: Plan) {
    if (!PLAN_ORDER.includes(plan)) throw new BadRequestException('invalid_plan');

    const targetPlanConfig = await this.prisma.planConfig.findUnique({ where: { plan } });
    if (!targetPlanConfig) throw new BadRequestException('invalid_plan');

    const apiKey = await this.ensureApiKey(userId, apiKeyId);
    if (apiKey.plan === plan) throw new BadRequestException('plan_already_active');

    const sessionId = randomBytes(24).toString('base64url');
    const payload: BillingSessionPayload = { userId, apiKeyId, plan, createdAt: Date.now() };
    await this.redis.set(sessionKey(sessionId), JSON.stringify(payload), 'EX', SESSION_TTL_SECONDS);

    const base = (process.env.USER_PORTAL_URL || 'https://user.onetapinbox.local').replace(/\/$/u, '');
    return {
      sessionId,
      plan,
      url: `${base}/billing/stub?session=${encodeURIComponent(sessionId)}`,
      planDetails: {
        id: plan,
        monthlyLimit: targetPlanConfig.monthlyLimit,
        ...PLAN_METADATA[plan],
      },
    };
  }

  private async readSession(id: string) {
    const raw = await this.redis.get(sessionKey(id));
    if (!raw) throw new NotFoundException('session_not_found');
    let payload: BillingSessionPayload | null = null;
    try {
      payload = JSON.parse(raw) as BillingSessionPayload;
    } catch {
      throw new NotFoundException('session_not_found');
    }
    return payload;
  }

  async getSession(userId: string, id: string) {
    const payload = await this.readSession(id);
    if (payload.userId !== userId) throw new ForbiddenException('session_forbidden');

    const [apiKey, planConfig] = await Promise.all([
      this.ensureApiKey(userId, payload.apiKeyId),
      this.prisma.planConfig.findUnique({ where: { plan: payload.plan } }),
    ]);

    if (!planConfig) throw new NotFoundException('plan_not_found');

    return {
      id,
      plan: payload.plan,
      createdAt: payload.createdAt,
      apiKey: {
        id: apiKey.id,
        currentPlan: apiKey.plan,
        type: apiKey.type,
      },
      planDetails: {
        id: planConfig.plan,
        monthlyLimit: planConfig.monthlyLimit,
        ...PLAN_METADATA[planConfig.plan],
      },
    };
  }

  async confirmSession(userId: string, id: string) {
    const payload = await this.readSession(id);
    if (payload.userId !== userId) throw new ForbiddenException('session_forbidden');

    const apiKey = await this.ensureApiKey(userId, payload.apiKeyId);
    const planMeta = PLAN_METADATA[payload.plan];

    await this.prisma.$transaction([
      this.prisma.apiKey.update({ where: { id: payload.apiKeyId }, data: { plan: payload.plan } }),
      this.prisma.payment.create({
        data: {
          sessionId: id,
          userId,
          apiKeyId: payload.apiKeyId,
          plan: payload.plan,
          amount: planMeta.price,
          currency: planMeta.currency,
          metadata: { previousPlan: apiKey.plan },
        },
      }),
    ]);

    await this.redis.del(sessionKey(id));

    return { apiKeyId: payload.apiKeyId, plan: payload.plan };
  }
}
