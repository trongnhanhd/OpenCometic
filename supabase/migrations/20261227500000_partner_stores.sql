-- Cửa hàng liên kết: chủ cửa hàng trong danh bạ nhận quyền quản lý trang của mình sau khi được xác minh.
--   * Chỉ thành viên gói Pro được liên kết cửa hàng. Hết gói Pro thì huy hiệu, bảng giá niêm yết và việc đếm lượt bấm
--     tạm ẩn (chủ cửa hàng vẫn xem được trang quản lý); gia hạn là hiện lại, không mất dữ liệu.
--   * supplier_claims: thành viên gửi yêu cầu liên kết cho một cửa hàng đã duyệt, kèm mã xác minh do hệ thống tạo
--     (đặt mã lên website hoặc trang bán hàng chính thức) và cách liên hệ chỉ ban quản trị thấy. Điều hành viên duyệt
--     hoặc từ chối (cần lý do). Mỗi cửa hàng một chủ; mỗi thành viên quản lý tối đa 3 cửa hàng.
--   * suppliers: thêm owner_id, partner_since, contact (liên hệ công khai), offers_coa (cửa hàng cam kết có COA).
--     Chủ cửa hàng sửa thông tin qua update_partner_supplier(); website chỉ ban quản trị đổi vì là căn cứ xác minh.
--   * supplier_listings: bảng giá niêm yết do chính cửa hàng đăng (giá gói, khối lượng gói, còn hàng, link sản phẩm).
--     Link sản phẩm phải thuộc website đã xác minh hoặc sàn thương mại điện tử phổ biến. Tách riêng khỏi báo giá cộng
--     đồng: giá cộng đồng vẫn độc lập, chủ cửa hàng không báo giá hay tự đánh giá cửa hàng mình.
--   * supplier_clicks: đếm lượt bấm sang cửa hàng theo ngày (không lưu ai bấm) để chủ cửa hàng xem hiệu quả.
--   * Liên kết miễn phí, không ảnh hưởng thứ hạng hay điểm đánh giá; OpenCosmetic không nhận tiền hay hoa hồng.

alter table public.suppliers
  add column owner_id      uuid references public.profiles (id) on delete set null,
  add column partner_since timestamptz,
  add column contact       text check (contact is null or char_length(contact) between 3 and 120),
  add column offers_coa    boolean not null default false;
create index suppliers_owner_idx on public.suppliers (owner_id) where owner_id is not null;

drop policy suppliers_read on public.suppliers;
create policy suppliers_read on public.suppliers for select
  using (status = 'visible' or created_by = auth.uid() or owner_id = auth.uid() or public.is_staff());

-- Cửa hàng liên kết đang hoạt động: đã duyệt, có chủ và chủ còn gói Pro (không lộ ngày hết hạn)
create or replace view public.partner_suppliers with (security_invoker = false) as
  select s.id as supplier_id, s.partner_since
  from public.suppliers s
  where s.status = 'visible' and s.owner_id is not null and public.user_has_pro(s.owner_id);
grant select on public.partner_suppliers to anon, authenticated;

-- Chủ cửa hàng có phải người đang đăng nhập không (dùng trong RLS và trigger)
create or replace function public.owns_supplier(p_supplier bigint)
returns boolean language sql stable security definer set search_path = '' as $fn$
  select exists (select 1 from public.suppliers where id = p_supplier and owner_id = auth.uid() and auth.uid() is not null)
$fn$;
revoke execute on function public.owns_supplier(bigint) from public;
grant execute on function public.owns_supplier(bigint) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Yêu cầu liên kết
-- ---------------------------------------------------------------------------
create table public.supplier_claims (
  id           bigint generated always as identity primary key,
  supplier_id  bigint not null references public.suppliers (id) on delete cascade,
  user_id      uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  verify_code  text not null default ('oc-' || substr(md5(random()::text || clock_timestamp()::text), 1, 10)),
  proof        text not null check (char_length(btrim(proof)) between 10 and 1000),
  contact      text not null check (char_length(btrim(contact)) between 5 and 120),
  status       text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'withdrawn')),
  review_note  text check (review_note is null or char_length(review_note) <= 1000),
  reviewed_by  uuid references public.profiles (id) on delete set null,
  reviewed_at  timestamptz,
  created_at   timestamptz not null default now()
);
create unique index supplier_claims_one_pending on public.supplier_claims (supplier_id, user_id) where status = 'pending';
create index supplier_claims_status_idx on public.supplier_claims (status, created_at);

