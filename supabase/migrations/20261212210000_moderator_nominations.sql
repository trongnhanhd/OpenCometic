-- Lô 14: đề cử và bầu điều hành viên.
--   * moderator_nominations: thành viên tự ứng cử hoặc đề cử người khác (đang là thành viên thường) kèm lời giới thiệu.
--     Người được đề cử phải nhận lời trước khi quản trị viên xét. Đề cử mở 14 ngày để cộng đồng ủng hộ / phản đối.
--     Mỗi người chỉ có một đề cử đang mở; bị từ chối thì 30 ngày sau mới được đề cử lại.
--   * nomination_votes: mỗi thành viên một phiếu (ủng hộ / phản đối, kèm nhận xét ngắn), sửa / rút được khi đề cử còn mở.
--     Người được đề cử không tự bỏ phiếu. Phiếu công khai để minh bạch.
--   * decide_nomination(): chỉ quản trị viên; chấp nhận thì nâng vai trò thành điều hành viên, từ chối phải ghi lý do.
--     Quyết định ghi vào moderation_events và báo cho người được đề cử.

create table public.moderator_nominations (
  id             bigint generated always as identity primary key,
  nominee_id     uuid not null references public.profiles (id) on delete cascade,
  nominated_by   uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  statement      text not null check (char_length(btrim(statement)) between 20 and 2000),
  accepted       boolean not null default false,
  status         text not null default 'open' check (status in ('open', 'approved', 'rejected', 'withdrawn')),
  closes_at      timestamptz not null default now() + interval '14 days',
  decided_by     uuid references public.profiles (id) on delete set null,
  decided_at     timestamptz,
  decision_note  text check (char_length(decision_note) <= 1000),
  created_at     timestamptz not null default now()
);
create unique index moderator_nominations_one_open on public.moderator_nominations (nominee_id) where status = 'open';
create index moderator_nominations_status_idx on public.moderator_nominations (status, created_at desc);

create or replace function public.nomination_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  v_role text;
begin
  if auth.uid() is not null then
    new.nominated_by := auth.uid();
  end if;
  new.statement := btrim(new.statement);
  new.status := 'open';
  new.accepted := new.nominee_id = new.nominated_by;
  new.closes_at := now() + interval '14 days';
  new.decided_by := null;
  new.decided_at := null;
  new.decision_note := null;
  select role into v_role from public.profiles where id = new.nominee_id;
  if v_role is null then
    raise exception 'Không tìm thấy thành viên';
  elsif v_role <> 'member' then
    raise exception 'Người này đã là điều hành viên hoặc quản trị viên';
  end if;
  if exists (select 1 from public.moderator_nominations where nominee_id = new.nominee_id and status = 'open') then
    raise exception 'Thành viên này đang có một đề cử mở';
  end if;
  if exists (select 1 from public.moderator_nominations where nominee_id = new.nominee_id and status = 'rejected'
             and decided_at > now() - interval '30 days') then
    raise exception 'Đề cử gần nhất bị từ chối chưa quá 30 ngày';
  end if;
  return new;
end $fn$;
create trigger moderator_nominations_before_insert before insert on public.moderator_nominations
  for each row execute function public.nomination_before_insert();

-- Báo cho người được đề cử (nếu do người khác đề cử) và các quản trị viên
create or replace function public.nomination_after_insert()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  v_name text;
begin
  select display_name into v_name from public.profiles where id = new.nominee_id;
  if new.nominee_id <> new.nominated_by then
    perform public.notify(new.nominee_id, 'moderation', 'Bạn được đề cử làm điều hành viên',
      'Vào trang quy chế để nhận lời hoặc từ chối.', '/governance#de-cu-' || new.id);
  end if;
  insert into public.notifications (user_id, kind, title, link)
  select p.id, 'moderation', left(format('Đề cử điều hành viên mới: %s', v_name), 300), '/admin/nominations'
  from public.profiles p where p.role = 'admin' and p.id is distinct from auth.uid();
  return new;
end $fn$;
create trigger moderator_nominations_after_insert after insert on public.moderator_nominations
  for each row execute function public.nomination_after_insert();

alter table public.moderator_nominations enable row level security;
create policy moderator_nominations_read on public.moderator_nominations for select using (true);
create policy moderator_nominations_insert on public.moderator_nominations for insert to authenticated
  with check (nominated_by = auth.uid());
revoke all on public.moderator_nominations from anon, authenticated;
grant select on public.moderator_nominations to anon, authenticated;
grant insert (nominee_id, statement) on public.moderator_nominations to authenticated;

