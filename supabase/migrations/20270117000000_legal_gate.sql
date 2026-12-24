-- Cổng pháp lý: mọi công thức phải chọn khu vực và đạt giới hạn thành phần của khu vực đó mới được gửi duyệt và đăng.
--   * Chưa chọn khu vực, hoặc có chất vượt giới hạn: validate_recipe báo lỗi nên không gửi duyệt, không đăng được.
--   * Hệ thống không tự kết luận được (Mỹ, Trung Quốc, Hàn Quốc, chất chưa có dữ liệu, dạng xịt hoặc bột):
--     vẫn gửi duyệt được, nhưng điều hành viên phải xác nhận đã đối chiếu rồi mới đăng được.
--   * Lời xác nhận gắn với dấu vân tay của công thức: đổi thành phần, loại sản phẩm hay khu vực là phải xác nhận lại.
-- Công thức đang đăng giữ nguyên; trang kiểm duyệt đánh dấu bản nào chưa có khu vực.

-- 1. Giới hạn theo dạng sản phẩm -------------------------------------------------------------------------------------------

alter table public.regulatory_limits
  add column max_pct_body  numeric check (max_pct_body >= 0),
  add column max_pct_lip   numeric check (max_pct_lip >= 0),
  add column no_inhalation boolean not null default false;
comment on column public.regulatory_limits.max_pct_body  is 'Mức riêng cho sản phẩm lưu trên da toàn thân (body_care, leave_on); 0 là không được dùng. Trống: theo max_pct.';
comment on column public.regulatory_limits.max_pct_lip   is 'Mức riêng cho sản phẩm môi (lip_care, leave_on); 0 là không được dùng. Trống: theo max_pct.';
comment on column public.regulatory_limits.no_inhalation is 'Không dùng cho sản phẩm có thể hít vào phổi hoặc dạng xịt';

-- EU 2021/850: axit salicylic 0,5% ở sữa dưỡng thể và son, 2% ở sản phẩm khác, không dùng nơi có thể hít vào phổi. ASEAN Annex III theo cùng mức.
update public.regulatory_limits set max_pct_body = 0.5, max_pct_lip = 0.5, no_inhalation = true,
       conditions = '0,5% với sữa dưỡng thể, son môi, trang điểm mắt, khử mùi không xịt; 3,0% với sản phẩm tóc rửa trôi; 0,5% nếu dùng làm chất bảo quản. Không dùng cho sản phẩm có thể hít vào phổi, không dùng cho trẻ dưới 3 tuổi trừ dầu gội.'
 where id in ('lim_salicylic', 'lim_salicylic_asean');
update public.regulatory_limits set max_pct_body = 0.05 where id = 'lim_retinol';
update public.regulatory_limits set max_pct_body = 0.5 where id = 'lim_alpha_arbutin';
update public.regulatory_limits set max_pct_body = 2.2 where id = 'lim_oxybenzone';
update public.regulatory_limits set max_pct_body = 0 where id = 'lim_homosalate';
update public.regulatory_limits set max_pct_body = 0, max_pct_lip = 0 where id in ('lim_ipbc_leave', 'lim_ipbc_leave_asean');
update public.regulatory_limits set max_pct_lip = 0 where id in ('lim_lae', 'lim_lae_asean', 'lim_silver_chloride', 'lim_silver_chloride_asean');
-- Bỏ ba chất chỉ hạn chế một phần: octocrylene (xịt có khí đẩy 9%), bạc kẽm zeolit (được dùng cho xịt khử mùi), MBBT (chỉ dạng nano)
update public.regulatory_limits set no_inhalation = true
 where conditions ~* '(xịt|hít vào phổi)'
   and id not in ('lim_octocrylene', 'lim_ammonium_silver_zinc_aluminum_silicate', 'lim_methylene_bis_benzotriazolyl_tetramethylbutylphenol');

-- ASEAN Annex VII (bản 12/12/2025): hai màng lọc khoáng, trước đây chỉ có dòng của EU
insert into public.sources (id, title, publisher, url, type, accessed, note)
values ('src_asean_annex_vii', 'ASEAN Cosmetic Directive – Annex VII (UV filters), 12 Dec 2025', 'ASEAN',
        'https://asean.org/wp-content/uploads/2026/04/Annex-VII_Release_12th-December-2025-clean.pdf', 'regulation', '2026-12-24',
        'Việt Nam áp dụng các Phụ lục ACD qua Thông tư 06/2011/TT-BYT.')
on conflict (id) do nothing;
insert into public.regulatory_limits (id, ingredient_id, jurisdiction, ref, product_type, max_pct, basis, acid_factor, conditions, source_id, no_inhalation)
select v.id, v.ingredient_id, 'ASEAN', 'Annex VII', 'all', 25, 'as_is', 1, 'Không dùng cho sản phẩm có thể hít vào phổi.', 'src_asean_annex_vii', true
  from (values ('lim_zinc_oxide_asean', 'ing_zinc_oxide'), ('lim_titanium_dioxide_asean', 'ing_titanium_dioxide')) v(id, ingredient_id)
  join public.ingredients i on i.id = v.ingredient_id
on conflict (id) do nothing;

-- 2. Kết quả kiểm và lời xác nhận ------------------------------------------------------------------------------------------

