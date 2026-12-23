-- Chủ đề Đánh giá trên trang cộng đồng, và phần mô tả cho công cụ tìm kiếm.
--
-- Đánh giá là một bài viết bình thường nhưng có chấm sao và nói rõ đang đánh giá cái gì:
-- một hoạt chất, một sản phẩm trên thị trường, một công thức của trang, hay một cửa hàng nguyên liệu.
-- seo_description là đoạn mô tả hiện trên kết quả tìm kiếm; bỏ trống thì trang tự lấy đoạn đầu bài.

alter table public.forum_posts drop constraint forum_posts_category_check;
alter table public.forum_posts add constraint forum_posts_category_check
  check (category in ('discussion', 'question', 'recipe', 'active', 'product', 'review', 'law', 'news'));

alter table public.forum_posts
  add column rating          smallint check (rating between 1 and 5),
  add column subject_kind    text check (subject_kind in ('active', 'product', 'recipe', 'shop')),
  add column subject_name    text check (char_length(btrim(subject_name)) between 1 and 120),
  add column seo_description text check (char_length(seo_description) <= 300);

-- Bài đánh giá phải có đủ sao, loại đối tượng và tên đối tượng; bài khác thì không chấm sao
alter table public.forum_posts add constraint forum_posts_review_fields check (
  case when category = 'review'
    then rating is not null and subject_kind is not null and subject_name is not null
    else rating is null and subject_kind is null and subject_name is null
  end
);

create index forum_posts_review_idx on public.forum_posts (subject_kind, subject_name)
  where category = 'review' and status = 'visible';

grant insert (category, title, body, source_url, recipe_id, ingredient_id, rating, subject_kind, subject_name, seo_description)
  on public.forum_posts to authenticated;
grant update (title, body, source_url, rating, subject_name, seo_description)
  on public.forum_posts to authenticated;
