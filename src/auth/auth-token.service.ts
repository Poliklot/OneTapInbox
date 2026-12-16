import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthTokenService {
  constructor(private readonly jwt: JwtService) {}

  userIdFromAuthHeader(header?: string) {
    const token = header?.replace(/^[Bb]earer\s+/u, '').trim();
    if (!token) throw new UnauthorizedException('missing_token');
    try {
      const payload = this.jwt.verify(token, { secret: process.env.JWT_SECRET! }) as any;
      const sub = payload?.sub;
      if (!sub || typeof sub !== 'string') throw new UnauthorizedException('invalid_token');
      return sub;
    } catch (e) {
      throw new UnauthorizedException('invalid_token');
    }
  }
}
