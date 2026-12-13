-- Lô 29: nguồn nguyên liệu địa phương và chia lẻ trong cộng đồng.
--   * vn_provinces: 34 tỉnh, thành phố sau sắp xếp đơn vị hành chính 2025.
--   * member_areas: tỉnh thành viên chọn làm "khu vực của tôi" (riêng tư), dùng để lọc cửa hàng và tin chia lẻ gần nhất.
--   * suppliers.province: tỉnh của cửa hàng (người gửi chọn; điều hành viên sửa được). Gán sẵn từ cột city khi khớp tên.
--   * ingredient_offers: thành viên chia lẻ (bán lại phần dư theo giá gốc), tặng hoặc đổi nguyên liệu, theo tỉnh.
--   * offer_requests: thành viên khác gửi yêu cầu nhận; cách liên hệ chỉ chủ tin thấy, lời nhắn trả lời chỉ người gửi yêu cầu thấy.
--   * Thông báo cho chủ tin khi có yêu cầu mới, cho người gửi khi được nhận / từ chối.

create table public.vn_provinces (
  code      text primary key check (code ~ '^[a-z-]{2,40}$'),
  name_vi   text not null unique,
  region    text not null check (region in ('bac', 'trung', 'nam')),
  is_city   boolean not null default false,
  position  int not null
);
alter table public.vn_provinces enable row level security;
create policy vn_provinces_read on public.vn_provinces for select using (true);
grant select on public.vn_provinces to anon, authenticated;

insert into public.vn_provinces (code, name_vi, region, is_city, position) values
  ('ha-noi', 'Hà Nội', 'bac', true, 1),
  ('hai-phong', 'Hải Phòng', 'bac', true, 2),
  ('hue', 'Huế', 'trung', true, 3),
  ('da-nang', 'Đà Nẵng', 'trung', true, 4),
  ('ho-chi-minh', 'TP. Hồ Chí Minh', 'nam', true, 5),
  ('can-tho', 'Cần Thơ', 'nam', true, 6),
  ('lai-chau', 'Lai Châu', 'bac', false, 10),
  ('dien-bien', 'Điện Biên', 'bac', false, 11),
  ('son-la', 'Sơn La', 'bac', false, 12),
  ('lang-son', 'Lạng Sơn', 'bac', false, 13),
  ('quang-ninh', 'Quảng Ninh', 'bac', false, 14),
  ('cao-bang', 'Cao Bằng', 'bac', false, 15),
  ('tuyen-quang', 'Tuyên Quang', 'bac', false, 16),
  ('lao-cai', 'Lào Cai', 'bac', false, 17),
  ('thai-nguyen', 'Thái Nguyên', 'bac', false, 18),
  ('phu-tho', 'Phú Thọ', 'bac', false, 19),
  ('bac-ninh', 'Bắc Ninh', 'bac', false, 20),
  ('hung-yen', 'Hưng Yên', 'bac', false, 21),
  ('ninh-binh', 'Ninh Bình', 'bac', false, 22),
  ('thanh-hoa', 'Thanh Hóa', 'trung', false, 30),
  ('nghe-an', 'Nghệ An', 'trung', false, 31),
  ('ha-tinh', 'Hà Tĩnh', 'trung', false, 32),
  ('quang-tri', 'Quảng Trị', 'trung', false, 33),
  ('quang-ngai', 'Quảng Ngãi', 'trung', false, 34),
  ('gia-lai', 'Gia Lai', 'trung', false, 35),
  ('khanh-hoa', 'Khánh Hòa', 'trung', false, 36),
  ('dak-lak', 'Đắk Lắk', 'trung', false, 37),
  ('lam-dong', 'Lâm Đồng', 'trung', false, 38),
  ('dong-nai', 'Đồng Nai', 'nam', false, 40),
  ('tay-ninh', 'Tây Ninh', 'nam', false, 41),
  ('vinh-long', 'Vĩnh Long', 'nam', false, 42),
  ('dong-thap', 'Đồng Tháp', 'nam', false, 43),
  ('an-giang', 'An Giang', 'nam', false, 44),
  ('ca-mau', 'Cà Mau', 'nam', false, 45);

-- Khu vực của tôi
create table public.member_areas (
  user_id    uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  province   text not null references public.vn_provinces (code),
  updated_at timestamptz not null default now()
);
alter table public.member_areas enable row level security;
create policy member_areas_own on public.member_areas for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.member_areas from anon, authenticated;
grant select, delete on public.member_areas to authenticated;
grant insert (province), update (province, updated_at) on public.member_areas to authenticated;

-- Tỉnh của cửa hàng
alter table public.suppliers add column province text references public.vn_provinces (code);
create index suppliers_province_idx on public.suppliers (province);
update public.suppliers s set province = p.code
  from public.vn_provinces p
  where s.province is null and s.city is not null
    and lower(s.city) like '%' || lower(replace(p.name_vi, 'TP. ', '')) || '%';
