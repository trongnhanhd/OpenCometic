-- Kiểm thử trang cộng đồng: đăng bài, tin luật chờ duyệt, trả lời, khoá, kiểm duyệt, giới hạn tần suất, RLS.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

reset role;
select set_config('request.jwt.claims', '', false);
delete from public.forum_posts;

-- Thành viên đăng thảo luận: hiện ngay; không tự ghim được
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
insert into public.forum_posts (category, title, body, ingredient_id) values ('active', 'Niacinamide 10% có quá cao?', 'Mọi người dùng bao nhiêu phần trăm?', 'ing_niacinamide');
select tests.eq((select status from public.forum_posts where title like 'Niacinamide%'), 'visible', 'thảo luận của thành viên hiện ngay');
select tests.throws($$update public.forum_posts set pinned = true$$, 'permission denied', 'thành viên không tự ghim bài');
select tests.throws($$insert into public.forum_posts (category, title, body) values ('law', 'Luật mới về mỹ phẩm', 'Nội dung')$$, 'forum_posts_news_source', 'tin luật phải có nguồn');
insert into public.forum_posts (category, title, body, source_url) values ('law', 'Thông tư mới về công bố mỹ phẩm', 'Tóm tắt điểm mới', 'https://example.gov.vn/tt');
select tests.eq((select status from public.forum_posts where category = 'law'), 'pending', 'tin luật của thành viên chờ duyệt');
select tests.throws($$insert into public.forum_posts (category, title, body, source_url) values ('news', 'Tin có nguồn lạ', 'x', 'javascript:alert(1)')$$, 'check', 'nguồn phải là http(s)');
select tests.throws($$insert into public.forum_posts (category, title, body) values ('rumor', 'Chủ đề lạ lắm', 'x')$$, 'check', 'chủ đề ngoài danh sách bị từ chối');

-- Thành viên khác không thấy tin đang chờ duyệt; khách cũng vậy
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.eq((select count(*) from public.forum_posts)::int, 1, 'thành viên khác chỉ thấy bài đang hiện');
select tests.throws($$select public.moderate_forum_post((select id from public.forum_posts limit 1), 'hidden')$$, 'Chỉ điều hành viên', 'thành viên không kiểm duyệt được');
update public.forum_posts set title = 'Bị sửa trộm bởi người khác' where category = 'active';
reset role;
select tests.eq((select title from public.forum_posts where category = 'active'), 'Niacinamide 10% có quá cao?', 'không sửa được bài của người khác');
set role authenticated;
reset role;
set role anon;
select set_config('request.jwt.claims', '', false);
select tests.eq((select count(*) from public.forum_posts)::int, 1, 'khách đọc được bài đang hiện');

-- Trả lời: đếm và thời điểm hoạt động
set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
insert into public.forum_replies (post_id, body) select id, 'Mình dùng 5% là đủ.' from public.forum_posts where category = 'active';
insert into public.forum_replies (post_id, body) select id, 'Cảm ơn!' from public.forum_posts where category = 'active';
select tests.eq((select reply_count from public.forum_posts where category = 'active'), 2, 'đếm trả lời');
reset role;
\o
select id as law_id from public.forum_posts where category = 'law' \gset
\o /dev/null
set role authenticated;
select tests.throws(format($$insert into public.forum_replies (post_id, body) values (%s, 'Trả lời tin chưa duyệt')$$, :law_id), 'row-level security', 'không trả lời bài chưa duyệt của người khác');
select tests.throws($$update public.forum_replies set status = 'hidden'$$, 'permission denied', 'thành viên không tự ẩn trả lời qua cột trạng thái');

-- Điều hành viên duyệt tin luật, ẩn trả lời, khoá bài
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
select public.moderate_forum_post((select id from public.forum_posts where category = 'law'), 'visible', 'đã đối chiếu nguồn');
select tests.eq((select status from public.forum_posts where category = 'law'), 'visible', 'điều hành viên duyệt tin luật');
select public.moderate_forum_reply((select id from public.forum_replies where body = 'Cảm ơn!'), 'hidden', 'spam');
select tests.eq((select reply_count from public.forum_posts where category = 'active'), 1, 'trả lời bị ẩn không còn được đếm');
select public.set_forum_post_flags((select id from public.forum_posts where category = 'active'), true, true);
select tests.eq((select count(*) from public.moderation_events where entity_type in ('forum_post', 'forum_reply'))::int, 2, 'ghi lịch sử kiểm duyệt');
insert into public.forum_posts (category, title, body, source_url) values ('news', 'Tin chính thức từ điều hành viên', 'Nội dung', 'https://example.com/tin');
select tests.eq((select status from public.forum_posts where category = 'news'), 'visible', 'tin của điều hành viên hiện ngay');

-- Bài đã khoá không nhận trả lời; sửa tin luật đã duyệt thì phải duyệt lại
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}', false);
select tests.throws($$insert into public.forum_replies (post_id, body) select id, 'Thêm nữa' from public.forum_posts where category = 'active'$$, 'đã khoá', 'bài đã khoá không nhận trả lời');
select tests.eq((select count(*) from public.forum_replies)::int, 2, 'người viết vẫn thấy trả lời bị ẩn của mình');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', false);
select tests.eq((select count(*) from public.forum_replies)::int, 1, 'người khác không thấy trả lời bị ẩn');
update public.forum_posts set body = 'Sửa nội dung sau khi duyệt' where category = 'law';
select tests.eq((select status from public.forum_posts where category = 'law'), 'pending', 'sửa tin luật đã duyệt thì chờ duyệt lại');

-- Giới hạn 5 bài mỗi giờ (đã có 2 bài)
insert into public.forum_posts (category, title, body) values ('question', 'Câu hỏi số một', 'x'), ('question', 'Câu hỏi số hai', 'x'), ('question', 'Câu hỏi số ba', 'x');
select tests.throws($$insert into public.forum_posts (category, title, body) values ('question', 'Câu hỏi số bốn', 'x')$$, 'quá nhanh', 'giới hạn 5 bài mỗi giờ');

-- Tác giả xoá bài của mình, trả lời đi theo
delete from public.forum_posts where category = 'active';
reset role;
select set_config('request.jwt.claims', '', false);
select tests.eq((select count(*) from public.forum_replies)::int, 0, 'xoá bài xoá luôn trả lời');
delete from public.forum_posts;
