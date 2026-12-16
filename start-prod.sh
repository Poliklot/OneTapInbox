#!/usr/bin/env sh
set -e
ENV_FILE=.env.prod \
docker compose --env-file .env.prod up --build -d

