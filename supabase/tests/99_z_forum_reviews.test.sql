-- Bài đánh giá: cần đủ sao, loại và tên đối tượng; chủ đề khác không được chấm sao; đánh giá hiện ngay.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.forum_posts where title like 'Kiểm thử đánh giá%';

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);

insert into public.forum_posts (category, title, body, rating, subject_kind, subject_name, seo_description)
  values ('review', 'Kiểm thử đánh giá một sản phẩm', 'Dùng ba tháng, da dịu hơn.', 4, 'product', 'Kem dưỡng ABC', 'Tóm tắt cho tìm kiếm');
select tests.eq((select status from public.forum_posts where title = 'Kiểm thử đánh giá một sản phẩm'), 'visible', 'bài đánh giá hiện ngay, không cần duyệt');
select tests.eq((select rating::text || '/' || subject_kind from public.forum_posts where title = 'Kiểm thử đánh giá một sản phẩm'), '4/product', 'lưu được số sao và loại đối tượng');

select tests.throws($$insert into public.forum_posts (category, title, body) values ('review', 'Kiểm thử đánh giá thiếu sao', 'Nội dung')$$, 'forum_posts_review_fields', 'bài đánh giá thiếu sao bị từ chối');
select tests.throws($$insert into public.forum_posts (category, title, body, rating, subject_kind, subject_name) values ('review', 'Kiểm thử đánh giá sai sao', 'Nội dung', 9, 'product', 'X')$$, 'rating_check', 'số sao ngoài 1–5 bị từ chối');
select tests.throws($$insert into public.forum_posts (category, title, body, rating, subject_kind, subject_name) values ('review', 'Kiểm thử đánh giá sai loại', 'Nội dung', 4, 'khac', 'X')$$, 'subject_kind_check', 'loại đối tượng ngoài danh sách bị từ chối');
select tests.throws($$insert into public.forum_posts (category, title, body, rating) values ('discussion', 'Kiểm thử đánh giá sai chủ đề', 'Nội dung', 5)$$, 'forum_posts_review_fields', 'chủ đề khác không được chấm sao');

update public.forum_posts set rating = 5, subject_name = 'Kem dưỡng ABC (bản mới)' where title = 'Kiểm thử đánh giá một sản phẩm';
select tests.eq((select rating::text from public.forum_posts where title = 'Kiểm thử đánh giá một sản phẩm'), '5', 'tác giả sửa được số sao');
select tests.throws($$update public.forum_posts set subject_kind = 'shop' where title = 'Kiểm thử đánh giá một sản phẩm'$$, 'permission', 'không đổi được loại đối tượng sau khi đăng');

delete from public.forum_posts where title like 'Kiểm thử đánh giá%';
reset role;
select set_config('request.jwt.claims', '', false);
