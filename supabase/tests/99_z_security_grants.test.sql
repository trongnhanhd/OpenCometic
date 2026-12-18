-- Kiểm thử quyền gọi hàm qua API.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select tests.eq(
  (select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prorettype = 'trigger'::regtype
      and (has_function_privilege('anon', p.oid, 'EXECUTE') or has_function_privilege('authenticated', p.oid, 'EXECUTE'))),
  0, 'khách và thành viên không gọi trực tiếp được hàm trigger');

set role anon;
select tests.throws($$select public.recipe_custom_ingredients('x')$$, 'permission', 'khách không gọi được recipe_custom_ingredients');
set role authenticated;
select tests.throws($$select public.recipe_custom_ingredients('x')$$, 'permission', 'thành viên không gọi được recipe_custom_ingredients');
reset role;
