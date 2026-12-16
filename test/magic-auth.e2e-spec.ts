import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import request from 'supertest';
import { Logger } from 'nestjs-pino';
import { AppModule } from '../src/app.module';
import { uniqueEmail } from './helpers';

describe('Magic link auth E2E', () => {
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

  it('issues magic link and returns profile', async () => {
    const email = uniqueEmail('magic');
    const prisma = app.get('PRISMA') as any;
    await prisma.apiKey.deleteMany({ where: { user: { email } } }).catch(() => {});
    await prisma.user.deleteMany({ where: { email } }).catch(() => {});

    const reqRes = await request(server)
      .post('/auth/magic/request')
      .send({ email })
      .expect(201);

    expect(reqRes.body?.ok).toBeTruthy();
    expect(reqRes.body?.debug?.token).toBeDefined();

    const token = reqRes.body.debug.token as string;
    const verify = await request(server)
      .post('/auth/magic/verify')
      .send({ token })
      .expect(201);

    const jwt = verify.body?.token;
    expect(jwt).toBeDefined();

    const me = await request(server)
      .get('/me')
      .set('Authorization', `Bearer ${jwt}`)
      .expect(200);

    expect(me.body?.email).toBe(email.toLowerCase());
  });
});
