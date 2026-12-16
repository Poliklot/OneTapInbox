// src/auth/auth.module.ts
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { AuthTokenService } from './auth-token.service';
import { MagicAuthService } from './magic-auth.service';
import { MagicAuthController } from './magic-auth.controller';
import { UsersModule } from '../users/users.module';
import { MailModule } from '../mail/mail.module';

@Module({
  imports: [
    UsersModule, // <- ВАЖНО: чтобы получить 'PRISMA' и 'REDIS'
    MailModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET!,
      signOptions: { expiresIn: '30d' },
    }),
  ],
  controllers: [AuthController, MagicAuthController],
  providers: [AuthService, AuthTokenService, MagicAuthService],
  exports: [AuthService, AuthTokenService, MagicAuthService],
})
export class AuthModule {}
