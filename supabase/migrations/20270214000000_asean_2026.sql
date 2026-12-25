-- Cập nhật quy định ASEAN năm 2026 mà Việt Nam áp dụng qua công văn 647/QLD-MP (25/2/2026) và 2502/QLD-MP (1/7/2026):
--   * Giới hạn mới cho axit kojic, genistein, daidzein.
--   * Năm chất thuốc trị nấm bị cấm: công thức có các chất này bị báo Cấm và không gửi duyệt, không đăng được.
--   * D4 (cyclotetrasiloxane) chuyển sang chất cấm trong thư viện.
--   * Chất nào thư viện ghi là cấm thì bị chặn đăng, kể cả khi danh mục EU chưa nối tới tên đó.
-- Mức mới được áp ngay cho công thức trên trang, không chờ hạn 2027 đến 2029: hạn đó dành cho hàng đang bán trên thị trường.
-- Mục Margosa Extract (0,1% từ 29/4/2029) chỉ nói về chiết xuất nhân hạt neem làm bằng nước rồi dung môi; thư viện không có chất này
-- nên không đặt giới hạn cho chiết xuất lá, hoa hay dầu neem.

-- 1. Nguồn và giới hạn -----------------------------------------------------------------------------------------------------

insert into public.sources (id, title, publisher, url, type, accessed, note)
values ('src_asean_annex_iii_2026', 'ASEAN Cosmetic Directive – Annex III (restricted substances), 22 Jun 2026', 'ASEAN',
        'https://asean.org/wp-content/uploads/2026/07/Annex-III_Release_22nd-June-2026-clean.pdf', 'regulation', '2026-12-25',
        'Mức và ngày áp dụng đối chiếu qua bản so sánh của CIRS và tóm tắt công văn 647, 2502/QLD-MP của Viraf.')
on conflict (id) do nothing;

insert into public.regulatory_limits (id, ingredient_id, jurisdiction, ref, product_type, max_pct, max_pct_body, basis, acid_factor, conditions, source_id, note)
select v.id, v.ingredient_id, 'ASEAN', v.ref, 'all', v.max_pct, v.body, 'as_is', 1, v.conditions, 'src_asean_annex_iii_2026', v.note
  from (values
    ('lim_kojic_acid_asean', 'ing_kojic_acid', 'Annex III/346', 1.0, 0.2,
     '1% với sản phẩm cho mặt, cổ, tay và mọi sản phẩm rửa trôi; 0,2% với sản phẩm lưu lại trên thân.',
     'Hàng đang bán phải đổi theo từ 29/4/2028; mẻ tự pha nên theo ngay.'),
    ('lim_genistein_asean', 'ing_genistein', 'Annex III/343', 0.007, null, null,
     'Hàng đang bán phải đổi theo từ 17/11/2027; mẻ tự pha nên theo ngay.'),
    ('lim_daidzein_asean', 'ing_daidzein', 'Annex III/344', 0.02, null, null,
     'Hàng đang bán phải đổi theo từ 17/11/2027; mẻ tự pha nên theo ngay.')
  ) v(id, ingredient_id, ref, max_pct, body, conditions, note)
  join public.ingredients i on i.id = v.ingredient_id
on conflict (id) do nothing;

-- 2. Ghi chú trong thư viện ------------------------------------------------------------------------------------------------

