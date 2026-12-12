-- OpenCosmetic – chặn xuất bản khi công thức có mục "Cấm":
--  * chất thuộc Phụ lục II (cấm tuyệt đối, không có ngoại lệ hay điều kiện);
--  * phối hợp tạo chất cấm mức "Cấm": amin cùng chất tạo nitrosamin, hydroquinon, formaldehyd tự do,
--    chất giải phóng formaldehyd cùng amin bậc hai;
--  * vượt giới hạn EU tính cộng dồn (flo, paraben, benzoat, sorbat, retinoid, stronti, o-phenylphenol,
--    cetrimonium/steartrimonium, thioglycolat).
-- Bản SQL của các quy tắc mức "fail" trong lib/hazards.ts; dữ liệu sinh bằng scripts/gen-hazard-sql.ts.
-- validate_recipe trả thêm lỗi 'hazard_*', nên nút "Gửi duyệt" bị khoá và trigger xuất bản từ chối.

create table public.hazard_name_sets (
  set_id    text not null check (set_id in ('nitrosating', 'formaldehyde_releaser', 'formaldehyde', 'hydroquinone')),
  inci_key  text not null,
  inci_name text not null,
  primary key (set_id, inci_key)
);
create table public.hazard_combo_rules (
  id       text primary key,
  level    text not null check (level in ('fail', 'warn')),
  title_vi text not null,
  basis    text not null
);
create table public.hazard_sum_rules (
  id             text primary key,
  title_vi       text not null,
  unit_vi        text not null,
  fail_leave_on  numeric,
  fail_rinse_off numeric,
  single_counts  boolean not null default false,
  soft_only      boolean not null default false,
  limit_text_vi  text not null,
  basis          text not null
);
create table public.hazard_sum_members (
  rule_id   text not null references public.hazard_sum_rules (id) on delete cascade,
  inci_key  text not null,
  inci_name text not null,
  factor    numeric not null check (factor > 0 and factor <= 1),
  primary key (rule_id, inci_key)
);

alter table public.hazard_name_sets enable row level security;
alter table public.hazard_combo_rules enable row level security;
alter table public.hazard_sum_rules enable row level security;
alter table public.hazard_sum_members enable row level security;
create policy hazard_name_sets_read on public.hazard_name_sets for select using (true);
create policy hazard_combo_rules_read on public.hazard_combo_rules for select using (true);
create policy hazard_sum_rules_read on public.hazard_sum_rules for select using (true);
create policy hazard_sum_members_read on public.hazard_sum_members for select using (true);
grant select on public.hazard_name_sets, public.hazard_combo_rules, public.hazard_sum_rules, public.hazard_sum_members to anon, authenticated;

-- Khoá tên giống normalize() trong lib/hazards.ts (tên INCI là ASCII)
create or replace function public.hazard_key(p text)
returns text language sql immutable set search_path = '' as $$
  select regexp_replace(replace(replace(lower(coalesce(p, '')), '(and)', ' and '), '&', ' and '), '[^a-z0-9]+', '', 'g')
$$;

-- Giống isNitrosatableAmine() trong lib/hazards.ts
create or replace function public.hazard_is_amine(p_name text, p_key text)
returns boolean language sql stable set search_path = '' as $$
  select exists (
      select 1 from public.inci_catalog_eu_links l
      where l.inci_key = p_key and l.annex = 'III' and l.ref in ('60', '61', '62'))
    or upper(trim(p_name)) ~ '(^|[[:space:]/])(DI-)?(TEA|MEA|MIPA|TIPA|DEA|DIPA)-'
    or upper(trim(p_name)) ~ '[[:space:]/-](DEA|DIPA|MEA|MIPA|TEA|TIPA)$'
    or upper(p_name) ~ '(TRI|DI)?ETHANOLAMINE|(TRI|DI)?ISOPROPANOLAMINE|AMINOMETHYL PROPAN|DIMETHYL MEA'
    or (upper(p_name) ~ '(DIMETHYL|METHYL|DI|TRI)[A-Z ]*AMINE( OXIDE)?\M' and upper(p_name) !~ 'BETAINE|AMINO ACID')
$$;

