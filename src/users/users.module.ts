// src/users/users.module.ts
import { Module } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import Redis from 'ioredis';

@Module({
  providers: [
    { provide: 'PRISMA', useValue: new PrismaClient() },
    { provide: 'REDIS', useFactory: () => new Redis(process.env.REDIS_URL!) },
  ],
  exports: ['PRISMA', 'REDIS'],
})
export class UsersModule {}
