-- Ước tính mức bít tắc cho chất chưa ai đo, dựa trên các chất cùng nhóm hoá học đã đo (20270131000000_comedogenic_data).
--   * comedogenic_class(): xếp nguyên liệu vào một nhóm theo tên INCI, pha và chức năng. Không xếp được thì null, không đoán bừa.
--   * comedogenic_classes: mỗi nhóm giữ trung vị (làm tròn lên) và khoảng thấp nhất, cao nhất của các chất đã đo. Cần ít nhất 3 phép đo, hoặc 2 phép đo lệch nhau không quá 1 bậc.
--     Bộ kiểm thử tính lại các số này từ dữ liệu đo, nên sửa số đo mà quên sửa bảng thì CI báo ngay.
--   * ingredients có thêm comedogenic_basis và comedogenic_note để nơi hiển thị phân biệt "đo được", "bảng tham khảo" và "ước tính".
-- Để null có chủ đích: tinh dầu và hương liệu, benzoat, ceramide, amin bậc bốn, thuốc nhuộm tóc, nguyên liệu sơn móng… vì không có chất cùng nhóm đã đo.
-- Ước tính được dùng khi xếp hạng nguyên liệu (trừ nửa điểm so với số đo), nhưng không dùng để chấm công thức: điểm công thức chỉ dựa trên số có nguồn.