/** Thành phần của công thức để xét chất cấm: tên INCI, khoá, % (nước vừa đủ: không rõ %); hỗn hợp tách thêm từng phần. */
create or replace function public.recipe_hazard_rows(p_recipe_id text)
returns table (name text, key text, pct numeric)
language sql stable security definer set search_path = '' as $$
  with base as (
    select i.inci_name as name, case when ri.is_qs then null else ri.percentage end as pct
    from public.recipe_items ri join public.ingredients i on i.id = ri.ingredient_id
    where ri.recipe_id = p_recipe_id
  )
  select b.name, public.hazard_key(b.name), b.pct from base b
  union all
  select trim(p), public.hazard_key(p), null::numeric
  from base b, regexp_split_to_table(b.name, '[[:space:]]*\(and\)[[:space:]]*|[[:space:]]*&[[:space:]]*', 'i') p
  where b.name ~* '\(and\)|&' and trim(p) <> ''
$$;
revoke execute on function public.recipe_hazard_rows(text) from public, anon, authenticated;

/** Các mục "Cấm" của một công thức (mã, thông điệp). */
create or replace function public.recipe_hazard_errors(p_recipe_id text)
returns table (code text, message text)
language plpgsql stable security definer set search_path = '' as $$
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
begin
  select product_type into v_pt from public.recipes where id = p_recipe_id;
  if not found then return; end if;

  -- 1. Phụ lục II, cấm tuyệt đối
  return query
  select distinct 'hazard_annex2', format('Cấm: %s có trong Phụ lục II (danh mục chất cấm) của EU, mục %s.', h.name,
           (select string_agg(distinct 'II/' || l2.ref, ', ') from public.inci_catalog_eu_links l2 where l2.inci_key = h.key and l2.annex = 'II'))
  from public.recipe_hazard_rows(p_recipe_id) h
  where exists (select 1 from public.inci_catalog_eu_links l where l.inci_key = h.key and l.annex = 'II')
    and not exists (select 1 from public.inci_catalog_eu_links l where l.inci_key = h.key and l.annex <> 'II')
    and not exists (
      select 1 from public.inci_catalog_eu_links l
      join public.inci_eu_annex_entries e on e.annex = l.annex and e.ref = l.ref
      where l.inci_key = h.key and l.annex = 'II'
        and (coalesce(e.substance, '') || ' ' || coalesce(e.other_text, '')) ~* 'exception|except|unless|other than|provided|purity|impurit|trace|content of|when |if |containing more than|in concentrations? (above|exceeding)');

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
revoke execute on function public.recipe_hazard_errors(text) from public, anon, authenticated;

-- validate_recipe = kiểm tra cũ + mục "Cấm"
alter function public.validate_recipe(text) rename to validate_recipe_core;
create function public.validate_recipe(p_recipe_id text)
returns table (level text, code text, message text)
language plpgsql stable security definer set search_path = '' as $$
begin
  return query select v.level, v.code, v.message from public.validate_recipe_core(p_recipe_id) v;
  return query select 'error'::text, h.code, h.message from public.recipe_hazard_errors(p_recipe_id) h;
end $$;
revoke execute on function public.validate_recipe(text) from public;
grant execute on function public.validate_recipe(text) to anon, authenticated;

-- Chặn cả khi xuất bản trực tiếp lúc tạo (validate trong guard chỉ chạy khi UPDATE)
create or replace function public.guard_recipe_hazards()
returns trigger language plpgsql set search_path = '' as $$
declare v text;
begin
  if new.status = 'published' and (tg_op = 'INSERT' or old.status is distinct from 'published') then
    select string_agg(h.message, ' ') into v from public.recipe_hazard_errors(new.id) h;
    if v is not null then
      raise exception 'Không thể xuất bản: %', v using errcode = 'check_violation';
    end if;
  end if;
  return new;
end $$;
create trigger recipes_guard_hazards before insert or update of status on public.recipes
  for each row execute function public.guard_recipe_hazards();

