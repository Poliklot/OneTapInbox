import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import request from 'supertest';
import { Logger } from 'nestjs-pino';
import { AppModule } from '../src/app.module';
import { uniqueEmail } from './helpers';

describe('Billing stub flow E2E', () => {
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

  it('creates stub session, confirms payment and updates plan', async () => {
    const email = uniqueEmail('billing');
    const prisma = app.get('PRISMA') as any;
    await prisma.apiKey.deleteMany({ where: { user: { email } } }).catch(() => {});
    await prisma.user.deleteMany({ where: { email } }).catch(() => {});

    const reg = await request(server)
      .post('/auth/register')
      .send({ email, password: 'SuperSecret123' })
      .expect(201);

    const jwt = reg.body.token as string;

    const plans = await request(server).get('/billing/plans').expect(200);
    expect(Array.isArray(plans.body)).toBe(true);
    expect(plans.body.length).toBeGreaterThan(0);

    const createdKey = await request(server)
      .post('/apikeys')
      .set('Authorization', `Bearer ${jwt}`)
      .send({ type: 'server' })
      .expect(201);

    const keyId = createdKey.body.id as string;

    const session = await request(server)
      .post('/billing/sessions')
      .set('Authorization', `Bearer ${jwt}`)
      .send({ apiKeyId: keyId, plan: 'starter' })
      .expect(201);

    expect(session.body?.sessionId).toBeDefined();
    expect(session.body?.url).toContain('/billing/stub');

    const sessionId = session.body.sessionId as string;

    const details = await request(server)
      .get(`/billing/sessions/${sessionId}`)
      .set('Authorization', `Bearer ${jwt}`)
      .expect(200);

    expect(details.body?.planDetails?.id).toBe('starter');

    await request(server)
      .post(`/billing/sessions/${sessionId}/confirm`)
      .set('Authorization', `Bearer ${jwt}`)
      .expect(201);

    const stored = await prisma.apiKey.findUnique({ where: { id: keyId } });
    expect(stored?.plan).toBe('starter');

    await request(server)
      .post(`/billing/sessions/${sessionId}/confirm`)
      .set('Authorization', `Bearer ${jwt}`)
      .expect(404);

    const usage = await request(server)
      .get(`/apikeys/${keyId}/usage`)
      .set('Authorization', `Bearer ${jwt}`)
      .expect(200);

    expect(usage.body?.plan).toBe('starter');
    expect(usage.body?.month?.limit).toBeGreaterThan(0);
  });
});
