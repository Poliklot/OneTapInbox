// src/admin/admin.controller.ts
import {
  Controller,
  Get,
  Query,
  UseGuards,
  Param,
  Post,
  Body,
  Inject,
  NotFoundException,
} from '@nestjs/common';
import { AdminGuard } from './admin.guard';
import { AdminService } from './admin.service';
import { Plan, PrismaClient } from '@prisma/client';

@UseGuards(AdminGuard)
@Controller('admin')
export class AdminController {
  constructor(
    private readonly svc: AdminService,
    @Inject('PRISMA') private readonly prisma: PrismaClient, // ✅ добавили Prisma
  ) {}

  // USERS
  @Get('users')
  listUsers(
    @Query('q') q?: string,
    @Query('take') take?: string,
    @Query('skip') skip?: string,
  ) {
    return this.svc.listUsers({
      q,
      take: take ? +take : undefined,
      skip: skip ? +skip : undefined,
    });
  }

  @Post('users/:id/admin')
  setAdmin(@Param('id') id: string, @Body() body: { value: boolean }) {
    return this.svc.setAdmin(id, !!body?.value);
  }

  // API KEYS
  @Get('apikeys')
  listApiKeys(@Query('userId') userId?: string) {
    return this.svc.listApiKeys({ userId });
  }

  @Post('apikeys/:id/active')
  setKeyActive(@Param('id') id: string, @Body() body: { isActive: boolean }) {
    return this.svc.setKeyActive(id, !!body?.isActive);
  }

  @Post('apikeys/:id/plan')
  setKeyPlan(@Param('id') id: string, @Body() body: { plan: Plan }) {
    return this.svc.setKeyPlan(id, body?.plan as Plan);
  }

  // USAGE
  @Get('usage/:apiKeyId')
  async getUsage(@Param('apiKeyId') apiKeyId: string) {
    const [key, last30] = await this.prisma.$transaction([
      this.prisma.apiKey.findUnique({
        where: { id: apiKeyId },
        select: { id: true, key: true, usageTotal: true, userId: true },
      }),
      this.prisma.apiKeyUsageDaily.findMany({
        where: { apiKeyId },
        orderBy: { date: 'asc' },
        take: 30,
      }),
    ]);

    if (!key) throw new NotFoundException('key not found');

    return {
      apiKeyId: key.id,
      keyTail: key.key.slice(-6),
      usageTotal: key.usageTotal,
      last30: last30.map((r: { date: Date; count: number }) => ({
        date: r.date.toISOString().slice(0, 10),
        count: r.count,
      })),
    };
  }
}
