import { Injectable, OnModuleInit } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import * as express from 'express';
import { existsSync } from 'fs';
import * as path from 'path';

@Injectable()
export class ProviderAssetsBootstrap implements OnModuleInit {
  constructor(private readonly adapterHost: HttpAdapterHost) {}

  onModuleInit() {
    const app = this.adapterHost.httpAdapter.getInstance();
    const iconsDir = path.resolve(process.cwd(), 'web/provider-icons');

    if (!existsSync(iconsDir)) {
      // eslint-disable-next-line no-console
      console.warn('[ProviderAssets] icons directory not found:', iconsDir);
      return;
    }

    app.use(
      '/provider-icons',
      express.static(iconsDir, {
        setHeaders: (res) => {
          res.setHeader('Cache-Control', 'public, max-age=86400');
        },
      }),
    );
  }
}