create function public.comedogenic_class(p_inci text, p_functions text[], p_phase text)
returns text language sql immutable set search_path = '' as $$
  select case
    when i ~ '\(and\)' then null   -- hỗn hợp
    -- Hương liệu, tinh dầu, nhựa thơm; đơn phân và dung môi sơn móng
    when p_functions[1] = 'fragrance' and (p_phase is distinct from 'water') then null
    when i ~ '(methacryl|acrylate$|isocyanate|nitrocellulose|formaldehyde|styrene$|toluene|phthal|mercur)' then null
    when i ~ '(cinnamate|cinoxate|salicylate|homosalate|benzophenone-[0-9]|dibenzoylmethane|octocrylene|etocrylene|(benzyl|phenyl)idene ?(di)?camphor|camphor sul|(dimethyl|peg-25) paba|triazone|triazine|benzotriazolyl tetramethyl|benzimidazole.*sulf)' and i !~ '^(sodium|potassium|magnesium|calcium|zinc|methyl) (salicylate|cinnamate)$|^(benzyl|tridecyl|phenethyl|amyl|isoamyl|hexyl|cyclohexyl|cinnamyl|linalyl) (salicylate|cinnamate)$|^methyl|hydrocinnamate|^betaine|thiosalicylate' then 'loc_nang'
    when i ~ '^(alcohol( denat\.?)?|(isopropyl|n-butyl|sd|propyl) alcohol|acetone|(ethyl|butyl|propyl) acetate|(iso)?butane|propane|(iso)?pentane|dimethyl ether|methyl ethyl ketone)$' then 'bay_hoi'
    when i ~ '(tocopher|tocotrien|retinyl|^ascorbyl (palmitate|stearate|dipalmitate|tetraisopalmitate|linoleate)|tetrahexyldecyl ascorbate)' and i !~ '(phosphate|glucoside|peg)' then 'vitamin_dau'
    when i ~ '(methicone|siloxane|siloxy|silsesquioxane|polysilicone|simethicone|siloxysilicate)' and i !~ '(quaternium|phosphate|carboxylate|betaine)' then 'silicone'
    -- Chất ethoxyl hoá, chia theo số đơn vị ethylen oxit
    when i ~ '^polysorbate' then 'eo_cao'
    when i ~ '^peg-[0-9]+m?$' then 'tan_nuoc'
    when eo is not null and i !~ '(ppg|amine|amide|amido|monium|polymer|sulfate|sulfosuccinate|sulfonate|carboxyl|phosphate|citrate|ipdi|caprolactone|silane)' then
      case when eo <= 5 then 'eo_thap' when eo < 20 then 'eo_vua' else 'eo_cao' end
    when i ~ '^(peg|ppg)|[a-z]eth-[0-9]' and p_functions[1] <> 'surfactant' then null
    -- Este của polyol
    when i ~ '^(poly)?glyceryl|^sorbitan|^sucrose|^(propylene )?glycol |^methyl glucose|^cetearyl olivate|glycerides?( citrate)?$|^(cetearyl|myristyl|arachidyl|c1[24]-.*) (alkyl )?glucoside$'
         and i ~ '(stear|palm|laur|myrist|behen|arachid|capr|coco|cocoate|olea|oleate|linole|ricinole|olivate|glyceride|triglyceride|glucoside|montan)'
         and i !~ '(undecylenate|rosinate|benzoate|beeswax|dicapr|ether|acetate|dimer|polymer)' then
      case when i ~ '(triisostear|trioleate|triglyceride)' then 'polyol_nhieu'
           when i ~ '(oleate|linole|ricinole|isostear|olivate)' then 'polyol_long'
           else 'polyol_no' end
    when i ~ '(triglyceride|dicaprylate|dicaprate|diheptanoate|diethylhexanoate|tetraethylhexanoate|tetraisostearate|tetrabehenate|trimethylolpropane tri(iso)?stearate)'
         or i ~ '^(tri(ethylhexanoin|isostearin|caprylin|heptanoin|isononanoin|olein|palmitin|laurin|myristin|stearin|behenin|acetin|hydroxystearin))$' then 'polyol_nhieu'
    -- Este sáp và este phân tử lớn; este axit béo gốc C12–18; este mạch ngắn phân nhánh; dieste
    when i ~ '(isononanoate|ethylhexanoate|neopentanoate|propionate|heptanoate)$' and i ~ '^(stearyl|cetyl|cetearyl|isostearyl|isodecyl|isononyl|isotridecyl|tridecyl|octyldodecyl|isocetyl|ethylhexyl|arachidyl|hexyldecyl|lauryl|decyl|myristyl|behenyl|c1[0-9]-[^ ]*( alkyl)?) ' then 'este_ngan'
    when i ~ '(adipate|succinate|sebacate)$' and i ~ '^di' and i !~ '(sodium|potassium|copolymer|crosspolymer|sulfo)' then 'dieste'
    when i ~ '^(cetyl|cetearyl|stearyl|behenyl|arachidyl|octyldodecyl|oleyl|c1[4-9]-|c[2-4][0-9]-[^ ]*|c18-)[^ ]* ?(alkyl )?.*(palmitate|stearate|behenate|erucate|oleate|ricinoleate|dilinoleate|esters|beeswax|myristate)$'
         and i !~ '(sorbate|ascorb|dimethyl)' then 'este_sap'
    when i ~ '^(ethyl|methyl|butyl|isobutyl|propyl|isopropyl|hexyl|isoamyl|ethylhexyl|decyl|isodecyl|lauryl|isocetyl|isotridecyl|tridecyl|isostearyl|hexyldecyl|c1[0-3]-[^ ]*|cetyl|myristyl|butyloctyl)( alkyl)? (myristate|palmitate|stearate|isostearate|oleate|linoleate|linolenate|olivate|cocoate|laurate|hydroxystearate|stearoyl stearate|ricinoleate)$'
         or i ~ '^(lauryl|myristyl|cetyl|isostearyl|c1[0-9]-[^ ]* alkyl) lactate$' then 'este_long'
    -- Axit béo, cồn béo, muối kim loại của axit béo
    when i ~ '^(caprylic|capric|lauric|myristic|palmitic|stearic|arachidic|behenic|oleic|linoleic|linolenic|palmitoleic|ricinoleic|isostearic|hydroxystearic|isomerized linoleic|undecylenic) acid$' then 'axit_beo'
    when i ~ '^(lauryl|myristyl|cetyl|stearyl|cetearyl|oleyl|behenyl|arachidyl|isostearyl|isocetyl|decyl|c[0-9]+-[0-9]+) alcohols?$' or i ~ '^(octyldodecanol|hexyldecanol|decyltetradecanol|butyloctanol)$' then 'con_beo'
    when i ~ '^(zinc|magnesium|calcium|aluminum|lithium) (stearate|laurate|myristate|palmitate)$' or i ~ '^(sodium|potassium) (stearate|laurate|myristate|palmitate|oleate|cocoate|palmate|palm kernelate|olivate|tallowate|castorate|behenate|cocoa butterate|shea butterate|soyate|sunflowerate)$' then 'muoi_beo'
    -- Dầu, bơ, mỡ, sáp, hydrocacbon
    when (i ~ '(microcrist|microcryst|isoparaffin|alkanes?$|olefin|paraffin|petrolatum|squalane|polybutene|polyisobutene|polydecene)' or i ~ '^(isododecane|isohexadecane|isoeicosane|dodecane|undecane|tridecane|dodecane)$') and i !~ '(copolymer|sulfonate|cellulose|succin)' then 'hydrocacbon'
    when i ~ '( cera| wax|beeswax)$|^(cera |ceresin|ozokerite|lanolin cera)' then 'sap'
    when i ~ '(cholesterol|sitosterol|stigmasterol|sterols)' then null
    when (p_phase = 'oil' or i ~ '(seed|biennis) oil$') and p_functions[1] <> 'fragrance' and (p_phase = 'oil' or not 'fragrance' = any(p_functions))
         and i ~ '( oil| butter)$|^(butter|lard|tallow|adeps bovis)$' and i !~ '(essential|extract|unsaponif|sulfated)' then 'dau_bo'
    when i ~ 'lan(olin|olate|osterol)' then 'lanolin'
    -- Màu
    when i ~ '^ci 7[78]' then 'khoang_bot'
    when i ~ '^ci (75|408)' then null
    when i ~ '^(ci [1-7][0-9]|(acid|pigment|solvent) (red|blue|yellow|orange|green|violet|black))' then 'mau_tong_hop'
    -- Bột và khoáng không tan
    when p_phase = 'solid' and i !~ '(peroxide|ate acid|lead|mercur|arsen|resin)' and not 'surfactant' = any(p_functions[1:1]) then 'khoang_bot'
    -- Chất làm sạch tan trong nước (không gồm xà phòng triethanolamin)
    when p_functions[1] = 'surfactant' and i ~ '[- /]sulfate$' or p_functions[1] = 'surfactant' and i !~ '(^|/|-)(tea|tipa|mipa|mea|dea)-|amide |amide$|lanolate' then 'lam_sach'
    -- Tan trong nước
    when i ~ '^polyquaternium' or i ~ '^(di)?ammonium [a-z ]*(ate|chloride)$' and p_functions[1] <> 'surfactant'
      or i ~ '^(caprylyl|pentylene|decylene|dipropylene|butylene|hexylene|propylene) glycol$|^(1,2-)?(hexanediol|pentanediol|propanediol)$|^(ethylhexyl|hexyl|caprylyl )glycer(in|yl ether)$'
      or i ~ '^(niacinamide|nicotinamide mononucleotide|thiamine hcl|pyridoxine hcl|glutamine|(acetyl )?glucosamine( hcl)?|acetyl (glutamine|cysteine)|madecassoside|troxerutin|epigallocatechin gallate|chlorogenic acid|dihydroxyacetone|erythrulose|sodium dna|royal jelly|colostrum|lactoferrin|lysozyme|lipase|lactoperoxidase|(lact|acet)amide mea|tromethamine|ammonium hydroxide)$'
      or p_functions[1] like 'preservative%' and i ~ '( urea|hydantoin|isothiazolinone|chlorphenesin|hydroxymethylglycinate|biguanide)$' then 'tan_nuoc'
    when p_phase = 'water' and i !~ '(oil|butter|cera|quat|monium|konium|amine|cream$|(^|/|-)(tea|tipa|mipa|mea|dea)-|amide |amide$|/c1[0-9])' and p_functions[1] not in ('emulsifier', 'co_emulsifier', 'emollient', 'colorant') then 'tan_nuoc'
    when p_phase = 'cool_down' and i !~ ' (oil|butter|cera|resin extract|cetyl ester|palmitate)$' and (
         p_functions[1] in ('humectant', 'ph_adjuster')
      or i ~ '(peptide|ferment|protein|collagen|elastin|keratin|hydrolyzed|hyaluron|amino acids|saccharide|glucoside|gluconate|lysate|filtrate|ascorb|glutathione|caffeine|panthen)') and i !~ '(palmitoyl|myristoyl|ascorbyl (tetra|palm)|tetrahexyl)' then 'tan_nuoc'
    when p_phase = 'cool_down' and p_functions[1] = 'preservative' and i ~ '(paraben|phenoxy|benzoate|sorbate)' then 'tan_nuoc'
    when p_phase = 'cool_down' and i ~ '(extract|juice|leaf water|sap|flower water)$' and i !~ '(resin|gum|balsam|oil|co2)' then 'tan_nuoc'
  end
  from (select lower(btrim(p_inci)) as i,
               coalesce(substring(lower(p_inci) from 'peg-([0-9]+)'), substring(lower(p_inci) from '[a-z]eth-([0-9]+)'), substring(lower(p_inci) from 'pareth-([0-9]+)'))::integer as eo) x