grant insert (province) on public.suppliers to authenticated;
create policy suppliers_staff_update on public.suppliers for update to authenticated
  using (public.is_staff()) with check (public.is_staff());
grant update (province, city) on public.suppliers to authenticated;

-- Tin chia lẻ / tặng / đổi
create table public.ingredient_offers (
  id            bigint generated always as identity primary key,
  user_id       uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  ingredient_id text not null references public.ingredients (id) on delete cascade,
  kind          text not null check (kind in ('share', 'give', 'swap')),
  amount_g      numeric(9,2) not null check (amount_g > 0 and amount_g <= 100000),
  price_vnd     int check (price_vnd is null or (price_vnd >= 0 and price_vnd <= 100000000)),
  province      text not null references public.vn_provinces (code),
  area          text check (area is null or char_length(area) <= 80),
  handover      text not null default 'both' check (handover in ('meet', 'ship', 'both')),
  expires_on    date,
  note          text check (note is null or char_length(note) <= 500),
  status        text not null default 'open' check (status in ('open', 'reserved', 'closed', 'hidden')),
  hidden_reason text check (hidden_reason is null or char_length(hidden_reason) <= 300),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  check (kind = 'share' or price_vnd is null)
);
create index ingredient_offers_open_idx on public.ingredient_offers (province, ingredient_id) where status = 'open';
create index ingredient_offers_user_idx on public.ingredient_offers (user_id, created_at desc);

create or replace function public.ingredient_offers_guard()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  new.note := nullif(btrim(new.note), '');
  new.area := nullif(btrim(new.area), '');
  new.updated_at := now();
  if tg_op = 'INSERT' then
    new.user_id := auth.uid();
    new.status := 'open';
    new.hidden_reason := null;
    if not exists (select 1 from public.ingredients where id = new.ingredient_id and status = 'approved') then
      raise exception 'Chỉ đăng tin cho nguyên liệu đã được duyệt';
    end if;
    if new.expires_on is not null and new.expires_on < current_date then
      raise exception 'Nguyên liệu đã hết hạn dùng, không đăng chia lẻ được';
    end if;
    if not public.is_staff() and (select count(*) from public.ingredient_offers
        where user_id = auth.uid() and created_at > now() - interval '1 day') >= 10 then
      raise exception 'Bạn đã đăng 10 tin trong 24 giờ, hãy thử lại sau';
    end if;
  else
    if not public.is_staff() then
      -- Chủ tin không tự gỡ trạng thái ẩn, không đổi chủ hay nguyên liệu
      if old.status = 'hidden' or new.status = 'hidden' then
        new.status := old.status;
      end if;
      new.hidden_reason := old.hidden_reason;
      new.user_id := old.user_id;
      new.ingredient_id := old.ingredient_id;
    elsif new.status = 'hidden' and old.status <> 'hidden' then
      if coalesce(btrim(new.hidden_reason), '') = '' then
        raise exception 'Cần ghi lý do khi ẩn tin';
      end if;
      perform public.notify(old.user_id, 'moderation', 'Tin chia lẻ nguyên liệu của bạn đã bị ẩn', new.hidden_reason, '/sharing/' || old.id);
    end if;
  end if;
  return new;
end $fn$;
create trigger ingredient_offers_guard before insert or update on public.ingredient_offers
  for each row execute function public.ingredient_offers_guard();

alter table public.ingredient_offers enable row level security;
create policy ingredient_offers_read on public.ingredient_offers for select
  using (status in ('open', 'reserved') or user_id = auth.uid() or public.is_staff());
create policy ingredient_offers_insert on public.ingredient_offers for insert to authenticated with check (user_id = auth.uid());
create policy ingredient_offers_update on public.ingredient_offers for update to authenticated
  using (user_id = auth.uid() or public.is_staff()) with check (user_id = auth.uid() or public.is_staff());
create policy ingredient_offers_delete on public.ingredient_offers for delete to authenticated using (user_id = auth.uid() or public.is_staff());
grant select on public.ingredient_offers to anon, authenticated;
grant insert (ingredient_id, kind, amount_g, price_vnd, province, area, handover, expires_on, note) on public.ingredient_offers to authenticated;
grant update (kind, amount_g, price_vnd, province, area, handover, expires_on, note, status, hidden_reason) on public.ingredient_offers to authenticated;
grant delete on public.ingredient_offers to authenticated;

-- Yêu cầu nhận
create table public.offer_requests (
  id          bigint generated always as identity primary key,
  offer_id    bigint not null references public.ingredient_offers (id) on delete cascade,
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  message     text not null check (char_length(message) between 1 and 500),
  contact     text check (contact is null or char_length(contact) <= 120),
  status      text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'withdrawn')),
  owner_reply text check (owner_reply is null or char_length(owner_reply) <= 500),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (offer_id, user_id)
);
create index offer_requests_user_idx on public.offer_requests (user_id, created_at desc);