create table public.recipe_legal_checks (
  recipe_id    text primary key references public.recipes (id) on delete cascade,
  state        text not null check (state in ('none', 'fail', 'review', 'pass')),
  regions      jsonb not null default '[]',
  fingerprint  text not null,
  checked_at   timestamptz not null default now(),
  confirmed_by uuid references public.profiles (id) on delete set null,
  confirmed_at timestamptz,
  -- Điều hành viên ghi khu vực thay tác giả
  filled_by    uuid references public.profiles (id) on delete set null,
  filled_at    timestamptz
);
create index recipe_legal_checks_confirmed_by_idx on public.recipe_legal_checks (confirmed_by);
create index recipe_legal_checks_filled_by_idx on public.recipe_legal_checks (filled_by);
comment on table public.recipe_legal_checks is 'Kết quả kiểm pháp lý ở lần gửi duyệt hoặc đăng gần nhất, và lời xác nhận của điều hành viên. Chỉ ghi qua hàm.';
alter table public.recipe_legal_checks enable row level security;
revoke all on public.recipe_legal_checks from public, anon, authenticated;

-- 3. Đối chiếu từng nguyên liệu, tính cho nhiều công thức một lần -------------------------------------------------------------

create function public.legal_rows(p_ids text[])
returns table(recipe_id text, region_code text, region_position integer, ingredient_id text, ingredient_name text, inci_name text,
              percentage numeric, effective_pct numeric, max_pct numeric, basis text, ref text, status text, message_vi text)
language sql stable security definer set search_path = '' as $fn$
  with r as materialized (
    select x.id, x.product_type,
           x.product_type = 'leave_on' and x.category = 'body_care' as body,
           x.product_type = 'leave_on' and x.category = 'lip_care' as lip,
           x.title_vi ~* '(xịt|spray|mist|phấn|bột)' as airborne
      from public.recipes x where x.id = any(p_ids)
  ), it as materialized (
    select ri.recipe_id, ri.ingredient_id, sum(ri.percentage) as pct
      from public.recipe_items ri where ri.recipe_id = any(p_ids) group by 1, 2
  ), x as materialized (
    select r.*, it.ingredient_id, it.pct, i.name_vi, i.inci_name, i.allergens, 'preservative' = any(i.functions) as preservative,
           exists (select 1 from public.regulatory_limits l where l.ingredient_id = it.ingredient_id) as limited
      from it join r on r.id = it.recipe_id join public.ingredients i on i.id = it.ingredient_id
  )
  select x.id, g.code, g.position, x.ingredient_id, x.name_vi, x.inci_name, x.pct,
         round(x.pct * l.acid_factor, 3), l.cap, l.basis, l.ref, s.status,
         case s.status
           when 'exceeds' then case when l.cap = 0 then format('Không được dùng trong %s.', l.form)
             else format('Vượt giới hạn: tối đa %s%%%s%s.', l.cap, coalesce(' với ' || l.form, ''),
                         case when l.basis = 'as_acid' then format(' tính theo axit (tức %s%% muối)', round(l.cap / l.acid_factor, 3)) else '' end) end
           when 'condition' then format('Trong giới hạn %s%%, nhưng không dùng cho sản phẩm có thể hít vào phổi. Cần xác nhận dạng xịt hoặc bột này không tạo hạt mịn hít vào được.', l.cap)
           when 'ok' then format('Trong giới hạn %s%%%s%s.', l.cap, coalesce(' với ' || l.form, ''), case when l.basis = 'as_acid' then ' tính theo axit' else '' end)
                          || coalesce(' ' || l.note, '')
           when 'no_limit' then 'Không có giới hạn nồng độ cấp liên bang cho chất này; người chịu trách nhiệm tự bảo đảm an toàn.'
           when 'not_listed' then 'Chưa thấy chất này trong danh mục chất bảo quản được phép của khu vực trong dữ liệu OpenCosmetic; cần đối chiếu văn bản gốc trước khi bán.'
           else 'Chưa có giới hạn đã đối chiếu cho khu vực này; cần đối chiếu văn bản gốc.' end
    from x cross join public.legal_regions g
    -- Giới hạn chặt nhất áp cho khu vực, loại và dạng sản phẩm này
    left join lateral (
      select q.*, case when q.cap < q.max_pct or q.cap = 0 then case when x.body then 'sản phẩm dưỡng thể' when x.lip then 'sản phẩm môi' end end as form
        from (select k.max_pct, k.basis, k.acid_factor, k.ref, k.note,
                     least(k.max_pct, case when x.body then k.max_pct_body when x.lip then k.max_pct_lip end) as cap,
                     bool_or(k.no_inhalation) over () as no_inhalation
                from public.regulatory_limits k
               where k.ingredient_id = x.ingredient_id and k.jurisdiction = any(g.limit_jurisdictions) and k.product_type in ('all', x.product_type)) q
       order by q.cap / q.acid_factor limit 1) l on true
    cross join lateral (select case
      when l.cap is not null and x.pct * l.acid_factor > l.cap then 'exceeds'
      when l.cap is not null and l.no_inhalation and x.airborne then 'condition'
      when l.cap is not null then 'ok'
      when g.limits_status = 'no_positive_list' then 'no_limit'
      when g.limits_status = 'verified' and x.preservative then 'not_listed'
      else 'unverified' end as status) s
   where x.preservative or x.limited
  union all
  select x.id, g.code, g.position, x.ingredient_id, x.name_vi, x.inci_name, x.pct, null, null, null, null, 'label',
         format('Chứa chất gây dị ứng hương liệu (%s): phải ghi tên trên nhãn khi vượt %s.',
                array_to_string(array_remove(x.allergens, 'fragrance'), ', '),
                case when x.product_type = 'rinse_off' then '0,01% (sản phẩm rửa trôi)' else '0,001% (sản phẩm lưu trên da)' end)
    from x join public.legal_regions g on g.code in ('EU', 'ASEAN', 'VN')
   where 'fragrance' = any(x.allergens) and cardinality(x.allergens) > 1
