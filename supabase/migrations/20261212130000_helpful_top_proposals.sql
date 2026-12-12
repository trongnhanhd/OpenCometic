-- Lô 4: nhận xét hữu ích, bảng xếp hạng, thành viên đề xuất nguyên liệu mới.
--   * review_votes: thành viên bấm "hữu ích" cho đánh giá công thức (entity_id '<recipe_id>:<user_id>') và đánh giá
--     nguyên liệu (id). Không tự bình chọn nhận xét của mình, chỉ bình chọn nhận xét đang hiện. Ai cũng xem được
--     số bình chọn qua helpful_counts(); danh sách người bình chọn chỉ chính họ đọc được.
--   * ingredient_usage: số công thức đã xuất bản dùng mỗi nguyên liệu (cho bảng xếp hạng).
--   * ingredient_proposals: thành viên đề xuất nguyên liệu chưa có trong thư viện; điều hành viên duyệt (tạo
--     nguyên liệu mới, trạng thái approved) hoặc từ chối kèm ghi chú; người đề xuất nhận thông báo.

-- ---------------------------------------------------------------------------
-- Nhận xét hữu ích
-- ---------------------------------------------------------------------------
create table public.review_votes (
  entity_type text not null check (entity_type in ('rating', 'ingredient_review')),
  entity_id   text not null check (char_length(entity_id) between 1 and 100),
  user_id     uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (entity_type, entity_id, user_id)
);
create index review_votes_entity_idx on public.review_votes (entity_type, entity_id);

-- Chạy với quyền người bình chọn: chỉ bình chọn nhận xét mình đang xem được, không phải của mình
create or replace function public.review_vote_before_insert()
returns trigger language plpgsql set search_path = '' as $fn$
declare
  v_owner uuid;
begin
  if auth.uid() is null then
    return new;
  end if;
  new.user_id := auth.uid();
  new.created_at := now();
  if new.entity_type = 'rating' then
    if new.entity_id !~ '^[^:]{1,60}:[0-9a-fA-F-]{36}$' then
      raise exception 'Không tìm thấy nhận xét';
    end if;
    select user_id into v_owner from public.ratings
     where recipe_id = split_part(new.entity_id, ':', 1) and user_id = split_part(new.entity_id, ':', 2)::uuid
       and status = 'visible' and body is not null;
  else
    if new.entity_id !~ '^[0-9]{1,18}$' then
      raise exception 'Không tìm thấy nhận xét';
    end if;
    select user_id into v_owner from public.ingredient_reviews where id = new.entity_id::bigint and status = 'visible';
  end if;
  if v_owner is null then
    raise exception 'Không tìm thấy nhận xét';
  end if;
  if v_owner = auth.uid() then
    raise exception 'Không tự bình chọn nhận xét của mình';
  end if;
  return new;
end $fn$;
create trigger review_votes_before_insert before insert on public.review_votes
  for each row execute function public.review_vote_before_insert();

create or replace function public.helpful_counts(p_type text, p_ids text[])
returns table (entity_id text, votes int) language sql stable security definer set search_path = '' as $fn$
  select v.entity_id, count(*)::int from public.review_votes v
  where v.entity_type = p_type and v.entity_id = any (p_ids[1:500])
  group by v.entity_id
$fn$;
revoke execute on function public.helpful_counts(text, text[]) from public;
grant execute on function public.helpful_counts(text, text[]) to anon, authenticated;

alter table public.review_votes enable row level security;
create policy review_votes_read on public.review_votes for select to authenticated using (user_id = auth.uid());
create policy review_votes_insert on public.review_votes for insert to authenticated with check (user_id = auth.uid());
create policy review_votes_delete on public.review_votes for delete to authenticated using (user_id = auth.uid());
revoke all on public.review_votes from anon, authenticated;
grant select, delete on public.review_votes to authenticated;
grant insert (entity_type, entity_id) on public.review_votes to authenticated;

-- ---------------------------------------------------------------------------
-- Bảng xếp hạng: nguyên liệu dùng trong công thức đã xuất bản (công khai)
-- ---------------------------------------------------------------------------
create view public.ingredient_usage with (security_invoker = true) as
  select ri.ingredient_id, count(distinct ri.recipe_id)::int as recipe_count
  from public.recipe_items ri
  join public.recipes r on r.id = ri.recipe_id
  where r.status = 'published' and r.visibility = 'public'
  group by ri.ingredient_id;
