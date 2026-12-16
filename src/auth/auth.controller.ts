import { Body, Controller, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { RegisterDto, LoginDto } from './dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly service: AuthService) {}

  // На регистрацию: 5 запросов / 60 сек для этого метода
  @Throttle({ default: { ttl: 60, limit: 5 } })
  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.service.register(dto);
  }

  // На логин: 10 запросов / 60 сек для этого метода
  @Throttle({ default: { ttl: 60, limit: 10 } })
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.service.login(dto);
  }
}