$fn$;
revoke execute on function public.legal_rows(text[]) from public, anon, authenticated;

create or replace function public.legal_check(p_recipe_id text)
returns table(region_code text, ingredient_id text, ingredient_name text, inci_name text, percentage numeric, effective_pct numeric,
              max_pct numeric, basis text, ref text, status text, message_vi text)
language plpgsql stable security definer set search_path = '' as $fn$
declare
  r public.recipes;
begin
  select * into r from public.recipes x where x.id = p_recipe_id;
  if coalesce(current_setting('request.jwt.claims', true), '') <> '' then
    if not public.is_premium() then
      raise exception 'Tra cứu pháp lý dành cho thành viên gói Pro';
    end if;
    if r.id is null or not public.can_view_recipe(r) then
      raise exception 'Không tìm thấy công thức %', p_recipe_id;
    end if;
  elsif r.id is null then
    raise exception 'Không tìm thấy công thức %', p_recipe_id;
  end if;
  return query
  select l.region_code, l.ingredient_id, l.ingredient_name, l.inci_name, l.percentage, l.effective_pct, l.max_pct, l.basis, l.ref, l.status, l.message_vi
    from public.legal_rows(array[p_recipe_id]) l
   order by l.region_position, l.percentage desc, l.ingredient_id, l.status = 'label';
end $fn$;

-- 4. Kết luận cho mỗi công thức ----------------------------------------------------------------------------------------------
-- none: chưa chọn khu vực · fail: có chất vượt giới hạn · review: cần người xác nhận · pass: đạt

create function public.recipe_legal_states(p_ids text[])
returns table(recipe_id text, state text, regions jsonb, suggest text[], fingerprint text, confirmed_at timestamptz, confirmed_by uuid)
language sql stable security definer set search_path = '' as $fn$
  with r as materialized (
    select x.id, x.target_regions, x.product_type, x.category, x.title_vi ~* '(xịt|spray|mist|phấn|bột)' as airborne
      from public.recipes x where x.id = any(p_ids)
  ), rows as materialized (
    select * from public.legal_rows(p_ids)
  ), per as materialized (
    select r.id, g.code, g.position, g.limits_status,
           case when bool_or(w.status = 'exceeds') then 'fail'
                when g.limits_status <> 'verified' or bool_or(w.status in ('not_listed', 'unverified', 'condition')) then 'review'
                else 'pass' end as state,
           coalesce(array_agg(w.ingredient_name || ': ' || w.message_vi order by w.status <> 'exceeds', w.percentage desc)
                    filter (where w.status in ('exceeds', 'not_listed', 'unverified', 'condition')), '{}') as notes
      from r cross join public.legal_regions g
      left join rows w on w.recipe_id = r.id and w.region_code = g.code
     group by r.id, g.code, g.position, g.limits_status
  ), done as (
    select r.id,
           case when cardinality(r.target_regions) = 0 then 'none' else (
             select case when bool_or(p.state = 'fail') then 'fail' when bool_or(p.state = 'review') then 'review' else 'pass' end
               from per p where p.id = r.id and p.code = any(r.target_regions)) end as state,
           coalesce((select jsonb_agg(jsonb_build_object('code', p.code, 'state', p.state, 'notes', to_jsonb(
                       case when p.state = 'review' and cardinality(p.notes) = 0
                            then array['Hệ thống chưa có đủ dữ liệu để tự kết luận cho khu vực này.'] else p.notes[1:6] end)) order by p.position)
                       from per p where p.id = r.id and p.code = any(r.target_regions)), '[]') as regions,
           coalesce((select array_agg(p.code order by p.position) from per p
                      where p.id = r.id and p.limits_status = 'verified' and p.state = 'pass'), '{}') as suggest,
           md5(concat_ws('|', r.product_type, r.category, r.airborne,
                 (select string_agg(t, ',' order by t) from unnest(r.target_regions) t),
                 (select string_agg(q.ingredient_id || '=' || trim_scale(q.pct), ',' order by q.ingredient_id)
                    from (select ri.ingredient_id, sum(ri.percentage) as pct from public.recipe_items ri where ri.recipe_id = r.id group by 1) q))) as fingerprint
      from r
  )
  select d.id, d.state, d.regions, d.suggest, d.fingerprint, c.confirmed_at, c.confirmed_by
    from done d
    left join public.recipe_legal_checks c on c.recipe_id = d.id and c.fingerprint = d.fingerprint and c.confirmed_at is not null
$fn$;
revoke execute on function public.recipe_legal_states(text[]) from public, anon, authenticated;

-- Trang kiểm duyệt và trang công thức của tác giả đọc qua hàm này
create function public.recipe_legal_state(p_ids text[])
returns table(recipe_id text, state text, regions jsonb, suggest text[], confirmed_at timestamptz)
language sql stable security definer set search_path = '' as $fn$
  select s.recipe_id, s.state, s.regions, s.suggest, s.confirmed_at
    from public.recipe_legal_states(array(
           select r.id from public.recipes r where r.id = any(p_ids[1:1000]) and (public.is_staff() or r.author_id = auth.uid()))) s
$fn$;
revoke execute on function public.recipe_legal_state(text[]) from public, anon;
grant execute on function public.recipe_legal_state(text[]) to authenticated;

