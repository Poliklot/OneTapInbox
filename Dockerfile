# ---- builder ----
FROM node:20-alpine AS builder
WORKDIR /app

# Устанавливаем зависимости (с dev), чтобы собрать dist
COPY package*.json ./
RUN npm ci

# prisma client для этапа сборки (типизацией пользуется tsc)
COPY prisma ./prisma
RUN npx prisma generate

# исходники и TypeScript конфиг
COPY tsconfig*.json ./
COPY src ./src

# сборка TS -> dist
RUN npm run build

# ---- runner ----
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000

# prod-зависимости
COPY package*.json ./
RUN npm ci --omit=dev

# prisma schema понадобится на рантайме для generate/db push
COPY prisma ./prisma

# собранный dist
COPY --from=builder /app/dist ./dist

# frontend компоненты AdminJS (используются при бандлинге на рантайме)
COPY --from=builder /app/src/admin-ui/frontend ./src/admin-ui/frontend

# статика пользовательского кабинета
COPY web ./web

# entrypoint
COPY docker/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

EXPOSE 3000
ENTRYPOINT ["/entrypoint.sh"]
