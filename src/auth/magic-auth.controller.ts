import { Body, Controller, Post } from '@nestjs/common';
import { MagicAuthService } from './magic-auth.service';
import { MagicLinkRequestDto, MagicLinkVerifyDto } from './magic.dto';

@Controller('auth/magic')
export class MagicAuthController {
  constructor(private readonly service: MagicAuthService) {}

  @Post('request')
  request(@Body() body: MagicLinkRequestDto) {
    return this.service.requestLink(body.email);
  }

  @Post('verify')
  verify(@Body() body: MagicLinkVerifyDto) {
    return this.service.consumeToken(body.token);
  }
}
