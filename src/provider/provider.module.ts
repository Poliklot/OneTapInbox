// src/provider/provider.module.ts
import { Module } from '@nestjs/common';
import { ProviderController } from './provider.controller';
import { ProviderService } from './provider.service';
import { UsersModule } from '../users/users.module';
import { ApiKeyGuard } from '../common/guards/api-key.guard';
import { makeCounterProvider } from '@willsoto/nestjs-prometheus';
import { prismaProvider, PRISMA } from './prisma.provider';
import { ProviderAssetsBootstrap } from './provider-assets.bootstrap';

@Module({
  imports: [UsersModule],
  controllers: [ProviderController],
  providers: [
    prismaProvider, // ⬅️ ОБЯЗАТЕЛЬНО здесь
    ProviderService,
    ProviderAssetsBootstrap,
    ApiKeyGuard,
    makeCounterProvider({
      name: 'provider_detect_total',
      help: 'Total provider detections',
      labelNames: ['method', 'provider'],
    }),
    makeCounterProvider({
      name: 'provider_detect_errors_total',
      help: 'Total provider detection errors',
      labelNames: ['reason'],
    }),
  ],
  exports: [prismaProvider], // и экспорт — если нужно в других модулях
})
export class ProviderModule {}

export { PRISMA };
