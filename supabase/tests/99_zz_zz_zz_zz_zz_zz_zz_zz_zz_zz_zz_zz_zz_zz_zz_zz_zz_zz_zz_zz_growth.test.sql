-- Kiểm thử liên kết tóm tắt, số tài khoản quay lại, tạo tài khoản theo kênh và bằng chứng đồng ý nhận bản tin.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

begin;
reset role;
select set_config('request.jwt.claims', '', true);
create function pg_temp.la(p text) returns void language sql as
  $$select set_config('request.jwt.claims', format('{"sub":"00000000-0000-0000-0000-0000000f%s","role":"authenticated"}', p), true)$$;
insert into auth.users (id, email, raw_user_meta_data)
select ('00000000-0000-0000-0000-0000000f' || n)::uuid, 'gr' || n || '@test', '{}' from unnest(array['8a01','8b01','8c01','8d01']) n;
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000f8a01';

-- ---- Liên kết tóm tắt
create temp table t (k text primary key, v text);
grant all on t to anon, authenticated;
set local role authenticated;
select pg_temp.la('8b01');
insert into t values ('id', (public.start_label_analysis('Aqua, Glycerin, Niacinamide') ->> 'id'));
insert into t values ('code', public.share_label((select v from t where k = 'id')::bigint,
  '{"score":88,"total":3,"known":3,"notable":1,"banned":0,"allergens":1,"skin":{"oily":70,"dry":"x","sensitive":999,"la":50},"keys":["ing_glycerin","khong-co","ing_niacinamide","ing_glycerin"],"ten":"Lan"}'));
select tests.ok((select v from t where k = 'code') ~ '^[a-z0-9]{10}$', 'mã liên kết đúng dạng');
select tests.eq(public.share_label((select v from t where k = 'id')::bigint, '{"score":90,"total":3,"known":3,"notable":0,"banned":0,"allergens":0,"skin":{"oily":71},"keys":["ing_glycerin"]}'),
  (select v from t where k = 'code'), 'chia sẻ lại cùng nhãn thì giữ nguyên liên kết');
select tests.throws($$select public.share_label((select v from t where k = 'id')::bigint, '{"score":101,"total":3,"known":3,"notable":0,"banned":0,"allergens":0,"skin":{},"keys":[]}')$$, 'label_shares_score_check', 'điểm quá 100 bị từ chối');
select tests.throws($$insert into public.label_shares (code, analysis_id, user_id, total, known, notable, banned, allergens, skin, key_ids) values ('aaaaaaaaaa', 1, auth.uid(), 1, 1, 0, 0, 0, '{}', '{}')$$, 'permission denied', 'không ghi thẳng vào bảng');
select pg_temp.la('8c01');
select tests.throws($$select public.share_label((select v from t where k = 'id')::bigint, '{"total":1,"known":1,"notable":0,"banned":0,"allergens":0}')$$, 'Không tìm thấy nhãn', 'không chia sẻ được nhãn của người khác');
select tests.eq((select count(*) from public.label_shares), 0::bigint, 'không thấy liên kết của người khác');
delete from public.label_shares;

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select tests.eq(public.label_share((select v from t where k = 'code')) ->> 'score', '90', 'khách có liên kết đọc được bản tóm tắt');
select tests.eq((select string_agg(k, ',' order by k) from jsonb_object_keys(public.label_share((select v from t where k = 'code'))) k), 'allergens,banned,keys,known,notable,score,skin,total', 'không lộ người chia sẻ, mã nhãn hay bảng thành phần');
select tests.ok(public.label_share('khongco123') is null, 'mã sai thì trống');
select tests.throws($$select count(*) from public.label_shares$$, 'permission denied', 'khách không liệt kê được các liên kết');
select tests.throws($$select public.share_label(1, '{}')$$, 'permission denied', 'khách không tạo được liên kết');

set local role authenticated;
select pg_temp.la('8b01');
select public.share_label((select v from t where k = 'id')::bigint, '{"score":88,"total":3,"known":3,"notable":1,"banned":0,"allergens":1,"skin":{"oily":70,"dry":"x","sensitive":999,"la":50},"keys":["ing_glycerin","khong-co","ing_niacinamide","ing_glycerin"]}');
select tests.eq((select skin from public.label_shares), '{"oily":70,"sensitive":100}'::jsonb, 'chỉ nhận năm loại da, điểm 0 tới 100');
select tests.eq((select key_ids from public.label_shares), array['ing_glycerin','ing_niacinamide'], 'chỉ nhận nguyên liệu có thật, mỗi chất một lần, giữ thứ tự');
delete from public.label_shares;
select tests.ok(public.label_share((select v from t where k = 'code')) is null, 'thu hồi xong thì liên kết không mở được');
insert into t values ('code2', public.share_label((select v from t where k = 'id')::bigint, '{"total":3,"known":0,"notable":0,"banned":0,"allergens":0}'));
select tests.eq(public.label_share((select v from t where k = 'code2')) -> 'keys', '[]'::jsonb, 'nhãn chưa nhận ra chất nào vẫn chia sẻ được');
delete from public.label_analyses where id = (select v from t where k = 'id')::bigint;
select tests.ok(public.label_share((select v from t where k = 'code2')) is null, 'xoá nhãn thì liên kết mất theo');

