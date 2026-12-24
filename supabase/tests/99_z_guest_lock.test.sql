-- Khách đọc được trọn công thức mở đang đăng; bản nháp, công thức Pro và độc quyền vẫn khoá bằng RLS.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
-- Một công thức mở đang đăng, đổi tạm sang Pro và độc quyền ở dưới
select i.recipe_id as r from public.recipe_items i join public.recipes x on x.id = i.recipe_id join public.recipe_steps s on s.recipe_id = x.id
  where x.status = 'published' and x.visibility = 'public' order by 1 limit 1 \gset
select coalesce((select id from public.recipes where status in ('draft', 'pending_review', 'rejected') and exists (select 1 from public.recipe_items where recipe_id = recipes.id) limit 1), '') as nhap \gset

set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
select tests.ok((select count(*) > 0 and bool_and(percentage is not null) from public.recipe_items where recipe_id = :'r'), 'khách đọc được tỷ lệ của công thức mở');
select tests.ok((select count(*) > 0 and bool_and(text_vi <> '') from public.recipe_steps where recipe_id = :'r'), 'khách đọc được lời các bước');
select tests.ok((select count(*) > 0 from (select temp_min, temp_max, name_vi from public.recipe_phases where recipe_id = :'r') x), 'khách đọc được nhiệt độ pha');
select tests.eq((select count(*) from public.recipe_items i join public.recipes x on x.id = i.recipe_id where x.status not in ('published', 'archived') or x.visibility <> 'public')::int, 0, 'khách không thấy dòng nào của bản chưa đăng, công thức Pro hay độc quyền');
select tests.eq((select count(*) from public.recipe_items where recipe_id = :'nhap')::int, 0, 'khách không đọc được tỷ lệ của bản nháp');
select tests.throws($$update public.recipe_items set percentage = 1$$, 'permission denied', 'khách không sửa được công thức');
select tests.throws($$select * from public.validate_recipe('rcp_x')$$, 'permission denied', 'khách không gọi được kiểm tra tự động');

begin;
reset role;
set local session_replication_role = replica;
update public.recipes set visibility = 'premium', license = 'PREMIUM-MEMBERS' where id = :'r';
set local role anon;
select tests.eq((select count(*) from public.recipe_items where recipe_id = :'r')::int + (select count(*) from public.recipe_steps where recipe_id = :'r')::int + (select count(*) from public.recipe_phases where recipe_id = :'r')::int, 0, 'chuyển sang Pro thì khách hết thấy tỷ lệ, bước và pha');
reset role;
update public.recipes set visibility = 'exclusive', license = 'PERSONAL-USE-ONLY' where id = :'r';
set local role anon;
select tests.eq((select count(*) from public.recipe_items where recipe_id = :'r')::int + (select count(*) from public.recipe_steps where recipe_id = :'r')::int, 0, 'công thức độc quyền: khách không thấy gì');
rollback;

reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.ok((select count(*) > 0 from public.recipe_items where percentage > 0), 'thành viên vẫn đọc được tỷ lệ');
select tests.ok((select count(*) > 0 from public.recipe_steps where text_vi <> ''), 'thành viên vẫn đọc được các bước');

-- Tên mặc định của tài khoản mới
reset role;
select set_config('request.jwt.claims', '', false);
begin;
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000fa01', 'minh.thu+shop@vidu.com', '{}'),
  ('00000000-0000-0000-0000-00000000fa02', 'an@vidu.com', '{"full_name":"An Nguyễn"}'),
  ('00000000-0000-0000-0000-00000000fa03', null, '{}');
select tests.eq((select display_name from public.profiles where id = '00000000-0000-0000-0000-00000000fa01'), 'minh.thu', 'đăng nhập bằng email: tên là phần trước @');
select tests.eq((select display_name from public.profiles where id = '00000000-0000-0000-0000-00000000fa02'), 'An Nguyễn', 'đăng nhập Google: giữ tên của Google');
select tests.eq((select display_name from public.profiles where id = '00000000-0000-0000-0000-00000000fa03'), 'Thành viên 000000', 'không có email thì dùng tên chung');
rollback;