$$;
comment on function public.comedogenic_class(text, text[], text) is 'Nhóm hoá học để ước tính mức bít tắc; null = không có nhóm nào đủ gần';

create table public.comedogenic_classes (
  code     text primary key,
  name_vi  text not null,
  grade    smallint not null check (grade between low and high),
  low      smallint not null check (low >= 0),
  high     smallint not null check (high <= 5),
  measured smallint not null,
  check (measured >= 3 or (measured = 2 and high - low <= 1))
);
comment on table public.comedogenic_classes is 'Mức bít tắc theo nhóm hoá học: trung vị và khoảng của các chất đã đo trong ingredient_skin_traits';
alter table public.comedogenic_classes enable row level security;
create policy comedogenic_classes_read on public.comedogenic_classes for select using (true);
revoke all on public.comedogenic_classes from anon, authenticated;
grant select on public.comedogenic_classes to anon, authenticated;

insert into public.comedogenic_classes (code, name_vi, grade, low, high, measured) values
  ('axit_beo', 'axit béo', 2, 0, 4, 8),
  ('bay_hoi', 'dung môi bay hơi', 0, 0, 0, 3),
  ('con_beo', 'cồn béo', 2, 2, 4, 5),
  ('dau_bo', 'dầu, bơ và mỡ tự nhiên', 2, 0, 4, 23),
  ('eo_cao', 'chất ethoxyl hoá từ 20 EO', 0, 0, 3, 13),
  ('eo_thap', 'chất ethoxyl hoá tới 5 EO', 3, 2, 5, 3),
  ('eo_vua', 'chất ethoxyl hoá 6–19 EO', 3, 0, 4, 4),
  ('este_long', 'este lỏng của axit béo', 4, 1, 5, 10),
  ('este_ngan', 'este của axit mạch ngắn hoặc phân nhánh', 3, 0, 4, 3),
  ('este_sap', 'este sáp mạch dài', 0, 0, 1, 4),
  ('hydrocacbon', 'hydrocacbon no và polyolefin', 1, 0, 1, 4),
  ('khoang_bot', 'bột và khoáng không tan', 0, 0, 1, 11),
  ('lam_sach', 'chất làm sạch tan trong nước', 0, 0, 0, 2),
  ('lanolin', 'dẫn xuất lanolin', 2, 1, 4, 4),
  ('loc_nang', 'bộ lọc nắng hữu cơ', 0, 0, 0, 4),
  ('mau_tong_hop', 'màu tổng hợp', 2, 1, 3, 10),
  ('muoi_beo', 'xà phòng và muối kim loại của axit béo', 1, 0, 1, 2),
  ('polyol_long', 'este oleat, isostearat của polyol', 3, 1, 4, 4),
  ('polyol_nhieu', 'triglyceride và este nhiều nhánh của polyol', 1, 0, 2, 5),
  ('polyol_no', 'este no của glycerin, sorbitan, đường', 0, 0, 3, 9),
  ('sap', 'sáp', 1, 0, 2, 5),
  ('silicone', 'silicone', 1, 0, 1, 3),
  ('tan_nuoc', 'chất và chiết xuất tan trong nước', 0, 0, 2, 23),
  ('vitamin_dau', 'vitamin tan trong dầu và este', 2, 0, 2, 4);

