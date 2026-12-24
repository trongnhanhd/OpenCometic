-- Kiểm thử trang riêng: chỉ Pro/Business, tên địa chỉ, link mạng xã hội, đếm lượt mở, ẩn trang.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

begin;
reset role;
select set_config('request.jwt.claims', '', true);
create function pg_temp.act(p text) returns void language sql as
  $$select set_config('request.jwt.claims', case when p = '' then '' else format('{"sub":"00000000-0000-0000-0000-0000000fdd%s","role":"authenticated"}', p) end, true)$$;
insert into auth.users (id, email, raw_user_meta_data)
select ('00000000-0000-0000-0000-0000000fdd' || n)::uuid, 'tr' || n || '@test', '{}' from unnest(array['a1','b1','c1','d1']) n;
update public.profiles set role = 'moderator' where id = '00000000-0000-0000-0000-0000000fdda1';
update public.profiles set premium_until = now() + interval '9 days' where id in ('00000000-0000-0000-0000-0000000fddb1', '00000000-0000-0000-0000-0000000fddc1');
update public.profiles set business_until = now() + interval '9 days' where id = '00000000-0000-0000-0000-0000000fddc1';
update public.promo_settings set referral_enabled = true;

set local role authenticated;
select pg_temp.act('d1');
select tests.throws($$select public.save_my_page('tenhay', null, '{}', true)$$, 'Pro và Business', 'gói Miễn phí không có trang riêng');
select tests.throws($$insert into public.member_pages (member_id, handle) values (auth.uid(), 'tenhay')$$, 'permission denied', 'không ghi thẳng vào bảng');
select pg_temp.act('b1');
select code as ref from public.my_referral() \gset
select tests.eq(public.save_my_page(' Lan-Handmade ', 'Tự làm mỹ phẩm', '{"facebook":"https://www.facebook.com/lan","zalo":" "}', true), 'lan-handmade', 'chuẩn hoá tên');
select tests.eq((select links::text from public.member_pages), '{"facebook": "https://www.facebook.com/lan"}', 'bỏ link trống, chỉ thấy trang của mình');
select tests.throws($$select public.save_my_page('-lan', null, '{}', true)$$, 'gạch nối', 'tên sai dạng');
select tests.throws($$select public.save_my_page('opencosmetic-vn', null, '{}', true)$$, 'chính thức', 'không giả trang chính thức');
select tests.throws($$select public.save_my_page('open-cometic', null, '{}', true)$$, 'chính thức', 'không lách bằng gạch nối');
select tests.throws($$select public.save_my_page('lan', null, '{"facebook":"https://facebook.com.lua-dao.vn/x"}', true)$$, 'chưa đúng', 'link facebook giả');
select tests.throws($$select public.save_my_page('lan', null, '{"website":"javascript:alert(1)"}', true)$$, 'chưa đúng', 'chỉ nhận https');
select tests.throws($$select public.save_my_page('lan', null, '{"website":"https://facebook.com@lua-dao.vn"}', true)$$, 'chưa đúng', 'không nhận link giấu tên miền');
select tests.throws($$select public.save_my_page('lan', null, '{"la":"https://a.vn"}', true)$$, 'chưa đúng', 'kênh lạ');
select public.visit_member_page('lan-handmade', 'facebook');
select tests.eq((select count(*) from public.member_page_visits)::int, 0, 'chủ trang tự mở không tính');
select pg_temp.act('c1');
select tests.throws($$select public.save_my_page('LAN-handmade', null, '{}', true)$$, 'đã có người dùng', 'tên không trùng');
insert into public.shop_programs (commission_pct) values (15);
select public.save_my_page('tiem-c', null, '{}', false);

set local role anon;
select pg_temp.act('');
select tests.ok((select live and not business and referral_code = :'ref' and promoting is null from public.member_page('Lan-Handmade')), 'khách xem trang, có mã giới thiệu');
select tests.ok((select business and commission_pct = 15 and referral_code is null from public.member_page('tiem-c')), 'trang cửa hàng, tắt quảng bá');
select public.visit_member_page('lan-handmade', 'facebook');
select public.visit_member_page('lan-handmade', 'facebook');
select public.visit_member_page('lan-handmade', '<x>');
select public.visit_member_page('khongco', 'facebook');
select tests.throws($$select * from public.member_page_visits$$, 'permission denied', 'khách không xem số liệu');
set local role authenticated;
select pg_temp.act('b1');
select tests.eq((select string_agg(channel || visits, ',' order by channel) from public.member_page_visits), 'facebook2,khac1', 'đếm theo kênh');
select tests.throws($$select public.hide_member_page('tiem-c', 'x')$$, 'Chỉ ban quản trị', 'thành viên không ẩn trang người khác');
select pg_temp.act('a1');
select public.hide_member_page('lan-handmade', 'Giả danh người khác');
select tests.ok((select not live from public.member_page('lan-handmade')), 'ban quản trị vẫn xem trang đã ẩn');
select pg_temp.act('c1');
select tests.eq((select count(*) from public.member_page('lan-handmade'))::int, 0, 'trang ẩn không ai khác thấy');
select pg_temp.act('b1');
select public.save_my_page('lan-handmade', null, '{}', true);
select tests.ok((select hidden_reason is not null from public.member_pages), 'lưu lại không tự bỏ ẩn');
reset role;
select pg_temp.act('');
update public.member_pages set hidden_reason = null;
update public.profiles set premium_until = now() - interval '1 day' where id = '00000000-0000-0000-0000-0000000fddb1';
select tests.eq((select count(*) from public.member_page('lan-handmade'))::int, 0, 'hết gói thì trang tạm ngừng');
rollback;
