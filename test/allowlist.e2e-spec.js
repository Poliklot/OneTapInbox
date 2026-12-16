"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const testing_1 = require("@nestjs/testing");
const common_1 = require("@nestjs/common");
const helmet_1 = __importDefault(require("helmet"));
const supertest_1 = __importDefault(require("supertest"));
const nestjs_pino_1 = require("nestjs-pino");
const app_module_1 = require("../src/app.module");
const helpers_1 = require("./helpers");
describe('Browser key allowlist E2E', () => {
    let app;
    let server;
    beforeAll(async () => {
        const mod = await testing_1.Test.createTestingModule({ imports: [app_module_1.AppModule] }).compile();
        app = mod.createNestApplication();
        app.useLogger(app.get(nestjs_pino_1.Logger));
        app.use((0, helmet_1.default)());
        app.enableCors({ origin: true });
        app.useGlobalPipes(new common_1.ValidationPipe({ whitelist: true, transform: true }));
        await app.init();
        server = app.getHttpServer();
    });
    afterAll(async () => {
        const redis = app.get('REDIS');
        try {
            await redis?.quit?.();
        }
        catch { }
        const prisma = app.get('PRISMA');
        try {
            await prisma?.$disconnect?.();
        }
        catch { }
        await app.close();
    });
    it('allows allowed Origin, blocks others', async () => {
        const email = (0, helpers_1.uniqueEmail)('allow');
        const prisma = app.get('PRISMA');
        await prisma.apiKey.deleteMany({ where: { user: { email } } }).catch(() => { });
        await prisma.user.deleteMany({ where: { email } }).catch(() => { });
        // register -> jwt
        const reg = await (0, supertest_1.default)(server)
            .post('/auth/register')
            .send({ email, password: 'SuperSecret123' })
            .expect(201);
        const jwt = reg.body.token;
        // create browser key with allowlist
        const ak = await (0, supertest_1.default)(server)
            .post('/apikeys')
            .set('Authorization', `Bearer ${jwt}`)
            .send({ type: 'browser', allowlist: ['http://localhost:5173'] })
            .expect(201);
        const browserKey = ak.body.key;
        // allowed origin → 200
        await (0, supertest_1.default)(server)
            .get('/v1/provider')
            .query({ email: 'user@gmail.com' })
            .set('x-api-key', browserKey)
            .set('Origin', 'http://localhost:5173')
            .expect(200);
        // evil origin → 403
        const bad = await (0, supertest_1.default)(server)
            .get('/v1/provider')
            .query({ email: 'user@gmail.com' })
            .set('x-api-key', browserKey)
            .set('Origin', 'https://evil.com')
            .expect(403);
        expect(bad.body?.message).toBe('origin_not_allowed');
    });
});