create or replace function public.offer_owner(p_offer bigint)
returns uuid language sql stable security definer set search_path = '' as $fn$
  select user_id from public.ingredient_offers where id = p_offer
$fn$;
revoke execute on function public.offer_owner(bigint) from public, anon;
grant execute on function public.offer_owner(bigint) to authenticated;

create or replace function public.offer_requests_guard()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  o public.ingredient_offers;
  ing text;
begin
  select * into o from public.ingredient_offers where id = coalesce(new.offer_id, old.offer_id);
  select name_vi into ing from public.ingredients where id = o.ingredient_id;
  new.message := btrim(new.message);
  new.contact := nullif(btrim(new.contact), '');
  new.owner_reply := nullif(btrim(new.owner_reply), '');
  new.updated_at := now();
  if tg_op = 'INSERT' then
    new.user_id := auth.uid();
    new.status := 'pending';
    new.owner_reply := null;
    if o.status <> 'open' then
      raise exception 'Tin này không còn nhận yêu cầu';
    end if;
    if o.user_id = auth.uid() then
      raise exception 'Không gửi yêu cầu cho tin của chính bạn';
    end if;
    if (select count(*) from public.offer_requests where user_id = auth.uid() and created_at > now() - interval '1 day') >= 20 then
      raise exception 'Bạn đã gửi 20 yêu cầu trong 24 giờ, hãy thử lại sau';
    end if;
    perform public.notify(o.user_id, 'sharing', format('Có người muốn nhận %s bạn chia lẻ', ing), left(new.message, 500), '/sharing/' || o.id);
  else
    new.offer_id := old.offer_id;
    new.user_id := old.user_id;
    if auth.uid() = old.user_id and auth.uid() is distinct from o.user_id then
      -- Người gửi chỉ sửa lời nhắn / liên hệ khi còn chờ, hoặc rút yêu cầu
      new.owner_reply := old.owner_reply;
      if new.status not in (old.status, 'withdrawn') or old.status not in ('pending') then
        new.status := old.status;
      end if;
      if old.status <> 'pending' then
        new.message := old.message;
        new.contact := old.contact;
      end if;
    elsif auth.uid() = o.user_id then
      -- Chủ tin chỉ đổi trạng thái (nhận / từ chối) và lời nhắn trả lời
      new.message := old.message;
      new.contact := old.contact;
      if new.status not in ('pending', 'accepted', 'declined') or old.status = 'withdrawn' then
        new.status := old.status;
      end if;
      if new.status is distinct from old.status and new.status in ('accepted', 'declined') then
        perform public.notify(old.user_id, 'sharing',
          case when new.status = 'accepted' then format('Yêu cầu nhận %s đã được đồng ý', ing)
               else format('Yêu cầu nhận %s chưa được đồng ý', ing) end,
          new.owner_reply, '/sharing/' || o.id);
      end if;
    elsif not public.is_staff() then
      raise exception 'Không có quyền sửa yêu cầu này';
    end if;
  end if;
  return new;
end $fn$;
create trigger offer_requests_guard before insert or update on public.offer_requests
  for each row execute function public.offer_requests_guard();

alter table public.offer_requests enable row level security;
create policy offer_requests_read on public.offer_requests for select to authenticated
  using (user_id = auth.uid() or public.offer_owner(offer_id) = auth.uid() or public.is_staff());
create policy offer_requests_insert on public.offer_requests for insert to authenticated with check (user_id = auth.uid());
create policy offer_requests_update on public.offer_requests for update to authenticated
  using (user_id = auth.uid() or public.offer_owner(offer_id) = auth.uid())
  with check (user_id = auth.uid() or public.offer_owner(offer_id) = auth.uid());
create policy offer_requests_delete on public.offer_requests for delete to authenticated using (user_id = auth.uid());
revoke all on public.offer_requests from anon, authenticated;
grant select, delete on public.offer_requests to authenticated;
grant insert (offer_id, message, contact), update (message, contact, status, owner_reply) on public.offer_requests to authenticated;

-- Số yêu cầu đang chờ của mỗi tin (công khai, không lộ người gửi)
create or replace view public.offer_request_counts with (security_invoker = false) as
  select r.offer_id, count(*) filter (where r.status = 'pending')::int as pending, count(*) filter (where r.status = 'accepted')::int as accepted
  from public.offer_requests r
  join public.ingredient_offers o on o.id = r.offer_id and o.status in ('open', 'reserved')
  group by r.offer_id;
grant select on public.offer_request_counts to anon, authenticated;

-- Loại thông báo mới
alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('moderation', 'comment', 'reply', 'review', 'report', 'follow', 'sharing'));
