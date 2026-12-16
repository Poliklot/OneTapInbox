import { Module } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { PrometheusModule } from '@willsoto/nestjs-prometheus';

import { ConfigModule as AppConfigModule } from './config/config.module';

import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { ApiKeysModule } from './apikeys/apikeys.module';
import { ProviderModule } from './provider/provider.module';
import { HealthModule } from './health/health.module';
import { AdminModule } from './admin/admin.module';
import { AdminUiModule } from './admin-ui/admin-ui.module';
import { BillingModule } from './billing/billing.module';
import { PortalApiModule } from './portal/portal-api.module';
import { UserPortalModule } from './portal/user-portal.module';
import { CdnAssetsModule } from './cdn/cdn-assets.module';

@Module({
  imports: [
    AppConfigModule,
    LoggerModule.forRoot({
      pinoHttp: { level: process.env.NODE_ENV === 'production' ? 'info' : 'debug' },
    }),
    // Глобальный дефолтный троттлинг
    ThrottlerModule.forRoot([{ ttl: 60, limit: 100 }]),
    // Метрики Prometheus → /metrics
    PrometheusModule.register(),
    // Бизнес-модули
    AuthModule,
    UsersModule,
    ApiKeysModule,
    BillingModule,
    ProviderModule,
    CdnAssetsModule,
    // Здоровье
    HealthModule,
    // Админ REST (если делали ранее)
    AdminModule,
    // UI-админка
    AdminUiModule,
    // Пользовательский портал и API
    PortalApiModule,
    UserPortalModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
