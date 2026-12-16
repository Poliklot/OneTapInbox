import { Controller, Get, Module } from '@nestjs/common';
import {
  HealthCheck,
  HealthCheckService,
  HealthIndicator,
  HealthIndicatorResult,
  TerminusModule,
} from '@nestjs/terminus';
import { Inject } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import type Redis from 'ioredis';
import { UsersModule } from '../users/users.module';

class DbIndicator extends HealthIndicator {
  constructor(@Inject('PRISMA') private prisma: PrismaClient) {
    super();
  }
  async isHealthy(key: string): Promise<HealthIndicatorResult> {
    await this.prisma.$queryRawUnsafe('SELECT 1');
    return this.getStatus(key, true);
  }
}

class RedisIndicator extends HealthIndicator {
  constructor(@Inject('REDIS') private redis: Redis) {
    super();
  }
  async isHealthy(key: string): Promise<HealthIndicatorResult> {
    await this.redis.ping();
    return this.getStatus(key, true);
  }
}

@Controller()
class HealthController {
  constructor(
    private hc: HealthCheckService,
    private db: DbIndicator,
    private r: RedisIndicator,
  ) {}

  @Get('/healthz') // readiness: зависит от DB и Redis
  @HealthCheck()
  readiness() {
    return this.hc.check([() => this.db.isHealthy('db'), () => this.r.isHealthy('redis')]);
  }

  @Get('/livez') // liveness: просто OK
  liveness() {
    return { status: 'ok' };
  }
}

@Module({
  imports: [
    TerminusModule,
    UsersModule, // <-- ВАЖНО: даёт токены 'PRISMA' и 'REDIS'
  ],
  controllers: [HealthController],
  providers: [DbIndicator, RedisIndicator],
})
export class HealthModule {}