-- Số dùng để hiển thị và xếp hạng: ưu tiên số có nguồn, sau đó mới tới ước tính theo nhóm
create function public.comedogenic_value(
  p_id text, p_inci text, p_functions text[], p_phase text, out rating smallint, out basis text, out note text)
language sql stable set search_path = '' as $$
  select coalesce(t.comedogenic, c.grade),
         case when t.comedogenic is null then case when c.code is not null then 'estimate' end
              when t.comedogenic_note like 'Theo bảng tham khảo%' then 'reference' else 'measured' end,
         coalesce(t.comedogenic_note, 'Theo nhóm ' || c.name_vi || ': ' || c.measured || ' chất đã đo, '
           || case when c.low = c.high then 'đều ở mức ' || c.low else 'từ ' || c.low || ' đến ' || c.high end || '/5')
    from (values (1)) one
    left join public.ingredient_skin_traits t on t.ingredient_id = p_id
    left join public.comedogenic_classes c on c.code = public.comedogenic_class(p_inci, p_functions, p_phase) and t.comedogenic is null
$$;

alter table public.ingredients
  add column comedogenic_basis text check (comedogenic_basis in ('measured', 'reference', 'estimate')),
  add column comedogenic_note text,
  add constraint ingredients_comedogenic_basis_known check ((comedogenic_rating is null) = (comedogenic_basis is null)) not valid;
