-- Kiểm thử giải mã nhãn (5 lượt/tháng cho gói Miễn phí) và quy tắc lời quảng cáo.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.label_analyses;
update public.profiles set premium_until = null where id in ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000c2');

-- Khách không giải mã được
set role anon;
select tests.throws($$select public.start_label_analysis('Aqua, Glycerin')$$, 'permission', 'khách không gọi được hàm giải mã');
select tests.throws($$select * from public.label_analyses$$, 'permission', 'khách không đọc được lượt giải mã');
select tests.ok((select count(*) from public.claim_rules) >= 15, 'khách đọc được quy tắc lời quảng cáo');

-- Gói Miễn phí: 5 nhãn khác nhau mỗi tháng
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select public.start_label_analysis('Aqua, Glycerin, Niacinamide, Phenoxyethanol');
select public.start_label_analysis('Aqua, Glycerin, Panthenol');
select public.start_label_analysis('Aqua, Butylene Glycol, Niacinamide');
select public.start_label_analysis('Aqua, Propanediol');
select public.start_label_analysis('Aqua, Aloe Barbadensis Leaf Juice');
select tests.eq((public.my_label_quota() ->> 'used')::int, 5, 'đã dùng 5 lượt');
select tests.eq((public.my_label_quota() ->> 'limit')::int, 5, 'giới hạn gói Miễn phí là 5');
select tests.throws($$select public.start_label_analysis('Aqua, Glycerin, Urea')$$, '5 nhãn mỗi tháng', 'nhãn thứ 6 bị chặn');
-- Nhãn đã giải mã (khác khoảng trắng, hoa thường) không tính thêm
select tests.ok((public.start_label_analysis('  aqua,  GLYCERIN, Panthenol ') ->> 'reused')::boolean, 'giải mã lại nhãn cũ trong tháng không tốn lượt');
select tests.eq((public.my_label_quota() ->> 'used')::int, 5, 'vẫn 5 lượt sau khi mở lại');
select tests.throws($$insert into public.label_analyses (month, label_hash, label_text) values (current_date, 'x', 'Aqua')$$, 'permission', 'không ghi lượt trực tiếp');
select tests.throws($$update public.label_analyses set month = '2000-01-01'$$, 'permission', 'không sửa tháng để lách hạn mức');

-- Người khác không thấy nhãn của mình
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.label_analyses)::int, 0, 'không thấy nhãn của người khác');
select tests.eq((public.my_label_quota() ->> 'used')::int, 0, 'hạn mức tính riêng từng người');

-- Gói Pro: không giới hạn
reset role;
select set_config('request.jwt.claims', '', false);
update public.profiles set premium_until = now() + interval '30 days' where id = '00000000-0000-0000-0000-0000000000c1';
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.ok(public.my_label_quota() -> 'limit' = 'null'::jsonb, 'gói Pro không giới hạn');
select tests.ok(not (public.start_label_analysis('Aqua, Glycerin, Urea') ->> 'reused')::boolean, 'gói Pro giải mã nhãn thứ 6');

-- Quy tắc lời quảng cáo: mẫu chạy được trên PostgreSQL
select tests.ok(exists (select 1 from public.claim_rules where id = 'drug_treat' and 'Serum đặc trị mụn ẩn' ~* pattern), 'bắt “đặc trị mụn”');
select tests.ok(exists (select 1 from public.claim_rules where id = 'drug_bio' and 'Kháng khuẩn, làm dịu' ~* pattern), 'bắt “kháng khuẩn”');
select tests.ok(not exists (select 1 from public.claim_rules where kind = 'drug' and 'Giúp da trông sạch thoáng, dịu nhẹ' ~* pattern), 'lời chăm sóc bình thường không bị bắt');
select tests.ok(exists (select 1 from public.claim_rules where id = 'sunscreen' and 'Kem SPF 50 PA+++' ~* pattern), 'bắt lời chống nắng');
select tests.throws($$insert into public.claim_rules (id, kind, pattern, message_vi) values ('x', 'drug', 'x', 'x')$$, 'row-level security', 'thành viên không thêm quy tắc');

-- Lời quảng cáo của công thức: chỉ tác giả (bản nháp) hoặc ban quản trị
select tests.throws($$select public.save_recipe_claim((select id from public.recipes where status = 'published' limit 1), 'Dưỡng ẩm')$$, 'không sửa được', 'người khác không sửa lời quảng cáo');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', false);
select public.save_recipe_claim((select id from public.recipes where status = 'published' order by id limit 1), '  Dưỡng ẩm nhẹ  ');
select tests.eq((select label_claim_vi from public.recipes where status = 'published' order by id limit 1), 'Dưỡng ẩm nhẹ', 'ban quản trị lưu lời quảng cáo');
select tests.throws($$select public.save_recipe_claim((select id from public.recipes order by id limit 1), repeat('a', 501))$$, '500', 'lời quảng cáo tối đa 500 ký tự');

reset role;
select set_config('request.jwt.claims', '', false);
update public.recipes set label_claim_vi = null;
update public.profiles set premium_until = null where id = '00000000-0000-0000-0000-0000000000c1';
delete from public.label_analyses;
\o
