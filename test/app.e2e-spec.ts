import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import { AppModule } from '../src/app.module';
import { uniqueEmail } from './helpers';

describe('OneTapInbox E2E', () => {
  let app: INestApplication;
  let server: any;

  async function registerAndIssueApiKey(tag: string) {
    const email = uniqueEmail(tag);
    const prisma = app.get('PRISMA') as any;
    await prisma.apiKey.deleteMany({ where: { user: { email } } }).catch(() => {});
    await prisma.user.deleteMany({ where: { email } }).catch(() => {});

    const reg = await request(server)
      .post('/auth/register')
      .send({ email, password: 'SuperSecret123' })
      .expect(201);

    const jwt = reg.body.token as string;
    expect(jwt).toBeDefined();

    const keyRes = await request(server)
      .post('/apikeys')
      .set('Authorization', `Bearer ${jwt}`)
      .send({ type: 'server' })
      .expect(201);

    return keyRes.body.key as string;
  }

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

  it('register → issue api key → call /v1/provider', async () => {
    const key = await registerAndIssueApiKey('e2e');

    const prov = await request(server)
      .get('/v1/provider')
      .query({ email: 'user@gmail.com' })
      .set('x-api-key', key)
      .expect(200);

    expect(prov.body.providerId).toBe('gmail');
  });

  it('GET /v1/provider returns 400 for invalid email', async () => {
    const key = await registerAndIssueApiKey('invalid-email');

    const response = await request(server)
      .get('/v1/provider')
      .query({ email: 'foo' })
      .set('x-api-key', key)
      .expect(400);

    expect(response.body.message).toBe('invalid_email');
  });
});
