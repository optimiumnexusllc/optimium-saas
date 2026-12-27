#!/usr/bin/env bash
# First start and updates: builds the images, migrates the database, then replaces the containers.
set -euo pipefail
cd "$(dirname "$0")/../.."
. scripts/vps/lib.sh
[ -n "$(env_get EMAIL_HOST)" ] || echo "Warning: EMAIL_HOST is empty, sign-up e-mails will not be sent." >&2
dc pull --ignore-buildable
dc build --pull
if [ -n "$(dc ps -q --status running backup)" ]; then
  echo "Backing up the database before the update"
  dc exec -T backup sh /backup.sh once
fi
# Caddy waits for the backend, which waits for the migrations: this returns once the app answers
dc up -d --remove-orphans
echo "Online: https://$(env_get DOMAIN) (website) and https://app.$(env_get DOMAIN) (app)"
