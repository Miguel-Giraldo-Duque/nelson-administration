#!/usr/bin/env bash
# Start GoTrue on the host network. Docker bridge ICC is blocked in this environment,
# so Auth talks to Postgres on 127.0.0.1:54322.
set -euo pipefail

docker exec supabase_db_atomic-crm-demo psql -U supabase_admin -d postgres \
  -c "ALTER ROLE supabase_auth_admin WITH LOGIN PASSWORD 'postgres';" >/dev/null

docker rm -f supabase_auth_atomic-crm-demo >/dev/null 2>&1 || true
docker run -d --name supabase_auth_atomic-crm-demo --network host \
  -e GOTRUE_API_HOST=0.0.0.0 \
  -e GOTRUE_API_PORT=9999 \
  -e API_EXTERNAL_URL=http://127.0.0.1:54321 \
  -e GOTRUE_DB_DRIVER=postgres \
  -e 'GOTRUE_DB_DATABASE_URL=postgres://supabase_auth_admin:postgres@127.0.0.1:54322/postgres?sslmode=disable' \
  -e GOTRUE_SITE_URL=http://localhost:5175 \
  -e GOTRUE_URI_ALLOW_LIST=http://localhost:5175,http://127.0.0.1:5175 \
  -e GOTRUE_DISABLE_SIGNUP=false \
  -e GOTRUE_JWT_SECRET=super-secret-jwt-token-with-at-least-32-characters-long \
  -e GOTRUE_JWT_EXP=3600 \
  -e GOTRUE_JWT_DEFAULT_GROUP_NAME=authenticated \
  -e GOTRUE_EXTERNAL_EMAIL_ENABLED=true \
  -e GOTRUE_MAILER_AUTOCONFIRM=true \
  public.ecr.aws/supabase/gotrue:v2.197.0 >/dev/null

for i in $(seq 1 20); do
  if curl -sf http://127.0.0.1:9999/health >/dev/null; then
    break
  fi
  sleep 0.5
done

curl -sf -X POST 'http://127.0.0.1:9999/signup' \
  -H 'Content-Type: application/json' \
  -d '{"email":"nelson@oficina.local","password":"nelson"}' >/dev/null || true

echo "GoTrue listo en :9999"
