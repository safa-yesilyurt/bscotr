#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

if ! command -v openssl >/dev/null 2>&1; then
  printf '%s\n' "OpenSSL is required to generate secure database and JWT secrets." >&2
  exit 1
fi

read -r -p "Admin e-posta adresi: " admin_email
if [[ ! "$admin_email" =~ ^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$ ]]; then
  printf '%s\n' "Geçerli bir e-posta adresi girin." >&2
  exit 1
fi

read -r -s -p "Admin parolası (8-72 karakter): " admin_password
printf '\n'
if (( ${#admin_password} < 8 || ${#admin_password} > 72 )); then
  printf '%s\n' "Admin parolası 8-72 karakter olmalıdır." >&2
  exit 1
fi

read -r -s -p "Resend API anahtarı: " resend_api_key
printf '\n'
if [[ -z "$resend_api_key" ]]; then
  printf '%s\n' "Resend API anahtarı boş bırakılamaz." >&2
  exit 1
fi

tmp_file="$(mktemp .env.XXXXXX)"
trap 'rm -f "$tmp_file"' EXIT

quote_env_value() {
  local value="$1"
  value="${value//\\/\\\\}"
  value="${value//\"/\\\"}"
  value="${value//\$/\$\$}"
  printf '"%s"' "$value"
}

if [[ -f .env ]]; then
  grep -v -E '^(ADMIN_EMAIL|ADMIN_PASSWORD|RESEND_API_KEY)=' .env > "$tmp_file" || true
else
  : > "$tmp_file"
fi

if [[ ! -f .env ]] || ! grep -q '^POSTGRES_DB=' .env; then
  printf 'POSTGRES_DB=bsco\n' >> "$tmp_file"
fi
if [[ ! -f .env ]] || ! grep -q '^POSTGRES_USER=' .env; then
  printf 'POSTGRES_USER=postgres\n' >> "$tmp_file"
fi
if [[ ! -f .env ]] || ! grep -q '^POSTGRES_PASSWORD=' .env; then
  printf 'POSTGRES_PASSWORD=bscotr0206%s\n' "$(openssl rand -hex 32)" >> "$tmp_file"
fi
if [[ ! -f .env ]] || ! grep -q '^JWT_SECRET=' .env; then
  printf 'JWT_SECRET=bscotr0206%s\n' "$(openssl rand -hex 32)" >> "$tmp_file"
fi
umask 077
{
  printf 'ADMIN_EMAIL=%s\n' "$(quote_env_value "$admin_email")"
  printf 'ADMIN_PASSWORD=%s\n' "$(quote_env_value "$admin_password")"
  printf 'RESEND_API_KEY=%s\n' "$(quote_env_value "$resend_api_key")"
} >> "$tmp_file"
chmod 600 "$tmp_file"
mv "$tmp_file" .env
trap - EXIT
unset admin_password resend_api_key

printf '%s\n' ".env updated. Start the deployment with: docker compose up -d --build"