comment on column public.ingredients.comedogenic_rating is 'Mức gây bít tắc lỗ chân lông 0–5: số có nguồn trong ingredient_skin_traits, nếu không có thì ước tính theo comedogenic_classes. Tự tính, đừng sửa ở đây. null = chưa có số liệu';
comment on column public.ingredients.comedogenic_basis is 'measured = đo và công bố, reference = bảng tham khảo phổ biến, estimate = ước tính theo nhóm hoá học';

create or replace function public.ingredients_set_skin()
returns trigger language plpgsql set search_path = '' as $$
begin
  select v.irritation_risk, v.skin_benefits, v.skin_type_scores into new.irritation_risk, new.skin_benefits, new.skin_type_scores
    from public.ingredient_skin_values(new.id, new.functions, new.allergens, new.typical_use_min, new.typical_use_max) v;
  select c.rating, c.basis, c.note into new.comedogenic_rating, new.comedogenic_basis, new.comedogenic_note
    from public.comedogenic_value(new.id, new.inci_name, new.functions, new.phase_hint) c;
  return new;
end $$;

create or replace function public.refresh_ingredient_skin(p_ids text[] default null)
returns integer language plpgsql set search_path = '' as $$
declare
  n integer;
begin
  update public.ingredients i
     set comedogenic_rating = c.rating, comedogenic_basis = c.basis, comedogenic_note = c.note,
         irritation_risk = v.irritation_risk, skin_benefits = v.skin_benefits, skin_type_scores = v.skin_type_scores
    from public.ingredients s
   cross join lateral public.ingredient_skin_values(s.id, s.functions, s.allergens, s.typical_use_min, s.typical_use_max) v
   cross join lateral public.comedogenic_value(s.id, s.inci_name, s.functions, s.phase_hint) c
   where s.id = i.id and (p_ids is null or i.id = any(p_ids))
     and (i.comedogenic_rating, i.comedogenic_basis, i.comedogenic_note, i.irritation_risk, i.skin_benefits, i.skin_type_scores)
         is distinct from (c.rating, c.basis, c.note, v.irritation_risk, v.skin_benefits, v.skin_type_scores);
  get diagnostics n = row_count;
  return n;
end $$;

drop trigger ingredients_set_skin on public.ingredients;
create trigger ingredients_set_skin before insert or update of inci_name, phase_hint, functions, allergens, typical_use_min, typical_use_max
  on public.ingredients for each row execute function public.ingredients_set_skin();

select public.refresh_ingredient_skin();
alter table public.ingredients validate constraint ingredients_comedogenic_basis_known;