create or replace function public.supplier_claim_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  s public.suppliers;
begin
  if not public.is_premium() then
    raise exception 'Chỉ thành viên gói Pro mới liên kết được cửa hàng';
  end if;
  new.user_id := auth.uid();
  new.status := 'pending';
  new.review_note := null;
  new.reviewed_by := null;
  new.reviewed_at := null;
  new.verify_code := 'oc-' || substr(md5(random()::text || clock_timestamp()::text), 1, 10);
  new.proof := btrim(new.proof);
  new.contact := btrim(new.contact);
  select * into s from public.suppliers where id = new.supplier_id;
  if s.id is null or s.status <> 'visible' then
    raise exception 'Cửa hàng chưa được duyệt, hãy chờ duyệt rồi gửi yêu cầu liên kết';
  end if;
  if s.owner_id is not null then
    raise exception 'Cửa hàng này đã có chủ liên kết. Nếu bạn là chủ thật, hãy báo ban quản trị qua trang Báo cáo';
  end if;
  if (select count(*) from public.suppliers where owner_id = auth.uid()) >= 3 then
    raise exception 'Mỗi tài khoản quản lý tối đa 3 cửa hàng';
  end if;
  if (select count(*) from public.supplier_claims where user_id = auth.uid() and created_at > now() - interval '1 day') >= 3 then
    raise exception 'Bạn đã gửi 3 yêu cầu liên kết trong 24 giờ qua';
  end if;
  return new;
end $fn$;
create trigger supplier_claims_before_insert before insert on public.supplier_claims
  for each row execute function public.supplier_claim_before_insert();

alter table public.supplier_claims enable row level security;
create policy supplier_claims_read on public.supplier_claims for select to authenticated
  using (user_id = auth.uid() or public.is_staff());
create policy supplier_claims_insert on public.supplier_claims for insert to authenticated with check (user_id = auth.uid());
revoke all on public.supplier_claims from anon, authenticated;
grant select on public.supplier_claims to authenticated;
grant insert (supplier_id, proof, contact) on public.supplier_claims to authenticated;

-- Người gửi rút yêu cầu còn chờ
create or replace function public.withdraw_supplier_claim(p_id bigint)
returns void language plpgsql security definer set search_path = '' as $fn$
begin
  update public.supplier_claims set status = 'withdrawn'
  where id = p_id and user_id = auth.uid() and status = 'pending';
  if not found then
    raise exception 'Không tìm thấy yêu cầu đang chờ của bạn';
  end if;
end $fn$;
revoke execute on function public.withdraw_supplier_claim(bigint) from public, anon;
grant execute on function public.withdraw_supplier_claim(bigint) to authenticated;

