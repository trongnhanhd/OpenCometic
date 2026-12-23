-- Kiểm thử đăng lại, xoá trong kho lưu trữ và kiểm duyệt hàng loạt.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null
\set a1 '00000000-0000-0000-0000-0000000000a1'
\set b1 '00000000-0000-0000-0000-0000000000b1'
\set c1 '00000000-0000-0000-0000-0000000000c1'
\set c2 '00000000-0000-0000-0000-0000000000c2'

reset role;
select set_config('request.jwt.claims', '', false);
insert into public.recipes (id, slug, title_vi, category, product_type, author_id, status, contains_water, ph_min, ph_max)
select v.id, replace(v.id, '_', '-'), 'Kiểm duyệt ' || v.id, 'face_care', 'leave_on', v.a::uuid, 'draft', v.water, 4.5, 5.5 from (values
  ('rcp_mt_1', :'c1', false), ('rcp_mt_2', :'c1', false), ('rcp_mt_water', :'c1', true), ('rcp_mt_bad', :'c1', false), ('rcp_mt_mine', :'a1', true)) v(id, a, water);
insert into public.recipe_phases (recipe_id, code, name_vi, position) select id, 'A', 'Pha A', 1 from public.recipes where id like 'rcp_mt_%';
insert into public.recipe_items (recipe_id, phase_code, position, ingredient_id, percentage)
select v.id, 'A', v.n, v.ing, v.pct from (values
  ('rcp_mt_1', 1, 'ing_shea', 22), ('rcp_mt_1', 2, 'ing_beeswax', 78), ('rcp_mt_2', 1, 'ing_shea', 47), ('rcp_mt_2', 2, 'ing_beeswax', 53),
  ('rcp_mt_bad', 1, 'ing_shea', 50),
  ('rcp_mt_water', 1, 'ing_aqua', 80), ('rcp_mt_water', 2, 'ing_glycerin', 19.3), ('rcp_mt_water', 3, 'ing_sodium_benzoate', 0.5), ('rcp_mt_water', 4, 'ing_potassium_sorbate', 0.2),
  ('rcp_mt_mine', 1, 'ing_aqua', 85), ('rcp_mt_mine', 2, 'ing_glycerin', 14.3), ('rcp_mt_mine', 3, 'ing_sodium_benzoate', 0.5), ('rcp_mt_mine', 4, 'ing_potassium_sorbate', 0.2)) v(id, n, ing, pct);
insert into public.recipe_steps (recipe_id, step_no, text_vi) select id, 1, 'Trộn đều' from public.recipes where id like 'rcp_mt_%';
insert into public.author_follows (follower_id, author_id) values (:'c2', :'c1') on conflict do nothing;

-- Thành viên không dùng được
set role authenticated;
select set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', :'c1'), false);
select tests.throws($$select * from public.moderate_recipes(array['rcp_mt_1'], 'published')$$, 'Chỉ điều hành viên', 'thành viên không duyệt hàng loạt');
select tests.throws($$select * from public.moderate_warnings(array['x'], 'approved')$$, 'Chỉ điều hành viên', 'thành viên không duyệt cảnh báo hàng loạt');
select tests.eq((select count(*)::int from public.recipe_delete_impact(array['rcp_mt_1'])), 0, 'thành viên không xem được dữ liệu xoá');

-- Đăng hàng loạt: cái lỗi không làm hỏng cái khác
select set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', :'a1'), false);
select public.set_recipe_status('rcp_mt_water', 'pending_review');
create temp table _r as select * from public.moderate_recipes(array['rcp_mt_1', 'rcp_mt_2', 'rcp_mt_bad', 'rcp_mt_water', 'rcp_khong_co'], 'published', 'Đợt 1');
select tests.eq((select string_agg(recipe_id, ',' order by recipe_id) from _r where ok), 'rcp_mt_1,rcp_mt_2', 'đăng được công thức hợp lệ');
select tests.eq((select message like '%chưa đạt kiểm tra%' from _r where recipe_id = 'rcp_mt_bad'), true, 'nêu lý do của công thức lỗi');
select tests.eq((select message like '%cảnh báo nguy hiểm%' from _r where recipe_id = 'rcp_mt_water'), true, 'còn cảnh báo thì chưa đăng');
select tests.eq((select status from public.recipes where id = 'rcp_mt_water'), 'pending_review', 'công thức lỗi giữ nguyên trạng thái');
select tests.eq((select ok from public.moderate_recipes(array['rcp_mt_water'], 'published', null, true)), true, 'duyệt kèm cảnh báo bảo quản tự sinh');
select public.set_recipe_status('rcp_mt_mine', 'pending_review');
select tests.eq((select ok from public.moderate_recipes(array['rcp_mt_mine'], 'published', null, true)), false, 'không tự đăng công thức của mình');
select tests.eq((select status from public.safety_warnings where target_id = 'rcp_mt_mine'), 'pending_review', 'cảnh báo cũng hoàn lại khi đăng lỗi');

