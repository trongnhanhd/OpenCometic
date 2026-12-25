-- Kiểm thử giới hạn theo gói: Pro bán 10 bộ kit cùng lúc và lập 10 hồ sơ PIF, Business không giới hạn kit và 50 hồ sơ.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

begin;
reset role;
select set_config('request.jwt.claims', '', true);
create function pg_temp.la(p text) returns void language sql as
  $$select set_config('request.jwt.claims', format('{"sub":"00000000-0000-0000-0000-0000000f%s","role":"authenticated"}', p), true)$$;
-- kit(a, b): đăng bộ kit thứ a tới b, mỗi công thức tối đa bốn bộ
create function pg_temp.kit(p_from int, p_to int) returns void language sql as $$
  insert into public.recipe_kits (recipe_id, title, batch_g, price_vnd, province)
  select r.id, 'Kit ' || n, 100, 90000, 'ha-noi'
    from generate_series(p_from, p_to) n
    join (select id, row_number() over (order by id) k from public.recipes where status = 'published' and visibility = 'public') r on r.k = (n - 1) / 4 + 1
$$;
insert into auth.users (id, email, raw_user_meta_data)
select ('00000000-0000-0000-0000-0000000f' || n)::uuid, 'goi' || n || '@test', '{}' from unnest(array['4a01','4b01','4c01','4d01']) n;
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000f4a01';
update public.profiles set premium_until = now() + interval '30 days' where id in ('00000000-0000-0000-0000-0000000f4b01', '00000000-0000-0000-0000-0000000f4c01');
update public.profiles set business_until = now() + interval '30 days' where id = '00000000-0000-0000-0000-0000000f4c01';
select id as open_id from public.recipes where visibility = 'public' and status = 'published' and license = 'CC-BY-SA-4.0' order by id limit 1 \gset

set local role authenticated;
select pg_temp.la('4d01');
select tests.eq(concat_ws('|', public.kit_limit(), public.pif_limit()), '0|0', 'gói Miễn phí');
select pg_temp.la('4c01');
select tests.eq(concat_ws('|', coalesce(public.kit_limit()::text, 'không'), public.pif_limit()), 'không|50', 'gói Business');
select pg_temp.la('4a01');
select tests.eq(concat_ws('|', coalesce(public.kit_limit()::text, 'không'), public.pif_limit()), 'không|50', 'ban quản trị như Business');
select pg_temp.la('4b01');
select tests.eq(concat_ws('|', public.kit_limit(), public.pif_limit()), '10|10', 'gói Pro');

-- Bộ kit: đếm số đang bán, không đếm bộ đã tạm dừng
select pg_temp.kit(1, 9);
reset role;
-- Lùi ngày đăng để không chạm mức 10 bộ trong 24 giờ đã có từ trước
set local session_replication_role = replica;
update public.recipe_kits set created_at = now() - interval '2 days' where seller_id = '00000000-0000-0000-0000-0000000f4b01';
set local session_replication_role = origin;
set local role authenticated;
select pg_temp.kit(10, 10);
select tests.throws('select pg_temp.kit(11, 11)', 'tối đa 10 bộ kit cùng lúc', 'Pro không đăng được bộ thứ mười một');
update public.recipe_kits set price_vnd = 95000 where seller_id = auth.uid();
select tests.eq((select count(*) from public.recipe_kits where seller_id = auth.uid() and price_vnd = 95000), 10::bigint, 'đủ mức vẫn sửa được bộ đang bán');
update public.recipe_kits set status = 'paused' where seller_id = auth.uid() and title = 'Kit 1';
select pg_temp.kit(11, 11);
select tests.throws($$update public.recipe_kits set status = 'open' where seller_id = auth.uid() and title = 'Kit 1'$$, 'nâng lên gói Business', 'mở bán lại cũng tính vào giới hạn');
update public.recipe_kits set status = 'sold_out' where seller_id = auth.uid() and title = 'Kit 2';
update public.recipe_kits set status = 'open' where seller_id = auth.uid() and title = 'Kit 1';
select tests.eq((select count(*) from public.recipe_kits where seller_id = auth.uid() and status = 'open'), 10::bigint, 'luôn tối đa mười bộ đang bán');

-- Lên Business thì bán tiếp; hết Business thì bộ đang bán vẫn giữ nguyên
reset role;
select set_config('request.jwt.claims', '', true);
update public.profiles set business_until = now() + interval '1 day' where id = '00000000-0000-0000-0000-0000000f4b01';
set local role authenticated;
select pg_temp.la('4b01');
update public.recipe_kits set status = 'open' where seller_id = auth.uid();
select tests.eq((select count(*) from public.recipe_kits where seller_id = auth.uid() and status = 'open'), 11::bigint, 'Business mở bán được tất cả');
reset role;
select set_config('request.jwt.claims', '', true);
update public.profiles set business_until = now() - interval '1 day' where id = '00000000-0000-0000-0000-0000000f4b01';
set local role authenticated;
select pg_temp.la('4b01');
update public.recipe_kits set price_vnd = 99000 where seller_id = auth.uid();
select tests.eq((select count(*) from public.recipe_kits where seller_id = auth.uid() and status = 'open' and price_vnd = 99000), 11::bigint, 'về Pro thì bộ đang bán không bị gỡ');

-- Hồ sơ PIF
select public.create_pif_dossier(:'open_id') from generate_series(1, 10);
select tests.throws(format('select public.create_pif_dossier(%L)', :'open_id'), 'tối đa 10 hồ sơ PIF', 'Pro không lập được hồ sơ thứ mười một');
select pg_temp.la('4c01');
select public.create_pif_dossier(:'open_id') from generate_series(1, 11);
select tests.eq((select count(*) from public.pif_dossiers where owner_id = auth.uid()), 11::bigint, 'Business lập quá mười hồ sơ');
select pg_temp.la('4d01');
select tests.throws(format('select public.create_pif_dossier(%L)', :'open_id'), 'gói Pro', 'gói Miễn phí không lập hồ sơ');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select tests.throws('select public.kit_limit()', 'permission denied', 'khách không gọi được');
reset role;
rollback;
\o
\echo plan_limits: ok
