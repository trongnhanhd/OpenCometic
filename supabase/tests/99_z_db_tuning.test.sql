-- View không ghi được, RLS không tính auth.uid() theo từng dòng, khoá ngoại nào cũng có chỉ mục.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select tests.ok(not exists (
  select 1 from pg_class c, unnest(array['anon', 'authenticated']) r, unnest(array['insert', 'update', 'delete']) a
  where c.relkind = 'v' and c.relnamespace = 'public'::regnamespace and has_table_privilege(r, c.oid, a)
), 'không ai ghi được qua view');

select tests.ok(not exists (
  select 1 from pg_policies
  where schemaname = 'public'
    and replace(coalesce(qual, '') || coalesce(with_check, ''), '( SELECT auth.uid() AS uid)', '') like '%auth.uid()%'
), 'RLS nào cũng bọc auth.uid() trong select');

select tests.ok(not exists (
  select 1 from pg_constraint c
  where c.contype = 'f' and c.connamespace = 'public'::regnamespace
    and not exists (
      select 1 from pg_index i
      where i.indrelid = c.conrelid and (i.indkey::int2[])[0:cardinality(c.conkey) - 1] @> c.conkey
    )
), 'khoá ngoại nào cũng có chỉ mục');

set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
select tests.throws('delete from public.partner_suppliers', 'permission denied', 'khách không xoá được cửa hàng qua view');
select tests.throws('update public.partner_suppliers set partner_since = now()', 'permission denied', 'khách không sửa được cửa hàng qua view');
select tests.ok((select count(*) >= 0 from public.partner_suppliers), 'khách vẫn đọc được danh sách đối tác');

reset role;
select set_config('request.jwt.claims', '', false);
