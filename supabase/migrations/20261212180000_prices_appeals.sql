-- Lô 10: bảng giá nguyên liệu cá nhân và kháng nghị quyết định kiểm duyệt.
--   * my_ingredient_prices: mỗi thành viên tự ghi giá mua nguyên liệu (giá một gói, khối lượng gói, nơi mua) để ước tính
--     chi phí mẻ trên trang công thức. Riêng tư: chỉ chính người đó đọc / ghi.
--   * appeals: chủ nội dung bị ẩn hoặc bị trả về gửi kháng nghị kèm lý do; quản trị viên xét. Chấp nhận thì nội dung được
--     hiện lại (bình luận, bài, trả lời, đánh giá, ảnh, gợi ý thay thế) hoặc quay lại hàng chờ duyệt (công thức, cảnh báo).
--     Người ra quyết định ban đầu không tự xét kháng nghị (trừ khi không còn quản trị viên nào khác).

-- ---------------------------------------------------------------------------
-- Bảng giá cá nhân
-- ---------------------------------------------------------------------------
create table public.my_ingredient_prices (
  user_id        uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  ingredient_id  text not null references public.ingredients (id) on delete cascade,
  price_vnd      numeric not null check (price_vnd > 0 and price_vnd <= 1000000000),
  pack_g         numeric not null check (pack_g > 0 and pack_g <= 1000000),
  supplier       text check (char_length(btrim(supplier)) between 1 and 120),
  updated_at     timestamptz not null default now(),
  primary key (user_id, ingredient_id)
);

create or replace function public.my_price_before_write()
returns trigger language plpgsql set search_path = '' as $fn$
begin
  if auth.uid() is not null then
    new.user_id := auth.uid();
  end if;
  new.updated_at := now();
  new.supplier := nullif(btrim(new.supplier), '');
  return new;
end $fn$;
create trigger my_ingredient_prices_before_write before insert or update on public.my_ingredient_prices
  for each row execute function public.my_price_before_write();

alter table public.my_ingredient_prices enable row level security;
create policy my_prices_all on public.my_ingredient_prices for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.my_ingredient_prices from anon, authenticated;
grant select, delete on public.my_ingredient_prices to authenticated;
grant insert (ingredient_id, price_vnd, pack_g, supplier), update (price_vnd, pack_g, supplier) on public.my_ingredient_prices to authenticated;

-- ---------------------------------------------------------------------------
-- Kháng nghị
-- ---------------------------------------------------------------------------
-- Chủ sở hữu và trạng thái hiện tại của nội dung có thể kháng nghị
create or replace function public.appeal_target(p_type text, p_id text, out owner uuid, out status text, out link text)
language plpgsql stable security definer set search_path = '' as $fn$
begin
  case p_type
    when 'recipe' then
      select r.author_id, r.status, '/recipes/' || r.slug into owner, status, link from public.recipes r where r.id = p_id;
    when 'warning' then
      select w.created_by, w.status, '/my#canh-bao' into owner, status, link from public.safety_warnings w where w.id = p_id;
    when 'comment' then
      if p_id ~ '^[0-9]{1,18}$' then
        select c.user_id, c.status, '/recipes/' || r.slug || '#cong-dong' into owner, status, link
          from public.comments c join public.recipes r on r.id = c.recipe_id where c.id = p_id::bigint;
      end if;
    when 'forum_post' then
      if p_id ~ '^[0-9]{1,18}$' then
        select p.author_id, p.status, '/community/' || p.id into owner, status, link from public.forum_posts p where p.id = p_id::bigint;
      end if;
    when 'forum_reply' then
      if p_id ~ '^[0-9]{1,18}$' then
        select p.author_id, p.status, '/community/' || p.post_id || '#tra-loi' into owner, status, link from public.forum_replies p where p.id = p_id::bigint;
      end if;
    when 'ingredient_review' then
      if p_id ~ '^[0-9]{1,18}$' then
        select x.user_id, x.status, '/ingredients/' || x.ingredient_id into owner, status, link from public.ingredient_reviews x where x.id = p_id::bigint;
      end if;
    when 'rating' then
      if p_id ~ '^[^:]{1,60}:[0-9a-fA-F-]{36}$' then
        select x.user_id, x.status, '/recipes/' || r.slug || '#danh-gia' into owner, status, link
          from public.ratings x join public.recipes r on r.id = x.recipe_id
         where x.recipe_id = split_part(p_id, ':', 1) and x.user_id = split_part(p_id, ':', 2)::uuid;
      end if;
    when 'photo' then
      if p_id ~ '^[0-9]{1,18}$' then
        select x.user_id, x.status, '/recipes/' || r.slug || '#anh' into owner, status, link
          from public.recipe_photos x join public.recipes r on r.id = x.recipe_id where x.id = p_id::bigint;
      end if;
    when 'ingredient_substitute' then
      if p_id ~ '^[0-9]{1,18}$' then
        select x.user_id, x.status, '/ingredients/' || x.ingredient_id || '#thay-the' into owner, status, link
          from public.ingredient_substitutes x where x.id = p_id::bigint;
      end if;
    else
      null;
  end case;