update public.ingredients i set notes = v.notes
  from (values
    ('ing_cyclotetrasiloxane', 'Silicone vòng, đã bị cấm. Phụ lục II/1388 của EU và ASEAN (công văn 647/QLD-MP năm 2026). Độc tính sinh sản, tích luỹ trong môi trường. Chỉ còn gặp ở dạng vết trong silicone khác; thay bằng isododecane hoặc dimethicone.'),
    ('ing_kojic_acid', 'Quy định (EU) 2024/996: tối đa 1% và chỉ dùng cho sản phẩm bôi mặt, tay. ASEAN và Việt Nam (từ 29/4/2028): 1% ở mặt, cổ, tay và sản phẩm rửa trôi, 0,2% ở sản phẩm lưu lại trên thân. Ức chế tyrosinase làm sáng da; dễ đổi màu nâu khi oxy hoá, có thể gây kích ứng, dị ứng.'),
    ('ing_genistein', 'Tối đa 0,007%: Quy định (EU) 2024/996; ASEAN và Việt Nam từ 17/11/2027. Isoflavone chống oxy hoá; nồng độ rất thấp, thường bán dạng dung dịch pha sẵn.'),
    ('ing_daidzein', 'Tối đa 0,02%: Quy định (EU) 2024/996; ASEAN và Việt Nam từ 17/11/2027. Isoflavone chống oxy hoá; thường bán dạng dung dịch pha sẵn.'),
    ('ing_ci_45430', 'Chất màu hồng đỏ tan nước. Màu thực phẩm E127; bay màu dưới ánh sáng. ASEAN và Việt Nam (từ 29/4/2028): tối đa 10% ở sản phẩm môi, 0,0025% ở kem đánh răng và sản phẩm chạm niêm mạc miệng.'),
    ('ing_4_methylbenzylidene_camphor', 'Lọc UV cũ, đã bị cấm. Phụ lục II/1730 của EU; Phụ lục II/1723 của ASEAN, áp dụng từ 17/11/2028. Từng là lọc UV (Enzacamene); bị cấm vì nghi gây rối loạn nội tiết.'),
    ('ing_chloroacetamide', 'Chất bảo quản cũ, đã bị cấm. Phụ lục II/1387 của EU; ASEAN chuyển sang danh mục cấm năm 2026.'),
    ('ing_chlorophene', 'Chất kháng khuẩn, đã bị cấm. Phụ lục II/1602 của EU; ASEAN chuyển sang danh mục cấm năm 2026.')
  ) v(id, notes)
 where i.id = v.id;
update public.ingredients set typical_use_min = 0, typical_use_max = 0 where id = 'ing_cyclotetrasiloxane';
update public.ingredient_guides
   set role_vi = 'Silicone vòng, đã bị cấm', add_phase_vi = null,
       avoid_vi = 'Phụ lục II/1388 của EU và ASEAN: không được dùng trong mỹ phẩm. Thay bằng isododecane hoặc dimethicone.'
 where ingredient_id = 'ing_cyclotetrasiloxane';

update public.legal_regions
   set limits_note_vi = limits_note_vi || ' Đã thêm các thay đổi năm 2026 của Phụ lục II và III: axit kojic, genistein, daidzein, D4 và năm thuốc trị nấm (công văn 647 và 2502/QLD-MP).',
       source_urls = source_urls || array['https://asean.org/wp-content/uploads/2026/07/Annex-III_Release_22nd-June-2026-clean.pdf',
                                          'https://dav.gov.vn/upload_images/files/647_QLD_MP_signed.pdf'],
       reviewed_on = '2026-12-25'
 where code in ('VN', 'ASEAN');

-- 3. Thuốc trị nấm: sinh từ lib/hazards.ts bằng scripts/gen-hazard-sql.ts ---------------------------------------------------

alter table public.hazard_name_sets drop constraint hazard_name_sets_set_id_check;
alter table public.hazard_name_sets add constraint hazard_name_sets_set_id_check
  check (set_id in ('nitrosating', 'formaldehyde_releaser', 'formaldehyde', 'hydroquinone', 'antifungal'));
insert into public.hazard_name_sets (set_id, inci_key, inci_name) values
  ('antifungal', 'miconazole', 'MICONAZOLE'),
  ('antifungal', 'miconazol', 'MICONAZOL'),
  ('antifungal', 'miconazolenitrate', 'MICONAZOLE NITRATE'),
  ('antifungal', 'miconazolnitrat', 'MICONAZOL NITRAT'),
  ('antifungal', 'clotrimazole', 'CLOTRIMAZOLE'),
  ('antifungal', 'clotrimazol', 'CLOTRIMAZOL'),
  ('antifungal', 'bifonazole', 'BIFONAZOLE'),
  ('antifungal', 'bifonazol', 'BIFONAZOL'),
  ('antifungal', 'tioconazole', 'TIOCONAZOLE'),
  ('antifungal', 'tioconazol', 'TIOCONAZOL'),
  ('antifungal', 'thiabendazole', 'THIABENDAZOLE'),
  ('antifungal', 'tiabendazole', 'TIABENDAZOLE'),
  ('antifungal', 'thiabendazol', 'THIABENDAZOL')
