import { Injectable, Module, OnModuleInit } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { existsSync } from 'node:fs';
import path from 'node:path';
import * as express from 'express';
import type { ServeStaticOptions } from 'serve-static';
import type { ServerResponse } from 'node:http';
import helmet from 'helmet';

function resolveHosts() {
  const defaults = ['cdn.onetapinbox.local', 'cdn.onetapinbox'];
  const envHosts = (process.env.CDN_HOSTS || '')
    .split(',')
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean);

  return new Set([...defaults, ...envHosts]);
}

function createStaticOptions(maxAgeSeconds: number): ServeStaticOptions {
  return {
    maxAge: maxAgeSeconds * 1000,
    setHeaders: (res: ServerResponse) => {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', `public, max-age=${maxAgeSeconds}`);
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    },
  };
}

@Injectable()
class CdnAssetsBootstrap implements OnModuleInit {
  private readonly hosts = resolveHosts();

  constructor(private readonly adapterHost: HttpAdapterHost) {}

  onModuleInit() {
    const app = this.adapterHost.httpAdapter.getInstance();
    const widgetDir = path.resolve(process.cwd(), 'web/widget');
    const iconsDir = path.resolve(process.cwd(), 'web/provider-icons');

    const router = express.Router();
    let hasRoutes = false;

    router.use(
      helmet({
        contentSecurityPolicy: false,
        crossOriginEmbedderPolicy: false,
        crossOriginResourcePolicy: { policy: 'cross-origin' },
      }),
    );

    if (existsSync(widgetDir)) {
      router.use('/widget', express.static(widgetDir, createStaticOptions(300)));
      hasRoutes = true;
    } else {
      // eslint-disable-next-line no-console
      console.warn('[CdnAssets] widget directory not found:', widgetDir);
    }

    if (existsSync(iconsDir)) {
      router.use('/provider-icons', express.static(iconsDir, createStaticOptions(86400)));
      hasRoutes = true;
    } else {
      // eslint-disable-next-line no-console
      console.warn('[CdnAssets] provider icons directory not found:', iconsDir);
    }

    if (!hasRoutes) {
      return;
    }

    app.use((req: any, res: any, next: any) => {
      const host = String(req.headers?.host || '').split(':')[0].toLowerCase();
      const allowed = this.hosts.has(host) || host.startsWith('cdn.');
      if (!allowed) return next();

      if (req.method !== 'GET' && req.method !== 'HEAD') {
        return res.status(405).send('Method not allowed');
      }

      return router(req, res, next);
    });
  }
}

@Module({
  providers: [CdnAssetsBootstrap],
})
export class CdnAssetsModule {}
