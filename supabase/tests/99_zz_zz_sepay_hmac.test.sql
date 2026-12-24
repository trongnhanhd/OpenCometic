-- Webhook SePay ký HMAC-SHA256: chữ ký, hạn 5 phút, chống ghi trùng, và quyền xem khoá.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
-- Mẫu thử RFC 4231 (trường hợp 1, 2, 6: khoá dài hơn 64 byte) và một nghìn khoá ngẫu nhiên so với pgcrypto
select tests.eq(encode(public.hmac_sha256(decode(repeat('0b', 20), 'hex'), 'Hi There'), 'hex'), 'b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7', 'RFC 4231 mẫu 1');
select tests.eq(encode(public.hmac_sha256('Jefe', 'what do ya want for nothing?'), 'hex'), '5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843', 'RFC 4231 mẫu 2');
select tests.eq(encode(public.hmac_sha256(decode(repeat('aa', 131), 'hex'), 'Test Using Larger Than Block-Size Key - Hash Key First'), 'hex'), '60e431591ee0b67f0d8a26aacbf5b77f8e0bc6213728c5140546040f0ee37f54', 'RFC 4231 mẫu 6');
select tests.ok(bool_and(public.hmac_sha256(k, m) = public.hmac(m, k, 'sha256')), 'trùng pgcrypto với khoá ngẫu nhiên')
  from (select public.gen_random_bytes(1 + n % 130) as k, public.gen_random_bytes(1 + n) as m from generate_series(1, 1000) n) x;

create function pg_temp.sign(p_body text, p_ts text, p_secret text default 'khoa-hmac-thu-nghiem-0123456789abcdef') returns text language sql as $$
  select 'sha256=' || encode(public.hmac(p_ts || '.' || p_body, p_secret, 'sha256'), 'hex')
$$;
select extract(epoch from now())::bigint::text as ts, (extract(epoch from now())::bigint - 400)::text as old, (extract(epoch from now())::bigint + 400)::text as future \gset
insert into public.premium_orders (member_id, plan_id, months, price_vnd) values ('00000000-0000-0000-0000-0000000000c2', 'month_1', 1, 49000) returning id as oid, payment_code as pc \gset
select format('{"id": 9901,  "transferType":"in","transferAmount":49000,"content":"Thanh toán %s"}', :'pc') as body \gset
select coalesce(premium_until, now()) as before from public.profiles where id = '00000000-0000-0000-0000-0000000000c2' \gset

select tests.throws($$select public.set_sepay_hmac_secret('ngan')$$, 'ít nhất 32', 'khoá ngắn bị từ chối');
delete from vault.secrets where name = 'sepay_hmac_secret';
select tests.throws(format('select public.sepay_ingest_signed(%L, %L, %L)', :'body', pg_temp.sign(:'body', :'ts'), :'ts'), 'forbidden', 'chưa đặt khoá thì từ chối mọi yêu cầu');
select public.set_sepay_hmac_secret('khoa-cu-se-bi-thay-0123456789abcdefgh');
select public.set_sepay_hmac_secret('khoa-hmac-thu-nghiem-0123456789abcdef');
select tests.eq((select count(*) from vault.secrets where name = 'sepay_hmac_secret'), 1::bigint, 'đặt lại thì thay khoá cũ');

set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
select tests.throws(format('select public.sepay_ingest_signed(%L, %L, %L)', :'body', pg_temp.sign(:'body', :'ts', 'khoa-cu-se-bi-thay-0123456789abcdefgh'), :'ts'), 'forbidden', 'chữ ký bằng khoá cũ bị từ chối');
select tests.throws(format('select public.sepay_ingest_signed(%L, %L, %L)', replace(:'body', '49000', '99000'), pg_temp.sign(:'body', :'ts'), :'ts'), 'forbidden', 'sửa số tiền thì chữ ký sai');
select tests.throws(format('select public.sepay_ingest_signed(%L, %L, %L)', :'body', pg_temp.sign(:'body', :'old'), :'ts'), 'forbidden', 'sửa thời điểm thì chữ ký sai');
select tests.throws(format('select public.sepay_ingest_signed(%L, %L, %L)', :'body', pg_temp.sign(:'body', :'old'), :'old'), 'quá 5 phút', 'gửi lại sau 5 phút bị từ chối');
select tests.throws(format('select public.sepay_ingest_signed(%L, %L, %L)', :'body', pg_temp.sign(:'body', :'future'), :'future'), 'quá 5 phút', 'thời điểm ở tương lai bị từ chối');
select tests.throws(format('select public.sepay_ingest_signed(%L, null, null)', :'body'), 'forbidden', 'thiếu chữ ký bị từ chối');
select tests.throws(format('select public.sepay_apply(%L)', :'body'), 'permission denied', 'không gọi thẳng được phần xử lý tiền');
select tests.throws($$select public.set_sepay_hmac_secret('khoa-cua-khach-0123456789abcdefghijkl')$$, 'permission denied', 'khách không đặt được khoá');
select tests.throws('select * from vault.decrypted_secrets', 'permission denied', 'khách không đọc được khoá');
select tests.eq(public.sepay_ingest_signed(:'body', pg_temp.sign(:'body', :'ts'), :'ts'), 'applied', 'chữ ký đúng, đủ tiền thì kích hoạt');
select tests.eq(public.sepay_ingest_signed(:'body', upper(pg_temp.sign(:'body', :'ts')), :'ts'), 'duplicate', 'SePay gọi lại không xử lý lần hai');
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.throws($$select public.set_sepay_hmac_secret('khoa-cua-thanh-vien-0123456789abcdef')$$, 'Chỉ admin', 'thành viên không đặt được khoá');
reset role;
select set_config('request.jwt.claims', '', false);
select tests.eq((select status from public.premium_orders where id = :'oid'), 'paid', 'đơn chuyển sang đã trả');
select tests.eq((select premium_until from public.profiles where id = '00000000-0000-0000-0000-0000000000c2'), greatest(:'before'::timestamptz, now()) + interval '1 month', 'cộng đúng một tháng, một lần') where :'before'::timestamptz > now();
select tests.eq((select count(*) from public.bank_transactions where provider_id = '9901'), 1::bigint, 'giao dịch ghi đúng một lần');
select tests.eq((select array_agg(tablename::text order by tablename) from pg_publication_tables where pubname = 'supabase_realtime'), '{custom_requests,kit_orders,premium_orders}'::text[], 'Realtime phát ba bảng đơn');
\o
\echo 'TẤT CẢ KIỂM THỬ (WEBHOOK SEPAY KÝ HMAC) ĐẠT'
