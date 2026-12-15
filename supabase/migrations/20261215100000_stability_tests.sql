-- Lô 37: thử ổn định nhanh cho từng mẻ.
--   Một mẻ (recipe_makes) có thể chia thành bộ mẫu: R phòng, C tủ lạnh, H tủ ấm 40–45 °C, F đông–rã đông, L ánh sáng.
--   Mỗi lọ được kiểm tra theo ngày (tách lớp, đổi màu, đổi mùi, kết cấu, mốc, pH, khối lượng).
--   Kết luận tính ở lib/stability.ts. Dữ liệu là riêng tư: chỉ chủ mẻ đọc và ghi.

create table public.stability_plans (
  id          bigint generated always as identity primary key,
  make_id     bigint not null unique references public.recipe_makes (id) on delete cascade,
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  started_on  date not null default current_date,
  note        text check (note is null or char_length(note) <= 1000),
  created_at  timestamptz not null default now()
);

create table public.stability_samples (
  id               bigint generated always as identity primary key,
  plan_id          bigint not null references public.stability_plans (id) on delete cascade,
  user_id          uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  code             text not null check (code in ('R', 'C', 'H', 'F', 'L')),
  initial_weight_g numeric check (initial_weight_g is null or initial_weight_g between 0.1 and 10000),
  unique (plan_id, code)
);

create table public.stability_checks (
  id            bigint generated always as identity primary key,
  sample_id     bigint not null references public.stability_samples (id) on delete cascade,
  user_id       uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  day           smallint not null check (day between 0 and 365),
  checked_on    date not null default current_date,
  separated     boolean not null default false,
  color_changed boolean not null default false,
  smell_changed boolean not null default false,
  mold          boolean not null default false,
  texture       text not null default 'same' check (texture in ('same', 'thinner', 'thicker', 'grainy')),
  ph            numeric check (ph is null or ph between 0 and 14),
  weight_g      numeric check (weight_g is null or weight_g between 0 and 10000),
  note          text check (note is null or char_length(note) <= 500),
  created_at    timestamptz not null default now(),
  unique (sample_id, day)
);
create index stability_checks_sample_idx on public.stability_checks (sample_id, day);
create index stability_plans_user_idx on public.stability_plans (user_id);

-- Người ghi luôn là người đang đăng nhập; không đổi mẻ / lọ của một dòng đã có; không ghi ngày ở tương lai.
create or replace function public.stability_before_write()
returns trigger language plpgsql set search_path = '' as $fn$
begin
  if auth.uid() is not null then
    new.user_id := auth.uid();
  end if;
  if tg_table_name = 'stability_checks' then
    if new.checked_on > current_date then
      raise exception 'Ngày kiểm tra không được ở tương lai';
    end if;
  elsif tg_table_name = 'stability_plans' then
    if new.started_on > current_date then
      raise exception 'Ngày bắt đầu không được ở tương lai';
    end if;
  end if;
  return new;
end $fn$;
create trigger stability_plans_bw before insert or update on public.stability_plans for each row execute function public.stability_before_write();
create trigger stability_samples_bw before insert or update on public.stability_samples for each row execute function public.stability_before_write();
create trigger stability_checks_bw before insert or update on public.stability_checks for each row execute function public.stability_before_write();
revoke execute on function public.stability_before_write() from public, anon, authenticated;

alter table public.stability_plans enable row level security;
alter table public.stability_samples enable row level security;
alter table public.stability_checks enable row level security;

create policy stability_plans_own on public.stability_plans for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (select 1 from public.recipe_makes m where m.id = make_id and m.user_id = auth.uid()));
create policy stability_samples_own on public.stability_samples for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (select 1 from public.stability_plans p where p.id = plan_id and p.user_id = auth.uid()));
create policy stability_checks_own on public.stability_checks for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (select 1 from public.stability_samples s where s.id = sample_id and s.user_id = auth.uid()));

revoke all on public.stability_plans, public.stability_samples, public.stability_checks from anon, authenticated;
grant select, delete on public.stability_plans, public.stability_samples, public.stability_checks to authenticated;
grant insert (make_id, started_on, note), update (started_on, note) on public.stability_plans to authenticated;
grant insert (plan_id, code, initial_weight_g), update (initial_weight_g) on public.stability_samples to authenticated;
grant insert (sample_id, day, checked_on, separated, color_changed, smell_changed, mold, texture, ph, weight_g, note),
      update (checked_on, separated, color_changed, smell_changed, mold, texture, ph, weight_g, note) on public.stability_checks to authenticated;

notify pgrst, 'reload schema';
