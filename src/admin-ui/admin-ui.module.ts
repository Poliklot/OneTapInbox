/* eslint-disable @typescript-eslint/no-explicit-any */
import { Module, Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { UsersModule } from '../users/users.module';
import { PrismaClient, Plan } from '@prisma/client';
import helmet from 'helmet';
import { randomBytes } from 'crypto';
import * as argon2 from 'argon2';
import * as express from 'express';
import path from 'node:path';
import type Redis from 'ioredis';
import { register } from 'prom-client';
import { PLAN_METADATA } from '../billing/plan-metadata';

class AdminAuthError extends Error {
  constructor(public code: 'invalid' | 'locked', public ttl?: number) {
    super(code);
    this.name = 'AdminAuthError';
  }
}

@Injectable()
class AdminAuth {
  private static readonly EMAIL_ATTEMPT_LIMIT = 5;

  private static readonly IP_ATTEMPT_LIMIT = 15;

  private static readonly LOCK_TTL_SECONDS = 15 * 60;

  private static readonly ATTEMPT_TTL_SECONDS = 15 * 60;

  constructor(@Inject('PRISMA') private prisma: PrismaClient, @Inject('REDIS') private redis: Redis) {}

  private normalizeEmail(email: string) {
    return String(email || '').trim().toLowerCase();
  }

  private attemptsKeyForEmail(email: string) {
    return `admin:auth:attempts:email:${email}`;
  }

  private attemptsKeyForIp(ip: string) {
    return `admin:auth:attempts:ip:${ip}`;
  }

  private lockKeyForEmail(email: string) {
    return `admin:auth:lock:email:${email}`;
  }

  private lockKeyForIp(ip: string) {
    return `admin:auth:lock:ip:${ip}`;
  }

  private async ttl(key: string) {
    try {
      return await this.redis.ttl(key);
    } catch (err) {
      console.error('[AdminUI][AUTH] redis ttl failed', (err as any)?.message);
      return -2;
    }
  }

  private async ensureNotLocked(email: string, ip: string) {
    const [emailTtl, ipTtl] = await Promise.all([this.ttl(this.lockKeyForEmail(email)), this.ttl(this.lockKeyForIp(ip))]);
    const ttl = Math.max(emailTtl ?? -2, ipTtl ?? -2);
    if (ttl > 0) {
      throw new AdminAuthError('locked', ttl);
    }
  }

  private async registerFailure(email: string, ip: string) {
    try {
      const results = await this.redis
        .multi()
        .incr(this.attemptsKeyForEmail(email))
        .expire(this.attemptsKeyForEmail(email), AdminAuth.ATTEMPT_TTL_SECONDS)
        .incr(this.attemptsKeyForIp(ip))
        .expire(this.attemptsKeyForIp(ip), AdminAuth.ATTEMPT_TTL_SECONDS)
        .exec();

      const emailAttempts = Number(results?.[0]?.[1] ?? 0);
      const ipAttempts = Number(results?.[2]?.[1] ?? 0);

      if (emailAttempts >= AdminAuth.EMAIL_ATTEMPT_LIMIT) {
        await this.redis.set(this.lockKeyForEmail(email), '1', 'EX', AdminAuth.LOCK_TTL_SECONDS);
      }
      if (ipAttempts >= AdminAuth.IP_ATTEMPT_LIMIT) {
        await this.redis.set(this.lockKeyForIp(ip), '1', 'EX', AdminAuth.LOCK_TTL_SECONDS);
      }
    } catch (err) {
      console.error('[AdminUI][AUTH] register failure failed', (err as any)?.message);
    }
  }

  private async clearAttempts(email: string, ip: string) {
    try {
      await this.redis.del(
        this.attemptsKeyForEmail(email),
        this.lockKeyForEmail(email),
        this.attemptsKeyForIp(ip),
        this.lockKeyForIp(ip),
      );
    } catch (err) {
      console.error('[AdminUI][AUTH] clear attempts failed', (err as any)?.message);
    }
  }

  async authenticate(email: string, password: string, ip = 'unknown') {
    const normalizedEmail = this.normalizeEmail(email);
    const normalizedIp = ip ? String(ip).trim() : 'unknown';
    const t0 = Date.now();
    console.log('[AdminUI][AUTH] start', { email: normalizedEmail, ip: normalizedIp });
    try {
      await this.ensureNotLocked(normalizedEmail, normalizedIp);

      const user = await this.prisma.user.findUnique({ where: { email: normalizedEmail } });
      if (!user || !user.isAdmin) {
        await this.registerFailure(normalizedEmail, normalizedIp);
        throw new AdminAuthError('invalid');
      }

      const ok = await argon2.verify(user.passwordHash, password);
      console.log('[AdminUI][AUTH] verify', { ok, ms: Date.now() - t0 });
      if (!ok) {
        await this.registerFailure(normalizedEmail, normalizedIp);
        throw new AdminAuthError('invalid');
      }

      await this.clearAttempts(normalizedEmail, normalizedIp);
      return { id: user.id, email: user.email };
    } catch (e: any) {
      if (e instanceof AdminAuthError) {
        console.log('[AdminUI][AUTH] error', { code: e.code, ttl: e.ttl });
        throw e;
      }
      console.log('[AdminUI][AUTH] ERROR', e?.message);
      throw new AdminAuthError('invalid');
    } finally {
      console.log('[AdminUI][AUTH] done', { ms: Date.now() - t0 });
    }
  }
}

// ==== helpers для ApiKey ====
// --- helpers для ApiKey ---
function genKey(): string {
  const arr = new Uint8Array(20);
  if (typeof crypto !== 'undefined' && 'getRandomValues' in crypto) {
    crypto.getRandomValues(arr);
  } else {
    // Node
    require('crypto').webcrypto.getRandomValues(arr);
  }
  const b64 = Buffer.from(arr).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  return 'k_' + b64.slice(0, 27);
}

function normalizeAllowlistValue(v: unknown): string[] | null {
  if (Array.isArray(v)) return v.map(String).map(s => s.trim()).filter(Boolean);
  if (typeof v === 'string') {
    return v.split(/\r?\n|,/).map(s => s.trim()).filter(Boolean);
  }
  return null;
}

const DASHBOARD_DAYS = 30;
const MAX_PAYMENTS_LIMIT = 100;
const SESSION_IDLE_TIMEOUT_MS = 30 * 60 * 1000;

function escapeHtml(value: string) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      case "'":
        return '&#39;';
      default:
        return ch;
    }
  });
}

