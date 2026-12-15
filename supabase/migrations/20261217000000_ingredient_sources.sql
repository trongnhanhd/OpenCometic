-- OpenCosmetic – Nguồn nguyên liệu riêng.
--
--  * my_ingredient_sources: sổ tay riêng của thành viên về nguồn nguyên liệu tự tìm hoặc tự làm
--    (mua ở đâu, tự chiết, ngâm dầu, chưng cất, tự trồng…), kèm cách làm, ghi chú tìm hiểu, tài liệu, chi phí và hạn dùng.
--  * ingredient_id (tuỳ chọn) nối nguồn với nguyên liệu tương đương trong thư viện, để nguồn hiện ở trang nguyên liệu
--    và dùng được ngay trong khay công thức hoặc Phòng pha chế.
--  * Chỉ chủ sổ đọc và sửa. Không có chia sẻ công khai ở bước này; muốn chia sẻ thì đề xuất nguyên liệu hoặc đăng chia lẻ.
--  * Không ràng buộc khoá ngoại tới ingredients để migration chạy được trước seed; id vẫn theo mẫu ing_….

create table public.my_ingredient_sources (
  id              bigint generated always as identity primary key,
  user_id         uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name            text not null check (char_length(btrim(name)) between 1 and 120),
  ingredient_id   text check (ingredient_id ~ '^ing_[a-z0-9_]+$'),
  kind            text not null default 'bought'
                  check (kind in ('bought', 'homemade_extract', 'infused_oil', 'hydrosol', 'grown', 'foraged', 'other')),
  stage           text not null default 'researching' check (stage in ('researching', 'testing', 'in_use', 'dropped')),
  origin_note     text check (char_length(origin_note) <= 500),
  method          text check (char_length(method) <= 4000),
  research        text check (char_length(research) <= 4000),
  links           text[] not null default '{}' check (cardinality(links) <= 10),
  cost_vnd        numeric check (cost_vnd >= 0 and cost_vnd <= 1000000000),
  yield_g         numeric check (yield_g > 0 and yield_g <= 1000000),
  shelf_life_days int check (shelf_life_days between 1 and 3650),
  made_on         date,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index my_ingredient_sources_user on public.my_ingredient_sources (user_id, ingredient_id);

-- Liên kết tài liệu phải là http(s)
create or replace function public.my_ingredient_sources_guard()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare l text;
begin
  new.user_id := auth.uid();
  new.updated_at := now();
  if tg_op = 'UPDATE' then new.created_at := old.created_at; end if;
  foreach l in array coalesce(new.links, '{}') loop
    if l !~ '^https?://' or char_length(l) > 500 then
      raise exception 'Liên kết tài liệu phải bắt đầu bằng http:// hoặc https://' using errcode = '22023';
    end if;
  end loop;
  return new;
end $fn$;
create trigger my_ingredient_sources_guard before insert or update on public.my_ingredient_sources
  for each row execute function public.my_ingredient_sources_guard();

alter table public.my_ingredient_sources enable row level security;
create policy my_ingredient_sources_own on public.my_ingredient_sources for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.my_ingredient_sources from anon, authenticated;
grant select, delete on public.my_ingredient_sources to authenticated;
grant insert (name, ingredient_id, kind, stage, origin_note, method, research, links, cost_vnd, yield_g, shelf_life_days, made_on)
  on public.my_ingredient_sources to authenticated;
grant update (name, ingredient_id, kind, stage, origin_note, method, research, links, cost_vnd, yield_g, shelf_life_days, made_on)
  on public.my_ingredient_sources to authenticated;