grant select on public.ingredient_usage to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Đề xuất nguyên liệu mới
-- ---------------------------------------------------------------------------
create table public.ingredient_proposals (
  id               bigint generated always as identity primary key,
  user_id          uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name_vi          text not null check (char_length(btrim(name_vi)) between 2 and 120),
  inci_name        text not null check (char_length(btrim(inci_name)) between 2 and 200),
  name_en          text check (char_length(name_en) <= 120),
  functions        text[] not null default '{}' check (cardinality(functions) <= 10),
  phase_hint       text check (phase_hint in ('water', 'oil', 'cool_down', 'solid')),
  typical_use_min  numeric check (typical_use_min >= 0 and typical_use_min <= 100),
  typical_use_max  numeric check (typical_use_max > 0 and typical_use_max <= 100),
  notes            text check (char_length(notes) <= 2000),
  source_url       text check (source_url ~ '^https?://' and char_length(source_url) <= 500),
  status           text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  review_note      text check (char_length(review_note) <= 1000),
  ingredient_id    text references public.ingredients (id) on delete set null,
  reviewed_by      uuid references public.profiles (id) on delete set null,
  reviewed_at      timestamptz,
  created_at       timestamptz not null default now(),
  check (typical_use_min is null or typical_use_max is null or typical_use_min <= typical_use_max)
);
create index ingredient_proposals_queue_idx on public.ingredient_proposals (status, created_at);

create or replace function public.ingredient_proposal_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  if auth.uid() is null then
    return new;
  end if;
  new.user_id := auth.uid();
  new.status := 'pending';
  new.review_note := null;
  new.ingredient_id := null;
  new.reviewed_by := null;
  new.reviewed_at := null;
  new.created_at := now();
  new.name_vi := btrim(new.name_vi);
  new.inci_name := btrim(new.inci_name);
  if not public.is_staff()
     and (select count(*) from public.ingredient_proposals p where p.user_id = auth.uid() and p.created_at > now() - interval '1 day') >= 10 then
    raise exception 'Tối đa 10 đề xuất nguyên liệu mỗi ngày, hãy thử lại sau';
  end if;
  if exists (select 1 from public.ingredients i where lower(i.inci_name) = lower(new.inci_name)) then
    raise exception 'Nguyên liệu có INCI “%” đã có trong thư viện', new.inci_name;
  end if;
  if exists (select 1 from public.ingredient_proposals p where lower(p.inci_name) = lower(new.inci_name) and p.status = 'pending') then
    raise exception 'Nguyên liệu “%” đã có người đề xuất, đang chờ duyệt', new.inci_name;
  end if;
  return new;
end $fn$;
create trigger ingredient_proposals_before_insert before insert on public.ingredient_proposals
  for each row execute function public.ingredient_proposal_before_insert();

alter table public.moderation_events drop constraint moderation_events_entity_type_check;
alter table public.moderation_events add constraint moderation_events_entity_type_check
  check (entity_type in ('recipe', 'warning', 'ingredient', 'comment', 'profile', 'custom_request', 'premium_order',
                         'forum_post', 'forum_reply', 'ingredient_review', 'rating', 'report', 'ingredient_proposal'));

-- Duyệt: tạo nguyên liệu mới (approved) từ đề xuất; p_ingredient_id dạng ing_xxx. Từ chối: cần ghi chú.
create or replace function public.review_ingredient_proposal(p_id bigint, p_approve boolean, p_ingredient_id text default null, p_note text default null)
returns text language plpgsql security definer set search_path = '' as $fn$
declare
  p public.ingredient_proposals;
begin
  if not public.is_staff() then
    raise exception 'Chỉ điều hành viên được duyệt đề xuất nguyên liệu';
  end if;
  select * into p from public.ingredient_proposals where id = p_id for update;
  if not found then
    raise exception 'Không tìm thấy đề xuất %', p_id;
  end if;
  if p.status <> 'pending' then
    raise exception 'Đề xuất đã được xử lý';
  end if;
  if p_approve then
    if p_ingredient_id is null or p_ingredient_id !~ '^ing_[a-z0-9_]+$' then
      raise exception 'Mã nguyên liệu phải có dạng ing_ten_nguyen_lieu (chữ thường, số, gạch dưới)';
    end if;
    if exists (select 1 from public.ingredients where id = p_ingredient_id) then
      raise exception 'Mã nguyên liệu % đã tồn tại', p_ingredient_id;
    end if;
    if exists (select 1 from public.ingredients i where lower(i.inci_name) = lower(p.inci_name)) then
      raise exception 'Nguyên liệu có INCI “%” đã có trong thư viện', p.inci_name;
    end if;
    insert into public.ingredients (id, name_vi, name_en, inci_name, functions, phase_hint, typical_use_min, typical_use_max, notes, status)
    values (p_ingredient_id, p.name_vi, nullif(btrim(p.name_en), ''), p.inci_name, p.functions, p.phase_hint,
            p.typical_use_min, p.typical_use_max,
            nullif(concat_ws(E'\n', nullif(btrim(p.notes), ''), case when p.source_url is not null then 'Nguồn: ' || p.source_url end), ''),
            'approved');
    update public.ingredient_proposals
       set status = 'approved', ingredient_id = p_ingredient_id, review_note = nullif(btrim(p_note), ''), reviewed_by = auth.uid(), reviewed_at = now()
     where id = p_id;
  else
    if coalesce(btrim(p_note), '') = '' then
      raise exception 'Cần ghi lý do từ chối để người đề xuất biết';
    end if;
    update public.ingredient_proposals
       set status = 'rejected', review_note = btrim(p_note), reviewed_by = auth.uid(), reviewed_at = now()
     where id = p_id;
  end if;
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('ingredient_proposal', p_id::text, 'pending', case when p_approve then 'approved' else 'rejected' end, auth.uid(), nullif(btrim(p_note), ''));
  return case when p_approve then p_ingredient_id end;