-- Lưu kết quả ở lần gửi duyệt, đăng hoặc xác nhận gần nhất. Công thức đổi thì lời xác nhận cũ mất hiệu lực.
create function public.record_legal_check(p_id text)
returns void language sql security definer set search_path = '' as $fn$
  insert into public.recipe_legal_checks as c (recipe_id, state, regions, fingerprint)
  select s.recipe_id, s.state, s.regions, s.fingerprint from public.recipe_legal_states(array[p_id]) s
  on conflict (recipe_id) do update
     set state = excluded.state, regions = excluded.regions, fingerprint = excluded.fingerprint, checked_at = now(),
         confirmed_by = case when c.fingerprint = excluded.fingerprint then c.confirmed_by end,
         confirmed_at = case when c.fingerprint = excluded.fingerprint then c.confirmed_at end
$fn$;
revoke execute on function public.record_legal_check(text) from public, anon, authenticated;

-- 5. Việc của điều hành viên ---------------------------------------------------------------------------------------------------

create function public.confirm_recipe_legal(p_id text)
returns void language plpgsql security definer set search_path = '' as $fn$
declare
  r public.recipes;
  v_state text;
begin
  if not public.is_staff() then
    raise exception 'Chỉ điều hành viên hoặc quản trị viên xác nhận được phần pháp lý';
  end if;
  select * into r from public.recipes where id = p_id for update;
  if not found then
    raise exception 'Không tìm thấy công thức %', p_id;
  end if;
  if r.author_id = auth.uid() and not public.is_sole_admin() then
    raise exception 'Không tự xác nhận pháp lý cho công thức của chính mình: cần một điều hành viên khác';
  end if;
  perform public.record_legal_check(p_id);
  select c.state into v_state from public.recipe_legal_checks c where c.recipe_id = p_id;
  if v_state in ('none', 'fail') then
    raise exception '%', case v_state when 'none' then 'Chưa chọn khu vực pháp lý nên chưa xác nhận được'
                                      else 'Có thành phần vượt giới hạn, không xác nhận được' end using errcode = 'check_violation';
  end if;
  update public.recipe_legal_checks set confirmed_by = auth.uid(), confirmed_at = now() where recipe_id = p_id;
end $fn$;
revoke execute on function public.confirm_recipe_legal(text) from public, anon;
grant execute on function public.confirm_recipe_legal(text) to authenticated;

-- Ghi những khu vực hệ thống tự kết luận là đạt (Việt Nam, ASEAN, EU) cho công thức chưa chọn khu vực
create function public.fill_recipe_regions(p_ids text[])
returns table(recipe_id text, title text, ok boolean, message text)
language plpgsql security definer set search_path = '' as $fn$
declare
  s record;
begin
  if not public.is_staff() then
    raise exception 'Chỉ điều hành viên hoặc quản trị viên dùng được công cụ này';
  end if;
  if coalesce(cardinality(p_ids), 0) not between 1 and 100 then
    raise exception 'Chọn từ 1 đến 100 công thức mỗi lần';
  end if;
  perform 1 from public.recipes r where r.id = any(p_ids) order by r.id for update;
  for s in select st.*, r.title_vi from public.recipe_legal_states(p_ids) st join public.recipes r on r.id = st.recipe_id order by r.title_vi, r.id loop
    recipe_id := s.recipe_id; title := s.title_vi; ok := false;
    if s.state <> 'none' then
      message := 'Đã có khu vực';
    elsif cardinality(s.suggest) = 0 then
      message := 'Chưa đạt trọn vẹn khu vực nào trong Việt Nam, ASEAN, EU';
    else
      update public.recipes set target_regions = s.suggest where id = s.recipe_id;
      perform public.record_legal_check(s.recipe_id);
      update public.recipe_legal_checks c set filled_by = auth.uid(), filled_at = now() where c.recipe_id = s.recipe_id;
      ok := true; message := array_to_string(s.suggest, ', ');
    end if;
    return next;
  end loop;
end $fn$;
revoke execute on function public.fill_recipe_regions(text[]) from public, anon;
grant execute on function public.fill_recipe_regions(text[]) to authenticated;

create or replace function public.save_recipe_regions(p_id text, p_regions text[])
returns void language plpgsql security definer set search_path = '' as $fn$
declare
  r public.recipes;
  v text[];
  v_state text;
begin
  select * into r from public.recipes where id = p_id for update;
  if not found or not (public.is_staff() or (r.author_id = auth.uid() and r.status in ('draft', 'rejected'))) then
    raise exception 'Bạn không sửa được công thức này';
  end if;
  select coalesce(array_agg(distinct x order by x), '{}') into v from unnest(coalesce(p_regions, '{}')) x;
  if not v <@ array['VN', 'ASEAN', 'EU', 'US', 'CN', 'KR']::text[] then
    raise exception 'Khu vực không hợp lệ';
  end if;
  if cardinality(v) = 0 and r.status in ('pending_review', 'published') then
    raise exception 'Công thức đang chờ duyệt hoặc đang đăng phải có ít nhất một khu vực pháp lý' using errcode = 'check_violation';
  end if;
  update public.recipes set target_regions = v where id = p_id;
  -- Bản đang đăng: không thêm khu vực mà công thức chưa đạt
  if r.status = 'published' then
    select s.state into v_state from public.recipe_legal_states(array[p_id]) s where s.confirmed_at is null;
    if v_state in ('fail', 'review') then
      raise exception 'Công thức chưa đạt hoặc chưa được xác nhận cho khu vực vừa chọn. Gỡ xuống, chọn khu vực rồi đăng lại.' using errcode = 'check_violation';
    end if;
  end if;
end $fn$;

-- 6. Chặn tự động khi gửi duyệt và khi đăng ----------------------------------------------------------------------------------------

-- Thêm mức riêng cho sản phẩm dưỡng thể và sản phẩm môi; phần còn lại giữ nguyên
create or replace function public.validate_recipe_core(p_recipe_id text)
 returns TABLE(level text, code text, message text)
 language plpgsql
 stable SECURITY DEFINER
 set search_path TO ''
