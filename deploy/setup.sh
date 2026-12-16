#!/usr/bin/env bash
set -euo pipefail

# ==== Параметры ====
DOMAIN_ROOT="${DOMAIN_ROOT:-onetapinbox.example}"
DOMAIN_API="${DOMAIN_API:-api.onetapinbox.example}"
DOMAIN_ADMIN="${DOMAIN_ADMIN:-admin.onetapinbox.example}"
DOMAIN_USER="${DOMAIN_USER:-user.${DOMAIN_ROOT}}"
LETSENCRYPT_EMAIL="${LETSENCRYPT_EMAIL:-admin@${DOMAIN_ROOT}}"

ADMIN_SEED_EMAIL="${ADMIN_SEED_EMAIL:-admin@${DOMAIN_ROOT}}"
ADMIN_SEED_PASSWORD="${ADMIN_SEED_PASSWORD:-}"

# ==== Помощники ====
need() { command -v "$1" >/dev/null 2>&1 || { echo "need $1"; exit 1; }; }

gen_secret() {
  openssl rand -hex 32
}

ensure_docker() {
  if ! command -v docker >/dev/null 2>&1; then
    echo "[setup] installing docker..."
    apt-get update -y
    apt-get install -y ca-certificates curl gnupg
    install -m 0755 -d /etc/apt/keyrings
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg | gpg --dearmor -o /etc/apt/keyrings/docker.gpg
    chmod a+r /etc/apt/keyrings/docker.gpg
    echo \
      "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
      $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \
      tee /etc/apt/sources.list.d/docker.list > /dev/null
    apt-get update -y
    apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
    systemctl enable --now docker
  fi
}

render_caddyfile() {
  echo "[setup] rendering Caddyfile"
  export DOMAIN_ROOT DOMAIN_API DOMAIN_ADMIN DOMAIN_USER LETSENCRYPT_EMAIL
  envsubst < Caddyfile.tmpl > Caddyfile
}

ensure_env() {
  if [ ! -f .env ]; then
    echo "[setup] creating .env"
    JWT_SECRET=$(gen_secret)
    ADMIN_COOKIE_SECRET=$(gen_secret)
    if [ -z "${ADMIN_SEED_PASSWORD}" ]; then
      ADMIN_SEED_PASSWORD=$(gen_secret)
      echo "[setup] generated ADMIN_SEED_PASSWORD=${ADMIN_SEED_PASSWORD}"
      echo "[setup] save this password and change it after the first login"
    fi

    cat > .env <<EOF
# === API / Nest ===
NODE_ENV=production
PORT=3000

JWT_SECRET=${JWT_SECRET}
ADMIN_COOKIE_SECRET=${ADMIN_COOKIE_SECRET}
ADMIN_PUBLIC_URL=https://${DOMAIN_ADMIN}
USER_PORTAL_URL=https://${DOMAIN_USER}

  # Admin default credentials (set both variables before running the seed script in production)
ADMIN_SEED_EMAIL=${ADMIN_SEED_EMAIL}
ADMIN_SEED_PASSWORD=${ADMIN_SEED_PASSWORD}

# DB & Redis (docker-internal)
DATABASE_URL=postgresql://inbox:inbox@db:5432/OneTapInbox?connection_limit=5&pgbouncer=true&connect_timeout=10
REDIS_URL=redis://redis:6379/0
EOF
  else
    echo "[setup] .env exists — OK"
  fi
}

bring_up() {
  echo "[setup] docker compose up -d --build"
  docker compose down
  docker compose up -d --build
}

check_status() {
  echo "[setup] waiting api health..."
  for i in {1..30}; do
    if curl -sf http://localhost:80/api/healthz >/dev/null 2>&1; then
      echo "[setup] API is healthy."
      return 0
    fi
    sleep 2
  done
  echo "[setup] API didn't become healthy in time."
  docker compose logs --tail=200 api || true
  exit 1
}

main() {
  need envsubst || apt-get -y install gettext-base
  ensure_docker
  render_caddyfile
  ensure_env
  bring_up
  check_status
  echo
  echo "=== DONE ==="
  echo "Landing: https://${DOMAIN_ROOT}"
  echo "API:     https://${DOMAIN_API}/healthz"
  echo "Admin:   https://${DOMAIN_ADMIN}  (login: ${ADMIN_SEED_EMAIL})"
  echo "         Initial admin password: ${ADMIN_SEED_PASSWORD}"
  echo "Portal:  https://${DOMAIN_USER}"
}
main "$@"
