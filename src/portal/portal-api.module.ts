import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { AuthModule } from '../auth/auth.module';
import { MeController } from './me.controller';

@Module({
  imports: [UsersModule, AuthModule],
  controllers: [MeController],
})
export class PortalApiModule {}