end $fn$;
revoke execute on function public.appeal_target(text, text) from public, anon, authenticated;

create table public.appeals (
  id             bigint generated always as identity primary key,
  user_id        uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  entity_type    text not null check (entity_type in ('recipe', 'warning', 'comment', 'forum_post', 'forum_reply',
                                                      'ingredient_review', 'rating', 'photo', 'ingredient_substitute')),
  entity_id      text not null check (char_length(entity_id) between 1 and 100),
  from_status    text not null,
  reason         text not null check (char_length(btrim(reason)) between 20 and 2000),
  status         text not null default 'open' check (status in ('open', 'upheld', 'overturned')),
  decision_note  text check (char_length(decision_note) <= 1000),
  decided_by     uuid references public.profiles (id) on delete set null,
  decided_at     timestamptz,
  created_at     timestamptz not null default now()
);
create unique index appeals_one_open on public.appeals (entity_type, entity_id) where status = 'open';
create index appeals_queue_idx on public.appeals (status, created_at);
create index appeals_user_idx on public.appeals (user_id, created_at desc);

create or replace function public.appeal_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  t record;
begin
  if auth.uid() is null then
    return new;
  end if;
  new.user_id := auth.uid();
  new.status := 'open';
  new.decision_note := null;
  new.decided_by := null;
  new.decided_at := null;
  new.created_at := now();
  new.reason := btrim(new.reason);
  select * into t from public.appeal_target(new.entity_type, new.entity_id);
  if t.owner is null or t.owner <> auth.uid() then
    raise exception 'Chỉ kháng nghị được nội dung của chính bạn';
  end if;
  if t.status not in ('hidden', 'rejected', 'needs_changes') then
    raise exception 'Nội dung này không bị ẩn hay bị trả về nên không cần kháng nghị';
  end if;
  if exists (select 1 from public.appeals a where a.entity_type = new.entity_type and a.entity_id = new.entity_id and a.status = 'open') then
    raise exception 'Nội dung này đã có kháng nghị đang chờ xét';
  end if;
  if (select count(*) from public.appeals a where a.user_id = auth.uid() and a.created_at > now() - interval '1 day') >= 5 then
    raise exception 'Tối đa 5 kháng nghị mỗi ngày, hãy thử lại sau';
  end if;
  new.from_status := t.status;
  return new;
end $fn$;
create trigger appeals_before_insert before insert on public.appeals
  for each row execute function public.appeal_before_insert();

alter table public.moderation_events drop constraint moderation_events_entity_type_check;
alter table public.moderation_events add constraint moderation_events_entity_type_check
  check (entity_type in ('recipe', 'warning', 'ingredient', 'comment', 'profile', 'custom_request', 'premium_order',
                         'forum_post', 'forum_reply', 'ingredient_review', 'rating', 'report', 'ingredient_proposal', 'photo',
                         'ingredient_substitute', 'appeal'));

