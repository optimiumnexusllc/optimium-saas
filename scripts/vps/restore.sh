#!/usr/bin/env bash
# Usage: ./scripts/vps/restore.sh backups/backend-YYYYMMDD-HHMMSS.dump
set -euo pipefail
cd "$(dirname "$0")/../.."
. scripts/vps/lib.sh
file=${1:?Usage: ./scripts/vps/restore.sh backups/backend-<date>.dump}
[ -s "$file" ] || { echo "File not found or empty: $file" >&2; exit 1; }
read -rp "All current data will be replaced. Type \"restore\" to confirm: " answer
[ "$answer" = restore ] || { echo "Cancelled."; exit 1; }
# The role used by the tenant isolation is not part of a dump: a new server does not have it yet
dc exec -T db psql -qU backend -d backend -v ON_ERROR_STOP=1 -c "DO \$\$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_tenant') THEN
    CREATE ROLE app_tenant NOLOGIN NOBYPASSRLS;
  END IF;
END \$\$"
dc stop backend celery_worker celery_beat
trap 'dc start backend celery_worker celery_beat' EXIT
# One transaction: on an error the database keeps its current state
dc exec -T db pg_restore -U backend -d backend --clean --if-exists --single-transaction --exit-on-error < "$file"
echo "Database restored."