-- Người được đề cử nhận lời
create or replace function public.accept_nomination(p_id bigint)
returns void language plpgsql security definer set search_path = '' as $fn$
begin
  update public.moderator_nominations set accepted = true
  where id = p_id and nominee_id = auth.uid() and status = 'open';
  if not found then
    raise exception 'Không có đề cử mở nào dành cho bạn';
  end if;
end $fn$;

-- Người được đề cử hoặc người đề cử rút lại
create or replace function public.withdraw_nomination(p_id bigint)
returns void language plpgsql security definer set search_path = '' as $fn$
begin
  update public.moderator_nominations set status = 'withdrawn', decided_at = now(), decided_by = auth.uid()
  where id = p_id and status = 'open' and auth.uid() in (nominee_id, nominated_by);
  if not found then
    raise exception 'Bạn không rút được đề cử này';
  end if;
end $fn$;

create or replace function public.decide_nomination(p_id bigint, p_approve boolean, p_note text)
returns void language plpgsql security definer set search_path = '' as $fn$
declare
  n public.moderator_nominations;
  v_note text := nullif(btrim(p_note), '');
begin
  if not public.is_admin() then
    raise exception 'Chỉ quản trị viên được quyết định đề cử';
  end if;
  select * into n from public.moderator_nominations where id = p_id for update;
  if not found or n.status <> 'open' then
    raise exception 'Đề cử không còn mở';
  end if;
  if p_approve and not n.accepted then
    raise exception 'Người được đề cử chưa nhận lời';
  end if;
  if not p_approve and v_note is null then
    raise exception 'Cần ghi lý do khi từ chối';
  end if;
  update public.moderator_nominations
     set status = case when p_approve then 'approved' else 'rejected' end,
         decided_by = auth.uid(), decided_at = now(), decision_note = v_note
   where id = p_id;
  if p_approve then
    update public.profiles set role = 'moderator' where id = n.nominee_id and role = 'member';
    insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
    values ('profile', n.nominee_id::text, 'member', 'moderator', auth.uid(), coalesce(v_note, 'Đề cử #' || p_id));
  end if;
  perform public.notify(n.nominee_id, 'moderation',
    case when p_approve then 'Bạn đã trở thành điều hành viên' else 'Đề cử điều hành viên không được chấp nhận' end,
    left(v_note, 500), '/governance#de-cu-' || p_id);
end $fn$;

revoke execute on function public.accept_nomination(bigint) from public, anon;
revoke execute on function public.withdraw_nomination(bigint) from public, anon;
revoke execute on function public.decide_nomination(bigint, boolean, text) from public, anon;
grant execute on function public.accept_nomination(bigint) to authenticated;
grant execute on function public.withdraw_nomination(bigint) to authenticated;
grant execute on function public.decide_nomination(bigint, boolean, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Phiếu ủng hộ / phản đối
-- ---------------------------------------------------------------------------
create table public.nomination_votes (
  nomination_id  bigint not null references public.moderator_nominations (id) on delete cascade,
  voter_id       uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  support        boolean not null,
  comment        text check (char_length(btrim(comment)) between 1 and 500),
  created_at     timestamptz not null default now(),
  primary key (nomination_id, voter_id)
);

create or replace function public.nomination_vote_guard()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  n public.moderator_nominations;
begin
  select * into n from public.moderator_nominations
  where id = case when tg_op = 'DELETE' then old.nomination_id else new.nomination_id end;
  if auth.uid() is not null and (n.status <> 'open' or n.closes_at < now()) then
    raise exception 'Đề cử đã đóng, không bỏ phiếu được nữa';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  if auth.uid() is not null then
    new.voter_id := auth.uid();
  end if;
  if new.voter_id = n.nominee_id then
    raise exception 'Người được đề cử không tự bỏ phiếu';
  end if;
  new.comment := nullif(btrim(new.comment), '');
  if tg_op = 'UPDATE' then
    new.nomination_id := old.nomination_id;
    new.voter_id := old.voter_id;
  end if;
  return new;
end $fn$;
create trigger nomination_votes_guard before insert or update or delete on public.nomination_votes
  for each row execute function public.nomination_vote_guard();

alter table public.nomination_votes enable row level security;
create policy nomination_votes_read on public.nomination_votes for select using (true);
create policy nomination_votes_insert on public.nomination_votes for insert to authenticated with check (voter_id = auth.uid());
create policy nomination_votes_update on public.nomination_votes for update to authenticated
  using (voter_id = auth.uid()) with check (voter_id = auth.uid());
create policy nomination_votes_delete on public.nomination_votes for delete to authenticated using (voter_id = auth.uid());
revoke all on public.nomination_votes from anon, authenticated;
grant select on public.nomination_votes to anon, authenticated;
grant insert (nomination_id, support, comment), update (support, comment), delete on public.nomination_votes to authenticated;