insert into public.hazard_name_sets (set_id, inci_key, inci_name) values
  ('nitrosating', 'sodiumnitrite', 'SODIUM NITRITE'),
  ('nitrosating', 'potassiumnitrite', 'POTASSIUM NITRITE'),
  ('nitrosating', '2bromo2nitropropane13diol', '2-BROMO-2-NITROPROPANE-1,3-DIOL'),
  ('nitrosating', 'bronopol', 'BRONOPOL'),
  ('nitrosating', '5bromo5nitro13dioxane', '5-BROMO-5-NITRO-1,3-DIOXANE'),
  ('nitrosating', 'nitromethane', 'NITROMETHANE'),
  ('nitrosating', 'trishydroxymethylnitromethane', 'TRIS(HYDROXYMETHYL)NITROMETHANE'),
  ('formaldehyde_releaser', 'dmdmhydantoin', 'DMDM HYDANTOIN'),
  ('formaldehyde_releaser', 'imidazolidinylurea', 'IMIDAZOLIDINYL UREA'),
  ('formaldehyde_releaser', 'diazolidinylurea', 'DIAZOLIDINYL UREA'),
  ('formaldehyde_releaser', 'quaternium15', 'QUATERNIUM-15'),
  ('formaldehyde_releaser', '2bromo2nitropropane13diol', '2-BROMO-2-NITROPROPANE-1,3-DIOL'),
  ('formaldehyde_releaser', 'bronopol', 'BRONOPOL'),
  ('formaldehyde_releaser', '5bromo5nitro13dioxane', '5-BROMO-5-NITRO-1,3-DIOXANE'),
  ('formaldehyde_releaser', 'sodiumhydroxymethylglycinate', 'SODIUM HYDROXYMETHYLGLYCINATE'),
  ('formaldehyde_releaser', 'methenamine', 'METHENAMINE'),
  ('formaldehyde_releaser', 'benzylhemiformal', 'BENZYLHEMIFORMAL'),
  ('formaldehyde_releaser', '7ethylbicyclooxazolidine', '7-ETHYLBICYCLOOXAZOLIDINE'),
  ('formaldehyde_releaser', 'polyoxymethyleneurea', 'POLYOXYMETHYLENE UREA'),
  ('formaldehyde_releaser', 'trishydroxymethylnitromethane', 'TRIS(HYDROXYMETHYL)NITROMETHANE'),
  ('formaldehyde_releaser', 'glyoxal', 'GLYOXAL'),
  ('formaldehyde', 'formaldehyde', 'FORMALDEHYDE'),
  ('formaldehyde', 'paraformaldehyde', 'PARAFORMALDEHYDE'),
  ('formaldehyde', 'methyleneglycol', 'METHYLENE GLYCOL'),
  ('formaldehyde', 'formalin', 'FORMALIN'),
  ('hydroquinone', 'hydroquinone', 'HYDROQUINONE')
on conflict do nothing;

insert into public.hazard_combo_rules (id, level, title_vi, basis) values
  ('nitrosamine', 'fail', 'Amin hoặc alkanolamin cùng chất tạo nitrosamin', 'EU 1223/2009 Phụ lục II/410, III/60–62, V/21'),
  ('benzene', 'warn', 'Benzoat cùng axit ascorbic', 'EU 1223/2009 Phụ lục II (benzen); nguyên tắc vết chất cấm Điều 17'),
  ('hydroquinone', 'warn', 'Arbutin trong môi trường axit mạnh hoặc cùng chất oxy hoá', 'EU 1223/2009 Phụ lục II/1339, III/377–378 (Quy định (EU) 2024/996); SCCS/1642/22'),
  ('hydroquinone_direct', 'fail', 'Hydroquinon trong sản phẩm da', 'EU 1223/2009 Phụ lục II/1339, III/14'),
  ('formaldehyde', 'warn', 'Chất giải phóng formaldehyd', 'Quy định (EU) 2022/1181; EU 1223/2009 Điều 15'),
  ('formaldehyde_free', 'fail', 'Formaldehyd tự do', 'EU 1223/2009 Điều 15; Quy định (EU) 2019/831')
on conflict (id) do update set level = excluded.level, title_vi = excluded.title_vi, basis = excluded.basis;

