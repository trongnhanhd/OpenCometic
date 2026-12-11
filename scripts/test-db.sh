#!/usr/bin/env bash
# Chạy migration + seed + kiểm thử trên một CSDL PostgreSQL TRỐNG.
# Cách dùng: DATABASE_URL=postgres://user:pass@localhost:5432/oc_test scripts/test-db.sh
# Không chạy trên dự án Supabase thật: file 00_stub_auth.sql tạo schema auth giả.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${DATABASE_URL:?Cần đặt DATABASE_URL trỏ tới một CSDL trống}"
PSQL=(psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -X)

"${PSQL[@]}" -f supabase/tests/00_stub_auth.sql
for f in supabase/migrations/*.sql; do
  echo "→ $f"
  "${PSQL[@]}" -f "$f"
done
"${PSQL[@]}" -f supabase/seed.sql
"${PSQL[@]}" -f supabase/seed.sql   # seed phải chạy lại được
for f in supabase/tests/*.test.sql; do
  echo "→ $f"
  "${PSQL[@]}" -f "$f" 2>&1 | sed 's/^psql:[^:]*:[0-9]*: //'
done
