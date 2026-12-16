#!/usr/bin/env bash
set -euo pipefail
TS=$(date +%Y%m%d-%H%M%S)
mkdir -p backups

echo "[backup] dumping postgres..."
docker compose exec -T db sh -lc 'PGPASSWORD="$POSTGRES_PASSWORD" pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB"' > "backups/pg-${TS}.sql"

echo "[backup] copying .env"
cp .env "backups/env-${TS}.bak"

echo "[backup] done: backups/pg-${TS}.sql + env-${TS}.bak"