insert into public.hazard_sum_rules (id, title_vi, unit_vi, fail_leave_on, fail_rinse_off, single_counts, soft_only, limit_text_vi, basis) values
  ('fluoride', 'Tổng flo (sản phẩm răng miệng)', 'F', 0.15, 0.15, true, false, 'tối đa 0,15% tính theo F cho mọi hợp chất flo cộng lại; từ 0,1% phải ghi cảnh báo dùng cho trẻ em', 'EU 1223/2009 Phụ lục III (mục 26–43, 56)'),
  ('parabens', 'Tổng paraben', 'axit 4-hydroxybenzoic', 0.8, 0.8, false, false, 'tổng paraben tối đa 0,8% tính theo axit; riêng propyl và butylparaben cộng lại tối đa 0,14%; không dùng propyl, butylparaben trong sản phẩm lưu lại vùng quấn tã cho trẻ dưới 3 tuổi', 'EU 1223/2009 Phụ lục V/12 và V/12a'),
  ('propyl_butyl_paraben', 'Propylparaben và butylparaben cộng lại', 'axit 4-hydroxybenzoic', 0.14, 0.14, false, false, 'tối đa 0,14% tính theo axit cho tổng propyl và butylparaben', 'EU 1223/2009 Phụ lục V/12a'),
  ('benzoic', 'Axit benzoic và muối benzoat', 'axit benzoic', 0.5, 2.5, false, false, 'sản phẩm rửa trôi tối đa 2,5%, sản phẩm răng miệng 1,7%, sản phẩm lưu trên da 0,5%, tính theo axit benzoic', 'EU 1223/2009 Phụ lục V/1 và V/1a'),
  ('sorbic', 'Axit sorbic và muối sorbat', 'axit sorbic', 0.6, 0.6, false, false, 'tối đa 0,6% tính theo axit sorbic', 'EU 1223/2009 Phụ lục V/4'),
  ('retinoids', 'Retinol và ester retinyl (tính theo retinol tương đương)', 'retinol tương đương', 0.3, 0.3, true, false, 'tối đa 0,3% retinol tương đương; sữa dưỡng thể tối đa 0,05%; ghi nhãn cảnh báo đã có vitamin A từ nguồn khác', 'EU 1223/2009 Phụ lục III/376 (Quy định (EU) 2024/996)'),
  ('strontium', 'Tổng stronti', 'Sr', 3.5, 3.5, true, false, 'sản phẩm răng miệng tối đa 3,5% tính theo stronti cho mọi muối cộng lại; dầu gội và sản phẩm mặt tối đa 2,1%', 'EU 1223/2009 Phụ lục III/57, 58, 63, 64'),
  ('opp', 'o-Phenylphenol và muối', 'phenol', 0.15, 0.2, false, false, 'rửa trôi tối đa 0,2%, lưu trên da tối đa 0,15%, tính theo phenol cho tổng các dạng', 'EU 1223/2009 Phụ lục V/7'),
  ('trimonium', 'Cetrimonium chloride và steartrimonium chloride cộng lại', 'chất', 1, 2.5, true, false, 'dầu xả rửa trôi tối đa 2,5%, sản phẩm tóc lưu lại 1%, sản phẩm mặt lưu lại 0,5% cho tổng hai chất', 'EU 1223/2009 Phụ lục III/286'),
  ('thioglycolate', 'Axit thioglycolic, muối và este', 'axit thioglycolic', 11, 11, false, false, 'uốn, duỗi tóc tối đa 8% (dùng chung) hoặc 11% (chuyên nghiệp); kem tẩy lông 5%; sản phẩm tóc rửa trôi khác 2%, tính theo axit thioglycolic', 'EU 1223/2009 Phụ lục III/2a, 2b'),
  ('sulfites', 'Sulfit và bisulfit vô cơ', 'SO2 tự do', null, null, false, true, 'khi dùng làm chất bảo quản tối đa 0,2% tính theo SO2 tự do; dùng cho mục đích khác theo Phụ lục III/99 (thuốc nhuộm oxy hoá 0,67%, duỗi tóc 6,7%, tự rám 0,4–0,45%)', 'EU 1223/2009 Phụ lục V/9 và III/99')
on conflict (id) do nothing;

