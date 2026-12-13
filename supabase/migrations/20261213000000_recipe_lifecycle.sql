-- Vòng đời công thức: mốc xuất bản / lưu trữ và ghi chú thay đổi của từng phiên bản.
--  * published_at: lần đầu chuyển sang "published"; archived_at: lúc chuyển sang "archived".
--    Hai cột do trigger ghi, không ai sửa trực tiếp (bảng recipes không cấp UPDATE cho authenticated).
--  * change_note: tác giả ghi "phiên bản này đổi gì, vì sao" khi soạn phiên bản mới hoặc bản phái sinh.

alter table public.recipes
  add column published_at timestamptz,
  add column archived_at  timestamptz,
  add column change_note  text check (char_length(change_note) <= 2000);

comment on column public.recipes.published_at is 'Lần đầu công thức được xuất bản (trigger ghi).';
comment on column public.recipes.archived_at is 'Lúc công thức chuyển sang lưu trữ, thường vì có phiên bản mới (trigger ghi).';
comment on column public.recipes.change_note is 'Ghi chú thay đổi của phiên bản: đổi gì so với bản trước và vì sao.';

-- Dữ liệu cũ: lấy mốc từ nhật ký kiểm duyệt, thiếu thì dùng reviewed_at / updated_at.
-- Tắt trigger trong lúc điền để không đổi updated_at của mọi công thức.
alter table public.recipes disable trigger user;
update public.recipes r set published_at = coalesce(
  (select min(e.created_at) from public.moderation_events e where e.entity_type = 'recipe' and e.entity_id = r.id and e.to_status = 'published'),
  r.reviewed_at, r.updated_at)
where r.status in ('published', 'archived');
update public.recipes r set archived_at = coalesce(
  (select max(e.created_at) from public.moderation_events e where e.entity_type = 'recipe' and e.entity_id = r.id and e.to_status = 'archived'),
  r.updated_at)
where r.status = 'archived';
alter table public.recipes enable trigger user;

create or replace function public.recipes_lifecycle_dates()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.published_at := case when new.status = 'published' then now() end;
    new.archived_at := null;
    return new;
  end if;
  -- Hai cột chỉ đổi theo trạng thái
  new.published_at := old.published_at;
  new.archived_at := old.archived_at;
  if new.status = 'published' and old.status is distinct from 'published' and old.published_at is null then
    new.published_at := now();
  end if;
  if new.status = 'archived' and old.status is distinct from 'archived' then
    new.archived_at := now();
  elsif new.status <> 'archived' then
    new.archived_at := null;
  end if;
  return new;
end $$;

create trigger recipes_lifecycle_dates before insert or update on public.recipes
  for each row execute function public.recipes_lifecycle_dates();

-- Ghi chú thay đổi: tác giả sửa khi bản còn nháp / chờ duyệt / bị từ chối; điều hành viên sửa lúc nào cũng được.
create or replace function public.set_recipe_change_note(p_id text, p_note text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  r public.recipes;
begin
  if auth.uid() is null then
    raise exception 'Bạn cần đăng nhập';
  end if;
  select * into r from public.recipes where id = p_id for update;
  if not found then
    raise exception 'Không tìm thấy công thức %', p_id;
  end if;
  if not (public.is_staff() or (r.author_id = auth.uid() and r.status in ('draft', 'pending_review', 'rejected'))) then
    raise exception 'Chỉ tác giả sửa được ghi chú thay đổi khi công thức chưa xuất bản';
  end if;
  update public.recipes set change_note = nullif(left(trim(coalesce(p_note, '')), 2000), '') where id = p_id;
end $$;

revoke all on function public.set_recipe_change_note(text, text) from public, anon;
grant execute on function public.set_recipe_change_note(text, text) to authenticated;
