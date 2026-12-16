#!/usr/bin/env bash
set -euo pipefail

echo "[status] docker ps"
docker ps

echo "[status] api health (via caddy)"
curl -i -sS http://localhost:80/api/healthz || true
echo

echo "[status] caddy → api (container DNS)"
docker compose exec -T caddy sh -lc "wget -qO- http://api:3000/healthz" || true
echo
