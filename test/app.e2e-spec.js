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
describe('OneTapInbox E2E', () => {
    let app;
    let server;
    async function registerAndIssueApiKey(tag) {
        const email = (0, helpers_1.uniqueEmail)(tag);
        const prisma = app.get('PRISMA');
        await prisma.apiKey.deleteMany({ where: { user: { email } } }).catch(() => { });
        await prisma.user.deleteMany({ where: { email } }).catch(() => { });
        const reg = await (0, supertest_1.default)(server)
            .post('/auth/register')
            .send({ email, password: 'SuperSecret123' })
            .expect(201);
        const jwt = reg.body.token;
        expect(jwt).toBeDefined();
        const keyRes = await (0, supertest_1.default)(server)
            .post('/apikeys')
            .set('Authorization', `Bearer ${jwt}`)
            .send({ type: 'server' })
            .expect(201);
        return keyRes.body.key;
    }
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
    it('register → issue api key → call /v1/provider', async () => {
        const key = await registerAndIssueApiKey('e2e');
        const prov = await (0, supertest_1.default)(server)
            .get('/v1/provider')
            .query({ email: 'user@gmail.com' })
            .set('x-api-key', key)
            .expect(200);
        expect(prov.body.providerId).toBe('gmail');
    });
    it('GET /v1/provider returns 400 for invalid email', async () => {
        const key = await registerAndIssueApiKey('invalid-email');
        const response = await (0, supertest_1.default)(server)
            .get('/v1/provider')
            .query({ email: 'foo' })
            .set('x-api-key', key)
            .expect(400);
        expect(response.body.message).toBe('invalid_email');
    });
});