/**
 * Middleware: передаём в AdminJS уже готовый payload
 * - при NEW: подставляем key если пуст
 * - при NEW/EDIT: нормализуем allowlist в массив
 */
function patchApiKeyBodyMiddleware() {
  return function (req: any, _res: any, next: any) {
    if (req.method !== 'POST') return next();

    const p = req.path || '';
    const isNew =
      p === '/resources/ApiKey/actions/new' || p === '/resources/apiKey/actions/new';
    const isEdit = /^\/resources\/(ApiKey|apiKey)\/records\/[^/]+\/actions\/edit$/.test(p);

    if (!isNew && !isEdit) return next();

    // AdminJS шлёт { record: { params: {...} } } с JSON
    const params = req?.body?.record?.params;
    if (!params || typeof params !== 'object') return next();

    // key — только на создании, если пустой
    if (isNew && (!params.key || String(params.key).trim() === '')) {
      params.key = genKey();
    }

    // allowlist → массив
    const norm = normalizeAllowlistValue(params.allowlist);
    if (norm !== null) params.allowlist = norm;

    return next();
  };
}


@Injectable()
class AdminUiBootstrap implements OnModuleInit {
  constructor(
    private readonly adapterHost: HttpAdapterHost,
    @Inject('PRISMA') private readonly prisma: PrismaClient,
    private readonly auth: AdminAuth,
  ) {}

