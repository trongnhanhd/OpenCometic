-- Lọc công thức nhiều điều kiện và đếm nguyên liệu dùng nhiều nhất, nhanh cả khi có hàng chục nghìn công thức.
--
--   * recipe_facets: mỗi công thức đang xuất bản một dòng, gom sẵn mọi trường trang chủ cần để lọc và xếp.
--     Vì sao không đánh chỉ mục thẳng trên recipes: RLS của recipes có điều kiện theo người xem, mà phép "mảng chứa"
--     (@>) không thuộc loại leakproof, nên Postgres buộc phải xét RLS trước và bỏ qua chỉ mục GIN. Bảng này chỉ giữ
--     dữ liệu ai cũng xem được (RLS là true) nên chỉ mục dùng được. Tách bảng cũng tránh ghi vào recipes mỗi khi có
--     đánh giá mới (recipes có tám trigger kiểm duyệt và updated_at).
--   * ingredient_usage_counts: số công thức mở dùng mỗi nguyên liệu, cộng trừ ngay khi công thức đổi.
--   * ingredients: thêm giá tham khảo; ingredient_facts gom liều tối đa, khoảng pH và giá vào một chỗ đọc.
-- Mọi số liệu do trigger giữ khớp; không ai ghi tay được. Dựng lại toàn bộ khi cần:
--   select public.refresh_recipe_facets(array(select id from public.recipes));

-- ---------------------------------------------------------------- bảng
create table public.recipe_facets (
  recipe_id      text primary key references public.recipes (id) on delete cascade,
  title_vi       text not null,
  category       text not null,
  difficulty     text not null,
  skin_types     text[] not null default '{}',
  target_regions text[] not null default '{}',
  tags           text[] not null default '{}',
  -- Chỉ ghi cho công thức mở: thành phần của công thức Pro không được lộ ra bảng công khai này
  ingredient_ids text[] not null default '{}',
  is_pro         boolean not null default false,
  rating_avg     numeric(3, 2),
  rating_count   integer not null default 0,
  make_count     integer not null default 0,
  constraint pro_hides_ingredients check (not is_pro or ingredient_ids = '{}')
);

create table public.ingredient_usage_counts (
  ingredient_id text primary key references public.ingredients (id) on delete cascade,
  recipe_count  integer not null default 0
);

alter table public.recipe_facets enable row level security;
alter table public.ingredient_usage_counts enable row level security;
create policy recipe_facets_read on public.recipe_facets for select using (true);
create policy ingredient_usage_counts_read on public.ingredient_usage_counts for select using (true);
revoke all on public.recipe_facets, public.ingredient_usage_counts from public, anon, authenticated;
grant select on public.recipe_facets, public.ingredient_usage_counts to anon, authenticated;

-- ---------------------------------------------------------------- giữ khớp
create function public.refresh_recipe_facets(p_ids text[])
returns void language plpgsql security definer set search_path = '' as $$
begin
  -- Hai người cùng đánh giá một công thức: người sau chờ người trước xong rồi mới đếm, để không đếm sót
  if cardinality(p_ids) > 100 then
    lock table public.recipe_facets in share row exclusive mode;
  else
    perform pg_advisory_xact_lock(hashtext('recipe_facets'), h)
       from (select distinct hashtext(x) as h from unnest(p_ids) x order by 1) s;
  end if;

  delete from public.recipe_facets f
   where f.recipe_id = any (p_ids)
     and not exists (select 1 from public.recipes r
                      where r.id = f.recipe_id and r.status = 'published' and r.visibility in ('public', 'premium'));

  insert into public.recipe_facets as f
    (recipe_id, title_vi, category, difficulty, skin_types, target_regions, tags, ingredient_ids, is_pro, rating_avg, rating_count, make_count)
  select r.id, r.title_vi, r.category, r.difficulty, r.skin_types, r.target_regions,
         array(select t.tag_id from public.recipe_tags t where t.recipe_id = r.id order by 1),
         case when r.visibility = 'public'
              then array(select distinct i.ingredient_id from public.recipe_items i where i.recipe_id = r.id order by 1)
              else '{}' end,
         r.visibility = 'premium',
         s.avg, s.n,
         (select count(*) from public.recipe_makes m where m.recipe_id = r.id)
    from public.recipes r
    cross join lateral (select round(avg(x.stars)::numeric, 2) as avg, count(*) as n
                          from public.ratings x where x.recipe_id = r.id and x.status = 'visible') s
   where r.id = any (p_ids) and r.status = 'published' and r.visibility in ('public', 'premium')
   order by r.id
  on conflict (recipe_id) do update
     set (title_vi, category, difficulty, skin_types, target_regions, tags, ingredient_ids, is_pro, rating_avg, rating_count, make_count)
       = (excluded.title_vi, excluded.category, excluded.difficulty, excluded.skin_types, excluded.target_regions, excluded.tags,
          excluded.ingredient_ids, excluded.is_pro, excluded.rating_avg, excluded.rating_count, excluded.make_count)
   where f is distinct from excluded;
