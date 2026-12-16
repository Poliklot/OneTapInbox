import { Plan } from '@prisma/client';

export const PLAN_ORDER: Plan[] = ['free', 'starter', 'growth', 'scale'];

export const PLAN_METADATA: Record<Plan, { title: string; price: number; currency: string; description: string; features: string[] }> = {
  free: {
    title: 'Free',
    price: 0,
    currency: 'RUB',
    description: 'Для тестов и небольших интеграций',
    features: ['1 000 запросов в месяц', '1 серверный ключ'],
  },
  starter: {
    title: 'Starter',
    price: 2900,
    currency: 'RUB',
    description: 'Для небольших команд и проектов',
    features: ['50 000 запросов в месяц', '2 ключа любого типа', 'Поддержка по email'],
  },
  growth: {
    title: 'Growth',
    price: 11900,
    currency: 'RUB',
    description: 'Для растущих продуктов с регулярным потоком пользователей',
    features: ['500 000 запросов в месяц', '5 ключей', 'Приоритетная поддержка'],
  },
  scale: {
    title: 'Scale',
    price: 39900,
    currency: 'RUB',
    description: 'Максимальные лимиты и выделенный менеджер',
    features: ['5 000 000 запросов в месяц', 'Неограниченное количество ключей', 'SLA 99.9%'],
  },
};

export function getPlanMetadata(plan: Plan) {
  return PLAN_METADATA[plan];
}
