-- Kiểm thử quy tắc cộng đồng: thành viên bình luận "Đồng ý" ở bài quy tắc rồi mới đăng bài, bình luận, đánh giá.
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = notice;
\o /dev/null

select tests.ok(public.says_agree(x), 'tính là đồng ý: ' || x) from unnest(array['Đồng ý', 'đồng ý', 'ĐỒNG Ý', 'Em đồng ý ạ!', 'dong y', 'Dong y nhe', 'I agree.', normalize('Đồng ý', nfd)]) x;
select tests.ok(not public.says_agree(x), 'không tính là đồng ý: ' || coalesce(x, 'null')) from unnest(array['ok', '', null, 'Tôi không đồng ý', 'chưa  đồng ý', 'khong dong y', 'dong yeu', 'I disagree']) x;

alter table public.profiles alter column rules_agreed_at drop default;
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000ee01', 'quytac1@test', '{"display_name":"Quy tắc 1"}'),
  ('00000000-0000-0000-0000-00000000ee02', 'quytac2@test', '{"display_name":"Quy tắc 2"}');
delete from public.forum_posts where id = public.rules_post_id();
insert into public.forum_posts (id, author_id, category, title, body) overriding system value
  values (public.rules_post_id(), '00000000-0000-0000-0000-0000000000a1', 'discussion', 'Quy tắc cộng đồng', 'Đọc trước khi đăng bài.');
insert into public.forum_posts (author_id, category, title, body) values ('00000000-0000-0000-0000-0000000000a1', 'discussion', 'Bài thường để thử quy tắc', 'Nội dung');
create temp table bai as select max(id) id from public.forum_posts;
grant select on bai to authenticated;

set role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000ee01","role":"authenticated"}', false);
select tests.throws($$insert into public.forum_posts (category, title, body) values ('question', 'Hỏi khi chưa đồng ý', 'x')$$, 'Quy tắc cộng đồng', 'chưa đồng ý thì không đăng bài');
select tests.throws($$insert into public.forum_replies (post_id, body) select id, 'Đồng ý' from bai$$, 'Quy tắc cộng đồng', 'nói đồng ý ở bài khác không tính');
select tests.throws($$insert into public.forum_replies (post_id, body) values (public.rules_post_id(), 'Tôi không đồng ý')$$, 'Quy tắc cộng đồng', 'trả lời khác ở bài quy tắc cũng chưa được');
select tests.throws($$insert into public.comments (recipe_id, user_id, body) select id, auth.uid(), 'x' from public.recipes where status = 'published' limit 1$$, 'Quy tắc cộng đồng', 'chưa đồng ý thì không bình luận công thức');
select tests.throws($$insert into public.ratings (recipe_id, user_id, stars) select id, auth.uid(), 5 from public.recipes where status = 'published' limit 1$$, 'Quy tắc cộng đồng', 'chưa đồng ý thì không chấm sao công thức');
select tests.throws($$insert into public.ingredient_reviews (ingredient_id, stars) values ('ing_niacinamide', 5)$$, 'Quy tắc cộng đồng', 'chưa đồng ý thì không đánh giá nguyên liệu');
select tests.throws($$update public.profiles set rules_agreed_at = now() where id = auth.uid()$$, 'Quy tắc cộng đồng', 'không tự ghi cột đồng ý');
select tests.eq((select rules_agreed_at from public.profiles where id = auth.uid()), null::timestamptz, 'vẫn chưa đồng ý');

insert into public.forum_replies (post_id, body) values (public.rules_post_id(), 'Mình đồng ý');
select tests.ok((select rules_agreed_at from public.profiles where id = auth.uid()) is not null, 'bình luận đồng ý thì được ghi nhận');
insert into public.forum_replies (post_id, body) select id, 'Trả lời bài thường' from bai;
insert into public.forum_posts (category, title, body) values ('question', 'Hỏi sau khi đồng ý', 'x');
insert into public.ingredient_reviews (ingredient_id, stars) values ('ing_niacinamide', 5);
insert into public.forum_replies (post_id, body) values (public.rules_post_id(), 'Cho mình hỏi về mục 2');
select tests.eq((select count(*) from public.forum_replies where author_id = auth.uid())::int, 3, 'đồng ý rồi thì trả lời được mọi bài');

-- Người khác vẫn chưa được, và không sửa hộ được
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000ee02","role":"authenticated"}', false);
select tests.throws($$insert into public.forum_replies (post_id, body) select id, 'x' from bai$$, 'Quy tắc cộng đồng', 'đồng ý của người này không tính cho người khác');
insert into public.forum_replies (post_id, body) values (public.rules_post_id(), 'dong y');

-- Tự xoá lời đồng ý là rút lại
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000ee01","role":"authenticated"}', false);
delete from public.forum_replies where post_id = public.rules_post_id() and author_id = auth.uid() and body = 'Mình đồng ý';
select tests.eq((select rules_agreed_at from public.profiles where id = auth.uid()), null::timestamptz, 'tự xoá lời đồng ý thì phải đồng ý lại');
select tests.throws($$insert into public.forum_replies (post_id, body) select id, 'x' from bai$$, 'Quy tắc cộng đồng', 'rút lại rồi thì không trả lời được');

-- Quản trị viên dọn trả lời thì thành viên không mất quyền; ban điều hành không phải đồng ý
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', false);
delete from public.forum_replies where post_id = public.rules_post_id() and author_id = '00000000-0000-0000-0000-00000000ee02';
select tests.ok((select rules_agreed_at from public.profiles where id = '00000000-0000-0000-0000-00000000ee02') is not null, 'điều hành viên xoá trả lời không rút lời đồng ý');
insert into public.forum_replies (post_id, body) select id, 'Điều hành viên trả lời' from bai;
reset role;
select set_config('request.jwt.claims', '', false);
select tests.eq((select count(*) from public.notifications where kind = 'reply' and link like '/community/' || public.rules_post_id() || '#%' and body ilike '%đồng ý%')::int, 0, 'lời đồng ý không tạo thông báo');
select tests.eq((select count(*) from public.notifications where kind = 'reply' and link like '/community/' || public.rules_post_id() || '#%' and body like 'Cho mình hỏi%')::int, 1, 'câu hỏi ở bài quy tắc vẫn được báo');
alter table public.profiles alter column rules_agreed_at set default now();
