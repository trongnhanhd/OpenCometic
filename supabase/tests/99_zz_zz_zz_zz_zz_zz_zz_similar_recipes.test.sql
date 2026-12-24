-- Kiểm thử tên gọi khác, chất đánh dấu 1% và match_similar_recipes: đúng thứ tự, chỉ bài đang đăng, không lộ công thức Pro.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null
begin;
\set tg    00000000-0000-0000-0000-0000000a0f01
\set pro   00000000-0000-0000-0000-0000000a0f02
\set khach 00000000-0000-0000-0000-0000000a0f03
select set_config('request.jwt.claims', '', false);

select tests.eq((select count(*)::int from public.ingredients where is_one_percent_marker and id in ('ing_phenoxyethanol', 'ing_xanthan', 'ing_parfum')), 3, 'ba chất đánh dấu chính, kể cả chất do seed tạo');
select tests.eq((select count(*)::int from public.ingredients where is_one_percent_marker and 'colorant' = any(functions)), 0, 'không đánh dấu chất màu');
select tests.eq((select count(*)::int from public.ingredients where is_one_percent_marker and typical_use_min > 1), 0, 'chất đánh dấu không có liều thường dùng trên 1%');
select tests.eq((select 'Water' = any(synonyms) from public.ingredients where id = 'ing_aqua'), true, 'có tên gọi khác');
select tests.throws($$update public.ingredients set synonyms = array['a', null] where id = 'ing_aqua'$$, 'synonyms_check', 'không nhận tên trống');

insert into auth.users (id, email, raw_user_meta_data) values
  (:'tg', 'sr1@test', '{"display_name":"Tác giả"}'), (:'pro', 'sr2@test', '{"display_name":"Hội viên"}'), (:'khach', 'sr3@test', '{"display_name":"Khách"}');
update public.profiles set premium_until = now() + interval '1 day' where id = :'pro';
create function pg_temp.act(p_user text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, false) $$;
-- Ba chất hiếm để công thức mẫu không chen vào kết quả
create function pg_temp.top(p_type text default null) returns text language sql as $$
  select coalesce(string_agg(replace(m.id, 'rcp_sr_', '') || ':' || m.match_pct, ' ' order by o), '')
  from public.match_similar_recipes(array['ing_aqua', 'ing_bakuchiol', 'ing_adenosine', 'ing_kojic_acid', 'ing_kojic_acid', null, 'khong_co'], p_type) with ordinality
       as m(id, slug, title_vi, category, product_type, visibility, match_pct, matched_count, query_count, recipe_count, matched_ids, matched_names, missing_ids, o) $$;

alter table public.recipes disable trigger user;
alter table public.recipe_items disable trigger user;
insert into public.recipes (id, slug, title_vi, category, product_type, author_id, status, visibility, license, published_at) values
  ('rcp_sr_du', 'sr-du', 'Đủ ba chất', 'face_care', 'leave_on', :'tg', 'published', 'public', 'CC-BY-SA-4.0', now()),
  ('rcp_sr_dai', 'sr-dai', 'Đủ ba chất, thêm chất khác', 'face_care', 'rinse_off', :'tg', 'published', 'public', 'CC-BY-SA-4.0', now()),
  ('rcp_sr_hai', 'sr-hai', 'Hai chất', 'face_care', 'leave_on', :'tg', 'published', 'public', 'CC-BY-SA-4.0', now()),
  ('rcp_sr_mot', 'sr-mot', 'Một chất', 'face_care', 'leave_on', :'tg', 'published', 'public', 'CC-BY-SA-4.0', now()),
  ('rcp_sr_nhap', 'sr-nhap', 'Bản nháp', 'face_care', 'leave_on', :'tg', 'draft', 'public', 'CC-BY-SA-4.0', null);
insert into public.recipe_phases (recipe_id, code, name_vi, position) select id, 'A', 'Pha', 1 from public.recipes where id like 'rcp\_sr\_%';
insert into public.recipe_items (recipe_id, phase_code, position, ingredient_id, percentage)
select r, 'A', n, i, 1 from (values
  ('rcp_sr_du', 1, 'ing_bakuchiol'), ('rcp_sr_du', 2, 'ing_adenosine'), ('rcp_sr_du', 3, 'ing_kojic_acid'), ('rcp_sr_du', 4, 'ing_aqua'),
  ('rcp_sr_dai', 1, 'ing_bakuchiol'), ('rcp_sr_dai', 2, 'ing_adenosine'), ('rcp_sr_dai', 3, 'ing_kojic_acid'), ('rcp_sr_dai', 4, 'ing_glycerin'),
  ('rcp_sr_hai', 1, 'ing_bakuchiol'), ('rcp_sr_hai', 2, 'ing_adenosine'), ('rcp_sr_hai', 3, 'ing_adenosine'),
  ('rcp_sr_mot', 1, 'ing_bakuchiol'),
  ('rcp_sr_nhap', 1, 'ing_bakuchiol'), ('rcp_sr_nhap', 2, 'ing_adenosine'), ('rcp_sr_nhap', 3, 'ing_kojic_acid')) v(r, n, i);

-- 'khong_co' là mã lạ nên vẫn nằm trong mẫu số: 3 trên 4 chất
select tests.eq(pg_temp.top(), 'du:75 dai:75 hai:50', 'nhiều chất trùng trước, cùng số thì ít chất lạ trước; bỏ bản nháp và bài trùng một chất');
select tests.eq(pg_temp.top('rinse_off'), 'dai:75', 'lọc theo loại sản phẩm');
select tests.eq((select concat_ws('|', matched_count, query_count, recipe_count, matched_ids[1], array_length(matched_names, 1), missing_ids[1])
  from public.match_similar_recipes(array['ing_kojic_acid', 'ing_bakuchiol', 'ing_adenosine', 'ing_caffeine'], 'leave_on') limit 1),
  '3|4|3|ing_adenosine|3|ing_caffeine', 'chi tiết trùng và thiếu; nước không tính');
select tests.eq((select count(*)::int from public.match_similar_recipes(array['ing_aqua'])), 0, 'chỉ có nước thì không tìm');
select tests.eq((select count(*)::int from public.match_similar_recipes(null)), 0, 'danh sách trống');
select tests.throws($$select * from public.match_similar_recipes(array['ing_glycerin'], 'spray')$$, 'leave_on', 'loại sản phẩm lạ');
select tests.throws($$select * from public.match_similar_recipes(array_fill('x'::text, array[201]))$$, '200', 'danh sách quá dài');

-- Công thức Pro: chỉ người đọc được bảng thành phần mới thấy, để không dò được từng chất qua hàm này
update public.recipes set visibility = 'premium', license = 'PREMIUM-MEMBERS' where id = 'rcp_sr_du';
select tests.eq(pg_temp.top(), 'dai:75 hai:50', 'máy chủ gọi bằng quyền cao nhất cũng không trả công thức Pro');
set role anon;
select tests.eq(pg_temp.top(), 'dai:75 hai:50', 'khách không thấy công thức Pro');
set role authenticated;
select pg_temp.act(:'khach');
select tests.eq(pg_temp.top(), 'dai:75 hai:50', 'tài khoản miễn phí không thấy công thức Pro');
select pg_temp.act(:'tg');
select tests.eq(pg_temp.top(), 'dai:75 hai:50', 'bản nháp của chính mình cũng không lẫn vào');
select pg_temp.act(:'pro');
select tests.eq(pg_temp.top(), 'du:75 dai:75 hai:50', 'hội viên Pro thấy');
reset role;
rollback;
