# shellcheck shell=bash
# Loaded by the other scripts, from the root of the repository
[ -f .env.prod ] || { echo "Run ./scripts/vps/init.sh first." >&2; exit 1; }
dc() { docker compose -f docker-compose.prod.yml --env-file .env.prod "$@"; }
env_get() { sed -n "s/^$1=//p" .env.prod | tail -1; }
