-- Kiểm thử phễu đăng ký: ai ghi, ai đọc được, gắn vào tài khoản theo email, và số liệu theo kênh.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

begin;
reset role;
select set_config('request.jwt.claims', '', true);
create function pg_temp.la(p text) returns void language sql as
  $$select set_config('request.jwt.claims', format('{"sub":"00000000-0000-0000-0000-0000000f%s","role":"authenticated"}', p), true)$$;
create function pg_temp.lead(p_email text, p_more jsonb default '{}') returns uuid language sql as
  $$select public.save_campaign_lead('khoa-phieu-0123456789abcdef0123456789', '{"segment":"personal_user","answers":{"skin":"oily"},"formula":"gel-duong-am-khong-dau","name":"Lan","wording":"Tôi đồng ý lưu thông tin này"}'::jsonb || jsonb_build_object('email', p_email) || p_more)$$;
grant execute on function pg_temp.la(text), pg_temp.lead(text, jsonb) to anon, authenticated;
insert into auth.users (id, email, raw_user_meta_data)
select ('00000000-0000-0000-0000-0000000f' || n)::uuid, m, '{}' from (values ('8a01', 'ph-admin@test.vn'), ('8b01', 'Ph-Lan@test.vn'), ('8c01', 'ph-hoa@test.vn')) v(n, m);
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000f8a01';
select public.set_email_outbox_key('khoa-phieu-0123456789abcdef0123456789');
delete from public.campaign_leads;

-- Khách: chỉ ghi được qua hàm có khoá
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select tests.throws($$select public.save_campaign_lead('sai-khoa', '{}')$$, 'forbidden', 'không có khoá máy chủ thì không ghi được');
select tests.throws($$select * from public.campaign_leads$$, 'permission denied', 'khách không đọc được');
select tests.throws($$insert into public.campaign_leads (segment, formula, name, email, wording) values ('learner', 'abc', 'x', 'a@b.vn', 'Tôi đồng ý lưu')$$, 'permission denied', 'khách không ghi thẳng được');
select tests.throws($$select public.campaign_report()$$, 'permission denied', 'khách không xem được số liệu');
select tests.throws($$select public.claim_campaign_leads()$$, 'permission denied', 'khách không nhận đăng ký về mình được');
select pg_temp.lead(' Ph-LAN@test.vn ', '{"channel":"TikTok · video-1"}');
select pg_temp.lead('ph-lan@test.vn', '{"channel":"Facebook"}');
select pg_temp.lead('ph-hoa@test.vn', '{"segment":"spa_brand","phone":"0912345678","contact_ok":true,"channel":"Zalo"}');
select tests.throws($$select pg_temp.lead('khong-phai-email')$$, 'campaign_leads_email_check', 'email sai bị từ chối');
select tests.throws($$select pg_temp.lead('ph-x@test.vn', '{"phone":"0912345678"}')$$, 'campaign_leads_check', 'có số điện thoại mà chưa đồng ý liên hệ thì không lưu');
select tests.throws($$select pg_temp.lead('ph-x@test.vn', '{"segment":"admin"}')$$, 'campaign_leads_segment_check', 'nhóm lạ bị từ chối');
select tests.throws($$select pg_temp.lead('ph-x@test.vn', '{"wording":""}')$$, 'campaign_leads_wording_check', 'không có câu đồng ý thì không lưu');
do $$ begin for i in 1..5 loop perform pg_temp.lead('ph-nhieu@test.vn'); end loop; end $$;
select tests.throws($$select pg_temp.lead('PH-nhieu@test.vn')$$, '5 công thức', 'một email tối đa 5 lần mỗi ngày');
select tests.eq((select zalo from public.campaign_settings), null::text, 'khách đọc được cài đặt công khai');
select tests.throws($$update public.campaign_settings set zalo = '0912345678'$$, 'permission denied', 'khách không sửa được cài đặt');

