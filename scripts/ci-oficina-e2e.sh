#!/usr/bin/env bash
# CI: Supabase e2e + Vite with Oficina middleware, then the Oficina Playwright suite.
set -euo pipefail

status_env="$(npx supabase status --workdir .supabase-e2e -o env)"
anon_key="$(printf '%s\n' "$status_env" | sed -n 's/^ANON_KEY=//p' | tr -d '"')"
if [ -z "$anon_key" ]; then
  anon_key="$(printf '%s\n' "$status_env" | sed -n 's/^PUBLISHABLE_KEY=//p' | tr -d '"')"
fi
if [ -z "$anon_key" ]; then
  echo "Supabase e2e did not publish an anon key" >&2
  printf '%s\n' "$status_env" | sed 's/=.*/=***/' >&2
  exit 1
fi

export OFICINA_DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:54342/postgres"
export OFICINA_AUTH_URL="http://127.0.0.1:54341"
export VITE_OFICINA_ANON_KEY="$anon_key"

npx vite --port 5175 --mode e2e --host 127.0.0.1 >/tmp/oficina-vite-ci.log 2>&1 &
vite_pid=$!
trap 'kill "$vite_pid" >/dev/null 2>&1 || true' EXIT

npx wait-on http-get://127.0.0.1:54341/auth/v1/health http-get://127.0.0.1:5175 http-get://127.0.0.1:5175/oficina/api/health

curl -sf -X POST "http://127.0.0.1:54341/auth/v1/signup" \
  -H "apikey: ${anon_key}" \
  -H "Authorization: Bearer ${anon_key}" \
  -H "Content-Type: application/json" \
  -d '{"email":"nelson@oficina.local","password":"nelson"}' >/dev/null || true

npx playwright test e2e/oficina --project=chromium --project="Mobile Chrome"
