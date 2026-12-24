-- Gửi duyệt phải kèm hai xác nhận của tác giả: đồng ý giấy phép và đã tự làm thử.
--   * recipe_consents: mỗi lần gửi một dòng, ghi đúng giấy phép và phiên bản lúc đó. Người duyệt xem được ngay cạnh công thức.
--   * submit_recipe(): ghi xác nhận rồi gọi set_recipe_status(). Mọi kiểm tra, chống trùng và số lượt mỗi ngày vẫn nằm ở set_recipe_status(),
--     nên lần gửi không thành công thì xác nhận cũng không được ghi.

create table public.recipe_consents (
  id             bigint generated always as identity primary key,
  recipe_id      text not null references public.recipes(id) on delete cascade,
  recipe_version integer not null,
  user_id        uuid references public.profiles(id) on delete set null,
  license        text not null,
  created_at     timestamptz not null default now()
);
comment on table public.recipe_consents is 'Tác giả xác nhận khi gửi duyệt: đồng ý giấy phép ghi ở cột license và đã làm thử công thức. Chỉ ghi qua submit_recipe()';
create index recipe_consents_recipe_idx on public.recipe_consents (recipe_id, id desc);
create index recipe_consents_user_idx on public.recipe_consents (user_id);
alter table public.recipe_consents enable row level security;
revoke all on public.recipe_consents from anon, authenticated;
grant select on public.recipe_consents to authenticated;
create policy recipe_consents_read on public.recipe_consents for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_staff()));

-- Ban điều hành gửi hộ công thức của người khác thì không ghi xác nhận: chỉ tác giả mới xác nhận được cho mình
create function public.submit_recipe(p_id text, p_accept_license boolean, p_tested boolean)
returns void language plpgsql security definer set search_path = '' as $fn$
declare
  r public.recipes;
begin
  select * into r from public.recipes where id = p_id for update;
  if not found or auth.uid() is null or not (r.author_id = auth.uid() or public.is_staff()) then
    raise exception 'Không tìm thấy công thức của bạn';
  end if;
  if r.author_id = auth.uid() and r.status <> 'pending_review' then
    if p_accept_license is not true then
      raise exception 'Cần đồng ý giấy phép chia sẻ trước khi gửi duyệt' using errcode = 'check_violation';
    end if;
    if p_tested is not true then
      raise exception 'Cần xác nhận đã làm thử công thức trước khi gửi duyệt' using errcode = 'check_violation';
    end if;
    insert into public.recipe_consents (recipe_id, recipe_version, user_id, license) values (r.id, r.version, auth.uid(), r.license);
  end if;
  perform public.set_recipe_status(p_id, 'pending_review', null);
end $fn$;
revoke execute on function public.submit_recipe(text, boolean, boolean) from public, anon;
grant execute on function public.submit_recipe(text, boolean, boolean) to authenticated;
