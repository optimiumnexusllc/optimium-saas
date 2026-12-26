#!/bin/sh
# Runs in the "offsite" container. "once": a single copy. No argument: one every 24 hours.
set -eu
: "${RESTIC_REPOSITORY:?set RESTIC_REPOSITORY in .env.prod}" "${RESTIC_PASSWORD:?}"
DATA_DIR=${DATA_DIR:-/data}
run() {
  # Exit code 10: the repository does not exist yet. Any other error must not create one.
  code=0; restic cat config >/dev/null || code=$?
  if [ "$code" = 10 ]; then restic init || return 1; elif [ "$code" != 0 ]; then return 1; fi
  restic backup --host saas --exclude '*.part' "$DATA_DIR" &&
    restic forget --host saas --keep-daily 7 --keep-weekly 5 --keep-monthly 12 --prune &&
    restic check
}
if [ "${1:-}" = once ]; then run; exit; fi
sleep 120 # let the first database dump finish
while :; do
  if run; then sleep 86400; else echo "offsite copy FAILED, trying again in 15 minutes" >&2; sleep 900; fi
done
