#!/usr/bin/env sh
set -eu

echo "[entrypoint] Node $(node -v)"

echo "[entrypoint] prisma generate..."
npx prisma generate

echo "[entrypoint] prisma db push..."
npx prisma db push

if [ -n "${ADMIN_SEED_PASSWORD:-}" ]; then
  echo "[entrypoint] seed admin (optional)..."
  node dist/scripts/seed-admin.js
else
  echo "[entrypoint] skip admin seed (ADMIN_SEED_PASSWORD not set)"
fi

echo "[entrypoint] start app..."
node dist/main.js