end $fn$;
revoke execute on function public.review_ingredient_proposal(bigint, boolean, text, text) from public, anon;
grant execute on function public.review_ingredient_proposal(bigint, boolean, text, text) to authenticated;

alter table public.ingredient_proposals enable row level security;
create policy ingredient_proposals_read on public.ingredient_proposals for select to authenticated
  using (user_id = auth.uid() or public.is_staff());
create policy ingredient_proposals_insert on public.ingredient_proposals for insert to authenticated
  with check (user_id = auth.uid());
create policy ingredient_proposals_delete on public.ingredient_proposals for delete to authenticated
  using (user_id = auth.uid() and status = 'pending');
revoke all on public.ingredient_proposals from anon, authenticated;
grant select, delete on public.ingredient_proposals to authenticated;
grant insert (name_vi, inci_name, name_en, functions, phase_hint, typical_use_min, typical_use_max, notes, source_url)
  on public.ingredient_proposals to authenticated;

-- Thông báo kết quả duyệt đề xuất cho người đề xuất
create or replace function public.notify_moderation_event()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  v_user uuid;
  v_title text;
  v_link text;
  v_name text;
  v_slug text;
  v_ref bigint;
begin
  if new.from_status is not distinct from new.to_status then
    return new;
  end if;
  case new.entity_type
    when 'recipe' then
      select author_id, title_vi, slug into v_user, v_name, v_slug from public.recipes where id = new.entity_id;
      v_title := format('Công thức “%s” %s', v_name, public.status_vi(new.to_status));
      v_link := '/recipes/' || v_slug;
    when 'warning' then
      select created_by into v_user from public.safety_warnings where id = new.entity_id;
      v_title := format('Cảnh báo bạn đề xuất %s', public.status_vi(new.to_status));
      v_link := '/my#canh-bao';
    when 'comment' then
      select c.user_id, r.slug into v_user, v_slug from public.comments c join public.recipes r on r.id = c.recipe_id
       where c.id = new.entity_id::bigint;
      v_title := format('Bình luận của bạn %s', public.status_vi(new.to_status));
      v_link := '/recipes/' || v_slug || '#cong-dong';
    when 'forum_post' then
      select author_id, title into v_user, v_name from public.forum_posts where id = new.entity_id::bigint;
      v_title := format('Bài “%s” %s', v_name, public.status_vi(new.to_status));
      v_link := '/community/' || new.entity_id;
    when 'forum_reply' then
      select author_id, post_id into v_user, v_ref from public.forum_replies where id = new.entity_id::bigint;
      v_title := format('Trả lời của bạn %s', public.status_vi(new.to_status));
      v_link := '/community/' || v_ref || '#tra-loi';
    when 'ingredient_review' then
      select user_id, ingredient_id into v_user, v_name from public.ingredient_reviews where id = new.entity_id::bigint;
      v_title := format('Đánh giá nguyên liệu của bạn %s', public.status_vi(new.to_status));
      v_link := '/ingredients/' || v_name;
    when 'rating' then
      v_user := split_part(new.entity_id, ':', 2)::uuid;
      select slug into v_slug from public.recipes where id = split_part(new.entity_id, ':', 1);
      v_title := format('Đánh giá công thức của bạn %s', public.status_vi(new.to_status));
      v_link := '/recipes/' || v_slug || '#danh-gia';
    when 'ingredient_proposal' then
      select user_id, name_vi, ingredient_id into v_user, v_name, v_slug from public.ingredient_proposals where id = new.entity_id::bigint;
      v_title := format('Đề xuất nguyên liệu “%s” %s', v_name, public.status_vi(new.to_status));
      v_link := case when v_slug is not null then '/ingredients/' || v_slug else '/ingredients/propose' end;
    else
      return new;
  end case;
  if v_link is null then
    return new;
  end if;
  perform public.notify(v_user, 'moderation', v_title, new.note, v_link);
  return new;
end $fn$;

