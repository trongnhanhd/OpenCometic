#!/usr/bin/env bash
# Chép toàn bộ cơ sở dữ liệu (cấu trúc, quyền, dữ liệu, tài khoản) từ dự án Supabase cũ sang dự án mới ở vùng khác,
# rồi đối chiếu hai bên. Nguồn chỉ được ĐỌC. Đích bị thay hoàn toàn, trong một giao dịch: lỗi thì đích giữ nguyên.
# Không chép: phiên đăng nhập (mọi người đăng nhập lại), tệp trong Storage, cài đặt Auth trong Dashboard.
#
# Biến môi trường: SRC_URL, DST_URL; SRC_REF, DST_REF (mã dự án, phải có trong chuỗi kết nối tương ứng);
#   ALLOW_DST_SESSIONS=true để vẫn chạy khi dự án đích đã có người đăng nhập.
# Nhật ký của repo là công khai: không in giá trị dữ liệu hay chuỗi kết nối.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${SRC_URL:?}" "${DST_URL:?}" "${SRC_REF:?}" "${DST_REF:?}"
SRC_URL="$(printf '%s' "$SRC_URL" | tr -d '[:space:]')"
DST_URL="$(printf '%s' "$DST_URL" | tr -d '[:space:]')"
BIN="${PG_BIN:-/usr/lib/postgresql/17/bin}"
umask 077
W="$(mktemp -d)"
trap 'rm -rf "$W"' EXIT

die() { echo "::error::$1" >&2; exit 1; }
[[ "$SRC_REF" != "$DST_REF" ]] || die "Nguồn và đích trùng nhau"
[[ "$SRC_URL" == *"$SRC_REF"* ]] || die "Chuỗi kết nối nguồn không thuộc dự án $SRC_REF"
[[ "$DST_URL" == *"$DST_REF"* ]] || die "Chuỗi kết nối đích không thuộc dự án $DST_REF"

# Lỗi có thể kèm dữ liệu (DETAIL, CONTEXT) hoặc chuỗi kết nối: chỉ in dòng lỗi chính, đã che
guarded() {
  "$@" 2> "$W/err" || {
    grep -E 'ERROR|FATAL|error:' "$W/err" | sed -E 's#postgres(ql)?://[^ ]*#***#g; s/"[^"]*@[^"]*"/"***"/g' | cut -c1-300 | head -10 >&2
    die "Lệnh $(basename "$1") thất bại"
  }
}
src() { guarded "$BIN/psql" "$SRC_URL" -X -q -At -v ON_ERROR_STOP=1 "$@"; }
dst() { guarded "$BIN/psql" "$DST_URL" -X -q -At -v ON_ERROR_STOP=1 "$@"; }
dump() { guarded "$BIN/pg_dump" "$SRC_URL" --no-owner "$@"; }

files="$(src -c 'select count(*) from storage.objects')"
sessions="$(dst -c 'select count(*) from auth.sessions')"
[[ "$files" == 0 ]] || die "Nguồn có tệp trong Storage: cần chép tệp riêng trước"
if [[ "${ALLOW_DST_SESSIONS:-false}" != true && "$sessions" != 0 ]]; then
  die "Dự án đích đã có người đăng nhập, có thể đang chạy thật. Dừng để không ghi đè"
fi

echo "Đọc dự án nguồn"
dump --data-only --table=auth.users --table=auth.identities --file="$W/auth.sql"
dump --schema=public --file="$W/public.raw.sql"
dump --schema=supabase_migrations --file="$W/migrations.sql"
# Schema public có sẵn ở đích; quyền mặc định của supabase_admin không thuộc quyền sửa của postgres và đã có sẵn
sed -E '/^CREATE SCHEMA public;$/d; /^COMMENT ON SCHEMA public /d; /^ALTER DEFAULT PRIVILEGES FOR ROLE "?supabase_admin"? /d' "$W/public.raw.sql" > "$W/public.sql"
# Phần nằm ngoài schema public: trigger trên auth.users, chính sách và thùng chứa của Storage
src > "$W/extra.sql" <<'SQL'
set search_path = '';
select pg_catalog.pg_get_triggerdef(oid) || ';' from pg_catalog.pg_trigger where tgrelid = 'auth.users'::pg_catalog.regclass and not tgisinternal;
select pg_catalog.format('create policy %I on storage.objects as %s for %s to %s %s %s;', policyname, permissive, cmd,
  (select pg_catalog.string_agg(pg_catalog.quote_ident(r), ', ') from pg_catalog.unnest(roles) r),
  coalesce('using (' || qual || ')', ''), coalesce('with check (' || with_check || ')', ''))
  from pg_catalog.pg_policies where schemaname = 'storage' and tablename = 'objects';
