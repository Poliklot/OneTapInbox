"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = default_1;
const dotenv_1 = require("dotenv");
const node_child_process_1 = require("node:child_process");
const node_fs_1 = __importDefault(require("node:fs"));
async function default_1() {
    // грузим .env (PORT, DATABASE_URL, REDIS_URL, JWT_SECRET)
    if (node_fs_1.default.existsSync('.env'))
        (0, dotenv_1.config)({ path: '.env' });
    process.env.NODE_ENV = process.env.NODE_ENV || 'test';
    // проверка, что локальные сервисы доступны
    if (!process.env.DATABASE_URL || !process.env.REDIS_URL) {
        throw new Error('DATABASE_URL/REDIS_URL не заданы. Запусти: docker compose up -d db redis');
    }
    // синхронизируем схему Prisma с ТЕСТОВОЙ базой
    (0, node_child_process_1.execSync)('npx prisma db push', { stdio: 'inherit' });
    (0, node_child_process_1.execSync)('npx prisma generate', { stdio: 'inherit' });
}