end $$;

-- Một hàm cho cả năm bảng nguồn; tham số là tên cột chứa mã công thức. Chạy một lần cho mỗi câu lệnh, không phải mỗi dòng.
create function public.sync_recipe_facets()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  ids text[] := '{}';
  part text[];
begin
  if tg_op <> 'DELETE' then
    execute format('select array_agg(distinct %I) from new_rows', tg_argv[0]) into part;
    ids := ids || part;
  end if;
  if tg_op <> 'INSERT' then
    execute format('select array_agg(distinct %I) from old_rows', tg_argv[0]) into part;
    ids := ids || part;
  end if;
  if cardinality(ids) > 0 then
    perform public.refresh_recipe_facets(ids);
  end if;
  return null;
end $$;

do $$
declare t record;
begin
  for t in select * from (values ('recipes', 'id'), ('recipe_items', 'recipe_id'), ('recipe_tags', 'recipe_id'),
                                 ('ratings', 'recipe_id'), ('recipe_makes', 'recipe_id')) v (tbl, col)
  loop
    execute format('create trigger %I after insert on public.%I referencing new table as new_rows
                    for each statement execute function public.sync_recipe_facets(%L)', t.tbl || '_facets_ins', t.tbl, t.col);
    execute format('create trigger %I after update on public.%I referencing old table as old_rows new table as new_rows
                    for each statement execute function public.sync_recipe_facets(%L)', t.tbl || '_facets_upd', t.tbl, t.col);
    execute format('create trigger %I after delete on public.%I referencing old table as old_rows
                    for each statement execute function public.sync_recipe_facets(%L)', t.tbl || '_facets_del', t.tbl, t.col);
  end loop;
end $$;

-- Gộp cả câu lệnh thành một chênh lệch cho mỗi nguyên liệu: dựng lại 16 nghìn công thức cũng chỉ ghi mỗi nguyên liệu một lần
create function public.count_ingredient_usage()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  delta jsonb;
begin
  if tg_op = 'INSERT' then
    select jsonb_object_agg(id, n) into delta from
      (select x as id, count(*) as n from new_rows, unnest(ingredient_ids) x group by x) d;
  elsif tg_op = 'DELETE' then
    select jsonb_object_agg(id, n) into delta from
      (select x as id, -count(*) as n from old_rows, unnest(ingredient_ids) x group by x) d;
  else
    select jsonb_object_agg(id, n) into delta from
      (select id, sum(d) as n
         from (select x as id, 1 as d from new_rows, unnest(ingredient_ids) x
               union all
               select x, -1 from old_rows, unnest(ingredient_ids) x) u
        group by id having sum(d) <> 0) d;
  end if;
  -- Ghi theo một thứ tự cố định để hai lượt xuất bản cùng lúc không khoá chéo nhau
  insert into public.ingredient_usage_counts as c (ingredient_id, recipe_count)
  select key, value::int from jsonb_each_text(coalesce(delta, '{}')) order by key
  on conflict (ingredient_id) do update set recipe_count = c.recipe_count + excluded.recipe_count;
  return null;
end $$;
create trigger recipe_facets_count_ins after insert on public.recipe_facets referencing new table as new_rows
  for each statement execute function public.count_ingredient_usage();
create trigger recipe_facets_count_upd after update on public.recipe_facets referencing old table as old_rows new table as new_rows
  for each statement execute function public.count_ingredient_usage();
create trigger recipe_facets_count_del after delete on public.recipe_facets referencing old table as old_rows
  for each statement execute function public.count_ingredient_usage();

revoke execute on function public.refresh_recipe_facets(text[]), public.sync_recipe_facets(), public.count_ingredient_usage()
  from public, anon, authenticated;

-- Dữ liệu đang có
select public.refresh_recipe_facets(array(select id from public.recipes));

-- ---------------------------------------------------------------- chỉ mục
-- Lọc kết hợp nhiều mảng: một chỉ mục GIN nhiều cột trả lời mọi tổ hợp loại da, khu vực, tag, nguyên liệu
create index recipe_facets_arrays_idx on public.recipe_facets using gin (skin_types, target_regions, tags, ingredient_ids);
-- Duyệt thư viện theo tên: đọc đúng 12 dòng đầu theo thứ tự, không phải xếp lại cả bảng
create index recipe_facets_title_idx on public.recipe_facets (is_pro, title_vi, recipe_id);
-- Chọn nhóm (và độ khó) rồi xếp theo tên
create index recipe_facets_category_idx on public.recipe_facets (is_pro, category, difficulty, title_vi, recipe_id);
-- Xếp theo điểm sao và bảng "Hạng công thức"
create index recipe_facets_rating_idx on public.recipe_facets (is_pro, rating_avg desc nulls last, rating_count desc, title_vi, recipe_id);
-- Top 10 nguyên liệu dùng nhiều nhất: đọc 10 dòng đầu của chỉ mục
create index ingredient_usage_counts_top_idx on public.ingredient_usage_counts (recipe_count desc, ingredient_id) where recipe_count > 0;
-- Thư viện nguyên liệu: lọc theo chức năng
create index ingredients_functions_idx on public.ingredients using gin (functions) where status = 'approved';

-- Thừa: (recipe_id, phase_code) đã phủ recipe_id; GIN trên recipes không bao giờ được dùng vì RLS (xem đầu tệp)
drop index public.recipe_items_recipe_idx;
drop index public.recipes_target_regions_idx;

-- Các trang đang đọc ingredient_usage không phải đổi gì, chỉ nhanh hơn
create or replace view public.ingredient_usage with (security_invoker = true) as
  select ingredient_id, recipe_count from public.ingredient_usage_counts where recipe_count > 0;

-- ---------------------------------------------------------------- nguyên liệu
alter table public.ingredients
  add column ref_cost_vnd_per_g numeric check (ref_cost_vnd_per_g > 0),
  add column ref_cost_on date;
comment on column public.ingredients.ref_cost_vnd_per_g is 'Giá tham khảo do quản trị nhập, dùng khi chưa có ai báo giá';

-- Liều tối đa, khoảng pH và giá của một nguyên liệu trong một lần đọc.
-- Liều pháp lý khác nhau theo khu vực và theo loại rửa trôi hay lưu lại, nên lấy mức chặt nhất và để riêng hai loại.
-- Khoảng pH thuộc hướng dẫn dành cho Pro: người khác nhận null, đúng như trang nguyên liệu.
create view public.ingredient_facts with (security_invoker = true) as
select i.id, i.inci_name, i.name_vi, i.functions, i.typical_use_min, i.typical_use_max,
       l.leave_on as legal_max_leave_on, l.rinse_off as legal_max_rinse_off,
       g.ph_min, g.ph_max,
       coalesce(p.median, i.ref_cost_vnd_per_g) as ref_cost_vnd_per_g
  from public.ingredients i
  left join public.ingredient_guides g on g.ingredient_id = i.id
  left join lateral (
    -- Giới hạn tính theo axit được quy về lượng nguyên liệu; cắt bớt chứ không làm tròn lên để không vượt mức
    select trunc(min(x.max_pct / case x.basis when 'as_acid' then x.acid_factor else 1 end) filter (where x.product_type in ('all', 'leave_on')), 3) as leave_on,
           trunc(min(x.max_pct / case x.basis when 'as_acid' then x.acid_factor else 1 end) filter (where x.product_type in ('all', 'rinse_off')), 3) as rinse_off
      from public.regulatory_limits x where x.ingredient_id = i.id) l on true
  left join lateral (
    select min(s.median_vnd_per_g) as median from public.supplier_price_stats s where s.ingredient_id = i.id) p on true;
revoke all on public.ingredient_facts from public, anon, authenticated;
grant select on public.ingredient_facts to anon, authenticated;
