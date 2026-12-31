-- Danh sách thành viên cho quản trị viên: việc gấp lên trên, đúng nhóm, đúng quyền; nhắn thành viên.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

begin;
reset role;
select set_config('request.jwt.claims', '', true);
insert into auth.users (id, email, raw_user_meta_data, last_sign_in_at) values
  ('00000000-0000-0000-0000-00000000fc01', 'md-admin@test', '{"display_name":"MD Quản trị"}', now()),
  ('00000000-0000-0000-0000-00000000fc02', 'md-mod@test', '{"display_name":"MD Điều hành"}', now()),
  ('00000000-0000-0000-0000-00000000fc03', 'md-hoan@test', '{"display_name":"MD Đòi hoàn tiền"}', now()),
  ('00000000-0000-0000-0000-00000000fc04', 'md-bai@test', '{"display_name":"MD Bị báo cáo"}', now()),
  ('00000000-0000-0000-0000-00000000fc05', 'md-cho@test', '{"display_name":"MD Chờ duyệt"}', now()),
  ('00000000-0000-0000-0000-00000000fc06', 'md-lau@test', '{"display_name":"MD 100% Vắng"}', now() - interval '60 days');
create function pg_temp.u(p text) returns uuid language sql as $$ select ('00000000-0000-0000-0000-00000000fc0' || p)::uuid $$;
create function pg_temp.act(p text) returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub', pg_temp.u(p))::text, true) $$;
create function pg_temp.names(p_group text, p_q text default 'md-') returns text language sql as $$
  select coalesce(string_agg(r ->> 'display_name', ', ' order by n), '') from jsonb_array_elements(public.admin_members(p_group, p_q) -> 'rows') with ordinality x(r, n) $$;
update public.profiles set role = 'admin' where id = pg_temp.u('1');
update public.profiles set role = 'moderator' where id = pg_temp.u('2');
update public.profiles set created_at = now() - interval '90 days' where id = pg_temp.u('6');
update public.profiles set premium_until = now() + interval '5 days' where id = pg_temp.u('5');
insert into public.premium_orders (id, member_id, plan_id, months, price_vnd, status)
  select '00000000-0000-0000-0000-0000000fc0e1', pg_temp.u('3'), id, months, 77000, 'cancelled' from public.premium_plans order by id limit 1;
insert into public.refund_claims (payment_code, premium_order_id, user_id, amount_vnd, bank_name, account_number, account_name)
  select payment_code, id, member_id, 77000, 'VCB', '0011', 'MD' from public.premium_orders where id = '00000000-0000-0000-0000-0000000fc0e1';
insert into public.forum_posts (author_id, category, title, body, status) values (pg_temp.u('4'), 'question', 'Bài bị báo cáo', 'Nội dung bài viết để thử báo cáo', 'visible') returning id as post \gset
insert into public.content_reports (entity_type, entity_id, reason, reporter_id) values ('forum_post', :'post', 'spam', pg_temp.u('2'));
insert into public.recipes (id, slug, title_vi, category, product_type, status, author_id) values ('rcp_md', 'rcp-md', 'Công thức MD', 'skin_care', 'leave_on', 'draft', pg_temp.u('5'));
update public.recipes set status = 'pending_review' where id = 'rcp_md';

-- Quyền
set local role anon;
select tests.throws($$select public.admin_members()$$, 'permission denied', 'khách không xem được');
set local role authenticated;
select pg_temp.act('2');
select tests.throws($$select public.admin_members()$$, 'Chỉ quản trị viên', 'điều hành viên không xem được email thành viên');
select tests.throws($$select public.message_member('00000000-0000-0000-0000-00000000fc03', 'Chào bạn', 'Nội dung')$$, 'Chỉ quản trị viên', 'điều hành viên không nhắn được');
select tests.throws($$select * from public.member_tasks()$$, 'permission denied', 'không gọi thẳng member_tasks');

