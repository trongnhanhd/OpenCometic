-- Lô 8: gợi ý nguyên liệu thay thế tương đương.
--   * ingredient_substitutes: thành viên gợi ý nguyên liệu B thay được cho A (kèm ghi chú cách đổi, tỉ lệ, khác biệt).
--     Gợi ý chờ duyệt (pending) rồi mới hiện; mỗi cặp nguyên liệu chỉ một gợi ý (không phân biệt chiều).
--     Tối đa 20 gợi ý mỗi ngày (điều hành viên không giới hạn). Người gợi ý nhận thông báo kết quả duyệt.
--   * moderate_substitute(): điều hành viên hiện / ẩn, ghi lịch sử kiểm duyệt.

create table public.ingredient_substitutes (
  id             bigint generated always as identity primary key,
  ingredient_id  text not null references public.ingredients (id) on delete cascade,
  substitute_id  text not null references public.ingredients (id) on delete cascade,
  note           text not null check (char_length(btrim(note)) between 10 and 1000),
  user_id        uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  status         text not null default 'pending' check (status in ('pending', 'visible', 'hidden')),
  created_at     timestamptz not null default now(),
  check (ingredient_id <> substitute_id)
);
create unique index ingredient_substitutes_pair_uq
  on public.ingredient_substitutes (least(ingredient_id, substitute_id), greatest(ingredient_id, substitute_id));
create index ingredient_substitutes_a_idx on public.ingredient_substitutes (ingredient_id, status);
create index ingredient_substitutes_b_idx on public.ingredient_substitutes (substitute_id, status);
create index ingredient_substitutes_queue_idx on public.ingredient_substitutes (status, created_at);

create or replace function public.ingredient_substitute_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $fn$
begin
  if auth.uid() is null then
    return new;
  end if;
  new.user_id := auth.uid();
  new.status := 'pending';
  new.created_at := now();
  new.note := btrim(new.note);
  if new.ingredient_id = new.substitute_id then
    raise exception 'Chọn một nguyên liệu khác để thay thế';
  end if;
  if (select count(*) from public.ingredients i where i.id in (new.ingredient_id, new.substitute_id) and i.status = 'approved') < 2 then
    raise exception 'Chỉ gợi ý giữa các nguyên liệu đã duyệt trong thư viện';
  end if;
  if exists (select 1 from public.ingredient_substitutes s
              where least(s.ingredient_id, s.substitute_id) = least(new.ingredient_id, new.substitute_id)
                and greatest(s.ingredient_id, s.substitute_id) = greatest(new.ingredient_id, new.substitute_id)) then
    raise exception 'Cặp nguyên liệu này đã có người gợi ý';
  end if;
  if not public.is_staff()
     and (select count(*) from public.ingredient_substitutes s where s.user_id = auth.uid() and s.created_at > now() - interval '1 day') >= 20 then
    raise exception 'Tối đa 20 gợi ý thay thế mỗi ngày, hãy thử lại sau';
  end if;
  return new;
end $fn$;
create trigger ingredient_substitutes_before_insert before insert on public.ingredient_substitutes
  for each row execute function public.ingredient_substitute_before_insert();

alter table public.moderation_events drop constraint moderation_events_entity_type_check;
alter table public.moderation_events add constraint moderation_events_entity_type_check
  check (entity_type in ('recipe', 'warning', 'ingredient', 'comment', 'profile', 'custom_request', 'premium_order',
                         'forum_post', 'forum_reply', 'ingredient_review', 'rating', 'report', 'ingredient_proposal', 'photo',
                         'ingredient_substitute'));

create or replace function public.moderate_substitute(p_id bigint, p_status text, p_note text default null)
returns void language plpgsql security definer set search_path = '' as $fn$
declare
  old_status text;
begin
  if not public.is_staff() then
    raise exception 'Chỉ điều hành viên được duyệt gợi ý thay thế';
  end if;
  if p_status not in ('visible', 'hidden') then
    raise exception 'Trạng thái không hợp lệ: %', p_status;
  end if;
  select status into old_status from public.ingredient_substitutes where id = p_id for update;
  if not found then
    raise exception 'Không tìm thấy gợi ý %', p_id;
  end if;
  if p_status = 'hidden' and coalesce(btrim(p_note), '') = '' then
    raise exception 'Cần ghi lý do khi ẩn để người gợi ý biết';
  end if;
  update public.ingredient_substitutes set status = p_status where id = p_id;
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('ingredient_substitute', p_id::text, old_status, p_status, auth.uid(), nullif(btrim(p_note), ''));
end $fn$;
revoke execute on function public.moderate_substitute(bigint, text, text) from public, anon;
grant execute on function public.moderate_substitute(bigint, text, text) to authenticated;

alter table public.ingredient_substitutes enable row level security;
create policy ingredient_substitutes_read on public.ingredient_substitutes for select
  using (status = 'visible' or user_id = auth.uid() or public.is_staff());
create policy ingredient_substitutes_insert on public.ingredient_substitutes for insert to authenticated
  with check (user_id = auth.uid());
create policy ingredient_substitutes_delete on public.ingredient_substitutes for delete to authenticated
  using ((user_id = auth.uid() and status = 'pending') or public.is_staff());
revoke all on public.ingredient_substitutes from anon, authenticated;
grant select on public.ingredient_substitutes to anon, authenticated;
grant insert (ingredient_id, substitute_id, note) on public.ingredient_substitutes to authenticated;
grant delete on public.ingredient_substitutes to authenticated;

-- Thông báo kết quả duyệt gợi ý thay thế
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
    else
      return new;
  end case;
  if v_link is null then
    return new;
  end if;
  perform public.notify(v_user, 'moderation', v_title, new.note, v_link);
  return new;
end $fn$;


