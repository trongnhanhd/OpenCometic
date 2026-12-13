-- Lô 27: tủ nguyên liệu ghi lượng còn lại và hạn dùng.
--   * amount_g: khối lượng còn lại (gam), để trống nếu không theo dõi.
--   * opened_on / expires_on: ngày mở nắp và hạn dùng in trên bao bì.
--   * Trang đi chợ chỉ tính phần còn thiếu khi biết lượng còn lại.

alter table public.my_pantry
  add column amount_g   numeric(9,2) check (amount_g is null or (amount_g >= 0 and amount_g <= 100000)),
  add column opened_on  date,
  add column expires_on date,
  add column note       text check (note is null or char_length(note) <= 200),
  add column updated_at timestamptz not null default now();

alter table public.my_pantry
  add constraint my_pantry_dates check (opened_on is null or expires_on is null or expires_on >= opened_on - 3650);

create or replace function public.my_pantry_touch()
returns trigger language plpgsql set search_path = '' as $fn$
begin
  new.note := nullif(btrim(new.note), '');
  new.updated_at := now();
  return new;
end
$fn$;

create trigger my_pantry_touch before insert or update on public.my_pantry
  for each row execute function public.my_pantry_touch();

grant insert (ingredient_id, amount_g, opened_on, expires_on, note) on public.my_pantry to authenticated;
grant update (amount_g, opened_on, expires_on, note) on public.my_pantry to authenticated;
