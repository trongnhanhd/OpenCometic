-- Lô 19: danh bạ nơi mua nguyên liệu do cộng đồng đóng góp.
--   * suppliers: thành viên gửi cửa hàng (tên, website, thành phố, giao toàn quốc, mô tả); chờ điều hành viên duyệt rồi
--     mới hiện. Tối đa 5 cửa hàng mỗi người mỗi ngày.
--   * supplier_ingredients: thành viên ghi cửa hàng (đã duyệt) có bán nguyên liệu nào; tối đa 50 dòng mỗi ngày.
--     Người thêm hoặc ban quản trị gỡ được.
--   * supplier_reviews: mỗi thành viên một đánh giá (1–5 sao, nhận xét) cho mỗi cửa hàng; ban quản trị ẩn được.
--   * moderate_supplier(): điều hành viên hiện / ẩn (ẩn cần lý do), ghi moderation_events và báo người gửi.
--   Không nhận liên kết tiếp thị; đây là danh bạ, không phải quảng cáo.

create table public.suppliers (
  id                bigint generated always as identity primary key,
  name              text not null check (char_length(btrim(name)) between 2 and 120),
  url               text check (url ~ '^https://[^\s]+$' and char_length(url) <= 300),
  city              text check (char_length(btrim(city)) between 2 and 60),
  ships_nationwide  boolean not null default false,
  description       text check (char_length(description) <= 1000),
  created_by        uuid default auth.uid() references public.profiles (id) on delete set null,
  status            text not null default 'pending' check (status in ('pending', 'visible', 'hidden')),
  created_at        timestamptz not null default now()
);
create index suppliers_status_idx on public.suppliers (status, name);
create unique index suppliers_url_unique on public.suppliers (lower(url)) where url is not null;

create or replace function public.supplier_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  if auth.uid() is not null then
    new.created_by := auth.uid();
    new.status := 'pending';
    if (select count(*) from public.suppliers where created_by = auth.uid() and created_at > now() - interval '1 day') >= 5 then
      raise exception 'Bạn đã gửi 5 cửa hàng trong 24 giờ qua, hãy chờ duyệt trước khi gửi thêm';
    end if;
  end if;
  new.name := btrim(new.name);
  new.city := nullif(btrim(new.city), '');
  new.description := nullif(btrim(new.description), '');
  new.url := nullif(regexp_replace(btrim(new.url), '/+$', ''), '');
  return new;
end $fn$;
create trigger suppliers_before_insert before insert on public.suppliers
  for each row execute function public.supplier_before_insert();

alter table public.suppliers enable row level security;
create policy suppliers_read on public.suppliers for select
  using (status = 'visible' or created_by = auth.uid() or public.is_staff());
create policy suppliers_insert on public.suppliers for insert to authenticated with check (created_by = auth.uid());
create policy suppliers_delete on public.suppliers for delete to authenticated
  using ((created_by = auth.uid() and status = 'pending') or public.is_admin());
revoke all on public.suppliers from anon, authenticated;
grant select on public.suppliers to anon, authenticated;
grant insert (name, url, city, ships_nationwide, description) on public.suppliers to authenticated;
grant delete on public.suppliers to authenticated;