-- ---- Bản tin: lưu nơi đăng ký và câu đã đồng ý
insert into public.newsletter_subscriptions (user_id, place, wording) values ('00000000-0000-0000-0000-0000000f8b01', 'blog', 'Tôi đồng ý');
select tests.throws($$update public.newsletter_subscriptions set wording = 'khác'$$, 'permission denied', 'bằng chứng đồng ý không sửa được');
select pg_temp.la('8c01');
select tests.throws($$insert into public.newsletter_subscriptions (user_id, place) values ('00000000-0000-0000-0000-0000000f8c01', 'la')$$, 'newsletter_subscriptions_place_check', 'nơi đăng ký phải có trong danh sách');

-- ---- Tạo tài khoản theo kênh
reset role;
select set_config('request.jwt.claims', '', true);
delete from public.ux_counts;
set local role anon;
select public.note_ux('m', '[{"p":"/","m":"join","d":"TikTok · video-1","n":1}]');
reset role;
select tests.eq((select n from public.ux_counts where metric = 'join' and detail = 'TikTok · video-1'), 1, 'đếm được tài khoản mới theo kênh');
insert into public.ux_counts select (now() at time zone 'Asia/Ho_Chi_Minh')::date, '/', 'm', m, m || ' ' || i, 1 from generate_series(1, 60) i, unnest(array['enter', 'tap']) m;

-- ---- Tài khoản còn quay lại
delete from auth.sessions;
update public.profiles set role = 'moderator' where role = 'member' and id::text not like '00000000-0000-0000-0000-0000000f8%';
-- b: 40 ngày tuổi, đăng nhập lại ngày 10, phiên làm mới lần cuối ngày 30. c: 40 ngày tuổi, chỉ vào ngày đầu. d: mới hai ngày.
update public.profiles set created_at = now() - interval '40 days' where id in ('00000000-0000-0000-0000-0000000f8b01', '00000000-0000-0000-0000-0000000f8c01');
update public.profiles set created_at = now() - interval '2 days' where id = '00000000-0000-0000-0000-0000000f8d01';
update auth.users set last_sign_in_at = now() - interval '30 days' where id = '00000000-0000-0000-0000-0000000f8b01';
insert into auth.sessions (user_id, created_at, refreshed_at) values ('00000000-0000-0000-0000-0000000f8b01', now() - interval '30 days', (now() - interval '10 days') at time zone 'UTC');
update auth.users set last_sign_in_at = now() - interval '40 days' where id = '00000000-0000-0000-0000-0000000f8c01';
update auth.users set last_sign_in_at = now() where id = '00000000-0000-0000-0000-0000000f8d01';
set local role authenticated;
select pg_temp.la('8b01');
select tests.throws($$select public.growth_stats()$$, 'Chỉ quản trị viên', 'thành viên không xem được');
select pg_temp.la('8a01');
create temp table g as select public.growth_stats() j;
select tests.eq((select j ->> 'accounts' from g), '3', 'không tính ban quản trị');
select tests.eq((select j ->> 'active' from g), '1', 'mở trang trong bảy ngày qua');
select tests.eq((select j ->> 'news' from g), '1', 'số người nhận bản tin');
select tests.eq((select j -> 'back' from g), '[{"of":2,"back":1,"week":1},{"of":2,"back":1,"week":2},{"of":2,"back":1,"week":4},{"of":0,"back":0,"week":8},{"of":0,"back":0,"week":12}]'::jsonb, 'chỉ xét tài khoản đã đủ tuổi, tính cả lần làm mới phiên');
select tests.eq((select sum((c ->> 'joined')::int) from g, jsonb_array_elements(j -> 'cohorts') c), 3::bigint, 'mỗi tài khoản thuộc một tuần');
select tests.eq((select j -> 'cohorts' -> 0 -> 'back' from g), '[null,null,null,null,null]'::jsonb, 'tuần chưa đủ thời gian thì để trống');
create temp table kq as select public.ux_stats((now() at time zone 'Asia/Ho_Chi_Minh')::date, (now() at time zone 'Asia/Ho_Chi_Minh')::date) j;
select tests.eq((select count(*) from kq, jsonb_array_elements(j -> 'rows') r where r ->> 2 = 'enter'), 60::bigint, 'nguồn tới không bị cắt ở 40 dòng');
select tests.eq((select count(*) from kq, jsonb_array_elements(j -> 'rows') r where r ->> 2 = 'tap'), 40::bigint, 'sự kiện khác vẫn giữ 40 dòng');
set local role anon;
select tests.throws($$select public.growth_stats()$$, 'permission denied', 'khách không xem được');
rollback;
\o
\echo 'ok growth'
