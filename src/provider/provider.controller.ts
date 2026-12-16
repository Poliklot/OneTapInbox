import { Controller, Get, Query, Req, Res, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { Response } from 'express';
import { ProviderService, DeviceTarget } from './provider.service';
import { ApiKeyGuard } from '../common/guards/api-key.guard';
import { PrismaClient } from '@prisma/client';
import { Inject } from '@nestjs/common';
import { UsersModule } from '../users/users.module';

@Controller()
export class ProviderController {
  constructor(private svc: ProviderService) {}

  private static readonly KNOWN_TARGETS: DeviceTarget[] = [
    'web',
    'ios',
    'android',
    'macos',
    'windows',
  ];

  private resolveTarget(req: Request, explicit?: string | null): DeviceTarget {
    const candidate = (explicit || req.header('x-device-target') || '').trim().toLowerCase();

    if (
      ProviderController.KNOWN_TARGETS.includes(candidate as DeviceTarget)
    ) {
      return candidate as DeviceTarget;
    }

    const apiKeyType = (req as any).apiKey?.type as 'browser' | 'server' | undefined;

    if (apiKeyType === 'browser') {
      const ua = req.header('user-agent') || '';
      if (!ua) return 'web';

      if (/android/i.test(ua)) return 'android';
      if (/ipad|iphone|ipod/i.test(ua) || (/macintosh/i.test(ua) && /mobile/i.test(ua))) {
        return 'ios';
      }
      if (/macintosh|mac os x/i.test(ua)) return 'macos';
      if (/windows nt/i.test(ua)) return 'windows';
    }

    return 'web';
  }

  @UseGuards(ApiKeyGuard)
  @Get('v1/provider')
  detect(@Query('email') email: string, @Query('target') target: string | undefined, @Req() req: Request) {
    const resolvedTarget = this.resolveTarget(req, target || null);
    return this.svc.detect(email || '', resolvedTarget);
  }

  @UseGuards(ApiKeyGuard)
  @Get('v1/provider/widget')
  detectWidget(@Query('email') email: string, @Query('target') target: string | undefined, @Req() req: Request) {
    const resolvedTarget = this.resolveTarget(req, target || null);
    return this.svc.detectWidget(email || '', resolvedTarget);
  }

  @UseGuards(ApiKeyGuard)
  @Get('v1/redirect')
  async redirect(@Query('email') email: string, @Res() res: Response) {
    try {
      const result = await this.svc.detect(email || '', 'web');
      const url = result.webmailUrl || `mailto:${email}`;
      res.redirect(302, url);
    } catch {
      res.redirect(302, `mailto:${email}`);
    }
  }
}
