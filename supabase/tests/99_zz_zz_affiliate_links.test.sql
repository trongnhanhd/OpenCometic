-- Liên kết mua hàng: chỉ nhận link Shopee, Lazada; chỉ quản trị viên sửa; lượt bấm chỉ ghi qua affiliate_go().
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
select tests.ok(public.affiliate_links_ok('[]'), 'danh sách trống hợp lệ');
select tests.ok(public.affiliate_links_ok('[{"platform":"shopee","seller":"Shop A","url":"https://s.shopee.vn/abc"},{"platform":"shopee","seller":"Shop B","url":"https://vn.shp.ee/x1","active":false},{"platform":"lazada","seller":"Shop A","url":"https://www.lazada.vn/products/i1.html"}]'), 'nhận link của hai sàn');
select tests.ok(not public.affiliate_links_ok(l::jsonb), 'không nhận: ' || l) from unnest(array[
  '{}', '"x"', '[1]', '[null]',
  '[{"platform":"shopee","url":"https://shopee.vn/a"}]',
  '[{"platform":"tiki","seller":"Shop A","url":"https://tiki.vn/a"}]',
  '[{"platform":"shopee","seller":"Shop A","url":"http://shopee.vn/a"}]',
  '[{"platform":"shopee","seller":"Shop A","url":"https://shopee.vn.evil.com/a"}]',
  '[{"platform":"shopee","seller":"Shop A","url":"https://evilshopee.vn/a"}]',
  '[{"platform":"shopee","seller":"Shop A","url":"https://shopee.vn@evil.com/a"}]',
  '[{"platform":"shopee","seller":"Shop A","url":"https://www.lazada.vn/a"}]',
  '[{"platform":"lazada","seller":"Shop A","url":"https://lazada.vn/a","active":"no"}]',
  '[{"platform":"lazada","seller":"Shop A","url":"https://lazada.vn/a"},{"platform":"lazada","seller":"shop a","url":"https://lazada.vn/b"}]',
  '[{"platform":"web","seller":"Shop A","url":"http://shop-a.vn/a"}]',
  '[{"platform":"web","seller":"Shop A","url":"https://shopee.vn.evil.com/a"}]',
  '[{"platform":"web","seller":"Shop A","url":"https://10.0.0.1/a"}]',
  '[{"platform":"web","seller":"Shop A","url":"https://shop-a.vn@evil.com/a"}]',
  '[{"platform":"lazada","seller":"Shop A","url":"https://lazada.vn/a","price_vnd":"45000"}]',
  '[{"platform":"lazada","seller":"Shop A","url":"https://lazada.vn/a","price_vnd":0}]',
  '[{"platform":"lazada","seller":"Shop A","url":"https://lazada.vn/a","price_vnd":45000.5}]',
  '[{"platform":"lazada","seller":"Shop A","url":"https://lazada.vn/a","pack_g":0}]',
  '[{"platform":"lazada","seller":"Shop A","url":"https://lazada.vn/a","pack_g":-5}]',
  '[{"platform":"lazada","seller":"Shop A","url":"https://lazada.vn/a","priced_on":"30/12/2026"}]'
]) l;
select tests.ok(public.affiliate_links_ok('[{"platform":"web","seller":"Shop A","url":"https://www.shop-a.vn/san-pham/glycerin?ref=oc"}]'), 'nhận website riêng của shop');
select tests.ok(public.affiliate_links_ok('[{"platform":"shopee","seller":"Shop A","url":"https://s.shopee.vn/abc","price_vnd":45000,"pack_g":100,"priced_on":"2026-12-30"},{"platform":"shopee","seller":"Shop B","url":"https://s.shopee.vn/x","price_vnd":9000,"pack_g":0.5}]'), 'nhận link kèm giá, cỡ gói và ngày xem giá');

begin;
select id as ing, coalesce(updated_at::text, 'trống') as upd from public.ingredients where status = 'approved' order by id limit 1 \gset
update public.ingredients set affiliate_links = '[{"platform":"shopee","seller":"Shop A","url":"https://s.shopee.vn/abc"},{"platform":"lazada","seller":"Shop B","url":"https://www.lazada.vn/b","active":false}]' where id = :'ing';
select tests.ok((select coalesce(updated_at::text, 'trống') = :'upd' from public.ingredients where id = :'ing'), 'đổi link mua không đổi ngày sửa của trang');
insert into public.ingredients (id, name_vi, inci_name, functions, status, affiliate_links) values ('ing_cho_duyet', 'Chờ duyệt', 'Pending', '{active}', 'pending_review', '[{"platform":"shopee","seller":"Shop A","url":"https://s.shopee.vn/abc"}]');
select id as eq from public.equipment order by id limit 1 \gset
update public.equipment set affiliate_links = '[{"platform":"lazada","seller":"Shop C","url":"https://www.lazada.vn/can"}]' where id = :'eq';

set role anon;
select tests.eq(public.affiliate_go(:'ing', 'shopee', 'shop a', 'lab'), 'https://s.shopee.vn/abc', 'trả link đích, không phân biệt hoa thường');
select public.affiliate_go(:'ing', 'shopee', 'Shop A', 'lab');
select public.affiliate_go(:'ing', 'shopee', 'Shop A', 'inci');
select public.affiliate_go(:'ing', 'shopee', 'Shop A', 'chỗ lạ');
select public.affiliate_go(:'ing', 'shopee', 'Shop A', s) from unnest(array['ingredient', 'recipe', 'basket']) s;
select tests.eq(public.affiliate_go(:'eq', 'lazada', 'Shop C', 'lab', 'equipment'), 'https://www.lazada.vn/can', 'dụng cụ cũng có link');
select tests.ok(public.affiliate_go(:'ing', 'lazada', 'Shop B') is null, 'link đã tắt thì không trả');
select tests.ok(public.affiliate_go(:'ing', 'shopee', 'Shop lạ') is null, 'nhà bán không có thì không trả');
select tests.ok(public.affiliate_go('ing_cho_duyet', 'shopee', 'Shop A') is null, 'nguyên liệu chưa duyệt thì không trả');
select tests.throws('select count(*) from public.affiliate_clicks', 'permission denied', 'khách không xem được lượt bấm');
select tests.throws($$insert into public.affiliate_clicks (day, item_kind, item_id, platform, seller, source) values (current_date, 'ingredient', 'x', 'shopee', 'A', 'lab')$$, 'permission denied', 'khách không tự ghi lượt bấm');
select tests.throws($$update public.ingredients set affiliate_links = '[]'$$, 'permission denied', 'khách không sửa được link');

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);
select tests.eq((select count(*) from public.affiliate_clicks)::int, 0, 'thành viên thường không thấy lượt bấm');
update public.ingredients set affiliate_links = '[]' where id = :'ing';
select tests.eq((select jsonb_array_length(affiliate_links) from public.ingredients where id = :'ing'), 2, 'thành viên thường không sửa được link');

reset role;
select set_config('request.jwt.claims', '', true);
select tests.eq((select string_agg(source || ':' || clicks, ' ' order by source) from public.affiliate_clicks where item_id = :'ing'), 'basket:1 inci:1 ingredient:1 lab:2 other:1 recipe:1', 'cộng dồn theo nơi bấm');
select tests.eq((select count(*) from public.affiliate_clicks)::int, 7, 'lượt không có link thì không đếm');
rollback;