-- Điều hành viên duyệt / từ chối yêu cầu liên kết
create or replace function public.review_supplier_claim(p_id bigint, p_approve boolean, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $fn$
declare
  c public.supplier_claims;
  s public.suppliers;
begin
  if not public.is_staff() then
    raise exception 'Chỉ điều hành viên được duyệt yêu cầu liên kết';
  end if;
  select * into c from public.supplier_claims where id = p_id for update;
  if c.id is null or c.status <> 'pending' then
    raise exception 'Yêu cầu không còn chờ duyệt';
  end if;
  if c.user_id = auth.uid() and not public.is_admin() then
    raise exception 'Không tự duyệt yêu cầu của mình';
  end if;
  select * into s from public.suppliers where id = c.supplier_id for update;
  if not p_approve and coalesce(btrim(p_note), '') = '' then
    raise exception 'Cần ghi lý do khi từ chối để người gửi biết';
  end if;
  if p_approve then
    if s.owner_id is not null then
      raise exception 'Cửa hàng đã có chủ liên kết, hãy gỡ liên kết cũ trước';
    end if;
    if not public.user_has_pro(c.user_id) then
      raise exception 'Người gửi không còn gói Pro, chưa duyệt được';
    end if;
    if (select count(*) from public.suppliers where owner_id = c.user_id) >= 3 then
      raise exception 'Thành viên này đã quản lý 3 cửa hàng';
    end if;
    update public.suppliers set owner_id = c.user_id, partner_since = now() where id = s.id;
    update public.supplier_claims set status = 'rejected', review_note = 'Cửa hàng đã được liên kết với tài khoản khác',
           reviewed_by = auth.uid(), reviewed_at = now()
    where supplier_id = s.id and status = 'pending' and id <> c.id;
  end if;
  update public.supplier_claims
  set status = case when p_approve then 'approved' else 'rejected' end,
      review_note = nullif(btrim(p_note), ''), reviewed_by = auth.uid(), reviewed_at = now()
  where id = c.id;
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('supplier', s.id::text, 'claim_pending', case when p_approve then 'partner' else 'claim_rejected' end,
          auth.uid(), nullif(btrim(p_note), ''));
  perform public.notify(c.user_id, 'moderation',
    left(case when p_approve then format('“%s” đã trở thành cửa hàng liên kết', s.name)
              else format('Yêu cầu liên kết “%s” chưa được duyệt', s.name) end, 300),
    left(nullif(btrim(p_note), ''), 500),
    case when p_approve then '/suppliers/' || s.id || '/quan-ly' else '/suppliers/lien-ket' end);
end $fn$;
revoke execute on function public.review_supplier_claim(bigint, boolean, text) from public, anon;
grant execute on function public.review_supplier_claim(bigint, boolean, text) to authenticated;

-- Gỡ liên kết: chủ cửa hàng tự rời, hoặc ban quản trị gỡ (cần lý do). Bảng giá niêm yết bị xoá theo.
create or replace function public.unlink_supplier_partner(p_supplier bigint, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $fn$
declare
  s public.suppliers;
begin
  select * into s from public.suppliers where id = p_supplier for update;
  if s.id is null or s.owner_id is null then
    raise exception 'Cửa hàng chưa có chủ liên kết';
  end if;
  if s.owner_id is distinct from auth.uid() and not public.is_staff() then
    raise exception 'Chỉ chủ cửa hàng hoặc ban quản trị được gỡ liên kết';
  end if;
  if s.owner_id is distinct from auth.uid() and coalesce(btrim(p_note), '') = '' then
    raise exception 'Cần ghi lý do khi gỡ liên kết của người khác';
  end if;
  delete from public.supplier_listings where supplier_id = s.id;
  update public.suppliers set owner_id = null, partner_since = null, contact = null, offers_coa = false where id = s.id;
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('supplier', s.id::text, 'partner', 'unlinked', auth.uid(), nullif(btrim(p_note), ''));
  if s.owner_id is distinct from auth.uid() then
    perform public.notify(s.owner_id, 'moderation', left(format('Cửa hàng “%s” không còn là cửa hàng liên kết', s.name), 300),
      left(nullif(btrim(p_note), ''), 500), '/suppliers/' || s.id);
  end if;
end $fn$;
revoke execute on function public.unlink_supplier_partner(bigint, text) from public, anon;
grant execute on function public.unlink_supplier_partner(bigint, text) to authenticated;

-- Chủ cửa hàng sửa thông tin (không đổi website)
create or replace function public.update_partner_supplier(
  p_id bigint, p_name text, p_city text, p_province text, p_ships_nationwide boolean,
  p_description text, p_contact text, p_offers_coa boolean)
returns void language plpgsql security definer set search_path = '' as $fn$
begin
  if not public.owns_supplier(p_id) then
    raise exception 'Chỉ chủ cửa hàng liên kết được sửa thông tin';
  end if;
  if not public.is_premium() then
    raise exception 'Gói Pro đã hết hạn, hãy gia hạn để sửa thông tin cửa hàng';
  end if;
  if p_province is not null and not exists (select 1 from public.vn_provinces where code = p_province) then
    raise exception 'Tỉnh, thành phố không hợp lệ';
  end if;
  update public.suppliers set
    name = btrim(p_name),
    city = nullif(btrim(p_city), ''),
    province = p_province,
    ships_nationwide = coalesce(p_ships_nationwide, false),
    description = nullif(btrim(p_description), ''),
    contact = nullif(btrim(p_contact), ''),
    offers_coa = coalesce(p_offers_coa, false)
  where id = p_id;
end $fn$;
revoke execute on function public.update_partner_supplier(bigint, text, text, text, boolean, text, text, boolean) from public, anon;
grant execute on function public.update_partner_supplier(bigint, text, text, text, boolean, text, text, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- Bảng giá niêm yết của cửa hàng liên kết
-- ---------------------------------------------------------------------------

-- Link sản phẩm phải thuộc website đã xác minh (kể cả tên miền con) hoặc sàn thương mại điện tử phổ biến
create or replace function public.partner_url_ok(p_url text, p_site text)
returns boolean language sql immutable set search_path = '' as $fn$
  with h as (
    select lower(regexp_replace(substring(p_url from '^https://([^/?#:]+)'), '^www\.', '')) as u,
           lower(regexp_replace(substring(p_site from '^https://([^/?#:]+)'), '^www\.', '')) as s
  )
  select p_url ~ '^https://[^\s]+$' and char_length(p_url) <= 500 and h.u is not null and (
       (h.s is not null and (h.u = h.s or h.u like '%.' || h.s))
    or h.u in ('shopee.vn', 'lazada.vn', 'tiki.vn', 'sendo.vn', 'tiktok.com', 'shop.tiktok.com', 'facebook.com', 'm.facebook.com', 'zalo.me'))
  from h
$fn$;

create table public.supplier_listings (
  id             bigint generated always as identity primary key,
  supplier_id    bigint not null references public.suppliers (id) on delete cascade,
  ingredient_id  text not null references public.ingredients (id) on delete cascade,
  title          text check (title is null or char_length(title) between 2 and 160),
  pack_g         numeric(10, 2) not null check (pack_g > 0 and pack_g <= 100000),
  price_vnd      integer not null check (price_vnd between 1000 and 100000000),
  product_url    text check (product_url is null or (product_url ~ '^https://[^\s]+$' and char_length(product_url) <= 500)),
  in_stock       boolean not null default true,
  note           text check (note is null or char_length(note) <= 200),
  status         text not null default 'visible' check (status in ('visible', 'hidden')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (supplier_id, ingredient_id, pack_g)
);
create index supplier_listings_ing_idx on public.supplier_listings (ingredient_id);

create or replace function public.supplier_listing_before_write()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  site text;
begin
  new.title := nullif(btrim(new.title), '');
  new.note := nullif(btrim(new.note), '');
  new.product_url := nullif(btrim(new.product_url), '');
  new.updated_at := now();
  if tg_op = 'UPDATE' then
    new.supplier_id := old.supplier_id;
    new.ingredient_id := old.ingredient_id;
    new.created_at := old.created_at;
  end if;
  if auth.uid() is not null and not public.is_staff() then
    if not public.owns_supplier(new.supplier_id) then
      raise exception 'Chỉ chủ cửa hàng liên kết được đăng giá niêm yết';
    end if;
    if not public.is_premium() then
      raise exception 'Gói Pro đã hết hạn, hãy gia hạn để cập nhật bảng giá';
    end if;
    if tg_op = 'INSERT' then
      new.status := 'visible';
      if (select count(*) from public.supplier_listings where supplier_id = new.supplier_id) >= 500 then
        raise exception 'Mỗi cửa hàng đăng tối đa 500 dòng giá';
      end if;
    else
      new.status := old.status;
    end if;
  end if;
  if new.product_url is not null then
    select url into site from public.suppliers where id = new.supplier_id;
    if not public.partner_url_ok(new.product_url, site) then
      raise exception 'Link sản phẩm phải thuộc website của cửa hàng hoặc sàn Shopee, Lazada, Tiki, Sendo, TikTok';
    end if;
  end if;
  return new;
end $fn$;
create trigger supplier_listings_before_write before insert or update on public.supplier_listings
  for each row execute function public.supplier_listing_before_write();

-- Đăng giá thì ghi luôn cửa hàng có bán nguyên liệu này
create or replace function public.supplier_listing_after_insert()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  insert into public.supplier_ingredients (supplier_id, ingredient_id, added_by)
  values (new.supplier_id, new.ingredient_id, auth.uid())
  on conflict do nothing;
  return null;
end $fn$;
create trigger supplier_listings_after_insert after insert on public.supplier_listings
  for each row execute function public.supplier_listing_after_insert();

alter table public.supplier_listings enable row level security;
create policy supplier_listings_read on public.supplier_listings for select
  using ((status = 'visible' and exists (select 1 from public.suppliers s where s.id = supplier_id and s.status = 'visible'
                                          and s.owner_id is not null and public.user_has_pro(s.owner_id)))
         or public.owns_supplier(supplier_id) or public.is_staff());
create policy supplier_listings_insert on public.supplier_listings for insert to authenticated
  with check (public.owns_supplier(supplier_id) or public.is_staff());
create policy supplier_listings_update on public.supplier_listings for update to authenticated
  using (public.owns_supplier(supplier_id) or public.is_staff()) with check (public.owns_supplier(supplier_id) or public.is_staff());
create policy supplier_listings_delete on public.supplier_listings for delete to authenticated
  using (public.owns_supplier(supplier_id) or public.is_staff());
revoke all on public.supplier_listings from anon, authenticated;
grant select on public.supplier_listings to anon, authenticated;
grant insert (supplier_id, ingredient_id, title, pack_g, price_vnd, product_url, in_stock, note),
      update (title, pack_g, price_vnd, product_url, in_stock, note, status), delete
  on public.supplier_listings to authenticated;

-- Chủ cửa hàng đăng nhiều giá niêm yết một lúc: không tính vào giới hạn 50 nguyên liệu mỗi ngày
create or replace function public.supplier_ingredient_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  if auth.uid() is not null then
    new.added_by := auth.uid();
    if not exists (select 1 from public.suppliers where id = new.supplier_id and status = 'visible') then
      raise exception 'Cửa hàng chưa được duyệt';
    end if;
    if not public.owns_supplier(new.supplier_id)
       and (select count(*) from public.supplier_ingredients where added_by = auth.uid() and created_at > now() - interval '1 day') >= 50 then
      raise exception 'Bạn đã thêm 50 nguyên liệu trong 24 giờ qua';
    end if;
  end if;
  return new;
end $fn$;

-- Chủ cửa hàng không báo giá cộng đồng hay tự đánh giá cửa hàng mình
create or replace function public.supplier_owner_not_community()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  if auth.uid() is not null and not public.is_staff() and public.owns_supplier(new.supplier_id) then
    raise exception 'Chủ cửa hàng không báo giá hay đánh giá cửa hàng của mình; hãy đăng giá niêm yết ở trang quản lý';
  end if;
  return new;
end $fn$;
create trigger supplier_prices_owner_guard before insert on public.supplier_prices
  for each row execute function public.supplier_owner_not_community();
create trigger supplier_reviews_owner_guard before insert on public.supplier_reviews
  for each row execute function public.supplier_owner_not_community();

-- ---------------------------------------------------------------------------
-- Lượt bấm sang cửa hàng (ẩn danh, theo ngày)
-- ---------------------------------------------------------------------------
create table public.supplier_clicks (
  supplier_id  bigint not null references public.suppliers (id) on delete cascade,
  listing_id   bigint not null default 0,   -- 0 = website cửa hàng
  day          date not null default current_date,
  clicks       integer not null default 0,
  primary key (supplier_id, listing_id, day)
);
alter table public.supplier_clicks enable row level security;
create policy supplier_clicks_read on public.supplier_clicks for select to authenticated
  using (public.owns_supplier(supplier_id) or public.is_staff());
revoke all on public.supplier_clicks from anon, authenticated;
grant select on public.supplier_clicks to authenticated;

-- Trả về link đích (link sản phẩm hoặc website cửa hàng) và đếm một lượt bấm. Chỉ cửa hàng đã duyệt;
-- chỉ đếm cho cửa hàng liên kết đang hoạt động (chủ còn gói Pro). Chủ cửa hàng và ban quản trị bấm thì không đếm.
create or replace function public.supplier_go(p_supplier bigint, p_listing bigint default null)
returns text language plpgsql security definer set search_path = '' as $fn$
declare
  s public.suppliers;
  target text;
  lid bigint := 0;
  active boolean;
begin
  select * into s from public.suppliers where id = p_supplier and status = 'visible';
  if s.id is null then
    return null;
  end if;
  active := s.owner_id is not null and public.user_has_pro(s.owner_id);
  if p_listing is not null and active then
    select product_url, id into target, lid from public.supplier_listings
    where id = p_listing and supplier_id = s.id and status = 'visible' and product_url is not null;
  end if;
  if target is null then
    target := s.url;
    lid := 0;
  end if;
  if target is null then
    return null;
  end if;
  if active and auth.uid() is distinct from s.owner_id and not coalesce(public.is_staff(), false) then
    insert into public.supplier_clicks (supplier_id, listing_id, day, clicks) values (s.id, lid, current_date, 1)
    on conflict (supplier_id, listing_id, day) do update set clicks = public.supplier_clicks.clicks + 1;
  end if;
  return target;
end $fn$;
revoke execute on function public.supplier_go(bigint, bigint) from public;
grant execute on function public.supplier_go(bigint, bigint) to anon, authenticated;

-- Hàm trigger mới: không ai cần gọi trực tiếp
revoke execute on function public.supplier_claim_before_insert() from public, anon, authenticated;
revoke execute on function public.supplier_listing_before_write() from public, anon, authenticated;
revoke execute on function public.supplier_listing_after_insert() from public, anon, authenticated;
revoke execute on function public.supplier_owner_not_community() from public, anon, authenticated;
revoke execute on function public.supplier_ingredient_before_insert() from public, anon, authenticated;
