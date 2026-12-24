-- Tìm và lọc công thức trong một lần gọi, quyền đọc công thức Pro nhanh hơn, và bảng Top 10 nguyên liệu dựng sẵn.
--
--   1. Chỉ mục: không thêm gì. Bộ lọc đọc bảng recipe_facets, đã có chỉ mục GIN cho loại da, khu vực, tag và chỉ mục nhiều cột
--      cho nhóm, độ khó, điểm sao (20270115000000). GIN đặt trên recipes không dùng được vì RLS, xem đầu tệp đó.
--   2. search_recipes(): trả về {"total_count": …, "items": […]}.
--   3. Quyền Pro: thời hạn nằm ở profiles.premium_until, chỉ hệ thống đơn hàng ghi được. Bốn bảng chi tiết đã chặn sẵn;
--      ở đây chỉ đổi cách gọi để kiểm quyền một lần cho cả câu truy vấn thay vì một lần mỗi dòng.
--   4. mv_top_ingredients: chỉ tính lại khi mười nguyên liệu đầu bảng thật sự đổi.

-- ---------------------------------------------------------------- tìm kiếm
-- Mẫu ILIKE cho một từ khoá: bỏ dấu, bỏ ký tự đặc biệt, thêm tên gọi khác. Phải khớp plainPatterns() trong lib/search.ts.
create function public.search_patterns(p_text text)
returns text[] language sql immutable parallel safe set search_path = '' as $$
  with k as (
    select '%' || t || '%' as p
      from (select btrim(regexp_replace(public.vn_fold(normalize(p_text, nfc)), '[%_,(){}*\\:."''\s]+', ' ', 'g')) as t) x
     where t <> ''
  )
  select array_agg(distinct x.p)
    from (select p from k
          union all
          select replace(k.p, s.a, s.b)
            from k join (values ('lo hoi', 'nha dam'), ('nha dam', 'lo hoi'), ('ruou beo', 'con beo'), ('con beo', 'ruou beo')) s (a, b)
              on strpos(k.p, s.a) > 0) x
$$;

-- Điểm hợp da của các công thức đang đăng. Chạy bằng quyền chủ bảng vì điểm tính từ bảng thành phần, kể cả của công thức Pro;
-- chỉ trả về điểm, không trả về thành phần (như recipes_for_skin).
create function public.recipe_skin_scores(p_skin text, p_ids text[])
returns table (recipe_id text, score integer, verdict text)
language sql stable security definer set search_path = '' as $$
  select r.id, c.score, public.skin_verdict(c.score)
    from public.recipes r
    cross join lateral public.skin_compat_core(r.id) c
   where r.id = any (p_ids)
     and r.status = 'published' and r.visibility in ('public', 'premium')
     and c.skin_type = p_skin
$$;

-- Mọi tham số đều tuỳ chọn; để null là không lọc.
--   p_region, p_tags  công thức phải có đủ mọi mục trong mảng
--   p_skin_type       chỉ giữ công thức đạt từ mức "Cân nhắc" (50 điểm) với loại da đó
--   p_sort            'name', 'rating' hoặc 'fit' (hợp da). Mặc định 'fit' khi có p_skin_type, còn lại 'name'
--   p_is_pro          true: chỉ công thức Pro, false: chỉ công thức mở
-- Trang vượt quá trang cuối vẫn có total_count đúng, items rỗng.
create function public.search_recipes(
  p_category   text    default null,
  p_skin_type  text    default null,
  p_region     text[]  default null,
  p_difficulty text    default null,
  p_tags       text[]  default null,
  p_search     text    default null,
  p_sort       text    default null,
  p_limit      integer default 12,
  p_offset     integer default 0,
  p_is_pro     boolean default null
)
returns jsonb
language plpgsql stable security invoker
set search_path = ''
-- Điều kiện nào để trống thì bộ lập kế hoạch bỏ hẳn, nhờ vậy vẫn dùng được chỉ mục
set plan_cache_mode = force_custom_plan
as $$
declare
  v_words text[] := public.search_patterns(p_search);
  v_sort  text   := coalesce(p_sort, case when p_skin_type is null then 'name' else 'fit' end);
  v_out   jsonb;
