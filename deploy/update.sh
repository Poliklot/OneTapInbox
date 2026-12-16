#!/usr/bin/env bash
set -euo pipefail
echo "[update] pulling latest images (if any buildable deps changed this is no-op)"
docker compose pull || true
echo "[update] rebuild local images"
docker compose build
echo "[update] up -d"
docker compose up -d
echo "[update] prune dangling"
docker system prune -f || true
echo "[update] done"
