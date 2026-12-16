"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const testing_1 = require("@nestjs/testing");
const common_1 = require("@nestjs/common");
const supertest_1 = __importDefault(require("supertest"));
const helmet_1 = __importDefault(require("helmet"));
const nestjs_pino_1 = require("nestjs-pino");
const app_module_1 = require("../src/app.module");
const helpers_1 = require("./helpers");
function monthKey(d = new Date()) {
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}
describe('Quota E2E (free plan)', () => {
    let app;
    let server;
    let redis;
    beforeAll(async () => {
        const mod = await testing_1.Test.createTestingModule({ imports: [app_module_1.AppModule] }).compile();
        app = mod.createNestApplication();
        app.useLogger(app.get(nestjs_pino_1.Logger));
        app.use((0, helmet_1.default)());
        app.enableCors({ origin: true });
        app.useGlobalPipes(new common_1.ValidationPipe({ whitelist: true, transform: true }));
        await app.init();
        server = app.getHttpServer();
        redis = app.get('REDIS');
    });
    afterAll(async () => {
        const redisC = app.get('REDIS');
        try {
            await redisC?.quit?.();
        }
        catch { }
        const prisma = app.get('PRISMA');
        try {
            await prisma?.$disconnect?.();
        }
        catch { }
        await app.close();
    });
    it('1000 OK, 1001-й -> 402 quota_exceeded', async () => {
        const email = (0, helpers_1.uniqueEmail)('quota');
        const prisma = app.get('PRISMA');
        await prisma.apiKey.deleteMany({ where: { user: { email } } }).catch(() => { });
        await prisma.user.deleteMany({ where: { email } }).catch(() => { });
        // 1) Регистрация -> JWT
        const reg = await (0, supertest_1.default)(server)
            .post('/auth/register')
            .send({ email, password: 'SuperSecret123' })
            .expect(201);
        const jwt = reg.body.token;
        // 2) Выпуск server-ключа
        const ak = await (0, supertest_1.default)(server)
            .post('/apikeys')
            .set('Authorization', `Bearer ${jwt}`)
            .send({ type: 'server' })
            .expect(201);
        const apiKey = ak.body.key;
        const apiKeyId = ak.body.id;
        // 3) Префилл usage=999 (ускоряем)
        const rkey = `usage:${apiKeyId}:${monthKey()}`;
        await redis.set(rkey, '999');
        // 4) 1000-й -> 200
        await (0, supertest_1.default)(server)
            .get('/v1/provider')
            .query({ email: 'user@gmail.com' })
            .set('x-api-key', apiKey)
            .expect(200);
        // 5) 1001-й -> 402 quota_exceeded
        const r = await (0, supertest_1.default)(server)
            .get('/v1/provider')
            .query({ email: 'user@gmail.com' })
            .set('x-api-key', apiKey)
            .expect(402);
        expect(r.body?.error).toBe('quota_exceeded');
        expect(r.body?.limit).toBe(1000);
    });
});
