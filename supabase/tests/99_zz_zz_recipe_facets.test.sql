-- Bảng lọc công thức và số đếm nguyên liệu luôn khớp dữ liệu gốc, không lộ công thức Pro. Chạy cuối để soát cả dữ liệu
-- do các kiểm thử trước để lại (duyệt, gỡ xuống, đánh giá, mẻ thử, xoá tài khoản).
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);

create function pg_temp.drift() returns bigint language sql as $$
  with want as (
    select r.id, r.title_vi, r.category, r.difficulty, r.skin_types, r.target_regions, r.visibility = 'premium' as is_pro,
           array(select tag_id from public.recipe_tags where recipe_id = r.id order by 1) as tags,
           case when r.visibility = 'public' then array(select distinct ingredient_id from public.recipe_items where recipe_id = r.id order by 1) else '{}' end as ings,
           s.avg_stars, s.rating_count, s.make_count
      from public.recipes r join public.recipe_stats s on s.recipe_id = r.id
     where r.status = 'published' and r.visibility in ('public', 'premium')
  ), got as (
    select recipe_id, title_vi, category, difficulty, skin_types, target_regions, is_pro, tags, ingredient_ids, rating_avg, rating_count::bigint, make_count::bigint
      from public.recipe_facets
  ), uses as (
    select ri.ingredient_id, count(distinct ri.recipe_id)::int as n
      from public.recipe_items ri join public.recipes r on r.id = ri.recipe_id
     where r.status = 'published' and r.visibility = 'public' group by 1
  )
  select (select count(*) from ((table want except table got) union all (table got except table want)) x)
       + (select count(*) from ((table uses except select * from public.ingredient_usage) union all (select * from public.ingredient_usage except table uses)) y)
$$;
-- 99_z_trial_batches đổi trạng thái công thức này khi đã tắt hết trigger, nên phải tự làm tươi
select public.refresh_recipe_facets('{rcp_sugar_scrub}');
select tests.eq(pg_temp.drift(), 0::bigint, 'bảng lọc khớp dữ liệu gốc sau mọi kiểm thử trước');
select tests.ok((select count(*) > 0 from public.recipe_facets), 'có dữ liệu để kiểm');

-- Đánh giá và mẻ thử
create temp table t as select recipe_id as id from public.recipe_facets where not is_pro and cardinality(ingredient_ids) > 1 order by 1 limit 1;
grant select on t to anon, authenticated;
delete from public.ratings where recipe_id = (select id from t);
select tests.ok((select rating_avg is null and rating_count = 0 from public.recipe_facets where recipe_id = (select id from t)), 'xoá hết đánh giá thì điểm trống');
insert into public.ratings (recipe_id, user_id, stars) select (select id from t), p.id, 3 + row_number() over (order by p.id) from (select id from public.profiles order by id limit 2) p;
select tests.eq((select rating_avg from public.recipe_facets where recipe_id = (select id from t)), 4.50::numeric, 'điểm trung bình hai đánh giá 4 và 5');
update public.ratings set status = 'hidden' where recipe_id = (select id from t) and stars = 5;
select tests.eq((select rating_avg from public.recipe_facets where recipe_id = (select id from t)), 4.00::numeric, 'đánh giá bị ẩn không được tính');
select tests.eq(pg_temp.drift(), 0::bigint, 'khớp sau khi đánh giá');

-- Đổi thành phần, tag, trạng thái
begin;
delete from public.recipe_tags where recipe_id = (select id from t);
insert into public.recipe_tags select (select id from t), g.id from public.tags g order by g.id limit 3;
delete from public.recipe_items where id = (select min(id) from public.recipe_items where recipe_id = (select id from t));
select tests.eq((select cardinality(tags) from public.recipe_facets where recipe_id = (select id from t)), 3, 'tag mới vào bảng lọc');
select tests.eq(pg_temp.drift(), 0::bigint, 'khớp sau khi đổi thành phần và tag');
update public.recipes set status = 'archived' where id = (select id from t);
select tests.ok(not exists (select 1 from public.recipe_facets where recipe_id = (select id from t)), 'gỡ xuống thì ra khỏi bảng lọc');
select tests.eq(pg_temp.drift(), 0::bigint, 'số đếm nguyên liệu giảm theo');
delete from public.recipes where id = (select id from t);
select tests.eq(pg_temp.drift(), 0::bigint, 'khớp sau khi xoá công thức');
rollback;

-- Công thức Pro: có mặt để lọc nhưng không lộ thành phần
begin;
set local session_replication_role = replica;
update public.recipes set visibility = 'premium', license = 'PREMIUM-MEMBERS' where id = (select id from t);
set local session_replication_role = origin;
select public.refresh_recipe_facets(array(select id from t));
select tests.ok((select is_pro and ingredient_ids = '{}' from public.recipe_facets where recipe_id = (select id from t)), 'công thức Pro không lộ thành phần');
select tests.eq(pg_temp.drift(), 0::bigint, 'công thức Pro không tính vào số đếm công khai');
rollback;
select tests.throws($$update public.recipe_facets set is_pro = true where ingredient_ids <> '{}'$$, 'pro_hides_ingredients', 'ràng buộc chặn lộ thành phần Pro');

-- Dựng lại toàn bộ cho ra đúng như cũ
select public.refresh_recipe_facets(array(select id from public.recipes));
select tests.eq(pg_temp.drift(), 0::bigint, 'dựng lại toàn bộ vẫn khớp');

-- Liều pháp lý quy từ axit không vượt mức; khoảng pH chỉ Pro xem được
select tests.ok(not exists (
  select 1 from public.ingredient_facts f join public.regulatory_limits l on l.ingredient_id = f.id and l.basis = 'as_acid'
   where (l.product_type in ('all', 'leave_on') and f.legal_max_leave_on * l.acid_factor > l.max_pct)
      or (l.product_type in ('all', 'rinse_off') and f.legal_max_rinse_off * l.acid_factor > l.max_pct)), 'liều tối đa không vượt giới hạn');
select tests.eq((select count(*) from public.ingredient_facts), (select count(*) from public.ingredients), 'mỗi nguyên liệu đúng một dòng');

set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
select tests.ok((select count(*) > 0 from public.recipe_facets), 'khách đọc được bảng lọc');
select tests.ok((select count(*) > 0 from public.ingredient_usage), 'khách đọc được số đếm nguyên liệu');
select tests.eq((select count(*) from public.ingredient_facts where ph_min is not null), 0::bigint, 'khách không thấy khoảng pH của hướng dẫn Pro');
select tests.throws('update public.recipe_facets set rating_avg = 5', 'permission denied', 'khách không sửa được điểm');
select tests.throws('delete from public.ingredient_usage_counts', 'permission denied', 'khách không sửa được số đếm');
select tests.throws($$select public.refresh_recipe_facets('{}')$$, 'permission denied', 'khách không gọi được hàm dựng lại');
reset role;
set role authenticated;
select tests.throws('insert into public.ingredient_usage_counts values (''ing_aqua'', 99)', 'permission denied', 'thành viên không ghi được số đếm');
select tests.throws('update public.recipe_facets set make_count = 9', 'permission denied', 'thành viên không sửa được số lượt làm');

reset role;
select set_config('request.jwt.claims', '', false);
