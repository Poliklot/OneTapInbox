import { Controller, Get, Headers } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { Inject } from '@nestjs/common';
import { AuthTokenService } from '../auth/auth-token.service';

@Controller('me')
export class MeController {
  constructor(
    @Inject('PRISMA') private readonly prisma: PrismaClient,
    private readonly tokens: AuthTokenService,
  ) {}

  private userId(auth?: string) {
    return this.tokens.userIdFromAuthHeader(auth);
  }

  @Get()
  async profile(@Headers('authorization') auth?: string) {
    const id = this.userId(auth);
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, createdAt: true },
    });
    return user;
  }
}
