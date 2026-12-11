-- OpenCosmetic – tuân thủ pháp lý trên công thức.
--
--  * recipes.target_regions: các khu vực mà tác giả xác nhận công thức hướng tới tuân thủ (Việt Nam, ASEAN, EU, Mỹ, Trung Quốc, Hàn Quốc).
--    Ai cũng thấy khu vực đã chọn và khung pháp lý áp dụng; kết luận Đạt / Không đạt (legal_check) chỉ dành cho thành viên premium.
--  * save_recipe_regions: tác giả (bản nháp / bị từ chối) hoặc ban quản trị lưu danh sách khu vực.
--  * Bản phái sinh / phiên bản mới kế thừa khu vực của bản gốc nếu chưa chọn.

alter table public.recipes
  add column target_regions text[] not null default '{}'
    check (target_regions <@ array['VN', 'ASEAN', 'EU', 'US', 'CN', 'KR']::text[]);
comment on column public.recipes.target_regions is 'Khu vực pháp lý tác giả xác nhận áp dụng';
create index recipes_target_regions_idx on public.recipes using gin (target_regions);

create or replace function public.save_recipe_regions(p_id text, p_regions text[])
returns void language plpgsql security definer set search_path = '' as $$
declare
  r public.recipes;
  v text[];
begin
  select * into r from public.recipes where id = p_id for update;
  if not found or not (public.is_staff() or (r.author_id = auth.uid() and r.status in ('draft', 'rejected'))) then
    raise exception 'Bạn không sửa được công thức này';
  end if;
  select coalesce(array_agg(distinct x order by x), '{}') into v from unnest(coalesce(p_regions, '{}')) x;
  if not v <@ array['VN', 'ASEAN', 'EU', 'US', 'CN', 'KR']::text[] then
    raise exception 'Khu vực không hợp lệ';
  end if;
  update public.recipes set target_regions = v where id = p_id;
end $$;
revoke execute on function public.save_recipe_regions(text, text[]) from public, anon;
grant execute on function public.save_recipe_regions(text, text[]) to authenticated;

-- Bản sao: như trước, thêm kế thừa khu vực pháp lý
create or replace function public.recipes_exclusive_inherit()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  s public.recipes;
begin
  if new.forked_from is not null then
    select * into s from public.recipes where id = new.forked_from;
    if found then
      if s.visibility in ('exclusive', 'premium') then
        if not public.is_staff() and auth.uid() is not null then
          raise exception 'Công thức % không sao chép hay phái sinh được',
            case when s.visibility = 'premium' then 'premium' else 'độc quyền' end;
        end if;
        new.visibility := s.visibility;
        new.license := s.license;
        new.exclusive_for := s.exclusive_for;
        new.request_id := s.request_id;
      end if;
      new.benefits_vi := coalesce(new.benefits_vi, s.benefits_vi);
      new.usage_vi := coalesce(new.usage_vi, s.usage_vi);
      new.target_users_vi := coalesce(new.target_users_vi, s.target_users_vi);
      new.contraindications_vi := coalesce(new.contraindications_vi, s.contraindications_vi);
      if cardinality(new.target_regions) = 0 then
        new.target_regions := s.target_regions;
      end if;
    end if;
  end if;
  return new;
end $$;

notify pgrst, 'reload schema';