  private log(...args: any[]) {
    console.log('[AdminUI]', ...args);
  }
  private dump(obj: any) {
    try {
      return JSON.stringify(
        obj,
        (k, v) => (typeof v === 'function' ? `[fn ${v.name || 'anon'}]` : v),
        2,
      );
    } catch {
      return String(obj);
    }
  }

  private sumMetric(name: string) {
    try {
      const metric: any = register.getSingleMetric(name as any);
      const values: any[] | undefined = metric?.get?.()?.values;
      if (!Array.isArray(values)) return 0;
      return values.reduce((acc: number, item: any) => acc + Number(item?.value ?? 0), 0);
    } catch (err) {
      console.error('[AdminUI] metric read failed', name, (err as any)?.message);
      return 0;
    }
  }

  private async buildDashboardOverview(days = DASHBOARD_DAYS) {
    const safeDays = Math.min(Math.max(days, 1), 120);
    const now = new Date();
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - (safeDays - 1)));

    const grouped = await this.prisma.apiKeyUsageDaily.groupBy({
      by: ['date'],
      _sum: { count: true },
      where: { date: { gte: start } },
      orderBy: { date: 'asc' },
    });

    const seriesMap = new Map<string, number>();
    let total = 0;
    for (const row of grouped) {
      const iso = row.date.toISOString().slice(0, 10);
      const value = Number(row._sum?.count ?? 0);
      seriesMap.set(iso, value);
      total += value;
    }

    const series: { date: string; total: number }[] = [];
    let peak = 0;
    for (let i = 0; i < safeDays; i += 1) {
      const day = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate() + i));
      const iso = day.toISOString().slice(0, 10);
      const value = seriesMap.get(iso) ?? 0;
      series.push({ date: iso, total: value });
      if (value > peak) peak = value;
    }

    const totalDetections = this.sumMetric('provider_detect_total');
    const errorDetections = this.sumMetric('provider_detect_errors_total');

    return {
      loadSeries: series,
      totals: {
        totalRequests: total,
        averagePerDay: safeDays > 0 ? total / safeDays : 0,
        peak,
        days: safeDays,
      },
      failureRate: totalDetections > 0 ? errorDetections / totalDetections : 0,
      failureCounters: {
        total: totalDetections,
        errors: errorDetections,
      },
      generatedAt: new Date().toISOString(),
    };
  }

  private clampLimit(limit: number) {
    if (Number.isNaN(limit)) return 20;
    return Math.min(Math.max(limit, 1), MAX_PAYMENTS_LIMIT);
  }

  private clampOffset(offset: number) {
    if (Number.isNaN(offset)) return 0;
    return Math.max(offset, 0);
  }

  private async getPaymentsPage(limit = 20, offset = 0) {
    const take = this.clampLimit(limit);
    const skip = this.clampOffset(offset);
    const [items, total] = await this.prisma.$transaction([
      this.prisma.payment.findMany({
        take,
        skip,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, email: true } },
          apiKey: { select: { id: true, key: true, plan: true } },
        },
      }),
      this.prisma.payment.count(),
    ]);

    return {
      items: items.map((payment: any) => {
        const plan = (payment.plan ?? 'free') as Plan;
        const meta = PLAN_METADATA[plan] ?? { title: plan };
        const previousPlan = (payment.metadata as any)?.previousPlan ?? null;
        return {
          id: payment.id,
          plan,
          planTitle: meta.title,
          amount: payment.amount,
          currency: payment.currency,
          createdAt: payment.createdAt,
          sessionId: payment.sessionId,
          user: payment.user,
          apiKey: {
            id: payment.apiKey.id,
            keyTail: payment.apiKey.key ? payment.apiKey.key.slice(-6) : null,
            previousPlan,
          },
        };
      }),
      total,
      limit: take,
      offset: skip,
    };
  }

  private renderLoginPage(req: any, res: any, params?: { error?: string; status?: number }) {
    if (!req.session) {
      return res.status(500).send('Сессия недоступна. Обновите страницу и попробуйте ещё раз.');
    }

    if (!req.session.csrfToken) {
      req.session.csrfToken = randomBytes(32).toString('hex');
    }

    const errorBlock = params?.error
      ? `<p style="margin-top:16px;padding:12px;border-radius:8px;background:#fff5f5;color:#a40000;">${escapeHtml(params.error)}</p>`
      : '';
    const status = params?.status ?? 200;
    res.setHeader('Cache-Control', 'no-store');
    res.status(status).send(`<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><title>Вход в админку</title></head>
<body style="font-family: system-ui, -apple-system, Segoe UI, Roboto, Ubuntu, Cantarell, Noto Sans, Helvetica, Arial;background:#f7f7f8;">
  <div style="max-width:420px;margin:80px auto;border:1px solid #ddd;border-radius:12px;padding:24px;background:#fff;box-shadow:0 10px 40px rgba(15,23,42,0.08);">
    <h2 style="margin:0 0 12px 0;font-size:26px;font-weight:600;">OneTapInbox — админка</h2>
    <p style="margin:0 0 24px 0;color:#4b5563;">Введите корпоративный email и пароль администратора.</p>
    ${errorBlock}
    <form method="POST" action="/admin/login" style="display:flex;flex-direction:column;gap:12px;margin-top:24px;">
      <input name="email" type="email" placeholder="Email" required autocomplete="username" style="padding:12px;border:1px solid #cbd5f5;border-radius:8px;font-size:15px;" />
      <input name="password" type="password" placeholder="Пароль" required autocomplete="current-password" style="padding:12px;border:1px solid #cbd5f5;border-radius:8px;font-size:15px;" />
      <input type="hidden" name="csrfToken" value="${escapeHtml(req.session.csrfToken)}" />
      <button type="submit" style="padding:12px;border:0;background:#111827;color:#fff;border-radius:8px;cursor:pointer;font-size:15px;font-weight:600;">Войти</button>
    </form>
    <p style="margin-top:18px;font-size:12px;color:#9ca3af;">Доступ разрешён только сотрудникам с правами администратора.</p>
  </div>
</body></html>`);
  }

  async onModuleInit() {
    const app = this.adapterHost.httpAdapter.getInstance();
    app.set('trust proxy', 1);

    // --- Диагностика ДО всего /admin ---
    app.use('/admin', (req: any, res: any, next: any) => {
      this.log('>> IN', req.method, req.url, '| cookies:', req.headers.cookie || '<none>', '| ct:', req.headers['content-type']);
      if (req.method === 'POST') this.log('   POST content-length=', req.headers['content-length']);

      // Хуки завершения (чтобы видеть, где залипает)
      const _end = res.end;
      const _writeHead = res.writeHead;
      const _redirect = res.redirect?.bind(res);

      res.writeHead = function (...args: any[]) {
        try { console.log('[AdminUI] << writeHead', args[0], 'headersSent?', res.headersSent); } catch {}
        // @ts-ignore
        return _writeHead.apply(this, args);
      };
      res.end = function (...args: any[]) {
        try { console.log('[AdminUI] << END status', res.statusCode, 'set-cookie', res.getHeader('set-cookie')); } catch {}
        // @ts-ignore
        return _end.apply(this, args);
      };
      if (_redirect) {
        // @ts-ignore
        res.redirect = function (...args: any[]) {
          try { console.log('[AdminUI] << REDIRECT', args[0], 'status', res.statusCode); } catch {}
          // @ts-ignore
          return _redirect(...args);
        };
      }

      // Сторожок на 10с — чтобы не висеть вечно
      const timer = setTimeout(() => {
        if (!res.headersSent) {
          console.log('[AdminUI] !! STILL PENDING after 10s', req.method, req.originalUrl || req.url);
        }
      }, 10000);
      res.on('finish', () => clearTimeout(timer));
      res.on('close', () => clearTimeout(timer));

      next();
    });

    // Диагностика эндпоинтов (тело нужно — навесим парсер только тут)
    app.use('/admin/_diag', express.urlencoded({ extended: true }), express.json());
    app.post('/admin/_diag/ping', (req: any, res: any) => {
      this.log('PING HIT body=', req.body);
      res.status(200).json({ ok: true, ts: Date.now() });
    });
    app.get('/admin/_diag/echo', (req: any, res: any) => {
      res.status(200).json({ ok: true, url: req.url, q: req.query });
    });

    // --- Импорты ESM ---
    const adminJsModule: any = await import('adminjs');
    const AdminJS: any = adminJsModule.default;
    const prismaAdapterMod: any = await import('@adminjs/prisma');
    const AdminJSExpress: any = await import('@adminjs/express');
    const sessionMod: any = await import('express-session');

    const ComponentLoader = adminJsModule.ComponentLoader ?? AdminJS?.ComponentLoader;
    if (!ComponentLoader) {
      throw new Error('AdminJS ComponentLoader is not available');
    }
    const componentLoader = new ComponentLoader();
    const dashboardComponent = componentLoader.add(
      'DashboardOverview',
      path.join(__dirname, '../../src/admin-ui/frontend/dashboard.jsx'),
    );
    const paymentsComponent = componentLoader.add(
      'PaymentsPage',
      path.join(__dirname, '../../src/admin-ui/frontend/payments.jsx'),
    );

    // --- Регистрация адаптера Prisma ---
    const Adapter = prismaAdapterMod?.default ?? prismaAdapterMod;
    const Database =
      Adapter?.Database ??
      prismaAdapterMod?.Database ??
      prismaAdapterMod?.default?.Database;
    const Resource =
      Adapter?.Resource ??
      prismaAdapterMod?.Resource ??
      prismaAdapterMod?.default?.Resource;

    this.log('Adapter resolved keys:', Object.keys(Adapter || {}));
    this.log('Adapter presence:', {
      hasDatabase: !!Database,
      hasResource: !!Resource,
      hasDb_isAdapterFor: !!Database?.isAdapterFor,
      hasRes_isAdapterFor: !!Resource?.isAdapterFor,
    });
    if (!Database || !Resource) {
      throw new Error('Adapter load failed: Database/Resource missing from @adminjs/prisma');
    }
    AdminJS.registerAdapter({ Database, Resource });
    this.log('Adapter registered.');

    // --- Обзор Prisma ---
    const prismaAny = this.prisma as any;
    const availableKeys = Object.keys(prismaAny)
      .filter((k) => !k.startsWith('_') && !k.startsWith('$'))
      .sort();
    this.log('Prisma available keys:', availableKeys);

    // --- dmmf (если доступен) ---
    let dmmf: any = undefined;
    try {
      const { Prisma } = await import('@prisma/client');
      if ((Prisma as any)?.dmmf) {
        dmmf = (Prisma as any).dmmf;
        this.log('dmmf found on Prisma.dmmf');
      } else {
        try {
          // eslint-disable-next-line @typescript-eslint/ban-ts-comment
          // @ts-ignore
          const runtimeLib: any = await import('@prisma/client/runtime/library');
          if (runtimeLib?.dmmf) {
            dmmf = runtimeLib.dmmf;
            this.log('dmmf found at @prisma/client/runtime/library');
          } else {
            this.log('no dmmf at runtime/library');
          }
        } catch (e: any) {
          this.log('runtime/library import failed:', e?.message);
        }
      }
    } catch (e: any) {
      this.log('Prisma import failed:', e?.message);
    }

    // --- Сборка AdminJS (без встроенной аутентификации) ---
    const admin = new AdminJS({
      rootPath: '/admin',
      componentLoader,
      branding: { companyName: 'OneTapInbox — админка', withMadeWithLove: false },
      locale: {
        language: 'ru',
        translations: {
          labels: {
            navigation: 'Навигация',
            ApiKey: 'API-ключи',
            apiKey: 'API-ключи',
            User: 'Пользователи',
            user: 'Пользователи',
            Payment: 'Платежи',
            payment: 'Платежи',
            dashboard: 'Статистика',
            pages: 'Страницы',
          },
          buttons: {
            save: 'Сохранить',
            addNewItem: 'Добавить',
            filter: 'Фильтр',
            applyChanges: 'Применить',
            resetFilter: 'Сбросить',
            confirmRemovalMany: 'Удалить выбранные',
          },
          messages: {
            loginWelcome: 'Войдите, чтобы управлять OneTapInbox',
            filtersApplied: 'Фильтры применены',
            noRecordsInResource: 'Записи отсутствуют',
          },
        },
      },
      // ✅ только databases — адаптер сам поднимет модели
      databases: [{ client: this.prisma, ...(dmmf ? { dmmf } : {}) }],
      assets: { scripts: ['/admin/frontend/assets/autofill-apikey.js'] },
      dashboard: {
        component: dashboardComponent,
        handler: async () => ({ overview: await this.buildDashboardOverview(DASHBOARD_DAYS) }),
      },
      pages: {
        payments: {
          label: 'Платежи',
          icon: 'Payment',
          component: paymentsComponent,
          handler: async (request: any) => {
            const limit = Number.parseInt((request?.query?.limit as string) ?? '20', 10);
            const offset = Number.parseInt((request?.query?.offset as string) ?? '0', 10);
            return this.getPaymentsPage(limit, offset);
          },
        },
      },
    } as any);
    this.log('AdminJS ready. resources.count =', (admin as any)?.resources?.length);

    // --- CSP только для /admin ---
    const removeGlobalCsp = (_req: any, res: any, next: any) => {
      res.removeHeader('Content-Security-Policy');
      res.removeHeader('content-security-policy');
      next();
    };

    const baseDirectives =
      (helmet.contentSecurityPolicy as any).getDefaultDirectives?.() ?? {
        "default-src": ["'self'"],
        "base-uri": ["'self'"],
        "font-src": ["'self'", "https:", "data:"],
        "form-action": ["'self'"],
        "frame-ancestors": ["'self'"],
        "img-src": ["'self'", "data:"],
        "object-src": ["'none'"],
        "script-src": ["'self'"],
        "script-src-attr": ["'none'"],
        "style-src": ["'self'", "https:"],
        "upgrade-insecure-requests": [],
      };

    const relaxedCsp = helmet.contentSecurityPolicy({
      useDefaults: false,
      directives: {
        ...baseDirectives,
        "script-src": ["'self'", "'unsafe-inline'"],
        "script-src-attr": ["'unsafe-inline'"],
        "style-src": ["'self'", "https:", "'unsafe-inline'"],
        "img-src": ["'self'", "data:"],
      },
    });

    // --- Сессии (ОБЩИЙ middleware, чтобы делить сессию с AdminJS) ---
    const defaultCookieSecret = 'dev_admin_cookie';
    const configuredCookieSecret = process.env.ADMIN_COOKIE_SECRET;
    if (
      process.env.NODE_ENV === 'production' &&
      (!configuredCookieSecret || configuredCookieSecret === defaultCookieSecret)
    ) {
      throw new Error('ADMIN_COOKIE_SECRET must be configured with a secure value in production');
    }
    const cookiePassword = configuredCookieSecret || defaultCookieSecret;
    const sessionOptions = {
      resave: false,
      saveUninitialized: false,
      secret: cookiePassword,
      rolling: true,
      unset: 'destroy' as const,
      cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict' as const,
        maxAge: 1000 * 60 * 60,
      },
      name: 'adminjs',
    };
    const sessionMw = sessionMod.default(sessionOptions);

    // --- Парсер ТОЛЬКО для наших /admin/login /admin/logout (не мешаем AdminJS) ---
    const urlParser = express.urlencoded({ extended: true });

    // --- Наша простая страница логина (без AdminJS login, чтобы не было конфликта парсеров) ---
    app.get('/admin/login', removeGlobalCsp, relaxedCsp, sessionMw, (req: any, res: any) => {
      if (req.session?.adminUser) return res.redirect('/admin');
      return this.renderLoginPage(req, res);
    });

    app.get('/admin/frontend/assets/autofill-apikey.js', (_req: any, res: any) => {
      res.type('application/javascript');
      res.setHeader('Cache-Control', 'no-store');

      const script = `(function(){
    // ---- helpers ----
    function isNewApiKeyRoute(path){
      return /\\/admin\\/resources\\/(ApiKey|apiKey)\\/actions\\/new/.test(path);
    }
    function genKey(){
      var arr = new Uint8Array(20);
      (window.crypto || window.msCrypto).getRandomValues(arr);
      var b64 = btoa(String.fromCharCode.apply(null, Array.from(arr)))
        .replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/g, '');
      return 'k_' + b64.slice(0, 27);
    }
    // Критично для React: ставим через нативный setter
    function setNativeValue(el, value){
      var proto = Object.getPrototypeOf(el);
      var desc = Object.getOwnPropertyDescriptor(proto, 'value');
      var setter = desc && desc.set;
      if (!setter){
        // fallback: прямое присваивание (на всякий случай)
        el.value = value;
      } else {
        setter.call(el, value);
      }
      // события, которые ловит React
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
    function tryFill(input){
      if (!input) return false;
      // не трогаем, если пользователь уже ввёл своё
      if (input.value && !input.dataset.autofilled) return true;

      if (!input.value){
        setNativeValue(input, genKey());
        input.dataset.autofilled = '1';
      }
      input.readOnly = true;

      // если очистили — сгенерим заново
      input.addEventListener('change', function(){
        if (!input.value){
          setNativeValue(input, genKey());
          input.dataset.autofilled = '1';
        }
      });

      return true;
    }

    var observer = null;
    function ensureOnPage(){
      if (!isNewApiKeyRoute(location.pathname)) {
        if (observer) { observer.disconnect(); observer = null; }
        return;
      }

      var input = document.querySelector('input[name="key"]');
      if (tryFill(input)) return;

      if (observer) observer.disconnect();
      var started = Date.now();
      observer = new MutationObserver(function(){
        var el = document.querySelector('input[name="key"]');
        if (tryFill(el)) {
          observer.disconnect(); observer = null;
        } else if (Date.now() - started > 15000) {
          observer.disconnect(); observer = null;
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }

    // SPA навигация
    (function hookSpaNavigation(){
      var origPush = history.pushState;
      var origReplace = history.replaceState;
      function onRoute(){ setTimeout(ensureOnPage, 0); }
      history.pushState = function(){ var r = origPush.apply(this, arguments); onRoute(); return r; };
      history.replaceState = function(){ var r = origReplace.apply(this, arguments); onRoute(); return r; };
      window.addEventListener('popstate', onRoute);
      document.addEventListener('DOMContentLoaded', onRoute);
      onRoute();
    })();
  })();`;

      res.send(script);
    });




    // --- Логин: проверяем, кладём user в сессию, редиректим на /admin ---
    app.post('/admin/login', removeGlobalCsp, relaxedCsp, sessionMw, urlParser, async (req: any, res: any) => {
      if (!req.session) {
        return res.status(500).send('Сессия недоступна. Обновите страницу и попробуйте ещё раз.');
      }

      const { email, password, csrfToken } = req.body || {};
      if (!email || !password) {
        return this.renderLoginPage(req, res, { error: 'Укажите email и пароль.', status: 400 });
      }
      if (!csrfToken || csrfToken !== req.session.csrfToken) {
        req.session.csrfToken = randomBytes(32).toString('hex');
        return this.renderLoginPage(req, res, { error: 'Недействительный токен безопасности. Попробуйте снова.', status: 403 });
      }

      try {
        const user = await this.auth.authenticate(email, password, req.ip);
        await new Promise<void>((resolve, reject) =>
          req.session.regenerate((err: any) => {
            if (err) return reject(err);
            req.session.adminUser = user;
            req.session.csrfToken = randomBytes(32).toString('hex');
            req.session.lastLoginAt = Date.now();
            req.session.lastSeenAt = Date.now();
            req.session.ip = req.ip;
            req.session.save((saveErr: any) => (saveErr ? reject(saveErr) : resolve()));
          }),
        );
        return res.redirect('/admin');
      } catch (err) {
        if (err instanceof AdminAuthError && err.code === 'locked') {
          const minutes = err.ttl ? Math.max(Math.ceil(err.ttl / 60), 1) : 15;
          return this.renderLoginPage(req, res, {
            error: `Слишком много попыток входа. Попробуйте через ${minutes} мин.`,
            status: 429,
          });
        }
        return this.renderLoginPage(req, res, { error: 'Неверный email или пароль.', status: 401 });
      }
    });

    // --- Логаут ---
    app.post('/admin/logout', removeGlobalCsp, relaxedCsp, sessionMw, (req: any, res: any) => {
      const finish = () => {
        res.clearCookie(sessionOptions.name);
        res.redirect('/admin/login');
      };
      if (req.session) {
        req.session.destroy(() => finish());
      } else {
        finish();
      }
    });

    // --- Сам AdminJS router (без аутентификации) ---
    const adminRouter = AdminJSExpress.buildRouter(admin);

    // --- Гейт перед AdminJS: пускаем только залогиненных; фронтенд ассеты /frontend не трогаем ---
    const gate = (req: any, res: any, next: any) => {
      if (req.path.startsWith('/frontend')) return next();        // ассеты AdminJS
      if (req.path === '/login') return next();                   // наша страница логина
      if (req.method === 'POST' && req.path === '/logout') return next();
      if (req.session?.adminUser) {
        const lastSeen = Number(req.session.lastSeenAt || 0);
        if (lastSeen && Date.now() - lastSeen > SESSION_IDLE_TIMEOUT_MS) {
          return req.session.destroy(() => res.redirect('/admin/login'));
        }
        req.session.lastSeenAt = Date.now();
        return next();
      }
      return res.redirect('/admin/login');
    };

    // --- Guard-таймаут, чтобы видеть зависания внутри AdminJS ---
    const guard = (req: any, res: any, next: any) => {
      const t = setTimeout(() => {
        if (!res.headersSent) {
          console.log('[AdminUI] !! GUARD TIMEOUT 10s at', req.method, req.originalUrl || req.url);
          try {
            res.status(504).json({ error: 'admin router timeout' });
          } catch {}
        }
      }, 10000);
      res.on('finish', () => clearTimeout(t));
      res.on('close', () => clearTimeout(t));
      next();
    };

    // --- Итоговая сборка цепочки для /admin: CSP -> session -> gate -> guard -> AdminJS router ---
    app.use(
      '/admin',
      removeGlobalCsp,
      relaxedCsp,
      sessionMw,
      gate,
      // важно: распарсить JSON ТОЛЬКО для админских action-путей
      express.json({ limit: '1mb' }),
      patchApiKeyBodyMiddleware(), // ⬅️ вот наш серверный фикс
      guard,
      adminRouter,
    );

    // --- Error-handler на случай исключений ---
    app.use('/admin', (err: any, _req: any, res: any, _next: any) => {
      console.error('[AdminUI] ERROR HANDLER', err?.stack || err);
      if (!res.headersSent) {
        res.status(500).json({ error: 'admin error', message: err?.message || String(err) });
      }
    });

    // --- Favicon 204, чтобы не шуметь ---
    app.get('/favicon.ico', (_req: any, res: any) => res.status(204).end());

    this.log('Router mounted at', admin.options.rootPath);
  }
}

@Module({
  imports: [UsersModule],
  providers: [AdminAuth, AdminUiBootstrap],
})
export class AdminUiModule {}