create or replace function public.moderate_supplier(p_id bigint, p_status text, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $fn$
declare
  s public.suppliers;
begin
  if not public.is_staff() then
    raise exception 'Chỉ điều hành viên được duyệt cửa hàng';
  end if;
  if p_status not in ('visible', 'hidden') then
    raise exception 'Trạng thái không hợp lệ: %', p_status;
  end if;
  select * into s from public.suppliers where id = p_id for update;
  if not found then
    raise exception 'Không tìm thấy cửa hàng %', p_id;
  end if;
  if p_status = 'hidden' and coalesce(btrim(p_note), '') = '' then
    raise exception 'Cần ghi lý do khi ẩn để người gửi biết';
  end if;
  update public.suppliers set status = p_status where id = p_id;
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('supplier', p_id::text, s.status, p_status, auth.uid(), nullif(btrim(p_note), ''));
  if s.created_by is not null and s.status is distinct from p_status then
    perform public.notify(s.created_by, 'moderation',
      left(case when p_status = 'visible' then format('Cửa hàng “%s” đã được duyệt', s.name)
                else format('Cửa hàng “%s” không được hiển thị', s.name) end, 300),
      left(nullif(btrim(p_note), ''), 500), '/suppliers/' || p_id);
  end if;
end $fn$;
revoke execute on function public.moderate_supplier(bigint, text, text) from public, anon;
grant execute on function public.moderate_supplier(bigint, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Cửa hàng bán nguyên liệu nào
-- ---------------------------------------------------------------------------
create table public.supplier_ingredients (
  supplier_id    bigint not null references public.suppliers (id) on delete cascade,
  ingredient_id  text not null references public.ingredients (id) on delete cascade,
  added_by       uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at     timestamptz not null default now(),
  primary key (supplier_id, ingredient_id)
);
create index supplier_ingredients_ing_idx on public.supplier_ingredients (ingredient_id);

create or replace function public.supplier_ingredient_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  if auth.uid() is not null then
    new.added_by := auth.uid();
    if not exists (select 1 from public.suppliers where id = new.supplier_id and status = 'visible') then
      raise exception 'Cửa hàng chưa được duyệt';
    end if;
    if (select count(*) from public.supplier_ingredients where added_by = auth.uid() and created_at > now() - interval '1 day') >= 50 then
      raise exception 'Bạn đã thêm 50 nguyên liệu trong 24 giờ qua';
    end if;
  end if;
  return new;
end $fn$;
create trigger supplier_ingredients_before_insert before insert on public.supplier_ingredients
  for each row execute function public.supplier_ingredient_before_insert();

alter table public.supplier_ingredients enable row level security;
create policy supplier_ingredients_read on public.supplier_ingredients for select
  using (exists (select 1 from public.suppliers s where s.id = supplier_id and (s.status = 'visible' or public.is_staff())));
create policy supplier_ingredients_insert on public.supplier_ingredients for insert to authenticated with check (added_by = auth.uid());
create policy supplier_ingredients_delete on public.supplier_ingredients for delete to authenticated
  using (added_by = auth.uid() or public.is_staff());
revoke all on public.supplier_ingredients from anon, authenticated;
grant select on public.supplier_ingredients to anon, authenticated;
grant insert (supplier_id, ingredient_id), delete on public.supplier_ingredients to authenticated;

-- ---------------------------------------------------------------------------
-- Đánh giá cửa hàng
-- ---------------------------------------------------------------------------
create table public.supplier_reviews (
  supplier_id  bigint not null references public.suppliers (id) on delete cascade,
  user_id      uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  stars        smallint not null check (stars between 1 and 5),
  body         text check (char_length(btrim(body)) between 1 and 1000),
  status       text not null default 'visible' check (status in ('visible', 'hidden')),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  primary key (supplier_id, user_id)
);

create or replace function public.supplier_review_before_write()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  if auth.uid() is not null and not public.is_staff() then
    if tg_op = 'INSERT' then
      new.user_id := auth.uid();
      new.status := 'visible';
      if not exists (select 1 from public.suppliers where id = new.supplier_id and status = 'visible') then
        raise exception 'Cửa hàng chưa được duyệt';
      end if;
      if exists (select 1 from public.suppliers where id = new.supplier_id and created_by = auth.uid()) then
        raise exception 'Không tự đánh giá cửa hàng mình gửi';
      end if;
    else
      if old.status = 'hidden' then
        raise exception 'Đánh giá đã bị ẩn, không sửa được';
      end if;
      new.status := old.status;
      new.user_id := old.user_id;
      new.supplier_id := old.supplier_id;
    end if;
  end if;
  new.body := nullif(btrim(new.body), '');
  new.updated_at := now();
  return new;
end $fn$;
create trigger supplier_reviews_before_write before insert or update on public.supplier_reviews
  for each row execute function public.supplier_review_before_write();

alter table public.supplier_reviews enable row level security;
create policy supplier_reviews_read on public.supplier_reviews for select
  using (status = 'visible' or user_id = auth.uid() or public.is_staff());
create policy supplier_reviews_insert on public.supplier_reviews for insert to authenticated with check (user_id = auth.uid());
create policy supplier_reviews_update on public.supplier_reviews for update to authenticated
  using (user_id = auth.uid() or public.is_staff()) with check (user_id = auth.uid() or public.is_staff());
create policy supplier_reviews_delete on public.supplier_reviews for delete to authenticated using (user_id = auth.uid());
revoke all on public.supplier_reviews from anon, authenticated;
grant select on public.supplier_reviews to anon, authenticated;
grant insert (supplier_id, stars, body), update (stars, body, status), delete on public.supplier_reviews to authenticated;

alter table public.moderation_events drop constraint moderation_events_entity_type_check;
alter table public.moderation_events add constraint moderation_events_entity_type_check
  check (entity_type in ('recipe', 'warning', 'ingredient', 'comment', 'profile', 'custom_request', 'premium_order',
                         'forum_post', 'forum_reply', 'ingredient_review', 'rating', 'report', 'ingredient_proposal', 'photo',
                         'ingredient_substitute', 'appeal', 'supplier'));
