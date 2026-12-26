#!/bin/sh
# Runs in the "backup" container. "once": a single dump. No argument: one every 24 hours.
set -eu
umask 077
run() {
  file="$BACKUP_DIR/backend-$(date -u +%Y%m%d-%H%M%S).dump"
  # Written under a temporary name: an interrupted dump is never mistaken for a good one
  pg_dump -Fc -f "$file.part" && mv "$file.part" "$file" && echo "backup ok: $file" || return 1
  find "$BACKUP_DIR" -name '*.dump' -mtime +"$BACKUP_KEEP_DAYS" -delete
}
if [ "${1:-}" = once ]; then run; exit; fi
while :; do
  if run; then sleep 86400; else echo "backup FAILED, trying again in 5 minutes" >&2; sleep 300; fi
done