-- Thứ tự và nhóm
select pg_temp.act('1');
select tests.eq(pg_temp.names('tat-ca') like 'MD Đòi hoàn tiền, %', true, 'khiếu nại hoàn tiền đứng đầu');
select tests.eq((select string_agg((r ->> 'level'), '' order by n) from jsonb_array_elements(public.admin_members('tat-ca', 'md-') -> 'rows') with ordinality x(r, n)), '32210', 'xếp theo mức cấp thiết');
select tests.eq(position('MD Quản trị' in pg_temp.names('tat-ca')), 0, 'quản trị viên không nằm trong danh sách');
select tests.eq((select count(*) from jsonb_array_elements_text(to_jsonb(string_to_array(pg_temp.names('khieu-nai'), ', '))))::int, 2, 'có khiếu nại: người đòi hoàn tiền và người báo cáo');
select tests.eq(pg_temp.names('sap-het-goi'), 'MD Chờ duyệt', 'gói hết hạn trong 14 ngày');
select tests.eq(pg_temp.names('vang'), 'MD 100% Vắng', 'vắng quá 30 ngày');
select tests.eq(position('Vắng' in pg_temp.names('moi')), 0, 'người cũ không nằm trong nhóm mới');
select tests.eq(pg_temp.names('tat-ca', '100% vang'), 'MD 100% Vắng', 'tìm không dấu, % là chữ thường');
select tests.eq(pg_temp.names('tat-ca', 'm%d'), '', '% không phải ký tự đại diện');
select tests.eq((select r #>> '{tasks,0,kind}' from jsonb_array_elements(public.admin_members('tat-ca', 'md-bai') -> 'rows') r), 'reported', 'người có bài bị báo cáo có việc riêng');
select tests.eq((select public.admin_members('tat-ca', 'md-', 1, 2) #>> '{counts,tat-ca}'), '5', 'đếm cả nhóm, không chỉ trang đang xem');
select tests.eq(jsonb_array_length(public.admin_members('tat-ca', 'md-', 3, 2) -> 'rows'), 1, 'chia trang');

-- Báo cáo về an toàn là gấp; chờ lâu thì tăng mức
reset role;
update public.content_reports set reason = 'unsafe' where entity_id = :'post' and entity_type = 'forum_post';
select tests.eq((select level from public.member_tasks() where member = pg_temp.u('4')), 3, 'báo cáo không an toàn là gấp');
select tests.eq((select level from public.member_tasks() where member = pg_temp.u('2')), 2, 'người báo cáo: cần sớm');
update public.content_reports set created_at = now() - interval '4 days' where entity_id = :'post' and entity_type = 'forum_post';
select tests.eq((select level from public.member_tasks() where member = pg_temp.u('2')), 3, 'chờ quá 3 ngày thì thành gấp');
update public.refund_claims set status = 'refunded' where user_id = pg_temp.u('3');
select tests.eq((select count(*) from public.member_tasks() where member = pg_temp.u('3'))::int, 0, 'xử lý xong thì tự hết');

-- Nhắn thành viên
set local role authenticated;
select pg_temp.act('1');
select tests.eq(public.message_member(pg_temp.u('3'), ' Chào bạn ', 'Trang đã hoàn tiền.'), 'MD Đòi hoàn tiền', 'nhắn được');
select tests.throws($$select public.message_member('00000000-0000-0000-0000-00000000fc03', 'Chào', '')$$, 'tiêu đề', 'thiếu nội dung');
select tests.throws($$select public.message_member('00000000-0000-0000-0000-00000000fc99', 'Chào bạn', 'Nội dung')$$, 'Không tìm thấy', 'người không có thật');
reset role;
select tests.eq((select kind || '|' || title || '|' || body from public.notifications where user_id = pg_temp.u('3') and kind = 'staff'), 'staff|Chào bạn|Trang đã hoàn tiền.', 'tin tới đúng người');
select tests.eq((select actor_id from public.moderation_events where entity_id = pg_temp.u('3')::text and to_status = 'messaged'), pg_temp.u('1'), 'ghi ai đã nhắn');
rollback;