on conflict do nothing;
insert into public.hazard_combo_rules (id, level, title_vi, basis) values
  ('antifungal_drug', 'fail', 'Thuốc trị nấm trong mỹ phẩm', 'ASEAN Phụ lục II/1724 đến 1728; công văn 647/QLD-MP và 2502/QLD-MP năm 2026')
on conflict (id) do update set level = excluded.level, title_vi = excluded.title_vi, basis = excluded.basis;

-- 4. Chặn đăng ---------------------------------------------------------------------------------------------------------------

create or replace function public.recipe_hazard_errors(p_recipe_id text)
returns table(code text, message text)
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_pt text;
  v_names text;
  v_nitro text;
  v_amine text;
  rule record;
  v_total numeric;
  v_count integer;
  v_list text;
  v_limit numeric;
  v_keys text[];
begin
  select product_type into v_pt from public.recipes where id = p_recipe_id;
  if not found then return; end if;

  -- 1. Phụ lục II, cấm tuyệt đối
  select array_agg(distinct h.key) into v_keys
  from public.recipe_hazard_rows(p_recipe_id) h
  where exists (select 1 from public.inci_catalog_eu_links l where l.inci_key = h.key and l.annex = 'II')
    and not exists (select 1 from public.inci_catalog_eu_links l where l.inci_key = h.key and l.annex <> 'II')
    and not exists (
      select 1 from public.inci_catalog_eu_links l
      join public.inci_eu_annex_entries e on e.annex = l.annex and e.ref = l.ref
      where l.inci_key = h.key and l.annex = 'II'
        and (coalesce(e.substance, '') || ' ' || coalesce(e.other_text, '')) ~* 'exception|except|unless|other than|provided|purity|impurit|trace|content of|when |if |containing more than|in concentrations? (above|exceeding)');
  v_keys := coalesce(v_keys, '{}');
  return query
  select distinct 'hazard_annex2', format('Cấm: %s có trong Phụ lục II (danh mục chất cấm) của EU, mục %s.', h.name,
           (select string_agg(distinct 'II/' || l2.ref, ', ') from public.inci_catalog_eu_links l2 where l2.inci_key = h.key and l2.annex = 'II'))
  from public.recipe_hazard_rows(p_recipe_id) h where h.key = any (v_keys);

  -- 1b. Chất thư viện ghi là cấm (liều thường dùng tối đa bằng 0) mà danh mục EU chưa nối tới, ví dụ D4 hay hợp chất thuỷ ngân
  return query
  select distinct 'hazard_banned', format('Cấm: %s không được dùng trong mỹ phẩm hoặc không được tự pha. Lý do ghi ở trang nguyên liệu này.', i.name_vi)
  from public.recipe_items ri join public.ingredients i on i.id = ri.ingredient_id
  where ri.recipe_id = p_recipe_id and i.typical_use_max = 0 and i.status = 'approved'
    and public.hazard_key(i.inci_name) <> all (v_keys)
    and not exists (select 1 from public.hazard_name_sets s
                     where s.set_id in ('hydroquinone', 'formaldehyde', 'antifungal') and s.inci_key = public.hazard_key(i.inci_name));

  -- 2. Amin cùng chất tạo nitrosamin
  select string_agg(distinct h.name, ', ') into v_nitro
  from public.recipe_hazard_rows(p_recipe_id) h join public.hazard_name_sets s on s.set_id = 'nitrosating' and s.inci_key = h.key;
  if v_nitro is not null then
    select string_agg(distinct h.name, ', ') into v_amine
    from public.recipe_hazard_rows(p_recipe_id) h
    where not exists (select 1 from public.hazard_name_sets s where s.set_id = 'nitrosating' and s.inci_key = h.key)
      and public.hazard_is_amine(h.name, h.key);
    if v_amine is not null then
      return query select 'hazard_nitrosamine',
        format('Cấm: %s cùng %s có thể tạo nitrosamin (Phụ lục II). Bỏ chất tạo nitrosamin hoặc thay amin.', v_amine, v_nitro);
    end if;
  end if;

  -- 3. Hydroquinon, formaldehyd tự do
  select string_agg(distinct h.name, ', ') into v_names
  from public.recipe_hazard_rows(p_recipe_id) h join public.hazard_name_sets s on s.set_id = 'hydroquinone' and s.inci_key = h.key;
  if v_names is not null then
    return query select 'hazard_hydroquinone', format('Cấm: %s bị cấm trong mỹ phẩm (Phụ lục II/1339), chỉ cho phép trong hệ móng giả chuyên nghiệp.', v_names);
  end if;
  select string_agg(distinct h.name, ', ') into v_names
  from public.recipe_hazard_rows(p_recipe_id) h join public.hazard_name_sets s on s.set_id = 'formaldehyde' and s.inci_key = h.key;
  if v_names is not null then
    return query select 'hazard_formaldehyde_free', format('Cấm: %s là formaldehyd tự do, chất gây ung thư nhóm 1B, không dùng làm thành phần.', v_names);
  end if;

  select string_agg(distinct h.name, ', ') into v_names
  from public.recipe_hazard_rows(p_recipe_id) h join public.hazard_name_sets s on s.set_id = 'antifungal' and s.inci_key = h.key;
  if v_names is not null then
    return query select 'hazard_antifungal', format('Cấm: %s là thuốc trị nấm, không được có trong mỹ phẩm (Phụ lục II của ASEAN, mục 1724 đến 1728).', v_names);
  end if;

  -- 4. Chất giải phóng formaldehyd cùng amin bậc hai
  select string_agg(distinct h.name, ', ') into v_names
  from public.recipe_hazard_rows(p_recipe_id) h join public.hazard_name_sets s on s.set_id = 'formaldehyde_releaser' and s.inci_key = h.key;
  if v_names is not null then
    select string_agg(distinct h.name, ', ') into v_amine
    from public.recipe_hazard_rows(p_recipe_id) h where upper(h.name) ~ '(^|[^A-Z])(DEA|DIPA)([^A-Z]|$)|DIETHANOLAMINE';
    if v_amine is not null then
      return query select 'hazard_formaldehyde', format('Cấm: chất giải phóng formaldehyd (%s) cùng amin bậc hai (%s) làm tăng nguy cơ nitrosamin. Đổi hệ bảo quản.', v_names, v_amine);
    end if;
  end if;

  -- 5. Giới hạn cộng dồn
  for rule in select * from public.hazard_sum_rules where not soft_only loop
    v_limit := case when v_pt = 'rinse_off' then rule.fail_rinse_off else rule.fail_leave_on end;
    continue when v_limit is null;
    select count(*), sum(h.pct * m.factor) filter (where h.pct is not null),
           string_agg(h.name || ' ' || replace(trim(to_char(h.pct, 'FM9990.###')), '.', ',') || '%', ', ') filter (where h.pct is not null)
      into v_count, v_total, v_list
    from public.recipe_hazard_rows(p_recipe_id) h join public.hazard_sum_members m on m.rule_id = rule.id and m.inci_key = h.key;
    continue when v_count = 0 or v_total is null;
    continue when v_count < 2 and not rule.single_counts;
    if v_total > v_limit + 1e-9 then
      return query select 'hazard_sum_' || rule.id,
        format('Vượt mức: %s, tổng %s%% tính theo %s (%s). Quy định: %s.', rule.title_vi,
               replace(trim(to_char(round(v_total, 3), 'FM9990.###')), '.', ','), rule.unit_vi, v_list, rule.limit_text_vi);
    end if;
  end loop;
end $$;
