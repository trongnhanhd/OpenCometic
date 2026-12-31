-- Tài khoản tối cao và quyền cấp, rút quản trị viên (/admin/quan-tri-vien).
--   * site_owner: một dòng, chỉ tài khoản tối cao. Không ai ghi được qua API; đổi người thì sửa trong SQL Editor (README).
--   * Mọi quản trị viên cấp được quyền quản trị. Chỉ tài khoản tối cao rút được. Không ai hạ vai trò hay xoá tài khoản tối cao.
--   * Tài khoản tối cao đủ mọi quyền, nên vẫn tự đăng được công thức của mình khi trang có thêm quản trị viên.
-- Luật nằm ở trigger của profiles, nên gọi thẳng API cũng không vượt được.

create table public.site_owner (
  id      boolean primary key default true check (id),
  user_id uuid not null unique references public.profiles (id) on delete restrict
);
alter table public.site_owner enable row level security;
revoke all on public.site_owner from public, anon, authenticated;
-- Lúc chạy tệp này trang có đúng một quản trị viên thì người đó là tài khoản tối cao; khác một thì để trống, đặt tay theo README
insert into public.site_owner (user_id)
select min(id::text)::uuid from public.profiles where role = 'admin' having count(*) = 1;

create function public.is_owner()
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_admin() and exists (select 1 from public.site_owner where user_id = auth.uid())
$$;
revoke execute on function public.is_owner() from public, anon;
grant execute on function public.is_owner() to authenticated;

-- Tên giữ nguyên vì nhiều hàm đang gọi: người được tự xử lý việc của chính mình
create or replace function public.is_sole_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_owner() or (public.is_admin() and (select count(*) from public.profiles where role = 'admin') = 1)
$$;

create or replace function public.guard_profile_role()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.id is distinct from old.id and auth.uid() is not null then
    raise exception 'Không được đổi mã tài khoản';
  end if;
  if new.role is not distinct from old.role then
    return new;
  end if;
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'Chỉ quản trị viên được đổi vai trò';
  end if;
  if old.role = 'admin' then
    if exists (select 1 from public.site_owner where user_id = old.id) then
      raise exception 'Không ai rút được quyền của tài khoản tối cao';
    end if;
    if auth.uid() is not null and not public.is_owner() then
      raise exception 'Chỉ tài khoản tối cao rút được quyền quản trị';
    end if;
  end if;
  return new;
end $$;

create function public.guard_owner_delete()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.site_owner where user_id = old.id) then
    raise exception 'Đây là tài khoản tối cao của trang nên không xoá được. Hãy chuyển quyền tối cao cho người khác trước';
  end if;
  return old;
end $$;
revoke execute on function public.guard_owner_delete() from public, anon, authenticated;
create trigger profiles_guard_owner_delete before delete on public.profiles
  for each row execute function public.guard_owner_delete();

-- Ghi lịch sử và báo cho người được cấp hoặc bị rút, đổi bằng đường nào cũng ghi.
-- Đổi từ SQL Editor thì grant_role_by_email tự ghi.
create function public.log_admin_role()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    return null;
  end if;
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('profile', new.id::text, old.role, new.role, auth.uid(),
          case when new.role = 'admin' then 'Cấp quyền quản trị' else 'Rút quyền quản trị' end);
  perform public.notify(new.id, 'moderation',
    case when new.role = 'admin' then 'Bạn đã trở thành quản trị viên' else 'Quyền quản trị của bạn đã được rút' end,
    null, case when new.role = 'admin' then '/admin' end);
  return null;
end $$;
revoke execute on function public.log_admin_role() from public, anon, authenticated;
create trigger profiles_log_admin_role after update on public.profiles
  for each row when (old.role is distinct from new.role and 'admin' in (old.role, new.role))
  execute function public.log_admin_role();

create function public.grant_admin(p_email text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_name text;
  v_role text;
begin
  if not public.is_admin() then
    raise exception 'Chỉ quản trị viên cấp được quyền quản trị';
  end if;
  -- Chưa đăng nhập lần nào thì chưa chắc email là của người đó
  select p.id, p.display_name, p.role into v_id, v_name, v_role
    from auth.users u join public.profiles p on p.id = u.id
   where lower(u.email) = lower(btrim(p_email)) and u.last_sign_in_at is not null
     for update of p;
  if v_id is null then
    raise exception 'Chưa có tài khoản nào dùng email này. Người đó cần đăng nhập vào trang ít nhất một lần trước';
  end if;
  if v_role = 'admin' then
    raise exception '% đã là quản trị viên', v_name;
  end if;
  update public.profiles set role = 'admin' where id = v_id;
  return v_name;
end $$;

create function public.revoke_admin(p_user uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_name text;
begin
  if not public.is_owner() then
    raise exception 'Chỉ tài khoản tối cao rút được quyền quản trị';
  end if;
  update public.profiles set role = 'member' where id = p_user and role = 'admin' returning display_name into v_name;
  if v_name is null then
    raise exception 'Người này không còn là quản trị viên';
  end if;
  return v_name;
end $$;

create function public.list_admins()
returns table (id uuid, display_name text, email text, is_owner boolean, granted_at timestamptz, granted_by text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Chỉ quản trị viên xem được danh sách này';
  end if;
  return query
    select p.id, p.display_name, u.email::text, o.user_id is not null, e.created_at, a.display_name
      from public.profiles p
      join auth.users u on u.id = p.id
      left join public.site_owner o on o.user_id = p.id
      left join lateral (
        select m.created_at, m.actor_id from public.moderation_events m
         where m.entity_type = 'profile' and m.entity_id = p.id::text and m.to_status = 'admin'
         order by m.id desc limit 1) e on true
      left join public.profiles a on a.id = e.actor_id
     where p.role = 'admin'
     order by o.user_id is null, e.created_at nulls first, p.display_name;
end $$;

revoke execute on function public.grant_admin(text), public.revoke_admin(uuid), public.list_admins() from public, anon;
grant execute on function public.grant_admin(text), public.revoke_admin(uuid), public.list_admins() to authenticated;

notify pgrst, 'reload schema';
