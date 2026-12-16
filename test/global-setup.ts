import { GenericContainer, StartedTestContainer, Wait } from 'testcontainers';
import { execSync } from 'node:child_process';

let pg: StartedTestContainer;
let redis: StartedTestContainer;

module.exports = async () => {
  // PostgreSQL
  pg = await new GenericContainer('postgres:16')
    .withEnvironment({
      POSTGRES_USER: 'postgres',
      POSTGRES_PASSWORD: 'postgres',
      POSTGRES_DB: 'OneTapInbox_test',
    })
    .withExposedPorts(5432)
    .withWaitStrategy(Wait.forLogMessage('database system is ready to accept connections'))
    .start();

  // Redis
  redis = await new GenericContainer('redis:7')
    .withExposedPorts(6379)
    .withWaitStrategy(Wait.forLogMessage('Ready to accept connections'))
    .start();

  const pgPort = pg.getMappedPort(5432);
  const redisPort = redis.getMappedPort(6379);

  process.env.DATABASE_URL = `postgresql://postgres:postgres@127.0.0.1:${pgPort}/OneTapInbox_test?schema=public`;
  process.env.REDIS_URL = `redis://127.0.0.1:${redisPort}`;
  process.env.JWT_SECRET = 'test_secret';
  process.env.NODE_ENV = 'test';
  process.env.PORT = '0';

  // Синхронизируем схему Prisma с тестовой БД
  execSync('npx prisma db push', { stdio: 'inherit' });
  execSync('npx prisma generate', { stdio: 'inherit' });

  (global as any).__TESTCONTAINERS__ = { pg, redis };
};
