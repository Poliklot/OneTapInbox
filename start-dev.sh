#!/usr/bin/env sh
set -e

REQUIRED_HOSTS="onetapinbox.local api.onetapinbox.local admin.onetapinbox.local user.onetapinbox.local cdn.onetapinbox.local"

if [ "${SKIP_HOSTS_CHECK:-0}" != "1" ]; then
  missing=""
  for host in $REQUIRED_HOSTS; do
    if ! grep -qE "^[^#]*[[:space:]]$host([[:space:]]|$)" /etc/hosts; then
      missing="$missing $host"
    fi
  done

  if [ -n "$missing" ]; then
    cat <<EOF >&2
[start-dev] The following local domains are missing from /etc/hosts:$missing
[start-dev] Add a line similar to the one below and re-run the script:

127.0.0.1 onetapinbox.local api.onetapinbox.local admin.onetapinbox.local user.onetapinbox.local cdn.onetapinbox.local

Or set SKIP_HOSTS_CHECK=1 if you use a custom DNS resolver.
EOF
    exit 1
  fi
fi

ENV_FILE=.env.dev \
CADDYFILE_PATH=./deploy/Caddyfile.local \
CADDY_HTTP_PORT=80 \
CADDY_HTTPS_PORT=443 \
docker compose --env-file .env.dev up --build