create or replace function public.decide_appeal(p_id bigint, p_overturn boolean, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $fn$
declare
  a public.appeals;
  t record;
  v_last_actor uuid;
  v_note text := nullif(btrim(p_note), '');
begin
  if not public.is_admin() then
    raise exception 'Chỉ quản trị viên được xét kháng nghị';
  end if;
  select * into a from public.appeals where id = p_id for update;
  if not found then
    raise exception 'Không tìm thấy kháng nghị %', p_id;
  end if;
  if a.status <> 'open' then
    raise exception 'Kháng nghị đã được xét';
  end if;
  if v_note is null then
    raise exception 'Cần ghi lý do quyết định để người kháng nghị biết';
  end if;
  select e.actor_id into v_last_actor from public.moderation_events e
   where e.entity_type = a.entity_type and e.entity_id = a.entity_id
   order by e.created_at desc, e.id desc limit 1;
  if v_last_actor = auth.uid()
     and exists (select 1 from public.profiles p where p.role = 'admin' and p.id <> auth.uid()) then
    raise exception 'Bạn ra quyết định ban đầu; hãy để một quản trị viên khác xét kháng nghị';
  end if;

  if p_overturn then
    select * into t from public.appeal_target(a.entity_type, a.entity_id);
    if t.status is distinct from a.from_status then
      raise exception 'Trạng thái nội dung đã thay đổi (%), hãy kiểm tra lại', public.status_vi(t.status);
    end if;
    case a.entity_type
      when 'recipe' then
        update public.recipes set status = 'pending_review' where id = a.entity_id;
        insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
        values ('recipe', a.entity_id, a.from_status, 'pending_review', auth.uid(), 'Kháng nghị được chấp nhận: ' || v_note);
      when 'warning' then
        update public.safety_warnings set status = 'pending_review' where id = a.entity_id;
        insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
        values ('warning', a.entity_id, a.from_status, 'pending_review', auth.uid(), 'Kháng nghị được chấp nhận: ' || v_note);
      when 'comment' then perform public.moderate_comment(a.entity_id::bigint, 'visible', 'Kháng nghị được chấp nhận: ' || v_note);
      when 'forum_post' then perform public.moderate_forum_post(a.entity_id::bigint, 'visible', 'Kháng nghị được chấp nhận: ' || v_note);
      when 'forum_reply' then perform public.moderate_forum_reply(a.entity_id::bigint, 'visible', 'Kháng nghị được chấp nhận: ' || v_note);
      when 'ingredient_review' then perform public.moderate_ingredient_review(a.entity_id::bigint, 'visible', 'Kháng nghị được chấp nhận: ' || v_note);
      when 'rating' then perform public.moderate_rating(split_part(a.entity_id, ':', 1), split_part(a.entity_id, ':', 2)::uuid, 'visible', 'Kháng nghị được chấp nhận: ' || v_note);
      when 'photo' then perform public.moderate_photo(a.entity_id::bigint, 'visible', 'Kháng nghị được chấp nhận: ' || v_note);
      when 'ingredient_substitute' then perform public.moderate_substitute(a.entity_id::bigint, 'visible', 'Kháng nghị được chấp nhận: ' || v_note);
    end case;
  end if;

  update public.appeals
     set status = case when p_overturn then 'overturned' else 'upheld' end,
         decision_note = v_note, decided_by = auth.uid(), decided_at = now()
   where id = p_id;
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('appeal', p_id::text, 'open', case when p_overturn then 'overturned' else 'upheld' end, auth.uid(), v_note);
end $fn$;
revoke execute on function public.decide_appeal(bigint, boolean, text) from public, anon;
grant execute on function public.decide_appeal(bigint, boolean, text) to authenticated;

-- Liên kết tới nội dung cho người kháng nghị và quản trị viên
create or replace function public.appeal_link(p_id bigint)
returns text language sql stable security definer set search_path = '' as $fn$
  select (public.appeal_target(a.entity_type, a.entity_id)).link
  from public.appeals a where a.id = p_id and (a.user_id = auth.uid() or public.is_staff())
$fn$;
revoke execute on function public.appeal_link(bigint) from public, anon;
grant execute on function public.appeal_link(bigint) to authenticated;

-- Nội dung của chính mình đang bị ẩn / trả về (để chọn kháng nghị)
create or replace function public.my_appealable()
returns table (entity_type text, entity_id text, status text, title text, link text, created_at timestamptz)
language sql stable security definer set search_path = '' as $fn$
  select 'recipe', r.id, r.status, r.title_vi, '/recipes/' || r.slug, r.updated_at
    from public.recipes r where r.author_id = auth.uid() and r.status = 'rejected'
  union all
  select 'warning', w.id, w.status, left(w.text_vi, 120), '/my#canh-bao', w.created_at
    from public.safety_warnings w where w.created_by = auth.uid() and w.status in ('rejected', 'needs_changes')
  union all
  select 'comment', c.id::text, c.status, left(c.body, 120), '/recipes/' || r.slug || '#cong-dong', c.created_at
    from public.comments c join public.recipes r on r.id = c.recipe_id where c.user_id = auth.uid() and c.status = 'hidden'
  union all
  select 'forum_post', p.id::text, p.status, p.title, '/community/' || p.id, p.created_at
    from public.forum_posts p where p.author_id = auth.uid() and p.status = 'hidden'
  union all
  select 'forum_reply', p.id::text, p.status, left(p.body, 120), '/community/' || p.post_id || '#tra-loi', p.created_at
    from public.forum_replies p where p.author_id = auth.uid() and p.status = 'hidden'
  union all
  select 'ingredient_review', x.id::text, x.status, coalesce(left(x.body, 120), 'Đánh giá ' || x.stars || ' sao'), '/ingredients/' || x.ingredient_id, x.created_at
    from public.ingredient_reviews x where x.user_id = auth.uid() and x.status = 'hidden'
  union all
  select 'rating', x.recipe_id || ':' || x.user_id, x.status, r.title_vi || ': ' || coalesce(left(x.body, 100), x.stars || ' sao'), '/recipes/' || r.slug || '#danh-gia', x.created_at
    from public.ratings x join public.recipes r on r.id = x.recipe_id where x.user_id = auth.uid() and x.status = 'hidden'
  union all
  select 'photo', x.id::text, x.status, coalesce(x.caption, 'Ảnh ' || r.title_vi), '/recipes/' || r.slug || '#anh', x.created_at
    from public.recipe_photos x join public.recipes r on r.id = x.recipe_id where x.user_id = auth.uid() and x.status = 'hidden'
  union all
  select 'ingredient_substitute', x.id::text, x.status, left(x.note, 120), '/ingredients/' || x.ingredient_id || '#thay-the', x.created_at
    from public.ingredient_substitutes x where x.user_id = auth.uid() and x.status = 'hidden'
  order by 6 desc
  limit 200
$fn$;
revoke execute on function public.my_appealable() from public, anon;
grant execute on function public.my_appealable() to authenticated;

alter table public.appeals enable row level security;
create policy appeals_read on public.appeals for select to authenticated using (user_id = auth.uid() or public.is_staff());
create policy appeals_insert on public.appeals for insert to authenticated with check (user_id = auth.uid());
create policy appeals_delete on public.appeals for delete to authenticated using (user_id = auth.uid() and status = 'open');
revoke all on public.appeals from anon, authenticated;
grant select, delete on public.appeals to authenticated;
grant insert (entity_type, entity_id, reason) on public.appeals to authenticated;

-- Thông báo kết quả kháng nghị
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
    when 'photo' then
      select p.user_id, r.slug into v_user, v_slug from public.recipe_photos p join public.recipes r on r.id = p.recipe_id
       where p.id = new.entity_id::bigint;
      v_title := format('Ảnh bạn đăng %s', public.status_vi(new.to_status));
      v_link := '/recipes/' || v_slug || '#anh';
    when 'ingredient_substitute' then
      select user_id, ingredient_id into v_user, v_slug from public.ingredient_substitutes where id = new.entity_id::bigint;
      v_title := format('Gợi ý nguyên liệu thay thế của bạn %s', public.status_vi(new.to_status));
      v_link := '/ingredients/' || v_slug || '#thay-the';
    when 'appeal' then
      select user_id into v_user from public.appeals where id = new.entity_id::bigint;
      v_title := case new.to_status when 'overturned' then 'Kháng nghị của bạn được chấp nhận' else 'Kháng nghị của bạn không được chấp nhận' end;
      v_link := '/my/appeals';
    else
      return new;
  end case;
  if v_link is null then
    return new;
  end if;
  perform public.notify(v_user, 'moderation', v_title, new.note, v_link);
  return new;
end $fn$;



