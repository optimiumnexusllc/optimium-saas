#!/usr/bin/env bash
# Creates .env.prod with random secrets. Never overwrites an existing file.
# Usage: ./scripts/vps/init.sh example.com admin@example.com
set -euo pipefail
cd "$(dirname "$0")/../.."
[ ! -e .env.prod ] || { echo ".env.prod already exists: nothing was changed." >&2; exit 1; }
domain=${1:-}; email=${2:-}
[ -n "$domain" ] || read -rp "Domain (e.g. example.com): " domain
[ -n "$email" ] || read -rp "E-mail for the HTTPS certificates: " email
[[ $domain =~ ^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$ ]] || { echo "Invalid domain: $domain" >&2; exit 1; }
[[ $email == internal || $email =~ ^[A-Za-z0-9._+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}$ ]] || { echo "Invalid e-mail: $email" >&2; exit 1; }
umask 077
content=$(sed -e "s/^DOMAIN=.*/DOMAIN=$domain/" -e "s/^ACME_EMAIL=.*/ACME_EMAIL=$email/" \
  -e "s/^EMAIL_FROM_ADDRESS=.*/EMAIL_FROM_ADDRESS=noreply@$domain/" \
  -e "s/^OTP_AUTH_ISSUER_NAME=.*/OTP_AUTH_ISSUER_NAME=$domain/" .env.vps.example)
while [[ $content == *"=<GENERATE_ME>"* ]]; do
  content=${content/=<GENERATE_ME>/=$(openssl rand -hex 32)}
done
content=${content/=<GENERATE_FERNET>/=$(openssl rand -base64 32 | tr '+/' '-_')}
printf '%s\n' "$content" > .env.prod
echo ".env.prod created. Fill in the EMAIL_* lines, and keep a copy of the file outside this server."
