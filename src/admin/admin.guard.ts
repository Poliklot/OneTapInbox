import { CanActivate, ExecutionContext, Injectable, UnauthorizedException, ForbiddenException, Inject } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    @Inject('PRISMA') private readonly prisma: PrismaClient,
  ) {}

  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest();
    const auth = req.header('authorization') || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
    if (!token) throw new UnauthorizedException('missing_bearer');

    let payload: any;
    try {
      payload = this.jwt.verify(token, { secret: process.env.JWT_SECRET! });
    } catch {
      throw new UnauthorizedException('invalid_token');
    }

    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) throw new UnauthorizedException('user_not_found');
    if (!user.isAdmin) throw new ForbiddenException('admin_only');

    (req as any).adminUser = { id: user.id, email: user.email };
    return true;
  }
}
