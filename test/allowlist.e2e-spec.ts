import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import request from 'supertest';
import { Logger } from 'nestjs-pino';
import { AppModule } from '../src/app.module';
import { uniqueEmail } from './helpers';

describe('Browser key allowlist E2E', () => {
  let app: INestApplication;
  let server: any;

  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = mod.createNestApplication();
    app.useLogger(app.get(Logger));
    app.use(helmet());
    app.enableCors({ origin: true });
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
    server = app.getHttpServer();
  });

  afterAll(async () => {
    const redis = app.get('REDIS') as { quit: () => Promise<any> };
    try { await redis?.quit?.(); } catch {}
    const prisma = app.get('PRISMA') as any;
    try { await prisma?.$disconnect?.(); } catch {}
    await app.close();
  });

  it('allows allowed Origin, blocks others', async () => {
    const email = uniqueEmail('allow');
    const prisma = app.get('PRISMA') as any;
    await prisma.apiKey.deleteMany({ where: { user: { email } } }).catch(() => {});
    await prisma.user.deleteMany({ where: { email } }).catch(() => {});

    // register -> jwt
    const reg = await request(server)
      .post('/auth/register')
      .send({ email, password: 'SuperSecret123' })
      .expect(201);
    const jwt = reg.body.token;

    // create browser key with allowlist
    const ak = await request(server)
      .post('/apikeys')
      .set('Authorization', `Bearer ${jwt}`)
      .send({ type: 'browser', allowlist: ['http://localhost:5173'] })
      .expect(201);
    const browserKey = ak.body.key;

    // allowed origin → 200
    await request(server)
      .get('/v1/provider')
      .query({ email: 'user@gmail.com' })
      .set('x-api-key', browserKey)
      .set('Origin', 'http://localhost:5173')
      .expect(200);

    // evil origin → 403
    const bad = await request(server)
      .get('/v1/provider')
      .query({ email: 'user@gmail.com' })
      .set('x-api-key', browserKey)
      .set('Origin', 'https://evil.com')
      .expect(403);

    expect(bad.body?.message).toBe('origin_not_allowed');
  });
});