-- Gỡ rồi đăng lại
select tests.eq((select ok from public.moderate_recipes(array['rcp_mt_1'], 'pending_review', 'Gỡ để xem lại')), true, 'gỡ xuống');
select tests.eq((select ok from public.moderate_recipes(array['rcp_mt_1'], 'published')), true, 'đăng lại sau khi gỡ');
select tests.eq((select ok from public.moderate_recipes(array['rcp_mt_1'], 'archived')), true, 'lưu trữ');
select tests.eq((select ok from public.moderate_recipes(array['rcp_mt_1'], 'published')), true, 'đăng lại từ kho lưu trữ');
reset role;
select tests.eq((select count(*)::int from public.notifications where user_id = :'c2' and link = '/recipes/rcp-mt-1' and kind = 'follow'), 1, 'người theo dõi chỉ nhận báo lần đăng đầu');
select set_config('request.jwt.claims', '', false);
update public.recipes set status = 'archived', superseded_by = 'rcp_mt_1' where id = 'rcp_mt_2';
insert into public.comments (recipe_id, user_id, body) values ('rcp_mt_1', :'c2', 'Bình luận thử');
set role authenticated;
select set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', :'a1'), false);
select tests.eq((select message like 'Đã có phiên bản mới%' from public.moderate_recipes(array['rcp_mt_2'], 'published')), true, 'không đăng lại bản cũ khi bản mới đang đăng');
select public.moderate_recipes(array['rcp_mt_1'], 'archived');
select tests.eq((select ok from public.moderate_recipes(array['rcp_mt_2'], 'published')), true, 'bản mới đã gỡ thì đăng lại bản cũ được');
select tests.eq((select superseded_by is null from public.recipes where id = 'rcp_mt_2'), true, 'bỏ dấu đã có bản mới');

-- Công thức có lỗi vẫn gỡ được, nhưng muốn đăng lại phải sửa
reset role;
select set_config('request.jwt.claims', '', false);
update public.recipe_items set percentage = 20 where recipe_id = 'rcp_mt_2' and position = 1;
set role authenticated;
select set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', :'a1'), false);
select tests.eq((select ok from public.moderate_recipes(array['rcp_mt_2'], 'pending_review')), true, 'gỡ được công thức có lỗi');
select tests.eq((select ok from public.moderate_recipes(array['rcp_mt_2'], 'published')), false, 'còn lỗi thì chưa đăng lại');
reset role;
select set_config('request.jwt.claims', '', false);
update public.recipe_items set percentage = 47 where recipe_id = 'rcp_mt_2' and position = 1;
set role authenticated;
select set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', :'a1'), false);
select tests.eq((select ok from public.moderate_recipes(array['rcp_mt_2'], 'published')), true, 'sửa xong thì đăng lại được');

-- Bản lưu trữ chưa từng đăng thì khách không mở được; bản từng đăng vẫn mở được
select public.moderate_recipes(array['rcp_mt_mine'], 'archived');
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
select tests.eq((select count(*)::int from public.recipes where id = 'rcp_mt_mine'), 0, 'khách không thấy bản lưu trữ chưa từng đăng');
select tests.eq((select count(*)::int from public.recipe_items where recipe_id = 'rcp_mt_mine'), 0, 'khách không đọc được thành phần của bản đó');
select tests.eq((select count(*)::int from public.recipes where id = 'rcp_mt_1'), 1, 'bản lưu trữ từng đăng vẫn mở được');

-- Xoá: chỉ quản trị viên, chỉ trong kho lưu trữ
set role authenticated;
select set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', :'b1'), false);
select tests.throws($$select * from public.moderate_recipes(array['rcp_mt_1'], 'delete')$$, 'Chỉ quản trị viên', 'điều hành viên không xoá');
select set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', :'a1'), false);
select tests.eq((select message like 'Chuyển vào kho%' from public.moderate_recipes(array['rcp_mt_2'], 'delete')), true, 'đang đăng thì không xoá');
select tests.eq((select comments from public.recipe_delete_impact(array['rcp_mt_1'])), 1, 'đếm bình luận sẽ mất theo');
select tests.eq((select bool_and(ok) from public.moderate_recipes(array['rcp_mt_1', 'rcp_mt_mine'], 'delete', 'Dọn kho')), true, 'xoá cả bản còn cảnh báo chờ duyệt');
reset role;
select tests.eq((select count(*)::int from public.recipes where id in ('rcp_mt_1', 'rcp_mt_mine')), 0, 'đã xoá công thức');
select tests.eq((select count(*)::int from public.safety_warnings where target_id = 'rcp_mt_mine'), 0, 'cảnh báo xoá theo');
select tests.eq((select note from public.moderation_events where entity_id = 'rcp_mt_1' and to_status = 'deleted'), '“Kiểm duyệt rcp_mt_1”. Dọn kho', 'ghi lịch sử xoá');
select tests.eq((select count(*)::int from public.notifications where user_id = :'c1' and title like '%rcp_mt_1” đã bị xoá'), 1, 'báo cho tác giả');

-- Không xoá công thức gắn với đơn của khách
select set_config('request.jwt.claims', '', false);
update public.recipes set status = 'archived' where id = 'rcp_mt_2';
create temp table _q as select id, recipe_id from public.custom_requests order by created_at limit 1;
update public.custom_requests set recipe_id = 'rcp_mt_2' where id = (select id from _q);
set role authenticated;
select set_config('request.jwt.claims', format('{"sub":"%s","role":"authenticated"}', :'a1'), false);
select tests.eq((select message like '%đơn đặt riêng%' from public.moderate_recipes(array['rcp_mt_2'], 'delete')), true, 'giữ công thức gắn với đơn đặt riêng');

reset role;
select set_config('request.jwt.claims', '', false);
update public.custom_requests set recipe_id = (select recipe_id from _q) where id = (select id from _q);
delete from public.recipes where id like 'rcp_mt_%';
delete from public.safety_warnings where target_id like 'rcp_mt_%';
delete from public.moderation_events where entity_id like 'rcp_mt_%';
delete from public.notifications where link like '/recipes/rcp-mt-%' or title like '%rcp_mt_%';
delete from public.author_follows where follower_id = :'c2' and author_id = :'c1';
drop table _r, _q;
\o