AS $fn$
declare
  r public.recipes;
  v_total numeric;
  v_items integer;
  v_cover text[];
  lim record;
  it record;
begin
  select * into r from public.recipes where id = p_recipe_id;
  if not found or not ((public.can_view_recipe(r)
                         and (r.visibility <> 'premium' or public.is_premium() or coalesce(r.author_id = auth.uid(), false)))
                        or coalesce(current_setting('request.jwt.claims', true), '') = '') then  -- SQL Editor / psql
    raise exception 'Không tìm thấy công thức %', p_recipe_id;
  end if;

  select count(*), coalesce(sum(percentage), 0) into v_items, v_total
  from public.recipe_items where recipe_id = p_recipe_id;

  if v_items = 0 then
    return query select 'error', 'no_items', 'Công thức chưa có nguyên liệu nào.';
  elsif abs(v_total - 100) > 0.001 then
    return query select 'error', 'total', format('Tổng phần trăm là %s%%, phải bằng 100%%. Dùng nước “vừa đủ” để bù phần còn lại.', round(v_total, 3));
  end if;

  if not exists (select 1 from public.recipe_steps where recipe_id = p_recipe_id) then
    return query select 'error', 'no_steps', 'Công thức chưa có bước thực hiện nào.';
  end if;

  if exists (select 1 from public.recipe_phases ph where ph.recipe_id = p_recipe_id
             and not exists (select 1 from public.recipe_items ri where ri.recipe_id = ph.recipe_id and ri.phase_code = ph.code)) then
    return query select 'error', 'empty_phase', 'Có pha chưa có nguyên liệu. Xoá pha đó hoặc thêm nguyên liệu.';
  end if;

  if not r.contains_water and exists (
       select 1 from public.recipe_items ri join public.ingredients i on i.id = ri.ingredient_id
       where ri.recipe_id = p_recipe_id and i.phase_hint = 'water' and i.functions && array['solvent', 'botanical_extract']) then
    return query select 'error', 'water_flag', 'Công thức có nguyên liệu gốc nước (nước, nước ép, hydrosol…) nên phải đánh dấu “Chứa nước”.';
  end if;

  if r.contains_water then
    if not exists (select 1 from public.recipe_items ri join public.ingredients i on i.id = ri.ingredient_id
                   where ri.recipe_id = p_recipe_id and 'preservative' = any (i.functions)) then
      return query select 'error', 'no_preservative', 'Công thức có nước bắt buộc phải có chất bảo quản phổ rộng.';
    else
      -- Chỉ tính chất bảo quản đạt liều tối thiểu; tổng các dòng của cùng một chất
      select coalesce(array_agg(distinct c), '{}') into v_cover
      from (select ri.ingredient_id, sum(ri.percentage) as pct
            from public.recipe_items ri where ri.recipe_id = p_recipe_id group by ri.ingredient_id) s
      join public.ingredients i on i.id = s.ingredient_id
      join public.preservative_coverage pc on pc.ingredient_id = s.ingredient_id,
      unnest(pc.covers) c
      where s.pct >= coalesce(i.typical_use_min, 0);
      if not (v_cover @> array['bacteria', 'fungi']) then
        return query select 'error', 'preservative_spectrum',
          'Hệ bảo quản chưa phủ cả vi khuẩn lẫn nấm (ví dụ kali sorbat chỉ chống nấm). Thêm phenoxyethanol hoặc natri benzoat ở liều thường dùng.';
      end if;
    end if;
    if r.ph_min is null or r.ph_max is null then
      return query select 'error', 'no_ph', 'Công thức có nước phải ghi pH mục tiêu.';
    end if;
  end if;

  if r.ph_min is not null and r.ph_max is not null and r.ph_min > r.ph_max then
    return query select 'error', 'ph_range', 'pH tối thiểu đang lớn hơn pH tối đa.';
  end if;

  if coalesce(r.ph_max, 99) > 5.5 and exists (
       select 1 from public.recipe_items ri
       join public.regulatory_limits l on l.ingredient_id = ri.ingredient_id and l.basis = 'as_acid'
       where ri.recipe_id = p_recipe_id) then
    return query select 'error', 'acid_preservative_ph', 'Natri benzoat / kali sorbat chỉ hiệu quả khi pH ≤ 5,5. Hạ pH mục tiêu tối đa xuống 5,5 hoặc đổi chất bảo quản.';
  end if;

  -- Giới hạn pháp lý: cộng dồn mọi dòng của cùng một nguyên liệu
  for lim in
    select l.jurisdiction, l.ref, f.cap as max_pct, l.basis, l.acid_factor, s.pct as percentage, s.n, i.name_vi,
           case when f.cap < l.max_pct or f.cap = 0 then case r.category when 'body_care' then ' với sản phẩm dưỡng thể' else ' với sản phẩm môi' end else '' end as form
    from (select ri.ingredient_id, sum(ri.percentage) as pct, count(*) as n
          from public.recipe_items ri where ri.recipe_id = p_recipe_id group by ri.ingredient_id) s
    join public.regulatory_limits l on l.ingredient_id = s.ingredient_id and l.product_type in ('all', r.product_type)
                                    and l.jurisdiction in ('EU', 'ASEAN')
    join public.ingredients i on i.id = s.ingredient_id
    -- Mức riêng cho sản phẩm dưỡng thể và sản phẩm môi, cùng cách tính với legal_rows
    cross join lateral (select least(l.max_pct, case when r.product_type = 'leave_on' then
                                 case r.category when 'body_care' then l.max_pct_body when 'lip_care' then l.max_pct_lip end end) as cap) f
    where s.pct * l.acid_factor > f.cap
  loop
    return query select 'error', 'regulatory_limit',
      format('%s %s%%%s vượt giới hạn %s %s: tối đa %s%%%s%s.', lim.name_vi, round(lim.percentage, 3),
             case when lim.n > 1 then format(' (tổng %s dòng)', lim.n) else '' end,
             lim.jurisdiction, coalesce(lim.ref, ''),
             lim.max_pct, lim.form, case when lim.basis = 'as_acid' then format(' tính theo axit (tức %s%% muối)', round(lim.max_pct / lim.acid_factor, 3)) else '' end);
  end loop;

  for it in
    select i.name_vi, ph.code, ri.percentage, ri.is_qs, ri.is_optional, i.phase_hint, i.functions,
           i.typical_use_min, i.typical_use_max, coalesce(ph.temp_min, 0) as hot
    from public.recipe_items ri
    join public.recipe_phases ph on ph.recipe_id = ri.recipe_id and ph.code = ri.phase_code
    join public.ingredients i on i.id = ri.ingredient_id
    where ri.recipe_id = p_recipe_id
  loop
    if it.hot >= 60 and it.phase_hint = 'cool_down' then
      return query select 'error', 'cool_down_in_heat', format('%s là nguyên liệu pha nguội, không được cho vào pha %s đun từ %s °C.', it.name_vi, it.code, it.hot);
    end if;
    if it.is_optional and not exists (select 1 from public.recipe_items x where x.recipe_id = p_recipe_id and x.ingredient_id = 'ing_aqua' and x.is_qs) then
      return query select 'error', 'optional_without_qs', format('%s là tùy chọn nhưng công thức không có nước “vừa đủ” để bù khi bỏ ra.', it.name_vi);
    end if;
    if 'preservative' = any (it.functions) and it.typical_use_min is not null and it.percentage < it.typical_use_min then
      return query select 'error', 'preservative_dose',
        format('%s %s%% thấp hơn liều tối thiểu %s%%: chất bảo quản dưới liều không bảo vệ được sản phẩm.', it.name_vi, it.percentage, it.typical_use_min);
    elsif not it.is_qs and it.typical_use_min is not null and it.typical_use_max is not null
       and (it.percentage < it.typical_use_min or it.percentage > it.typical_use_max) then
      return query select 'notice', 'typical_use', format('%s %s%% nằm ngoài khoảng thường dùng %s–%s%%.', it.name_vi, it.percentage, it.typical_use_min, it.typical_use_max);
    end if;
  end loop;
