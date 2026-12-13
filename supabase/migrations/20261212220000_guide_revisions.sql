-- Lô 15: lịch sử sửa hướng dẫn nguyên liệu.
--   Quản trị viên sửa ingredient_guides và ingredient_effect_ranges trên giao diện /admin/guides (RLS sẵn có chỉ cho
--   admin ghi). Mỗi lần thêm / sửa / xoá được ghi một bản lưu vào guide_revisions (giá trị cũ, giá trị mới, người sửa)
--   để xem lại và khôi phục. Chỉ ban quản trị đọc được lịch sử; không ai sửa hay xoá lịch sử qua API.

create table public.guide_revisions (
  id             bigint generated always as identity primary key,
  table_name     text not null check (table_name in ('ingredient_guides', 'ingredient_effect_ranges')),
  ingredient_id  text not null,
  row_id         text not null,
  op             text not null check (op in ('insert', 'update', 'delete')),
  old_row        jsonb,
  new_row        jsonb,
  actor_id       uuid references public.profiles (id) on delete set null,
  created_at     timestamptz not null default now()
);
create index guide_revisions_ing_idx on public.guide_revisions (ingredient_id, created_at desc);

create or replace function public.log_guide_revision()
returns trigger language plpgsql security definer set search_path = '' as $fn$
declare
  v_old jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  v_new jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  v_row jsonb := coalesce(v_new, v_old);
begin
  if tg_op = 'UPDATE' and v_old = v_new then
    return new;
  end if;
  insert into public.guide_revisions (table_name, ingredient_id, row_id, op, old_row, new_row, actor_id)
  values (tg_table_name, v_row ->> 'ingredient_id',
          case when tg_table_name = 'ingredient_guides' then v_row ->> 'ingredient_id' else v_row ->> 'id' end,
          lower(tg_op), v_old, v_new, auth.uid());
  return coalesce(new, old);
end $fn$;

create trigger ingredient_guides_revision after insert or update or delete on public.ingredient_guides
  for each row execute function public.log_guide_revision();
create trigger ingredient_effect_ranges_revision after insert or update or delete on public.ingredient_effect_ranges
  for each row execute function public.log_guide_revision();

alter table public.guide_revisions enable row level security;
create policy guide_revisions_read on public.guide_revisions for select to authenticated using (public.is_staff());
revoke all on public.guide_revisions from anon, authenticated;
grant select on public.guide_revisions to authenticated;
