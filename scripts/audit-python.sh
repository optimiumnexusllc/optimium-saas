#!/usr/bin/env bash
# Fails when a package installed in the backend image has a known vulnerability with a fix.
set -euo pipefail
cd "$(dirname "$0")/../packages/backend"
requirements=$(mktemp)
trap 'rm -f "$requirements"' EXIT
# Packages installed from a URL are not on PyPI: pip-audit cannot check them
uv export --frozen --no-dev --no-hashes --no-emit-project 2>/dev/null | grep -v ' @ ' > "$requirements"

ignored=()
if [ -f .audit-ignore ]; then
  while read -r id _; do
    [[ -z $id || $id == \#* ]] || ignored+=(--ignore-vuln "$id")
  done < .audit-ignore
fi
uvx pip-audit==2.10.0 --requirement "$requirements" --no-deps --disable-pip "${ignored[@]}"