end $fn$;

create or replace function public.validate_recipe(p_recipe_id text)
 returns TABLE(level text, code text, message text)
 language plpgsql
 stable SECURITY DEFINER
 set search_path TO ''
AS $fn$
declare v text;
begin
  return query select v.level, v.code, v.message from public.validate_recipe_core(p_recipe_id) v;
  return query select 'error'::text, h.code, h.message from public.recipe_hazard_errors(p_recipe_id) h;
  -- Khu vực pháp lý: bắt buộc chọn. EU và ASEAN (gồm Việt Nam) đã xét ở validate_recipe_core, ở đây thêm các khu vực khác tác giả chọn.
  return query
  select 'error'::text, 'no_region'::text,
         'Chưa chọn khu vực pháp lý. Chọn ít nhất một khu vực (ví dụ Việt Nam) để hệ thống kiểm tra giới hạn thành phần trước khi đăng.'::text
    from public.recipes r where r.id = p_recipe_id and cardinality(r.target_regions) = 0;
  return query
  select 'error'::text, 'legal_region'::text, format('%s %s%% chưa đạt quy định %s. %s', l.ingredient_name, trim_scale(l.percentage), g.name_vi, l.message_vi)
    from public.legal_rows(array[p_recipe_id]) l
    join public.recipes r on r.id = l.recipe_id and l.region_code = any(r.target_regions)
    join public.legal_regions g on g.code = l.region_code
   where l.status = 'exceeds' and not g.limit_jurisdictions && array['EU', 'ASEAN']
   order by g.position, l.percentage desc;
  v := public.recipe_custom_ingredients(p_recipe_id);
  if v is not null then
    return query select 'notice'::text, 'custom_ingredient'::text,
      format('Nguyên liệu tự nhập chưa có trong thư viện: %s. Điều hành viên sẽ xác nhận tên INCI (hoặc gộp vào nguyên liệu có sẵn) trước khi xuất bản; các kiểm tra liều dùng và pháp lý chưa tính được những nguyên liệu này.', v);
  end if;
end $fn$;

-- Lý do pháp lý còn chặn việc đăng, null là đăng được. guard_recipe chạy với quyền người gọi nên cần hàm riêng.
create function public.recipe_legal_blocker(p_id text)
returns text language sql stable security definer set search_path = '' as $fn$
  select case s.state
           when 'none' then 'chưa chọn khu vực pháp lý'
           when 'fail' then 'có thành phần vượt giới hạn của khu vực đã chọn'
           when 'review' then case when s.confirmed_at is null then 'phần pháp lý cần điều hành viên xác nhận đã đối chiếu ('
                || (select string_agg(g.name_vi, ', ' order by g.position) from jsonb_array_elements(s.regions) x
                      join public.legal_regions g on g.code = x ->> 'code' where x ->> 'state' = 'review') || ')' end end
    from public.recipe_legal_states(array(select r.id from public.recipes r where r.id = p_id
           and (public.is_staff() or r.author_id = auth.uid() or coalesce(current_setting('request.jwt.claims', true), '') = ''))) s
