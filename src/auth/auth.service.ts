// src/auth/auth.service.ts
import { Inject, Injectable, ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';
import { RegisterDto, LoginDto } from './dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly jwt: JwtService,
    @Inject('PRISMA') private readonly prisma: PrismaClient, // <- ВАЖНО
  ) {}

  async register(dto: RegisterDto) {
    const exists = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (exists) throw new ConflictException('email_taken');
    const passwordHash = await argon2.hash(dto.password);
    const user = await this.prisma.user.create({ data: { email: dto.email, passwordHash } });
    const token = await this.jwt.signAsync({ sub: user.id });
    return { token };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user || !(await argon2.verify(user.passwordHash, dto.password))) {
      throw new UnauthorizedException('invalid_credentials');
    }
    const token = await this.jwt.signAsync({ sub: user.id });
    return { token };
  }
}
