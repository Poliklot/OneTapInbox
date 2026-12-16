
import { config as loadEnv } from 'dotenv';
import { execSync } from 'node:child_process';
import fs from 'node:fs';

export default async function () {
  // грузим .env (PORT, DATABASE_URL, REDIS_URL, JWT_SECRET)
  if (fs.existsSync('.env')) loadEnv({ path: '.env' });
  process.env.NODE_ENV = process.env.NODE_ENV || 'test';

  // проверка, что локальные сервисы доступны
  if (!process.env.DATABASE_URL || !process.env.REDIS_URL) {
    throw new Error('DATABASE_URL/REDIS_URL не заданы. Запусти: docker compose up -d db redis');
  }

  // синхронизируем схему Prisma с ТЕСТОВОЙ базой
  execSync('npx prisma db push', { stdio: 'inherit' });
  execSync('npx prisma generate', { stdio: 'inherit' });
}