begin
  if v_sort not in ('name', 'rating', 'fit') then
    raise exception 'p_sort chỉ nhận name, rating, fit' using errcode = '22023';
  end if;
  if p_skin_type not in ('dry', 'oily', 'combination', 'normal', 'sensitive') then
    raise exception 'p_skin_type không hợp lệ' using errcode = '22023';
  end if;

  with hit as materialized (
    select f.recipe_id, f.title_vi, f.rating_avg, f.rating_count
      from public.recipe_facets f
     where (p_is_pro is null or f.is_pro = p_is_pro)
       and (p_category is null or f.category = p_category)
       and (p_difficulty is null or f.difficulty = p_difficulty)
       and (p_region is null or f.target_regions @> p_region)
       and (p_tags is null or f.tags @> p_tags)
       and (v_words is null or f.recipe_id in (select r.id from public.recipes r where r.search_plain like any (v_words)))
  ),
  fit as materialized (
    select s.recipe_id, s.score, s.verdict
      from public.recipe_skin_scores(p_skin_type, case when p_skin_type is null then '{}' else array(select h.recipe_id from hit h) end) s
     where s.score >= 50
  ),
  kept as materialized (
    select h.*, fit.score, fit.verdict
      from hit h left join fit on fit.recipe_id = h.recipe_id
     where p_skin_type is null or fit.recipe_id is not null
  ),
  page as (
    select k.recipe_id, k.score, k.verdict,
           row_number() over (order by
             -- Chưa có đánh giá xếp cuối; bằng điểm thì nhiều đánh giá hơn đứng trước
             case when v_sort = 'rating' then k.rating_avg end desc nulls last,
             case when v_sort = 'rating' then k.rating_count end desc nulls last,
             case when v_sort = 'fit' then k.score end desc nulls last,
             k.title_vi, k.recipe_id) as n
      from kept k
     order by n
     limit least(greatest(coalesce(p_limit, 12), 1), 500)
    offset greatest(coalesce(p_offset, 0), 0)
  )
  select jsonb_build_object(
           'total_count', (select count(*) from kept),
           'items', coalesce((
             select jsonb_agg(jsonb_build_object(
                      'id', r.id, 'slug', r.slug, 'title_vi', r.title_vi, 'title_en', r.title_en, 'description_vi', r.description_vi,
                      'category', r.category, 'product_type', r.product_type, 'difficulty', r.difficulty,
                      'skin_types', f.skin_types, 'target_regions', f.target_regions, 'tags', f.tags, 'allergen_flags', r.allergen_flags,
                      'is_pro', f.is_pro, 'rating_avg', f.rating_avg, 'rating_count', f.rating_count, 'make_count', f.make_count,
                      'skin_score', p.score, 'skin_verdict', p.verdict) order by p.n)
               from page p
               join public.recipe_facets f on f.recipe_id = p.recipe_id
               join public.recipes r on r.id = p.recipe_id), '[]'))
    into v_out;
  return v_out;
end $$;

revoke execute on function public.search_patterns(text), public.recipe_skin_scores(text, text[]),
  public.search_recipes(text, text, text[], text, text[], text, text, integer, integer, boolean) from public;
grant execute on function public.search_patterns(text), public.recipe_skin_scores(text, text[]),
  public.search_recipes(text, text, text[], text, text[], text, text, integer, integer, boolean) to anon, authenticated;

-- ---------------------------------------------------------------- quyền đọc công thức Pro
-- Công thức mở: ai cũng đọc được. Công thức Pro: người còn hạn Pro, ban điều hành và tác giả.
-- (select is_premium()) được tính một lần cho cả câu truy vấn.
do $$
declare t text;
begin
  foreach t in array array['recipe_phases', 'recipe_items', 'recipe_steps', 'recipe_equipment'] loop
    execute format('alter policy %I on public.%I using (exists (
        select 1 from public.recipes r
         where r.id = %I.recipe_id
           and (r.visibility <> ''premium'' or (select public.is_premium()) or r.author_id = (select auth.uid()))))',
      t || '_read', t, t);
  end loop;
end $$;

-- ---------------------------------------------------------------- Top 10 nguyên liệu
-- Bản tính ngay từ số đếm; chỉ để dựng và soát bảng dựng sẵn bên dưới
create view public.top_ingredients_live with (security_invoker = true) as
select row_number() over (order by c.recipe_count desc, c.ingredient_id)::integer as rank,
       c.ingredient_id, i.name_vi, i.inci_name, c.recipe_count
  from public.ingredient_usage_counts c
  join public.ingredients i on i.id = c.ingredient_id
 where c.recipe_count > 0 and i.status = 'approved'
 order by c.recipe_count desc, c.ingredient_id
 limit 10;

create materialized view public.mv_top_ingredients as select * from public.top_ingredients_live;
-- Cần có để REFRESH … CONCURRENTLY: người đang đọc không phải chờ
create unique index mv_top_ingredients_pkey on public.mv_top_ingredients (ingredient_id);

-- Materialized view không có RLS; ở đây chỉ có tên nguyên liệu đã duyệt và số công thức mở dùng tới, đều là dữ liệu công khai
revoke all on public.top_ingredients_live, public.mv_top_ingredients from public, anon, authenticated;
grant select on public.mv_top_ingredients to anon, authenticated;

create function public.refresh_top_ingredients()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  -- Hai giao dịch cùng đổi số đếm: người sau chờ người trước xong rồi mới so, để không bỏ sót thay đổi của nhau
  perform pg_advisory_xact_lock(hashtext('mv_top_ingredients'));
  if exists ((table public.top_ingredients_live except table public.mv_top_ingredients)
             union all
             (table public.mv_top_ingredients except table public.top_ingredients_live)) then
    refresh materialized view concurrently public.mv_top_ingredients;
  end if;
  return null;
end $$;
revoke execute on function public.refresh_top_ingredients() from public, anon, authenticated;

-- Chạy lúc giao dịch kết thúc: khoá chỉ giữ trong chốc lát, và không khoá chéo với các dòng số đếm đang ghi dở
create constraint trigger ingredient_usage_top_add after insert or delete on public.ingredient_usage_counts
  deferrable initially deferred for each row execute function public.refresh_top_ingredients();
create constraint trigger ingredient_usage_top_upd after update on public.ingredient_usage_counts
  deferrable initially deferred for each row when (old.recipe_count is distinct from new.recipe_count)
  execute function public.refresh_top_ingredients();
create constraint trigger ingredients_top_name after update on public.ingredients
  deferrable initially deferred for each row
  when ((old.name_vi, old.inci_name, old.status) is distinct from (new.name_vi, new.inci_name, new.status))
  execute function public.refresh_top_ingredients();
