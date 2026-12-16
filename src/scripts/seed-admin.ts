import 'reflect-metadata';
import { Plan, PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

async function main() {
  const defaults: { plan: Plan; monthlyLimit: number }[] = [
    { plan: Plan.free, monthlyLimit: 1000 },
    { plan: Plan.starter, monthlyLimit: 50000 },
    { plan: Plan.growth, monthlyLimit: 500000 },
    { plan: Plan.scale, monthlyLimit: 5000000 },
  ];

  await Promise.all(
    defaults.map(({ plan, monthlyLimit }) =>
      prisma.planConfig.upsert({
        where: { plan },
        update: { monthlyLimit },
        create: { plan, monthlyLimit },
      }),
    ),
  );
  console.log('[seed-admin] ensured plan limits');

  const defaultEmail = 'admin@onetapinbox.example';
  const defaultPassword = 'changeme';
  const isProd = process.env.NODE_ENV === 'production';

  const configuredEmail = process.env.ADMIN_SEED_EMAIL;
  const configuredPassword = process.env.ADMIN_SEED_PASSWORD;

  if (isProd) {
    if (!configuredEmail) {
      throw new Error('ADMIN_SEED_EMAIL must be set explicitly in production');
    }
    if (!configuredPassword) {
      throw new Error('ADMIN_SEED_PASSWORD must be set explicitly in production');
    }
    if (configuredPassword === defaultPassword) {
      throw new Error('ADMIN_SEED_PASSWORD must not use the insecure default value in production');
    }
  }

  const email = configuredEmail || defaultEmail;
  const password = configuredPassword || defaultPassword;

  let user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    const passwordHash = await argon2.hash(password);
    user = await prisma.user.create({
      data: { email, passwordHash, isAdmin: true },
    });
    console.log(`[seed-admin] created admin: ${email}`);
  } else if (!user.isAdmin) {
    await prisma.user.update({
      where: { id: user.id },
      data: { isAdmin: true },
    });
    console.log(`[seed-admin] promoted to admin: ${email}`);
  } else {
    console.log(`[seed-admin] ensured admin: ${email}`);
  }
}

main()
  .catch((e) => {
    console.error('[seed-admin] error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