select pg_catalog.format('insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values (%L, %L, %L, %L, %L)
  on conflict (id) do update set name = excluded.name, public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;',
  id, name, public, file_size_limit, allowed_mime_types) from storage.buckets;
SQL

cat > "$W/reset.sql" <<'SQL'
-- Dọn đích
do $$
declare r record;
begin
  for r in select oid::regclass::text as n, relkind from pg_class where relnamespace = 'public'::regnamespace and relkind in ('v', 'm') loop
    execute format('drop %s if exists %s cascade', case r.relkind when 'm' then 'materialized view' else 'view' end, r.n);
  end loop;
  for r in select oid::regclass::text as n from pg_class where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') loop
    execute format('drop table if exists %s cascade', r.n);
  end loop;
  for r in select oid::regprocedure::text as n, prokind from pg_proc where pronamespace = 'public'::regnamespace loop
    execute format('drop %s if exists %s cascade', case r.prokind when 'p' then 'procedure' when 'a' then 'aggregate' else 'function' end, r.n);
  end loop;
  for r in select oid::regclass::text as n from pg_class where relnamespace = 'public'::regnamespace and relkind = 'S' loop
    execute format('drop sequence if exists %s cascade', r.n);
  end loop;
  for r in select oid::regtype::text as n from pg_type where typnamespace = 'public'::regnamespace and typtype in ('e', 'd', 'c', 'r') loop
    execute format('drop type if exists %s cascade', r.n);
  end loop;
  for r in select policyname as n from pg_policies where schemaname = 'storage' and tablename = 'objects' loop
    execute format('drop policy %I on storage.objects', r.n);
  end loop;
  -- Bỏ quyền mặc định trước khi nạp, nếu không đối tượng mới sẽ mở quyền cho anon dù nguồn đã thu hồi.
  -- Bản xuất có lệnh cấp lại các quyền mặc định này ở cuối.
  for r in select distinct d.defaclobjtype as t, a.grantee from pg_default_acl d, aclexplode(d.defaclacl) a
    where d.defaclnamespace = 'public'::regnamespace and d.defaclrole = current_user::regrole loop
    execute format('alter default privileges in schema public revoke all on %s from %s',
      case r.t when 'r' then 'tables' when 'S' then 'sequences' when 'f' then 'functions' else 'types' end,
      case r.grantee when 0 then 'public' else r.grantee::regrole::text end);
  end loop;
end $$;
drop schema if exists supabase_migrations cascade;
delete from auth.users;
SQL

echo "Nạp vào dự án đích (một giao dịch)"
{ echo 'set session_replication_role = replica;'; cat "$W/reset.sql"
  # auth.identities tham chiếu auth.users; chế độ replica bỏ qua trigger xoá lan nên dọn tay
  echo 'delete from auth.identities;'
  cat "$W/auth.sql" "$W/public.sql" "$W/migrations.sql"
  echo 'reset search_path;'; cat "$W/extra.sql"; } > "$W/all.sql"
dst --single-transaction -f "$W/all.sql" > /dev/null

echo "Đối chiếu"
src -f scripts/copy-region.sql > "$W/a"
dst -f scripts/copy-region.sql > "$W/b"
[[ -s "$W/a" ]] || die "Không đọc được dấu vân tay của nguồn"
if ! diff <(sort "$W/a") <(sort "$W/b") > "$W/diff"; then
  grep -E '^[<>]' "$W/diff" | sed -E 's/^([<>] [^|]*\|[^|]*)\|.*/\1/' | sort -u | head -40
  die "Hai bên khác nhau ở các mục trên (< nguồn, > đích)"
fi
echo "::notice::Đã chép xong, $(wc -l < "$W/a") mục (dữ liệu, cấu trúc, quyền) khớp hoàn toàn."
