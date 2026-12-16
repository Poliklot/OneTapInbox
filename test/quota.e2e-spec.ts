import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import { AppModule } from '../src/app.module';
import { uniqueEmail } from './helpers';

function monthKey(d = new Date()) {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

describe('Quota E2E (free plan)', () => {
  let app: INestApplication;
  let server: any;
  let redis: any;

  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = mod.createNestApplication();
    app.useLogger(app.get(Logger));
    app.use(helmet());
    app.enableCors({ origin: true });
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
    server = app.getHttpServer();
    redis = app.get('REDIS');
  });

  afterAll(async () => {
    const redisC = app.get('REDIS') as { quit: () => Promise<any> };
    try { await redisC?.quit?.(); } catch {}
    const prisma = app.get('PRISMA') as any;
    try { await prisma?.$disconnect?.(); } catch {}
    await app.close();
  });

  it('1000 OK, 1001-й -> 402 quota_exceeded', async () => {
    const email = uniqueEmail('quota');
    const prisma = app.get('PRISMA') as any;
    await prisma.apiKey.deleteMany({ where: { user: { email } } }).catch(() => {});
    await prisma.user.deleteMany({ where: { email } }).catch(() => {});

    // 1) Регистрация -> JWT
    const reg = await request(server)
      .post('/auth/register')
      .send({ email, password: 'SuperSecret123' })
      .expect(201);
    const jwt = reg.body.token;

    // 2) Выпуск server-ключа
    const ak = await request(server)
      .post('/apikeys')
      .set('Authorization', `Bearer ${jwt}`)
      .send({ type: 'server' })
      .expect(201);

    const apiKey = ak.body.key as string;
    const apiKeyId = ak.body.id as string;

    // 3) Префилл usage=999 (ускоряем)
    const rkey = `usage:${apiKeyId}:${monthKey()}`;
    await redis.set(rkey, '999');

    // 4) 1000-й -> 200
    await request(server)
      .get('/v1/provider')
      .query({ email: 'user@gmail.com' })
      .set('x-api-key', apiKey)
      .expect(200);

    // 5) 1001-й -> 402 quota_exceeded
    const r = await request(server)
      .get('/v1/provider')
      .query({ email: 'user@gmail.com' })
      .set('x-api-key', apiKey)
      .expect(402);

    expect(r.body?.error).toBe('quota_exceeded');
    expect(r.body?.limit).toBe(1000);
  });
});
