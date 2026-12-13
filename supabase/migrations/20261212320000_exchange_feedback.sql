-- Lô 32: uy tín trao đổi nguyên liệu giữa thành viên.
--   Sau khi một lần trao đổi đã thật sự diễn ra, hai bên đánh giá nhau (tốt / chưa tốt, nhận xét ngắn):
--     * offer:     người đăng tin chia lẻ ↔ người có yêu cầu được đồng ý
--     * group_buy: người tổ chức ↔ từng người tham gia, khi đợt đã chia xong
--     * wanted:    người đăng tin cần ↔ người trả lời được chọn
--   Mỗi người đánh giá một người một lần cho mỗi lần trao đổi; sửa được trong 30 ngày, xoá được. Điều hành viên ẩn
--   đánh giá sai (cần lý do). Người được đánh giá nhận thông báo.
--   * member_trust: số lần tốt / chưa tốt và số người khác nhau đã đánh giá, công khai.

create table public.exchange_feedback (
  id             bigint generated always as identity primary key,
  kind           text not null check (kind in ('offer', 'group_buy', 'wanted')),
  ref_id         bigint not null,
  from_user      uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  to_user        uuid not null references public.profiles (id) on delete cascade,
  positive       boolean not null,
  comment        text check (comment is null or char_length(comment) <= 300),
  status         text not null default 'visible' check (status in ('visible', 'hidden')),
  hidden_reason  text check (hidden_reason is null or char_length(hidden_reason) <= 300),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (kind, ref_id, from_user, to_user),
  check (from_user <> to_user)
);
create index exchange_feedback_to_idx on public.exchange_feedback (to_user, created_at desc);

-- Hai người đã trao đổi với nhau qua (kind, ref_id) chưa
create or replace function public.exchange_partners(p_kind text, p_ref bigint, a uuid, b uuid)
returns boolean language sql stable security definer set search_path = '' as $fn$
  select case p_kind
    when 'offer' then exists (
      select 1 from public.offer_requests r join public.ingredient_offers o on o.id = r.offer_id
      where o.id = p_ref and r.status = 'accepted'
        and ((o.user_id = a and r.user_id = b) or (o.user_id = b and r.user_id = a)))
    when 'group_buy' then exists (
      select 1 from public.group_buy_joins j join public.group_buys g on g.id = j.group_buy_id
      where g.id = p_ref and g.status = 'done'
        and ((g.user_id = a and j.user_id = b) or (g.user_id = b and j.user_id = a)))
    when 'wanted' then exists (
      select 1 from public.wanted_replies r join public.ingredient_wanted w on w.id = r.wanted_id
      where w.id = p_ref and r.status = 'chosen'
        and ((w.user_id = a and r.user_id = b) or (w.user_id = b and r.user_id = a)))
    else false
  end
$fn$;
revoke execute on function public.exchange_partners(text, bigint, uuid, uuid) from public, anon;
grant execute on function public.exchange_partners(text, bigint, uuid, uuid) to authenticated;

create or replace function public.exchange_feedback_guard()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  link text;
  who text;
begin
  new.comment := nullif(btrim(new.comment), '');
  new.updated_at := now();
  if tg_op = 'INSERT' then
    new.from_user := auth.uid();
    new.status := 'visible';
    new.hidden_reason := null;
    if not public.exchange_partners(new.kind, new.ref_id, new.from_user, new.to_user) then
      raise exception 'Chỉ đánh giá người đã trao đổi xong với bạn';
    end if;
    link := case new.kind when 'offer' then '/sharing/' when 'group_buy' then '/group-buys/' else '/sharing/wanted/' end || new.ref_id;
    select display_name into who from public.profiles where id = new.from_user;
    perform public.notify(new.to_user, 'sharing',
      format('%s đánh giá lần trao đổi với bạn: %s', coalesce(who, 'Một thành viên'), case when new.positive then 'tốt' else 'chưa tốt' end),
      new.comment, link);
    return new;
  end if;

  new.kind := old.kind;
  new.ref_id := old.ref_id;
  new.from_user := old.from_user;
  new.to_user := old.to_user;
  new.created_at := old.created_at;
  if public.is_staff() and auth.uid() is distinct from old.from_user then
    new.positive := old.positive;
    new.comment := old.comment;
    if new.status = 'hidden' and old.status <> 'hidden' and coalesce(btrim(new.hidden_reason), '') = '' then
      raise exception 'Cần ghi lý do khi ẩn đánh giá';
    end if;
    if new.status = 'visible' then
      new.hidden_reason := null;
    end if;
  else
    new.status := old.status;
    new.hidden_reason := old.hidden_reason;
    if old.status = 'hidden' then
      raise exception 'Đánh giá đã bị ẩn, không sửa được';
    end if;
    if old.created_at < now() - interval '30 days' then
      raise exception 'Chỉ sửa đánh giá trong 30 ngày';
    end if;
  end if;
  return new;
end $fn$;
create trigger exchange_feedback_guard before insert or update on public.exchange_feedback
  for each row execute function public.exchange_feedback_guard();

alter table public.exchange_feedback enable row level security;
create policy exchange_feedback_read on public.exchange_feedback for select
  using (status = 'visible' or from_user = auth.uid() or to_user = auth.uid() or public.is_staff());
create policy exchange_feedback_insert on public.exchange_feedback for insert to authenticated with check (from_user = auth.uid());
create policy exchange_feedback_update on public.exchange_feedback for update to authenticated
  using (from_user = auth.uid() or public.is_staff()) with check (from_user = auth.uid() or public.is_staff());
create policy exchange_feedback_delete on public.exchange_feedback for delete to authenticated using (from_user = auth.uid() or public.is_admin());
revoke all on public.exchange_feedback from anon, authenticated;
grant select on public.exchange_feedback to anon, authenticated;
grant insert (kind, ref_id, to_user, positive, comment) on public.exchange_feedback to authenticated;
grant update (positive, comment, status, hidden_reason) on public.exchange_feedback to authenticated;
grant delete on public.exchange_feedback to authenticated;

-- Tổng hợp uy tín công khai
create or replace view public.member_trust with (security_invoker = false) as
  select to_user as user_id,
         count(*) filter (where positive)::int as positive,
         count(*) filter (where not positive)::int as negative,
         count(distinct from_user)::int as people
  from public.exchange_feedback
  where status = 'visible'
  group by to_user;
grant select on public.member_trust to anon, authenticated;
