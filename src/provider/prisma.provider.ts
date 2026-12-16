import { PrismaClient, Prisma } from '@prisma/client';
import { randomBytes } from 'crypto';

export const PRISMA = 'PRISMA';

/** Генерация ключа формата k_<base64url> (~30 символов) */
function generateApiKey(): string {
  let base = randomBytes(20)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
  base = base.slice(0, 27);
  return `k_${base}`;
}

export const prismaProvider = {
  provide: PRISMA,
  useFactory: async () => {
    const prisma = new PrismaClient();

    // === ВАРИАНТ А: Prisma 5/6 с defineExtension (приоритетный путь) ===
    if (typeof (Prisma as any)?.defineExtension === 'function' && typeof (prisma as any)?.$extends === 'function') {
      const extension = (Prisma as any).defineExtension({
        name: 'autokey',
        query: {
          apiKey: {
            // типизируем аргументы как any, чтобы не упираться в изменения d.ts между версиями
            create({ args, query }: any) {
              if (!args?.data?.key) {
                args.data.key = generateApiKey();
              }
              return query(args);
            },
          },
        },
      });
      const client = (prisma as any).$extends(extension);
      return client as PrismaClient;
    }

    // === ВАРИАНТ B: Prisma 5 с $extends без defineExtension ===
    if (typeof (prisma as any)?.$extends === 'function') {
      const client = (prisma as any).$extends({
        query: {
          apiKey: {
            async create({ args, query }: any) {
              if (!args?.data?.key) {
                args.data.key = generateApiKey();
              }
              return query(args);
            },
          },
        },
      });
      return client as PrismaClient;
    }

    // === ВАРИАНТ C: очень старые клиенты с $use ===
    if (typeof (prisma as any)?.$use === 'function') {
      (prisma as any).$use(async (params: any, next: any) => {
        if (params.model === 'ApiKey' && params.action === 'create') {
          if (!params.args?.data?.key) {
            params.args.data.key = generateApiKey();
          }
        }
        return next(params);
      });
    }

    // Фолбэк: без автогенерации (на всякий случай)
    return prisma;
  },
};
