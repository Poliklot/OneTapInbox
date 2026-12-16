import { Body, Controller, Get, Post, Param, Headers } from '@nestjs/common';
import { ApiKeysService } from './apikeys.service';
import { AuthTokenService } from '../auth/auth-token.service';

@Controller('apikeys')
export class ApiKeysController {
  constructor(private svc: ApiKeysService, private tokens: AuthTokenService) {}
  private userFromAuth(header?: string) {
    return this.tokens.userIdFromAuthHeader(header);
  }

  @Post() create(@Headers('authorization') auth: string, @Body() body: { type: 'server'|'browser', allowlist?: string[] }) {
    const uid = this.userFromAuth(auth); return this.svc.create(uid, body.type, body.allowlist);
  }
  @Get()  list(@Headers('authorization') auth: string) {
    const uid = this.userFromAuth(auth); return this.svc.list(uid);
  }
  @Post(':id/rotate') rotate(@Headers('authorization') auth: string, @Param('id') id: string) {
    const uid = this.userFromAuth(auth); return this.svc.rotate(uid, id);
  }
  @Post(':id/allowlist') allow(@Headers('authorization') auth: string, @Param('id') id: string, @Body() body: { allowlist: string[] }) {
    const uid = this.userFromAuth(auth); return this.svc.updateAllowlist(uid, id, body.allowlist || []);
  }
  @Post(':id/plan') updatePlan(@Headers('authorization') auth: string, @Param('id') id: string, @Body() body: { plan: string }) {
    const uid = this.userFromAuth(auth); return this.svc.updatePlan(uid, id, body.plan);
  }
  @Get(':id/usage') usage(@Headers('authorization') auth: string, @Param('id') id: string) {
    const uid = this.userFromAuth(auth); return this.svc.usage(uid, id);
  }
}
