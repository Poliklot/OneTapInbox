"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const testcontainers_1 = require("testcontainers");
const node_child_process_1 = require("node:child_process");
let pg;
let redis;
module.exports = async () => {
    // PostgreSQL
    pg = await new testcontainers_1.GenericContainer('postgres:16')
        .withEnvironment({
        POSTGRES_USER: 'postgres',
        POSTGRES_PASSWORD: 'postgres',
        POSTGRES_DB: 'OneTapInbox_test',
    })
        .withExposedPorts(5432)
        .withWaitStrategy(testcontainers_1.Wait.forLogMessage('database system is ready to accept connections'))
        .start();
    // Redis
    redis = await new testcontainers_1.GenericContainer('redis:7')
        .withExposedPorts(6379)
        .withWaitStrategy(testcontainers_1.Wait.forLogMessage('Ready to accept connections'))
        .start();
    const pgPort = pg.getMappedPort(5432);
    const redisPort = redis.getMappedPort(6379);
    process.env.DATABASE_URL = `postgresql://postgres:postgres@127.0.0.1:${pgPort}/OneTapInbox_test?schema=public`;
    process.env.REDIS_URL = `redis://127.0.0.1:${redisPort}`;
    process.env.JWT_SECRET = 'test_secret';
    process.env.NODE_ENV = 'test';
    process.env.PORT = '0';
    // Синхронизируем схему Prisma с тестовой БД
    (0, node_child_process_1.execSync)('npx prisma db push', { stdio: 'inherit' });
    (0, node_child_process_1.execSync)('npx prisma generate', { stdio: 'inherit' });
    global.__TESTCONTAINERS__ = { pg, redis };
};