insert into public.hazard_sum_members (rule_id, inci_key, inci_name, factor) values
  ('fluoride', 'sodiumfluoride', 'SODIUM FLUORIDE', 0.452),
  ('fluoride', 'sodiummonofluorophosphate', 'SODIUM MONOFLUOROPHOSPHATE', 0.132),
  ('fluoride', 'stannousfluoride', 'STANNOUS FLUORIDE', 0.242),
  ('fluoride', 'potassiumfluoride', 'POTASSIUM FLUORIDE', 0.327),
  ('fluoride', 'calciumfluoride', 'CALCIUM FLUORIDE', 0.487),
  ('fluoride', 'ammoniumfluoride', 'AMMONIUM FLUORIDE', 0.513),
  ('fluoride', 'aluminumfluoride', 'ALUMINUM FLUORIDE', 0.679),
  ('fluoride', 'magnesiumfluoride', 'MAGNESIUM FLUORIDE', 0.61),
  ('fluoride', 'sodiumfluorosilicate', 'SODIUM FLUOROSILICATE', 0.606),
  ('fluoride', 'potassiumfluorosilicate', 'POTASSIUM FLUOROSILICATE', 0.517),
  ('fluoride', 'ammoniumfluorosilicate', 'AMMONIUM FLUOROSILICATE', 0.64),
  ('fluoride', 'potassiummonofluorophosphate', 'POTASSIUM MONOFLUOROPHOSPHATE', 0.108),
  ('fluoride', 'calciummonofluorophosphate', 'CALCIUM MONOFLUOROPHOSPHATE', 0.132),
  ('fluoride', 'ammoniummonofluorophosphate', 'AMMONIUM MONOFLUOROPHOSPHATE', 0.144),
  ('parabens', 'methylparaben', 'METHYLPARABEN', 0.908),
  ('parabens', 'ethylparaben', 'ETHYLPARABEN', 0.831),
  ('parabens', 'propylparaben', 'PROPYLPARABEN', 0.767),
  ('parabens', 'butylparaben', 'BUTYLPARABEN', 0.711),
  ('parabens', 'sodiummethylparaben', 'SODIUM METHYLPARABEN', 0.816),
  ('parabens', 'sodiumethylparaben', 'SODIUM ETHYLPARABEN', 0.751),
  ('parabens', 'sodiumpropylparaben', 'SODIUM PROPYLPARABEN', 0.694),
  ('parabens', 'sodiumbutylparaben', 'SODIUM BUTYLPARABEN', 0.651),
  ('parabens', 'potassiummethylparaben', 'POTASSIUM METHYLPARABEN', 0.751),
  ('parabens', 'potassiumethylparaben', 'POTASSIUM ETHYLPARABEN', 0.69),
  ('parabens', 'potassiumpropylparaben', 'POTASSIUM PROPYLPARABEN', 0.646),
  ('parabens', 'potassiumbutylparaben', 'POTASSIUM BUTYLPARABEN', 0.605),
  ('propyl_butyl_paraben', 'propylparaben', 'PROPYLPARABEN', 0.767),
  ('propyl_butyl_paraben', 'butylparaben', 'BUTYLPARABEN', 0.711),
  ('propyl_butyl_paraben', 'sodiumpropylparaben', 'SODIUM PROPYLPARABEN', 0.694),
  ('propyl_butyl_paraben', 'sodiumbutylparaben', 'SODIUM BUTYLPARABEN', 0.651),
  ('propyl_butyl_paraben', 'potassiumpropylparaben', 'POTASSIUM PROPYLPARABEN', 0.646),
  ('propyl_butyl_paraben', 'potassiumbutylparaben', 'POTASSIUM BUTYLPARABEN', 0.605),
  ('benzoic', 'benzoicacid', 'BENZOIC ACID', 1),
  ('benzoic', 'sodiumbenzoate', 'SODIUM BENZOATE', 0.847),
  ('benzoic', 'potassiumbenzoate', 'POTASSIUM BENZOATE', 0.762),
  ('benzoic', 'calciumbenzoate', 'CALCIUM BENZOATE', 0.865),
  ('sorbic', 'sorbicacid', 'SORBIC ACID', 1),
  ('sorbic', 'potassiumsorbate', 'POTASSIUM SORBATE', 0.747),
  ('sorbic', 'sodiumsorbate', 'SODIUM SORBATE', 0.836),
  ('sorbic', 'calciumsorbate', 'CALCIUM SORBATE', 0.854),
  ('sorbic', 'teasorbate', 'TEA-SORBATE', 0.43),
  ('retinoids', 'retinol', 'RETINOL', 1),
  ('retinoids', 'retinylacetate', 'RETINYL ACETATE', 0.872),
  ('retinoids', 'retinylpalmitate', 'RETINYL PALMITATE', 0.546),
  ('strontium', 'strontiumchloridehexahydrate', 'STRONTIUM CHLORIDE HEXAHYDRATE', 0.329),
  ('strontium', 'strontiumchloride', 'STRONTIUM CHLORIDE', 0.553),
  ('strontium', 'strontiumacetate', 'STRONTIUM ACETATE', 0.406),
  ('strontium', 'strontiumhydroxide', 'STRONTIUM HYDROXIDE', 0.72),
  ('strontium', 'strontiumperoxide', 'STRONTIUM PEROXIDE', 0.733),
  ('strontium', 'strontiumthioglycolate', 'STRONTIUM THIOGLYCOLATE', 0.48),
  ('opp', 'ophenylphenol', 'O-PHENYLPHENOL', 1),
  ('opp', 'sodiumophenylphenate', 'SODIUM O-PHENYLPHENATE', 0.885),
  ('opp', 'potassiumophenylphenate', 'POTASSIUM O-PHENYLPHENATE', 0.817),
  ('opp', 'meaophenylphenate', 'MEA O-PHENYLPHENATE', 0.736),
  ('trimonium', 'cetrimoniumchloride', 'CETRIMONIUM CHLORIDE', 1),
  ('trimonium', 'steartrimoniumchloride', 'STEARTRIMONIUM CHLORIDE', 1),
  ('thioglycolate', 'thioglycolicacid', 'THIOGLYCOLIC ACID', 1),
  ('thioglycolate', 'ammoniumthioglycolate', 'AMMONIUM THIOGLYCOLATE', 0.844),
  ('thioglycolate', 'sodiumthioglycolate', 'SODIUM THIOGLYCOLATE', 0.807),
  ('thioglycolate', 'potassiumthioglycolate', 'POTASSIUM THIOGLYCOLATE', 0.708),
  ('thioglycolate', 'calciumthioglycolate', 'CALCIUM THIOGLYCOLATE', 0.708),
  ('thioglycolate', 'magnesiumthioglycolate', 'MAGNESIUM THIOGLYCOLATE', 0.78),
  ('thioglycolate', 'strontiumthioglycolate', 'STRONTIUM THIOGLYCOLATE', 0.52),
  ('thioglycolate', 'ethanolaminethioglycolate', 'ETHANOLAMINE THIOGLYCOLATE', 0.6),
  ('thioglycolate', 'glycerylthioglycolate', 'GLYCERYL THIOGLYCOLATE', 0.554),
  ('thioglycolate', 'ethylthioglycolate', 'ETHYL THIOGLYCOLATE', 0.766),
  ('thioglycolate', 'methylthioglycolate', 'METHYL THIOGLYCOLATE', 0.867),
  ('thioglycolate', 'butylthioglycolate', 'BUTYL THIOGLYCOLATE', 0.621),
  ('thioglycolate', 'isopropylthioglycolate', 'ISOPROPYL THIOGLYCOLATE', 0.686),
  ('thioglycolate', 'isooctylthioglycolate', 'ISOOCTYL THIOGLYCOLATE', 0.45),
  ('sulfites', 'sodiumsulfite', 'SODIUM SULFITE', 0.508),
  ('sulfites', 'sodiumbisulfite', 'SODIUM BISULFITE', 0.616),
  ('sulfites', 'sodiummetabisulfite', 'SODIUM METABISULFITE', 0.674),
  ('sulfites', 'potassiummetabisulfite', 'POTASSIUM METABISULFITE', 0.576),
  ('sulfites', 'potassiumsulfite', 'POTASSIUM SULFITE', 0.405),
  ('sulfites', 'potassiumbisulfite', 'POTASSIUM BISULFITE', 0.533),
  ('sulfites', 'ammoniumsulfite', 'AMMONIUM SULFITE', 0.552),
  ('sulfites', 'ammoniumbisulfite', 'AMMONIUM BISULFITE', 0.646)
on conflict do nothing;

notify pgrst, 'reload schema';