$fn$;
revoke execute on function public.recipe_legal_blocker(text) from public, anon;
grant execute on function public.recipe_legal_blocker(text) to authenticated;

create or replace function public.guard_recipe()
 returns trigger
 language plpgsql
 set search_path TO ''
AS $fn$
declare
  blockers text[];
  v_errors text;
  v_legal text;
begin
  if tg_op = 'UPDATE' then
    new.updated_at := now();
  end if;

  if tg_op = 'INSERT' and auth.uid() is not null and new.status <> 'draft' then
    raise exception 'Công thức mới phải bắt đầu ở trạng thái nháp';
  end if;

  if auth.uid() is not null and not public.is_staff()
     and new.status not in ('draft', 'pending_review')
     and (tg_op = 'INSERT' or new.status is distinct from old.status) then
    raise exception 'Chỉ điều hành viên hoặc quản trị viên được đổi công thức sang trạng thái %', new.status;
  end if;

  if new.status = 'published' and (tg_op = 'INSERT' or old.status is distinct from 'published') then
    if auth.uid() is not null and new.author_id = auth.uid() and not public.is_sole_admin() then
      raise exception 'Không được tự xuất bản công thức của chính mình: cần một điều hành viên khác duyệt'
        using errcode = 'check_violation';
    end if;

    blockers := public.recipe_publish_blockers(new.id);
    if cardinality(blockers) > 0 then
      raise exception 'Không thể xuất bản: còn cảnh báo nguy hiểm chưa được duyệt (%)', array_to_string(blockers, ', ')
        using errcode = 'check_violation';
    end if;

    if tg_op = 'UPDATE' then
      select string_agg(v.message, ' ') into v_errors from public.validate_recipe(new.id) v where v.level = 'error';
      if v_errors is not null then
        raise exception 'Không thể xuất bản: công thức chưa đạt kiểm tra: %', v_errors using errcode = 'check_violation';
      end if;
      v_legal := public.recipe_legal_blocker(new.id);
      if v_legal is not null then
        raise exception 'Không thể xuất bản: %', v_legal using errcode = 'check_violation';
      end if;
      if new.contains_water and not exists (
           select 1 from public.safety_warnings w
           where w.scope = 'recipe' and w.target_id = new.id and w.severity = 'danger'
             and w.category = 'preservation' and w.status = 'approved') then
        raise exception 'Không thể xuất bản: công thức có nước cần một cảnh báo bảo quản mức nguy hiểm đã được duyệt'
          using errcode = 'check_violation';
      end if;
    end if;
  end if;
  return new;
end $fn$;

create or replace function public.set_recipe_status(p_id text, p_status text, p_note text DEFAULT NULL::text)
 returns recipes
 language plpgsql
 security DEFINER
 set search_path TO ''
AS $fn$
declare
  r public.recipes;
  old_status text;
  v_errors text;
  v_prev text;
  v_dup record;
  v_quota record;
begin
  select * into r from public.recipes where id = p_id for update;
  if not found then
    raise exception 'Không tìm thấy công thức %', p_id;
  end if;
  old_status := r.status;
  if not public.is_staff() then
    if r.author_id is distinct from auth.uid() or auth.uid() is null
       or p_status not in ('draft', 'pending_review')
       or old_status not in ('draft', 'pending_review') then
      raise exception 'Bạn không có quyền đổi trạng thái công thức này';
    end if;
    -- Bấm gửi hai lần: không tính thêm lượt
    if p_status = old_status then
      return r;
    end if;
  end if;

  -- Gỡ xuống luôn làm được: công thức có lỗi lại càng cần gỡ ngay
  if p_status = 'published' or (p_status = 'pending_review' and old_status <> 'published') then
    perform public.refresh_recipe_derived(p_id);
    select string_agg(v.message, ' ') into v_errors from public.validate_recipe(p_id) v where v.level = 'error';
    if v_errors is not null then
      raise exception 'Công thức chưa đạt kiểm tra: %', v_errors using errcode = 'check_violation';
    end if;
    perform public.record_legal_check(p_id);
  end if;

  -- Người dùng gửi duyệt: không nhận bản trùng, và mỗi ngày có số lượt nhất định. Điều hành viên không bị chặn.
  if p_status = 'pending_review' and not public.is_staff() then
    -- Khoá theo người dùng để hai lần gửi cùng lúc không vượt giới hạn
    perform pg_advisory_xact_lock(hashtextextended('review:' || auth.uid()::text, 0));
    select * into v_dup from public.recipe_duplicates(p_id) d where d.blocks order by d.same_name desc, d.match_pct desc limit 1;
    if found then
      raise exception '%', case when v_dup.same_name
        then format('Đã có công thức tên “%s”. Đổi tên cho khác rồi gửi duyệt.', v_dup.title_vi)
        else format('Thành phần trùng với công thức “%s” đã có. Sửa thành phần hoặc tỷ lệ rồi gửi duyệt.', v_dup.title_vi) end
        using errcode = 'check_violation';
    end if;
    select * into v_quota from public.my_review_quota();
    if v_quota.used >= v_quota.max_per_day then
      raise exception 'Hôm nay bạn đã gửi duyệt %/% lần. Mai gửi tiếp nhé.', v_quota.used, v_quota.max_per_day using errcode = 'check_violation';
    end if;
  end if;

  -- Quy tắc 7: công thức có nước luôn cần một cảnh báo bảo quản mức nguy hiểm, tạo khi gửi duyệt
  if p_status = 'pending_review' and r.contains_water and not exists (
       select 1 from public.safety_warnings w
       where w.scope = 'recipe' and w.target_id = p_id and w.severity = 'danger' and w.category = 'preservation'
         and w.status <> 'rejected') then
    perform set_config('opencosmetic.system_insert', 'on', true);
    insert into public.safety_warnings (scope, target_id, severity, category, text_vi, created_by, created_by_name)
    values ('recipe', p_id, 'danger', 'preservation',
            'Sản phẩm có nước là môi trường cho vi khuẩn và nấm mốc phát triển. Bắt buộc dùng đúng chất bảo quản phổ rộng ở liều ghi trong công thức, kiểm tra pH sau khi pha, sát khuẩn dụng cụ và bao bì. Bỏ đi nếu thấy đổi màu, đổi mùi, tách lớp hoặc có đốm mốc.',
            null, 'Hệ thống OpenCosmetic');
    perform set_config('opencosmetic.system_insert', 'off', true);
  end if;

  update public.recipes
     set status = p_status,
         reviewed_by = case when p_status in ('published', 'rejected') then auth.uid() else reviewed_by end,
         reviewed_at = case when p_status in ('published', 'rejected') then now() else reviewed_at end
   where id = p_id
  returning * into r;
  insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
  values ('recipe', p_id, old_status, p_status, auth.uid(), p_note);

  -- Xuất bản phiên bản mới: bản trước chuyển sang lưu trữ và trỏ tới bản mới
  if p_status = 'published' and r.is_new_version and r.forked_from is not null then
    update public.recipes set status = 'archived', superseded_by = r.id
     where id = r.forked_from and status = 'published'
    returning id into v_prev;
    if v_prev is not null then
      insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
      values ('recipe', v_prev, 'published', 'archived', auth.uid(), format('Thay bằng phiên bản %s (%s)', r.version, r.id));
    end if;
  end if;
  return r;
