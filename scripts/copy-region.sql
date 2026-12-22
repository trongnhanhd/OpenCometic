-- Dấu vân tay của cơ sở dữ liệu: mỗi dòng là "loại|tên|giá trị". Dùng để đối chiếu nguồn và đích
-- sau khi chép (scripts/copy-region.sh). Chỉ chứa mã băm, không chứa dữ liệu.
-- Biểu thức được bỏ dấu ngoặc và khoảng trắng trước khi băm: PostgreSQL có thể viết lại chúng sau khi xuất và nạp.
set search_path = '';
set timezone = 'UTC';
with rels as (
  select c.oid, n.nspname, c.relname, c.relkind, c.relacl, c.relrowsecurity
  from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm', 'S', 'f')
), acl as (
  -- Quyền từng đối tượng, không phụ thuộc thứ tự cấp
  select 'quyền ' || kind as kind, name, pg_catalog.md5(coalesce(pg_catalog.string_agg(
    a.grantor::pg_catalog.regrole::text || '>' || case a.grantee when 0 then 'public' else a.grantee::pg_catalog.regrole::text end || ':' || a.privilege_type || a.is_grantable, ',' order by
    a.grantor::pg_catalog.regrole::text || '>' || case a.grantee when 0 then 'public' else a.grantee::pg_catalog.regrole::text end || ':' || a.privilege_type || a.is_grantable), '')) as val
  from (
    select 'bảng' as kind, relname::text as name, coalesce(relacl, pg_catalog.acldefault(case relkind when 'S' then 's' else 'r' end::"char", (select relowner from pg_catalog.pg_class x where x.oid = rels.oid))) as acl from rels
    union all
    select 'cột', c.relname || '.' || at.attname, at.attacl from pg_catalog.pg_attribute at join rels c on c.oid = at.attrelid where at.attacl is not null
    union all
    select 'hàm', p.oid::pg_catalog.regprocedure::text, coalesce(p.proacl, pg_catalog.acldefault('f', p.proowner)) from pg_catalog.pg_proc p where p.pronamespace = 'public'::pg_catalog.regnamespace
    union all
    select 'mặc định', d.defaclobjtype::text, d.defaclacl from pg_catalog.pg_default_acl d where d.defaclnamespace = 'public'::pg_catalog.regnamespace and d.defaclrole = 'postgres'::pg_catalog.regrole
  ) o left join lateral pg_catalog.aclexplode(o.acl) a on true
  group by kind, name
), tables as (
  select nspname as s, relname as t from rels where relkind in ('r', 'p')
  union all select 'auth', 'users' union all select 'auth', 'identities'
  union all select 'supabase_migrations', 'schema_migrations'
)
select kind || '|' || name || '|' || coalesce(val, '') from (
  select * from acl
  union all
  select 'dữ liệu', s || '.' || t, ((pg_catalog.xpath('/row/v/text()', pg_catalog.query_to_xml(pg_catalog.format(
    'select count(*) || '':'' || coalesce(sum(pg_catalog.hashtextextended(x::text, 0)), 0) as v from %I.%I x', s, t), false, true, '')))[1])::text from tables
  union all
  select 'dữ liệu', 'storage.buckets', pg_catalog.md5(pg_catalog.string_agg(pg_catalog.concat_ws(',', id, name, public, file_size_limit, allowed_mime_types::text), ';' order by id)) from storage.buckets
  union all
  select 'số thứ tự', schemaname || '.' || sequencename, last_value::text from pg_catalog.pg_sequences where schemaname = 'public'
  union all
  select 'rls', relname::text, relrowsecurity::text from rels where relkind in ('r', 'p')
  union all
  select 'cột', c.relname || '.' || at.attname, pg_catalog.format_type(at.atttypid, at.atttypmod) || at.attnotnull || coalesce(pg_catalog.pg_get_expr(d.adbin, d.adrelid), '')
    from pg_catalog.pg_attribute at join rels c on c.oid = at.attrelid left join pg_catalog.pg_attrdef d on d.adrelid = at.attrelid and d.adnum = at.attnum
    where at.attnum > 0 and not at.attisdropped and c.relkind <> 'S'
  union all
  select 'ràng buộc', conrelid::pg_catalog.regclass::text || '.' || conname, pg_catalog.md5(pg_catalog.translate(pg_catalog.pg_get_constraintdef(oid), '() ' || pg_catalog.chr(10), '')) from pg_catalog.pg_constraint where connamespace = 'public'::pg_catalog.regnamespace
  union all
  select 'chỉ mục', indexname::text, pg_catalog.md5(pg_catalog.translate(indexdef, '() ' || pg_catalog.chr(10), '')) from pg_catalog.pg_indexes where schemaname = 'public'
  union all
  select 'khung nhìn', relname::text, pg_catalog.md5(pg_catalog.translate(pg_catalog.pg_get_viewdef(oid), '() ' || pg_catalog.chr(10), '')) || coalesce((select reloptions::text from pg_catalog.pg_class x where x.oid = rels.oid), '') from rels where relkind in ('v', 'm')
  union all
  select 'hàm', oid::pg_catalog.regprocedure::text, pg_catalog.md5(case when prokind = 'a' then '' else pg_catalog.pg_get_functiondef(oid) end) from pg_catalog.pg_proc where pronamespace = 'public'::pg_catalog.regnamespace
  union all
  select 'trigger', tgrelid::pg_catalog.regclass::text || '.' || tgname, pg_catalog.md5(pg_catalog.translate(pg_catalog.pg_get_triggerdef(oid), '() ' || pg_catalog.chr(10), '')) from pg_catalog.pg_trigger
    where not tgisinternal and (tgrelid in (select oid from rels) or tgrelid = 'auth.users'::pg_catalog.regclass)
  union all
  select 'chính sách', schemaname || '.' || tablename || '.' || policyname, pg_catalog.md5(pg_catalog.translate(pg_catalog.concat_ws('|', permissive, roles::text, cmd, qual, with_check), '() ' || pg_catalog.chr(10), '')) from pg_catalog.pg_policies where schemaname in ('public', 'storage')
) f order by 1;