-- Thành viên: chỉ thấy đăng ký bằng email của mình, sau khi nhận về
set local role authenticated;
select pg_temp.la('8b01');
select tests.eq((select count(id) from public.campaign_leads), 0::bigint, 'chưa nhận về thì chưa thấy');
select tests.eq(public.claim_campaign_leads(), 2, 'nhận về mọi đăng ký bằng email của mình, không phân biệt chữ hoa');
select tests.eq(public.claim_campaign_leads(), 0, 'gọi lại thì không đổi gì');
select tests.eq((select count(id) from public.campaign_leads), 2::bigint, 'thấy đăng ký của mình');
select tests.throws($$select note from public.campaign_leads$$, 'permission denied', 'không đọc được ghi chú của ban quản trị');
update public.campaign_leads set status = 'won' where user_id = auth.uid();
select tests.throws($$update public.campaign_leads set channel = 'Zalo'$$, 'permission denied', 'không sửa được kênh');
select tests.throws($$select public.campaign_report()$$, 'Chỉ quản trị viên', 'thành viên không xem được số liệu');
update public.campaign_settings set zalo = '0999999999';
select pg_temp.la('8c01');
select public.claim_campaign_leads();
select tests.eq((select count(id) from public.campaign_leads), 1::bigint, 'không thấy đăng ký của người khác');

-- Quản trị viên
reset role;
select tests.eq((select count(*) from public.campaign_leads where status = 'won'), 0::bigint, 'thành viên không tự đổi được tình trạng');
select tests.eq((select zalo from public.campaign_settings), null::text, 'thành viên không sửa được cài đặt');
select tests.eq((select count(*) from public.notifications where user_id = '00000000-0000-0000-0000-0000000f8a01' and link = '/admin/chien-dich'), 1::bigint, 'có Spa đăng ký thì báo quản trị viên');
-- Một đơn trước khi đăng ký, một đơn sau: chỉ đơn sau mới tính cho kênh
insert into public.premium_orders (member_id, plan_id, months, price_vnd, status, paid_at) values
  ('00000000-0000-0000-0000-0000000f8b01', 'month_12', 12, 1990000, 'paid', now() + interval '1 hour'),
  ('00000000-0000-0000-0000-0000000f8b01', 'month_1', 1, 199000, 'paid', now() - interval '9 days'),
  ('00000000-0000-0000-0000-0000000f8c01', 'month_12', 12, 1990000, 'pending', null);
update public.campaign_leads set created_at = created_at - interval '1 minute' where channel like 'TikTok%';
set local role authenticated;
select pg_temp.la('8a01');
select tests.eq((select jsonb_agg(c order by c ->> 'channel') from jsonb_array_elements(public.campaign_report(30) -> 'channels') c where c ->> 'channel' <> 'Vào thẳng'),
  '[{"vnd":1990000,"leads":1,"buyers":1,"channel":"TikTok · video-1","segment":"personal_user","verified":1},{"vnd":0,"leads":1,"buyers":0,"channel":"Zalo","segment":"spa_brand","verified":1}]'::jsonb,
  'mỗi người tính cho kênh đầu tiên, doanh thu chỉ gồm đơn đã trả sau khi đăng ký');
select tests.eq(jsonb_array_length(public.campaign_report(30) -> 'leads'), 8, 'danh sách có mọi lần đăng ký');
update public.campaign_leads set status = 'contacted', note = 'Đã nhắn' where channel = 'Zalo';
select tests.eq((select l ->> 'note' from jsonb_array_elements(public.campaign_report(30) -> 'leads') l where l ->> 'channel' = 'Zalo'), 'Đã nhắn', 'quản trị viên ghi chú được');
update public.campaign_settings set zalo = '0912345678', tiktok_pixel = 'CABCDEF1234567890';
select tests.throws($$update public.campaign_settings set zalo = 'https://zalo.me/1'$$, 'campaign_settings_zalo_check', 'Zalo chỉ lưu chữ số');
reset role;
select set_config('request.jwt.claims', '', true);
delete from auth.users where id = '00000000-0000-0000-0000-0000000f8b01';
select tests.eq((select count(*) from public.campaign_leads where email = 'ph-lan@test.vn'), 0::bigint, 'xoá tài khoản là xoá đăng ký');
update public.campaign_leads set created_at = now() - interval '200 days' where email = 'ph-nhieu@test.vn';
select pg_temp.lead('ph-moi@test.vn');
select tests.eq((select count(*) from public.campaign_leads where email = 'ph-nhieu@test.vn'), 0::bigint, 'đăng ký chưa xác nhận bị xoá sau 180 ngày');
rollback;
\o
\echo 'ok campaign leads'
