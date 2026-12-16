import { Injectable, Module, OnModuleInit } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { existsSync } from 'node:fs';
import path from 'node:path';
import * as express from 'express';
import helmet from 'helmet';

function resolveHosts() {
  const defaults = ['user.onetapinbox.local', 'user.onetapinbox'];
  const envHosts = (process.env.USER_PORTAL_HOSTS || '')
    .split(',')
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
  const set = new Set([...defaults.map((h) => h.toLowerCase()), ...envHosts]);
  return set;
}

function parseCsv(value?: string) {
  return (value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function computeApiHostname(hostname: string) {
  if (!hostname) return null;
  const lower = hostname.trim().toLowerCase();
  if (!lower) return null;

  const withoutPort = lower.split(':')[0];
  if (!withoutPort) return null;

  const cleaned = withoutPort.replace(/^www\./u, '');
  if (!cleaned) return null;

  if (cleaned.startsWith('api.')) {
    return cleaned;
  }

  if (cleaned.startsWith('user.')) {
    return cleaned.replace(/^user\./u, 'api.');
  }

  return `api.${cleaned}`;
}

function resolveConnectSources(hosts: Set<string>) {
  const sources = new Set<string>();
  sources.add("'self'");

  const candidates = new Set(hosts);

  const protocols = new Set<string>();
  const portalUrl = process.env.USER_PORTAL_URL;
  if (portalUrl) {
    try {
      const parsed = new URL(portalUrl);
      if (parsed.hostname) {
        candidates.add(parsed.hostname.toLowerCase());
      }
      if (parsed.protocol) {
        protocols.add(parsed.protocol.replace(/:$/u, ''));
      }
    } catch (error) {
      // eslint-disable-next-line no-console
      console.warn('[UserPortal] Failed to parse USER_PORTAL_URL for CSP:', error);
    }
  }

  protocols.add('https');

  for (const host of candidates) {
    const apiHost = computeApiHostname(host);
    if (!apiHost) continue;

    for (const protocol of protocols) {
      if (!protocol) continue;
      sources.add(`${protocol}://${apiHost}`);
      sources.add(`${protocol}://${apiHost}:*`);
    }
  }

  const extraSources = parseCsv(process.env.USER_PORTAL_CONNECT_SRC);
  for (const source of extraSources) {
    const normalized = source.replace(/\/+$/u, '');
    if (!normalized) continue;

    if (/^[a-z][a-z0-9+.-]*:/iu.test(normalized)) {
      sources.add(normalized);
    } else {
      sources.add(`https://${normalized}`);
    }
  }

  return Array.from(sources);
}

@Injectable()
class UserPortalBootstrap implements OnModuleInit {
  private readonly hosts = resolveHosts();

  constructor(private readonly adapterHost: HttpAdapterHost) {}

  onModuleInit() {
    const app = this.adapterHost.httpAdapter.getInstance();
    const portalDir = path.resolve(process.cwd(), 'web/user-portal');

    if (!existsSync(portalDir)) {
      // eslint-disable-next-line no-console
      console.warn('[UserPortal] static directory not found:', portalDir);
      return;
    }

    const router = express.Router();
    const baseDirectives =
      (helmet.contentSecurityPolicy as any).getDefaultDirectives?.() ?? {
        "default-src": ["'self'"],
        "base-uri": ["'self'"],
        "font-src": ["'self'", 'https:', 'data:'],
        "form-action": ["'self'"],
        "frame-ancestors": ["'self'"],
        "img-src": ["'self'", 'data:'],
        "object-src": ["'none'"],
        "script-src": ["'self'"],
        "script-src-attr": ["'none'"],
        "style-src": ["'self'", 'https:'],
        "upgrade-insecure-requests": [],
      };

    const connectSrc = resolveConnectSources(this.hosts);
    const portalCsp = helmet.contentSecurityPolicy({
      useDefaults: false,
      directives: {
        ...baseDirectives,
        'connect-src': connectSrc,
      },
    });

    router.use(portalCsp);
    router.use(express.static(portalDir));
    const serveIndex = (_req: express.Request, res: express.Response) => {
      res.sendFile(path.join(portalDir, 'index.html'));
    };
    router.get('/', serveIndex);
    router.get('/*path', serveIndex);

    app.use((req: any, res: any, next: any) => {
      const host = String(req.headers?.host || '').split(':')[0].toLowerCase();
      const allowed = this.hosts.has(host) || host.startsWith('user.');
      if (!allowed) return next();

      if (req.method !== 'GET' && req.method !== 'HEAD') {
        return res.status(405).send('Method not allowed');
      }
      return router(req, res, next);
    });
  }
}

@Module({
  providers: [UserPortalBootstrap],
})
export class UserPortalModule {}