end $fn$;

-- Thêm tham số p_confirm_legal; lời gọi cũ bốn tham số vẫn chạy
drop function public.moderate_recipes(text[], text, text, boolean);
create function public.moderate_recipes(p_ids text[], p_action text, p_note text DEFAULT NULL::text, p_approve_system boolean default false, p_confirm_legal boolean default false)
 returns TABLE(recipe_id text, title text, ok boolean, message text, photo_paths text[])
 language plpgsql
 security DEFINER
 set search_path TO ''
AS $fn$
declare
  v_id text;
  r public.recipes;
  w record;
  v_note text := left(nullif(btrim(p_note), ''), 500);
begin
  if not public.is_staff() then
    raise exception 'Chỉ điều hành viên hoặc quản trị viên dùng được công cụ này';
  end if;
  if p_action is null or p_action not in ('published', 'pending_review', 'rejected', 'archived', 'delete') then
    raise exception 'Thao tác không hợp lệ: %', p_action;
  end if;
  if p_action = 'delete' and not public.is_admin() then
    raise exception 'Chỉ quản trị viên được xoá công thức';
  end if;
  if coalesce(cardinality(p_ids), 0) not between 1 and 100 then
    raise exception 'Chọn từ 1 đến 100 công thức mỗi lần';
  end if;

  for v_id in select distinct x from unnest(p_ids) x order by x loop
    recipe_id := v_id; title := v_id; ok := true; message := null; photo_paths := '{}';
    -- Khối con: một công thức lỗi thì chỉ hoàn lại công thức đó
    begin
      select * into r from public.recipes where id = v_id for update;
      if not found then
        raise exception 'Không tìm thấy công thức';
      end if;
      title := r.title_vi;
      if p_action = 'delete' then
        select d.blocked into message from public.recipe_delete_impact(array[v_id]) d;
        if message is not null then
          raise exception '%', message;
        end if;
        select coalesce(array_agg(p.path), '{}') into photo_paths from public.recipe_photos p where p.recipe_id = v_id;
        delete from public.recipes where id = v_id;
        delete from public.safety_warnings where scope = 'recipe' and target_id = v_id;
        insert into public.moderation_events (entity_type, entity_id, from_status, to_status, actor_id, note)
        values ('recipe', v_id, r.status, 'deleted', auth.uid(), concat_ws('. ', format('“%s”', r.title_vi), v_note));
        perform public.notify(r.author_id, 'moderation', format('Công thức “%s” đã bị xoá', r.title_vi), v_note, '/my');
      elsif r.status = p_action then
        raise exception 'Công thức đã ở trạng thái này';
      else
        if p_action = 'published' and p_approve_system then
          -- Chỉ cảnh báo bảo quản do hệ thống tự viết khi gửi duyệt; cảnh báo người khác viết vẫn phải duyệt riêng
          for w in select s.id from public.safety_warnings s
                   where s.scope = 'recipe' and s.target_id = v_id and s.severity = 'danger' and s.category = 'preservation'
                     and s.created_by is null and s.created_by_name = 'Hệ thống OpenCosmetic' and s.status = 'pending_review' loop
            perform public.review_warning(w.id, 'approved', 'Duyệt cùng công thức');
          end loop;
        end if;
        -- Người duyệt đã đối chiếu phần hệ thống không tự kết luận được
        if p_action = 'published' and p_confirm_legal
           and exists (select 1 from public.recipe_legal_states(array[v_id]) s where s.state = 'review' and s.confirmed_at is null) then
          perform public.confirm_recipe_legal(v_id);
        end if;
        perform public.set_recipe_status(v_id, p_action, v_note);
      end if;
    exception when others then
      ok := false; message := sqlerrm; photo_paths := '{}';
    end;
    return next;
  end loop;
end $fn$;

revoke execute on function public.moderate_recipes(text[], text, text, boolean, boolean) from public, anon;
grant execute on function public.moderate_recipes(text[], text, text, boolean, boolean) to authenticated;

notify pgrst, 'reload schema';
