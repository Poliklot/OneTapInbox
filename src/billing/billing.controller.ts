import { Body, Controller, Get, Headers, Param, Post } from '@nestjs/common';
import { BillingService } from './billing.service';
import { AuthTokenService } from '../auth/auth-token.service';
import { CreateBillingSessionDto } from './dto';

@Controller('billing')
export class BillingController {
  constructor(private readonly billing: BillingService, private readonly tokens: AuthTokenService) {}

  private uid(header?: string) {
    return this.tokens.userIdFromAuthHeader(header);
  }

  @Get('plans')
  plans() {
    return this.billing.listPlans();
  }

  @Post('sessions')
  create(@Headers('authorization') auth: string, @Body() body: CreateBillingSessionDto) {
    return this.billing.createSession(this.uid(auth), body.apiKeyId, body.plan);
  }

  @Get('sessions/:id')
  session(@Headers('authorization') auth: string, @Param('id') id: string) {
    return this.billing.getSession(this.uid(auth), id);
  }

  @Post('sessions/:id/confirm')
  confirm(@Headers('authorization') auth: string, @Param('id') id: string) {
    return this.billing.confirmSession(this.uid(auth), id);
  }
}
