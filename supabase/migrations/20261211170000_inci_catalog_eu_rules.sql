-- OpenCosmetic – bổ sung dữ liệu EU cho danh mục INCI.
--
--  * inci_eu_annex_entries: quy định EU 1223/2009 cho từng tên INCI trong danh mục, tách từ bản xuất CosIng
--    các Phụ lục II (cấm), III (hạn chế), IV (chất màu), V (bảo quản), VI (lọc UV), cập nhật ngày 13/10/2026.
--    Mỗi dòng là một mục phụ lục, hoặc một nhánh (a), (b)… theo dạng sản phẩm.
--      max_pct : mức tối đa (%) khi văn bản chỉ có một con số cho nhánh đó; null khi không có hoặc phức tạp.
--      scope   : all (mọi sản phẩm) | leave_on | rinse_off | other (các sản phẩm khác ngoài nhánh đã nêu)
--                | specific (dạng sản phẩm riêng, xem product_types) | prohibited (Phụ lục II).
--      basis   : as_is | as_acid (tính theo axit) | other (tính theo chất khác, xem max_text).
--    Văn bản dạng sản phẩm, điều kiện và cảnh báo giữ nguyên tiếng Anh như văn bản gốc.
--  * inci_catalog_eu_links: tên INCI nào thuộc mục phụ lục nào (theo cột «Identified INGREDIENTS» và tên trong Glossary).
--  * Thêm vào inci_catalog các tên INCI có trong Phụ lục II–VI nhưng ngoài top 1000 (origin = 'eu_regulated'),
--    xếp hạng tiếp theo số sản phẩm trên Open Beauty Facts.
--  * Mở rộng is_fragrance_allergen theo danh sách chất gây dị ứng phải ghi nhãn (Phụ lục III, Quy định (EU) 2023/1545).
--  * Ai cũng đọc được; quản trị viên sửa.

alter table public.inci_catalog add column if not exists origin text not null default 'popular';
do $$ begin
  alter table public.inci_catalog add constraint inci_catalog_origin_check check (origin in ('popular', 'eu_regulated'));
exception when duplicate_object then null;
end $$;

create table if not exists public.inci_eu_annex_entries (
  annex              text not null check (annex in ('II', 'III', 'IV', 'V', 'VI')),
  ref                text not null,
  part               text not null default '',
  substance          text,
  product_types      text,
  max_text           text,
  max_pct            numeric check (max_pct is null or (max_pct > 0 and max_pct <= 100)),
  scope              text not null check (scope in ('all', 'leave_on', 'rinse_off', 'other', 'specific', 'prohibited')),
  basis              text check (basis in ('as_is', 'as_acid', 'other')),
  other_text         text,
  warnings           text,
  labelling_allergen boolean not null default false,
  regulation         text,
  updated_on         text,
  primary key (annex, ref, part)
);

create table if not exists public.inci_catalog_eu_links (
  inci_key text not null references public.inci_catalog (inci_key) on delete cascade,
  annex    text not null,
  ref      text not null,
  primary key (inci_key, annex, ref)
);

alter table public.inci_eu_annex_entries enable row level security;
alter table public.inci_catalog_eu_links enable row level security;
drop policy if exists inci_eu_annex_entries_read on public.inci_eu_annex_entries;
create policy inci_eu_annex_entries_read on public.inci_eu_annex_entries for select using (true);
drop policy if exists inci_eu_annex_entries_admin on public.inci_eu_annex_entries;
create policy inci_eu_annex_entries_admin on public.inci_eu_annex_entries for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists inci_catalog_eu_links_read on public.inci_catalog_eu_links;
create policy inci_catalog_eu_links_read on public.inci_catalog_eu_links for select using (true);
drop policy if exists inci_catalog_eu_links_admin on public.inci_catalog_eu_links;
create policy inci_catalog_eu_links_admin on public.inci_catalog_eu_links for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant select on public.inci_eu_annex_entries, public.inci_catalog_eu_links to anon, authenticated;
grant insert, update, delete on public.inci_eu_annex_entries, public.inci_catalog_eu_links to authenticated;

insert into public.inci_catalog (inci_key, inci_name, cas, einecs, cosing_ref, functions, eu_annex_refs, is_fragrance_allergen, products_count, popularity_rank, origin) values
  ('124trihydroxybenzene', '1,2,4-TRIHYDROXYBENZENE', '533-73-3', '208-575-1', '31465', '{hair-dyeing}', null, false, 0, 1001, 'eu_regulated'),
  ('13bis24diaminophenoxypropanehcl', '1,3-BIS-(2,4-DIAMINOPHENOXY) PROPANE HCL', '74918-21-1', '278-022-7', '92607', '{}', null, false, 0, 1002, 'eu_regulated'),
  ('13bis24diaminophenoxypropane', '1,3-BIS-(2,4-DIAMINOPHENOXY)PROPANE', '81892-72-0', '279-845-4', '31467', '{hair-dyeing}', 'III/202', false, 0, 1003, 'eu_regulated'),
  ('15naphthalenediol', '1,5-NAPHTHALENEDIOL', '83-56-7', '201-487-4', '31468', '{hair-dyeing}', 'III/32', false, 0, 1004, 'eu_regulated'),
  ('1acetoxy2methylnaphthalene', '1-ACETOXY-2-METHYLNAPHTHALENE', '5697-02-9', '454-690-7', '31469', '{hair-dyeing}', 'Annex III/I/262 - Directive 2012/21/EU', false, 0, 1005, 'eu_regulated'),
  ('1hexyl45diaminopyrazolesulfate', '1-HEXYL 4,5-DIAMINO PYRAZOLE SULFATE', '1361000-03-4', null, '92298', '{hair-dyeing}', 'III/300', false, 0, 1006, 'eu_regulated'),
  ('1methyl4methylvinylcyclohexene', '1-METHYL-4-METHYLVINYL-CYCLOHEXENE', '7705-14-8 / 6876-12-6', '231-732-0 / 229-977-3', '40731', '{perfuming}', 'III/88 III/167 III/168', false, 0, 1007, 'eu_regulated'),
  ('22methylenebis4aminophenolhcl', '2,2''-METHYLENEBIS-4-AMINOPHENOL HCL', '27311-52-0', null, '54179', '{hair-dyeing}', null, false, 0, 1008, 'eu_regulated'),
  ('23diaminodihydropyrazolopyrazolonedimethosulfonate', '2,3-DIAMINODIHYDROPYRAZOLO PYRAZOLONE DIMETHOSULFONATE', '857035-95-1', '469-500-8', '83274', '{hair-dyeing}', null, false, 0, 1009, 'eu_regulated'),
  ('23epoxypropyltrimoniiumchloride', '2,3-EPOXYPROPYLTRIMONIIUM CHLORIDE', '3033-77-0', '221-221-0', '95296', '{}', 'CMR1B', false, 0, 1010, 'eu_regulated'),
  ('256triamino4pyrimidinolsulfate', '2,5,6-TRIAMINO-4-PYRIMIDINOL SULFATE', '1603-02-7', '216-500-9', '54184', '{hair-dyeing}', 'III/301', false, 0, 1011, 'eu_regulated'),
  ('26diaminopyridine', '2,6-DIAMINOPYRIDINE', '141-86-6', '205-507-2', '31479', '{hair-dyeing}', null, false, 0, 1012, 'eu_regulated'),
  ('26dihydroxy34dimethylpyridine', '2,6-DIHYDROXY-3,4-DIMETHYLPYRIDINE', '84540-47-6', '283-141-2', '41525', '{hair-dyeing}', 'III/218', false, 0, 1013, 'eu_regulated'),
  ('26dihydroxyethylaminotoluene', '2,6-DIHYDROXYETHYLAMINOTOLUENE', '149330-25-6', '443-210-1', '54186', '{hair-dyeing}', 'III/9', false, 0, 1014, 'eu_regulated'),
  ('26dimethoxy35pyridinediaminehcl', '2,6-DIMETHOXY-3,5-PYRIDINEDIAMINE HCL', '56216-28-5', '260-062-1', '31482', '{hair-dyeing}', 'III/238', false, 0, 1015, 'eu_regulated'),
  ('27naphthalenediol', '2,7-NAPHTHALENEDIOL', '582-17-2', '209-478-7', '31484', '{hair-dyeing}', 'III/4', false, 0, 1016, 'eu_regulated'),
  ('2amino3hydroxypyridine', '2-AMINO-3-HYDROXYPYRIDINE', '16867-03-1', '240-886-8', '31485', '{hair-dyeing}', 'Annex III/211 - Directive 2012/21/EU', false, 0, 1017, 'eu_regulated'),
  ('2amino4hydroxyethylaminoanisole', '2-AMINO-4-HYDROXYETHYLAMINOANISOLE', '83763-47-7', '280-733-2', '31487', '{hair-dyeing}', 'III/245', false, 0, 1018, 'eu_regulated'),
  ('2amino4hydroxyethylaminoanisolesulfate', '2-AMINO-4-HYDROXYETHYLAMINOANISOLE SULFATE', '83763-48-8', '280-734-8', '31488', '{hair-dyeing}', 'III/245', false, 0, 1019, 'eu_regulated'),
  ('2amino5ethylphenolhcl', '2-AMINO-5-ETHYLPHENOL HCL', '149861-22-3', null, '83518', '{hair-dyeing}', null, false, 0, 1020, 'eu_regulated'),
  ('2amino6chloro4nitrophenol', '2-AMINO-6-CHLORO-4-NITROPHENOL', '6358-09-4', '228-762-1', '31489', '{hair-dyeing}', 'III/252', false, 0, 1021, 'eu_regulated'),
  ('2chloro6ethylamino4nitrophenol', '2-CHLORO-6-ETHYLAMINO-4-NITROPHENOL', '131657-78-8', '411-440-1', '31494', '{hair-dyeing}', 'III/201', false, 0, 1022, 'eu_regulated'),
  ('2hexylidenecyclopentanone', '2-HEXYLIDENECYCLOPENTANONE', '17373-89-6', '241-411-7', '41310', '{perfuming}', 'III/177', false, 0, 1023, 'eu_regulated'),
  ('2hydroxyethylpicramicacid', '2-HYDROXYETHYL PICRAMIC ACID', '99610-72-7', '412-520-9', '31498', '{hair-dyeing}', 'III/222', false, 0, 1024, 'eu_regulated'),
  ('2hydroxyethylamino5nitroanisole', '2-HYDROXYETHYLAMINO-5-NITROANISOLE', '66095-81-6', '266-138-0', '31499', '{hair-dyeing}', 'III/236', false, 0, 1025, 'eu_regulated'),
  ('2methyl1naphthol', '2-METHYL-1-NAPHTHOL', '7469-77-4', '231-265-2', '31500', '{hair-dyeing}', 'Annex III/I/263 - Directive 2012/21/EU', false, 0, 1026, 'eu_regulated'),
  ('2nitro5glycerylmethylaniline', '2-NITRO-5-GLYCERYL METHYLANILINE', '80062-31-3', '279-383-3', '31504', '{hair-dyeing}', null, false, 0, 1027, 'eu_regulated'),
  ('3amino24dichlorophenol', '3-AMINO-2,4-DICHLOROPHENOL', '61693-42-3', '262-909-0', '41526', '{hair-dyeing}', 'III/19', false, 0, 1028, 'eu_regulated'),
  ('3amino26dimethylphenol', '3-AMINO-2,6-DIMETHYLPHENOL', '6994-64-5', '230-268-6', '86795', '{hair-dyeing}', 'III/303', false, 0, 1029, 'eu_regulated'),
  ('3benzylidenecamphor', '3-BENZYLIDENE CAMPHOR', '15087-24-8', '239-139-9', '31514', '{uv-absorber}', 'II/1379 - Reg (EU) No 1298/2015', false, 0, 1030, 'eu_regulated'),
  ('3carene', '3-CARENE', '13466-78-9', '236-719-3', '41311', '{perfuming}', 'III/121', false, 0, 1031, 'eu_regulated'),
  ('3methylamino4nitrophenoxyethanol', '3-METHYLAMINO-4-NITROPHENOXYETHANOL', '59820-63-2', '261-940-7', '31517', '{hair-dyeing}', 'III/198', false, 0, 1032, 'eu_regulated'),
  ('3methylnon2enenitrile', '3-METHYLNON-2-ENENITRILE', '53153-66-5', '258-398-9', '80806', '{perfuming}', 'III/172', false, 0, 1033, 'eu_regulated'),
  ('3nitrophydroxyethylaminophenol', '3-NITRO-P-HYDROXYETHYLAMINOPHENOL', '65235-31-6', '265-648-0', '31519', '{hair-dyeing}', 'III/248', false, 0, 1034, 'eu_regulated'),
  ('4amino2nitrodiphenylamine2carboxylicacid', '4-AMINO-2-NITRODIPHENYLAMINE-2''-CARBOXYLIC ACID', '117907-43-4', '411-260-3', '31523', '{hair-dyeing}', null, false, 0, 1035, 'eu_regulated'),
  ('4amino3nitrophenol', '4-AMINO-3-NITROPHENOL', '610-81-1', '210-236-8', '31524', '{hair-dyeing}', 'III/215', false, 0, 1036, 'eu_regulated'),
  ('4aminomcresol', '4-AMINO-M-CRESOL', '2835-99-6', '220-621-2', '31525', '{hair-dyeing}', 'III/244', false, 0, 1037, 'eu_regulated'),
  ('4chlororesorcinol', '4-CHLORORESORCINOL', '95-88-5', '202-462-0', '31526', '{hair-dyeing}', 'Annex III/199', false, 0, 1038, 'eu_regulated'),
  ('4formyl1methylquinoliniumptoluenesulfonate', '4-FORMYL-1-METHYLQUINOLINIUM-P-TOLUENESULFONATE', '223398-02-5', null, '54212', '{hair-dyeing}', null, false, 0, 1039, 'eu_regulated'),
  ('4hydroxybenzoicacid', '4-HYDROXYBENZOIC ACID', '99-96-7', '202-804-9', '31527', '{preservative}', 'V/12', false, 0, 1040, 'eu_regulated'),
  ('4hydroxypropylamino3nitrophenol', '4-HYDROXYPROPYLAMINO-3-NITROPHENOL', '92952-81-3', '406-305-9', '31528', '{hair-dyeing}', 'III/205', false, 0, 1041, 'eu_regulated'),
  ('4methylbenzylidenecamphor', '4-METHYLBENZYLIDENE CAMPHOR', '36861-47-9 / 38102-62-4', '253-242-6 /', '31529', '{uv-absorber,uv-filter}', 'VI/18', false, 0, 1042, 'eu_regulated'),
  ('4nitroophenylenediamine', '4-NITRO-O-PHENYLENEDIAMINE', '99-56-9', '202-766-3', '31532', '{hair-dyeing}', 'Annex III/I/265 - Directive 2012/21/EU', false, 0, 1043, 'eu_regulated'),
  ('4nitrophenylaminoethylurea', '4-NITROPHENYL AMINOETHYLUREA', '27080-42-8', '410-700-1', '31535', '{hair-dyeing}', 'III/249', false, 0, 1044, 'eu_regulated'),
  ('4tbutylbenzoicacid', '4-T-BUTYLBENZOIC ACID', '98-73-7', '202-696-3', '54219', '{antimicrobial,masking}', null, false, 0, 1045, 'eu_regulated'),
  ('4tertbutyldihydrocinnamaldehyde', '4-TERT-BUTYLDIHYDROCINNAMALDEHYDE', '18127-01-0', '242-016-2', '39132', '{perfuming}', 'III/155', false, 0, 1046, 'eu_regulated'),
  ('5amino4chloroocresolhcl', '5-AMINO-4-CHLORO-O-CRESOL HCL', '110102-85-7', null, '54222', '{hair-dyeing}', 'Annex III/I/258 - Directive 2012/21/EU', false, 0, 1047, 'eu_regulated'),
  ('5amino6chloroocresol', '5-AMINO-6-CHLORO-O-CRESOL', '84540-50-1', '283-144-9', '31537', '{antimicrobial,hair-dyeing}', null, false, 0, 1048, 'eu_regulated'),
  ('5bromo5nitro13dioxane', '5-BROMO-5-NITRO-1,3-DIOXANE', '30007-47-7', '250-001-7', '31538', '{preservative}', 'V/20', false, 0, 1049, 'eu_regulated'),
  ('6aminomcresol', '6-AMINO-M-CRESOL', '2835-98-5', '220-620-7', '31539', '{hair-dyeing}', null, false, 0, 1050, 'eu_regulated'),
  ('6hydroxyindole', '6-HYDROXYINDOLE', '2380-86-1', '417-020-4', '31541', '{hair-dyeing}', 'Annex III/I/EU - Directive 2012/21/EU', false, 0, 1051, 'eu_regulated'),
  ('6methylcoumarin', '6-METHYL COUMARIN', '92-48-8', '202-158-8', '31542', '{masking,oral-care}', 'III/46', false, 0, 1052, 'eu_regulated'),
  ('7ethylbicyclooxazolidine', '7-ETHYLBICYCLOOXAZOLIDINE', '7747-35-5', '231-810-4', '31546', '{preservative}', 'V/49', false, 0, 1053, 'eu_regulated'),
  ('abiesalbaconeextract', 'ABIES ALBA CONE EXTRACT', '90028-76-5', '289-870-2', '41319', '{perfuming}', 'III/103', false, 0, 1054, 'eu_regulated'),
  ('abiesalbaleafcera', 'ABIES ALBA LEAF CERA', '90028-76-5', '289-870-2', '54228', '{perfuming,skin-conditioning,skin-protecting}', 'III/103', false, 0, 1055, 'eu_regulated'),
  ('abiesalbaleafoil', 'ABIES ALBA LEAF OIL', '90028-76-5', '289-870-2', '54229', '{masking,perfuming,tonic}', 'III/103', false, 0, 1056, 'eu_regulated'),
  ('abiesalbaneedleextract', 'ABIES ALBA NEEDLE EXTRACT', '90028-76-5', '289-870-2', '41321', '{perfuming}', 'III/103', false, 0, 1057, 'eu_regulated'),
  ('abiesalbaneedleoil', 'ABIES ALBA NEEDLE OIL', '90028-76-5', '289-870-2', '41322', '{perfuming}', 'III/103', false, 0, 1058, 'eu_regulated'),
  ('abiesbalsameabalsamextract', 'ABIES BALSAMEA BALSAM EXTRACT', '8007-47-4', '232-362-2', '38993', '{perfuming}', 'III/107', false, 0, 1059, 'eu_regulated'),
  ('abiesbalsameaextract', 'ABIES BALSAMEA EXTRACT', '85085-34-3', '285-364-0', '74133', '{film-forming,hair-conditioning,perfuming}', 'III/107', false, 0, 1060, 'eu_regulated'),
  ('abiesbalsameaneedleextract', 'ABIES BALSAMEA NEEDLE EXTRACT', '85085-34-3', '285-364-0', '41323', '{perfuming}', 'III/107', false, 0, 1061, 'eu_regulated'),
  ('abiesbalsameaneedleoil', 'ABIES BALSAMEA NEEDLE OIL', '85085-34-3', '285-364-0', '74134', '{masking,perfuming}', 'III/107', false, 0, 1062, 'eu_regulated'),
  ('abiesbalsamearesin', 'ABIES BALSAMEA RESIN', '8007-47-4', '232-362-2', '54230', '{film-forming,masking}', 'III/107', false, 0, 1063, 'eu_regulated'),
  ('abiespectinataleafextract', 'ABIES PECTINATA LEAF EXTRACT', '92128-34-2', '295-728-0', '82186', '{deodorant,tonic}', 'III/105', false, 0, 1064, 'eu_regulated'),
  ('abiespectinataneedleextract', 'ABIES PECTINATA NEEDLE EXTRACT', '92128-34-2', '295-728-0', '41325', '{perfuming}', 'III/105', false, 0, 1065, 'eu_regulated'),
  ('abiespectinataneedleoil', 'ABIES PECTINATA NEEDLE OIL', '92128-34-2', '295-728-0', '41326', '{perfuming}', 'III/105', false, 0, 1066, 'eu_regulated'),
  ('abiespectinataoil', 'ABIES PECTINATA OIL', '92128-34-2', '295-728-0', '31549', '{masking,tonic}', 'III/105', false, 0, 1067, 'eu_regulated'),
  ('abiessibiricaneedleextract', 'ABIES SIBIRICA NEEDLE EXTRACT', '91697-89-1', '294-351-9', '41327', '{perfuming}', 'III/106', false, 0, 1068, 'eu_regulated'),
  ('abiessibiricaneedleoil', 'ABIES SIBIRICA NEEDLE OIL', '91697-89-1', '294-351-9', '41328', '{perfuming}', 'III/106', false, 0, 1069, 'eu_regulated'),
  ('abiessibiricaoil', 'ABIES SIBIRICA OIL', '91697-89-1', '294-351-9', '31550', '{masking,perfuming,tonic}', 'III/106', false, 0, 1070, 'eu_regulated'),
  ('acetaldehyde', 'ACETALDEHYDE', '75-07-0', '200-836-8', '74144', '{masking,nail-conditioning}', null, false, 0, 1071, 'eu_regulated'),
  ('acetylhexamethylindan', 'ACETYL HEXAMETHYL INDAN', '15323-35-0', '239-360-0', '31580', '{masking,perfuming}', 'III/134', false, 0, 1072, 'eu_regulated'),
  ('acetylhexamethyltetralin', 'ACETYL HEXAMETHYL TETRALIN', '1506-02-1 / 21145-77-7', '216-133-4 / 244-240-6', '31581', '{masking}', 'III/182', false, 0, 1073, 'eu_regulated'),
  ('acidblue62', 'ACID BLUE 62', '4368-56-3', '224-460-9', '31611', '{cosmetic-colorant,hair-dyeing}', 'III/195 IV/94', false, 0, 1074, 'eu_regulated'),
  ('acidblue74aluminumlake', 'ACID BLUE 74 ALUMINUM LAKE', '16521-38-3', '240-589-3', '54156', '{hair-dyeing}', 'IV/99', false, 0, 1075, 'eu_regulated'),
  ('acidblue9', 'ACID BLUE 9', '3844-45-9', '223-339-8', '31613', '{cosmetic-colorant,hair-dyeing}', 'III/190 IV/63', false, 0, 1076, 'eu_regulated'),
  ('acidblue9aluminumlake', 'ACID BLUE 9 ALUMINUM LAKE', '68921-42-6', '272-939-6', '54157', '{hair-dyeing}', 'III/190 IV/63', false, 0, 1077, 'eu_regulated'),
  ('acidblue9ammoniumsalt', 'ACID BLUE 9 AMMONIUM SALT', '2650-18-2 / 6371-85-3 / 37307-56-5', '220-168-0 / - / -', '54158', '{cosmetic-colorant,hair-dyeing}', 'III/190 IV/63', false, 0, 1078, 'eu_regulated'),
  ('acidorange7', 'ACID ORANGE 7', '633-96-5', '211-199-0', '31620', '{hair-dyeing}', 'IV/1', false, 0, 1079, 'eu_regulated'),
  ('acidred18', 'ACID RED 18', '2611-82-7', '220-036-2', '31623', '{hair-dyeing}', 'III/192 IV/35', false, 0, 1080, 'eu_regulated'),
  ('acidred18aluminumlake', 'ACID RED 18 ALUMINUM LAKE', '12227-64-4', '235-438-3', '31624', '{hair-dyeing}', 'III/192 IV/35', false, 0, 1081, 'eu_regulated'),
  ('acidred195', 'ACID RED 195', '12220-24-5', null, '31625', '{cosmetic-colorant}', 'IV/153', false, 0, 1082, 'eu_regulated'),
  ('acidred27aluminumlake', 'ACID RED 27 ALUMINUM LAKE', '12227-62-2', '235-437-8', '54160', '{hair-dyeing}', 'IV/33', false, 0, 1083, 'eu_regulated'),
  ('acidred33', 'ACID RED 33', '3567-66-6', '222-656-9', '31627', '{hair-dyeing}', 'III/254 IV/37', false, 0, 1084, 'eu_regulated'),
  ('acidred52', 'ACID RED 52', '3520-42-1', '222-529-8', '31630', '{hair-dyeing}', 'III/193 IV/71', false, 0, 1085, 'eu_regulated'),
  ('acidred92', 'ACID RED 92', '18472-87-2', '242-355-6', '31632', '{hair-dyeing}', 'IV/79', false, 0, 1086, 'eu_regulated'),
  ('acidyellow1', 'ACID YELLOW 1', '846-70-8', '212-690-2', '31636', '{hair-dyeing}', 'IV/3', false, 0, 1087, 'eu_regulated'),
  ('acidyellow23aluminumlake', 'ACID YELLOW 23 ALUMINUM LAKE', '12225-21-7', '235-428-9', '54161', '{hair-dyeing}', 'III/189 IV/44', false, 0, 1088, 'eu_regulated'),
  ('acidyellow3', 'ACID YELLOW 3', '95193-83-2', '305-897-5', '31638', '{hair-dyeing}', 'IV/82', false, 0, 1089, 'eu_regulated'),
  ('acrylamideammoniumacrylatecopolymer', 'ACRYLAMIDE/AMMONIUM ACRYLATE COPOLYMER', '26100-47-0', null, '54257', '{binding,film-forming,hair-fixing}', 'III/66', false, 0, 1090, 'eu_regulated'),
  ('acrylamideethalkoniumchlorideacrylatecopolymer', 'ACRYLAMIDE/ETHALKONIUM CHLORIDE ACRYLATE COPOLYMER', '74153-51-8', null, '54258', '{film-forming,hair-conditioning,viscosity-controlling}', 'III/66', false, 0, 1091, 'eu_regulated'),
  ('acrylamideethyltrimoniumchlorideacrylateethalkoniumchlorideacrylatecopolymer', 'ACRYLAMIDE/ETHYLTRIMONIUM CHLORIDE ACRYLATE/ETHALKONIUM CHLORIDE ACRYLATE COPOLYMER', null, null, '54259', '{film-forming,hair-conditioning,skin-conditioning,viscosity-controlling}', 'III/66', false, 0, 1092, 'eu_regulated'),
  ('acrylamidesodiumacrylatecopolymer', 'ACRYLAMIDE/SODIUM ACRYLATE COPOLYMER', '25085-02-3', null, '31644', '{antistatic,film-forming}', 'III/66', false, 0, 1093, 'eu_regulated'),
  ('acrylamidesodiumacryloyldimethyltauratecopolymer', 'ACRYLAMIDE/SODIUM ACRYLOYLDIMETHYLTAURATE COPOLYMER', '38193-60-1', null, '54260', '{emulsion-stabilising,viscosity-controlling}', 'III/66', false, 0, 1094, 'eu_regulated'),
  ('acrylamidesodiumacryloyldimethyltaurateacrylicacidcopolymer', 'ACRYLAMIDE/SODIUM ACRYLOYLDIMETHYLTAURATE/ACRYLIC ACID COPOLYMER', null, null, '54261', '{film-forming,hair-fixing}', 'III/66', false, 0, 1095, 'eu_regulated'),
  ('acrylamidesdmapaacrylatesmethoxypegmethacrylatecopolymer', 'ACRYLAMIDES/DMAPA ACRYLATES/METHOXY PEG METHACRYLATE COPOLYMER', null, null, '84996', '{film-forming,hair-fixing}', 'III/66', false, 0, 1096, 'eu_regulated'),
  ('acrylamidopropyltrimoniumchlorideacrylamidecopolymer', 'ACRYLAMIDOPROPYLTRIMONIUM CHLORIDE/ACRYLAMIDE COPOLYMER', null, null, '54263', '{antistatic,film-forming,hair-fixing}', 'III/66', false, 0, 1097, 'eu_regulated'),
  ('allyl2methylbutoxyacetate', 'ALLYL 2-METHYLBUTOXYACETATE', '67634-01-9', '266-804-0', '41331', '{perfuming}', 'III/148', false, 0, 1098, 'eu_regulated'),
  ('allyl355trimethylhexanoate', 'ALLYL 3,5,5-TRIMETHYLHEXANOATE', '71500-37-3', '275-536-3', '41332', '{perfuming}', 'III/145', false, 0, 1099, 'eu_regulated'),
  ('allylbutyrate', 'ALLYL BUTYRATE', '2051-78-7', '218-129-8', '41334', '{perfuming}', 'III/135', false, 0, 1100, 'eu_regulated'),
  ('allylcaproate', 'ALLYL CAPROATE', '123-68-2', '204-642-4', '74253', '{astringent,emollient,masking,perfuming}', 'III/140', false, 0, 1101, 'eu_regulated'),
  ('allylcinnamate', 'ALLYL CINNAMATE', '1866-31-5', '217-477-8', '41335', '{perfuming}', 'III/136', false, 0, 1102, 'eu_regulated'),
  ('allylcyclohexylacetate', 'ALLYL CYCLOHEXYLACETATE', '4728-82-9', '225-230-0', '41336', '{perfuming}', 'III/137', false, 0, 1103, 'eu_regulated'),
  ('allylcyclohexyloxyacetate', 'ALLYL CYCLOHEXYLOXYACETATE', '68901-15-5', '272-657-3', '41337', '{perfuming}', 'III/146', false, 0, 1104, 'eu_regulated'),
  ('allylcyclohexylpropionate', 'ALLYL CYCLOHEXYLPROPIONATE', '2705-87-5', '220-292-5', '41338', '{perfuming}', 'III/138', false, 0, 1105, 'eu_regulated'),
  ('allylheptanoate', 'ALLYL HEPTANOATE', '142-19-8', '205-527-1', '41339', '{perfuming}', 'III/139', false, 0, 1106, 'eu_regulated'),
  ('allylheptinecarbonate', 'ALLYL HEPTINE CARBONATE', '73157-43-4', '277-303-1', '41340', '{perfuming}', 'III/152', false, 0, 1107, 'eu_regulated'),
  ('allylisovalerate', 'ALLYL ISOVALERATE', '2835-39-4', '220-609-7', '41342', '{perfuming}', 'III/141', false, 0, 1108, 'eu_regulated'),
  ('allylnonanoate', 'ALLYL NONANOATE', '7493-72-3', '231-334-7', '41343', '{perfuming}', 'III/149', false, 0, 1109, 'eu_regulated'),
  ('allyloctanoate', 'ALLYL OCTANOATE', '4230-97-1', '224-184-9', '41344', '{perfuming}', 'III/142', false, 0, 1110, 'eu_regulated'),
  ('allylphenethylether', 'ALLYL PHENETHYL ETHER', '14289-65-7', '238-212-2', '41345', '{perfuming}', 'III/151a', false, 0, 1111, 'eu_regulated'),
  ('allylphenoxyacetate', 'ALLYL PHENOXYACETATE', '7493-74-5', '231-335-2', '41346', '{perfuming}', 'III/143', false, 0, 1112, 'eu_regulated'),
  ('allylphenylacetate', 'ALLYL PHENYLACETATE', '1797-74-6', '217-281-2', '41347', '{perfuming}', 'III/144', false, 0, 1113, 'eu_regulated'),
  ('allylpropionate', 'ALLYL PROPIONATE', '2408-20-0', '219-307-8', '41348', '{perfuming}', 'III/150', false, 0, 1114, 'eu_regulated'),
  ('allyltrimethylhexanoate', 'ALLYL TRIMETHYLHEXANOATE', '68132-80-9', '268-648-9', '41349', '{perfuming}', 'III/151', false, 0, 1115, 'eu_regulated'),
  ('almondamidedea', 'ALMONDAMIDE DEA', '124046-18-0', null, '31426', '{foam-boosting,viscosity-controlling}', 'III/60', false, 0, 1116, 'eu_regulated'),
  ('alphadamascone', 'ALPHA-DAMASCONE', '23726-94-5 / 43052-87-5', '245-845-8', '54360', '{masking,perfuming}', 'III/157', false, 0, 1117, 'eu_regulated'),
  ('aluminumfluoride', 'ALUMINUM FLUORIDE', '7784-18-1', '232-051-1', '31668', '{antiplaque,oral-care}', 'III/34', false, 0, 1118, 'eu_regulated'),
  ('aluminumsilicate', 'ALUMINUM SILICATE', '1327-36-2', '215-475-1', '74232', '{abrasive,absorbent,anticaking,bulking,cosmetic-colorant,opacifying}', 'IV/119', false, 0, 1119, 'eu_regulated'),
  ('aluminumzirconiumoctachlorohydrate', 'ALUMINUM ZIRCONIUM OCTACHLOROHYDRATE', '98106-55-9', '308-576-8', '31815', '{antiperspirant,astringent,deodorant}', 'III/50', false, 0, 1120, 'eu_regulated'),
  ('aluminumzirconiumoctachlorohydrexgly', 'ALUMINUM ZIRCONIUM OCTACHLOROHYDREX GLY', '174514-58-0', null, '31816', '{antiperspirant,astringent,deodorant}', 'III/50', false, 0, 1121, 'eu_regulated'),
  ('aluminumzirconiumpentachlorohydrate', 'ALUMINUM ZIRCONIUM PENTACHLOROHYDRATE', '98106-54-8', '308-575-2', '31817', '{antiperspirant,astringent,deodorant}', 'III/50', false, 0, 1122, 'eu_regulated'),
  ('aluminumzirconiumpentachlorohydrexgly', 'ALUMINUM ZIRCONIUM PENTACHLOROHYDREX GLY', '125913-22-6', null, '31818', '{antiperspirant,astringent,deodorant}', 'III/50', false, 0, 1123, 'eu_regulated'),
  ('aluminumzirconiumtetrachlorohydrate', 'ALUMINUM ZIRCONIUM TETRACHLOROHYDRATE', '98106-52-6', '308-573-1', '31819', '{antiperspirant,astringent,deodorant}', 'III/50', false, 0, 1124, 'eu_regulated'),
  ('aluminumzirconiumtetrachlorohydrexpeg', 'ALUMINUM ZIRCONIUM TETRACHLOROHYDREX PEG', '246867-10-7', null, '31821', '{deodorant}', 'III/50', false, 0, 1125, 'eu_regulated'),
  ('aluminumzirconiumtetrachlorohydrexpg', 'ALUMINUM ZIRCONIUM TETRACHLOROHYDREX PG', '235433-35-9', null, '31822', '{deodorant}', 'III/50', false, 0, 1126, 'eu_regulated'),
  ('aluminumzirconiumtrichlorohydrate', 'ALUMINUM ZIRCONIUM TRICHLOROHYDRATE', '98106-53-7', '308-574-7', '31823', '{antiperspirant,astringent,deodorant}', 'III/50', false, 0, 1127, 'eu_regulated'),
  ('aluminumzirconiumtrichlorohydrexgly', 'ALUMINUM ZIRCONIUM TRICHLOROHYDREX GLY', '134375-99-8', null, '31824', '{antiperspirant,astringent,deodorant}', 'III/50', false, 0, 1128, 'eu_regulated'),
  ('aminoethylpropanediolacrylatesacrylamidecopolymer', 'AMINOETHYLPROPANEDIOL-ACRYLATES/ACRYLAMIDE COPOLYMER', null, null, '54576', '{film-forming,hair-fixing}', 'III/66', false, 0, 1129, 'eu_regulated'),
  ('ammoniumbenzoate', 'AMMONIUM BENZOATE', '1863-63-4', '217-468-9', '31845', '{preservative}', 'V/1a', false, 0, 1130, 'eu_regulated'),
  ('ammoniumbisulfite', 'AMMONIUM BISULFITE', '10192-30-0', '233-469-7', '31847', '{hair-waving-or-straightening,preservative,reducing}', 'III/99 V/9', false, 0, 1131, 'eu_regulated'),
  ('ammoniumfluoride', 'AMMONIUM FLUORIDE', '12125-01-8', '235-185-9', '31865', '{antiplaque,oral-care}', 'III/33', false, 0, 1132, 'eu_regulated'),
  ('ammoniumfluorosilicate', 'AMMONIUM FLUOROSILICATE', '16919-19-0', '240-968-3', '31866', '{antiplaque,oral-care}', 'III/42', false, 0, 1133, 'eu_regulated'),
  ('ammoniummonofluorophosphate', 'AMMONIUM MONOFLUOROPHOSPHATE', '20859-38-5 / 66115-19-3', '- / -', '31884', '{antiplaque,oral-care}', 'III/26', false, 0, 1134, 'eu_regulated'),
  ('ammoniumpropionate', 'AMMONIUM PROPIONATE', '17496-08-1', '241-503-7', '31896', '{preservative}', 'V/2', false, 0, 1135, 'eu_regulated'),
  ('ammoniumsilverzincaluminumsilicate', 'AMMONIUM SILVER ZINC ALUMINUM SILICATE', null, null, '54602', '{absorbent,deodorant}', null, false, 0, 1136, 'eu_regulated'),
  ('ammoniumsulfite', 'AMMONIUM SULFITE', '10196-04-0', '233-484-9', '31900', '{hair-waving-or-straightening,preservative,reducing}', 'III/99 V/9', false, 0, 1137, 'eu_regulated'),
  ('ammoniumthioglycolate', 'AMMONIUM THIOGLYCOLATE', '5421-46-5', '226-540-9', '31902', '{depilatory,hair-waving-or-straightening,reducing}', 'III/2a', false, 0, 1138, 'eu_regulated'),
  ('ampacrylatescopolymer', 'AMP-ACRYLATES COPOLYMER', null, null, '74436', '{film-forming}', 'III/61', false, 0, 1139, 'eu_regulated'),
  ('ampacrylatesallylmethacrylatecopolymer', 'AMP-ACRYLATES/ALLYL METHACRYLATE COPOLYMER', null, null, '54612', '{film-forming,hair-fixing}', 'III/61', false, 0, 1140, 'eu_regulated'),
  ('ampacrylatesc118alkylacrylatec18alkylacrylamidehydroxyethylacrylatecopolymer', 'AMP-ACRYLATES/C1-18 ALKYL ACRYLATE/C1-8 ALKYL ACRYLAMIDE/HYDROXYETHYLACRYLATE COPOLYMER', null, null, '54613', '{hair-waving-or-straightening}', 'III/61', false, 0, 1141, 'eu_regulated'),
  ('ampacrylatesdiacetoneacrylamidecopolymer', 'AMP-ACRYLATES/DIACETONEACRYLAMIDE COPOLYMER', null, null, '31912', '{film-forming}', 'III/61', false, 0, 1142, 'eu_regulated'),
  ('ampacrylatesdimethylaminoethylmethacrylatecopolymer', 'AMP-ACRYLATES/DIMETHYLAMINOETHYLMETHACRYLATE COPOLYMER', null, null, '31913', '{film-forming,hair-fixing}', 'III/61', false, 0, 1143, 'eu_regulated'),
  ('ampacrylatesethylhexylacrylatecopolymer', 'AMP-ACRYLATES/ETHYLHEXYL ACRYLATE COPOLYMER', null, null, '54615', '{film-forming}', 'III/61', false, 0, 1144, 'eu_regulated'),
  ('ampisostearoylgelatinkeratinaminoacidslysinehydroxypropyltrimoniumchloride', 'AMP-ISOSTEAROYL GELATIN/KERATIN AMINO ACIDS/LYSINE HYDROXYPROPYLTRIMONIUM CHLORIDE', '156715-41-2', null, '74442', '{antistatic,hair-conditioning,skin-conditioning,surfactant}', 'III/61', false, 0, 1145, 'eu_regulated'),
  ('ampisostearoylhydrolyzedcollagen', 'AMP-ISOSTEAROYL HYDROLYZED COLLAGEN', '222400-36-4', null, '74443', '{antistatic,cleansing,emollient,hair-conditioning,skin-conditioning,surfactant}', 'III/61', false, 0, 1146, 'eu_regulated'),
  ('ampisostearoylhydrolyzedelastin', 'AMP-ISOSTEAROYL HYDROLYZED ELASTIN', null, null, '54618', '{hair-conditioning,skin-conditioning}', 'III/61', false, 0, 1147, 'eu_regulated'),
  ('ampisostearoylhydrolyzedkeratin', 'AMP-ISOSTEAROYL HYDROLYZED KERATIN', null, null, '54619', '{cleansing,hair-conditioning,skin-conditioning,surfactant}', 'III/61', false, 0, 1148, 'eu_regulated'),
  ('ampisostearoylhydrolyzedsilk', 'AMP-ISOSTEAROYL HYDROLYZED SILK', null, null, '54620', '{hair-conditioning,nail-conditioning,skin-conditioning}', 'III/61', false, 0, 1149, 'eu_regulated'),
  ('ampisostearoylhydrolyzedsoyprotein', 'AMP-ISOSTEAROYL HYDROLYZED SOY PROTEIN', '156715-45-6', null, '74444', '{cleansing,emulsifying,hair-conditioning,skin-conditioning,surfactant}', 'III/61', false, 0, 1150, 'eu_regulated'),
  ('ampisostearoylhydrolyzedwheatprotein', 'AMP-ISOSTEAROYL HYDROLYZED WHEAT PROTEIN', '222400-35-3', null, '74445', '{cleansing,emulsifying,hair-conditioning,skin-conditioning,surfactant}', 'III/61', false, 0, 1151, 'eu_regulated'),
  ('ampisostearoylwheatcornsoyaminoacids', 'AMP-ISOSTEAROYL WHEAT/CORN/SOY AMINO ACIDS', null, null, '54621', '{skin-conditioning}', 'III/61', false, 0, 1152, 'eu_regulated'),
  ('amylcinnamylalcohol', 'AMYLCINNAMYL ALCOHOL', '101-85-9', '202-982-8', '39033', '{perfuming}', 'III/74', true, 0, 1153, 'eu_regulated'),
  ('amylcyclopentenone', 'AMYLCYCLOPENTENONE', '25564-22-1', '247-104-4', '39037', '{perfuming}', 'III/153', false, 0, 1154, 'eu_regulated'),
  ('amylvinylcarbinylacetate', 'AMYLVINYLCARBINYL ACETATE', '2442-10-6', '219-474-7', '39052', '{perfuming}', 'III/174', false, 0, 1155, 'eu_regulated'),
  ('anthocyanins', 'ANTHOCYANINS', '11029-12-2', null, '31949', '{cosmetic-colorant}', 'IV/149', false, 0, 1156, 'eu_regulated'),
  ('apricotamidedea', 'APRICOTAMIDE DEA', '185123-36-8', null, '31956', '{foam-boosting,surfactant,viscosity-controlling}', 'III/60', false, 0, 1157, 'eu_regulated'),
  ('arachishypogaeaflour', 'ARACHIS HYPOGAEA FLOUR', '8002-03-7', '232-296-4', '74360', '{abrasive,hair-conditioning,skin-conditioning,viscosity-controlling}', null, false, 0, 1158, 'eu_regulated'),
  ('arachishypogaeafruitextract', 'ARACHIS HYPOGAEA FRUIT EXTRACT', '8002-03-7', '232-296-4', '84920', '{hair-conditioning,skin-conditioning}', null, false, 0, 1159, 'eu_regulated'),
  ('arachishypogaeaseedcoatextract', 'ARACHIS HYPOGAEA SEEDCOAT EXTRACT', '8002-03-7', '232-296-4', '54564', '{skin-conditioning}', null, false, 0, 1160, 'eu_regulated'),
  ('arbutin', 'ARBUTIN', '497-76-7', '207-850-3', '74362', '{antioxidant,bleaching,skin-conditioning}', null, false, 0, 1161, 'eu_regulated'),
  ('ascorbicacidorangecitruslimoncitrusaurantifoliapolypeptides', 'ASCORBIC ACID/ORANGE/CITRUS LIMON/CITRUS AURANTIFOLIA POLYPEPTIDES', null, null, '83221', '{skin-conditioning}', 'II/358 R1', false, 0, 1162, 'eu_regulated'),
  ('avocadamidedea', 'AVOCADAMIDE DEA', '124046-21-5', null, '32040', '{emulsifying,emulsion-stabilising,foam-boosting,surfactant,viscosity-controlling}', 'III/60', false, 0, 1163, 'eu_regulated'),
  ('avocadamidedipa', 'AVOCADAMIDE DIPA', null, null, '82613', '{emulsifying,surfactant,viscosity-controlling}', 'III/60', false, 0, 1164, 'eu_regulated'),
  ('babassuamidedea', 'BABASSUAMIDE DEA', '124046-24-8', null, '32048', '{foam-boosting,hair-conditioning,surfactant,viscosity-controlling}', 'III/60', false, 0, 1165, 'eu_regulated'),
  ('babassuamidemea', 'BABASSUAMIDE MEA', null, null, '54786', '{foam-boosting,hair-conditioning,surfactant,viscosity-controlling}', 'III/61', false, 0, 1166, 'eu_regulated'),
  ('bariumsulfide', 'BARIUM SULFIDE', '21109-95-5', '244-214-4', '32060', '{depilatory}', 'III/23', false, 0, 1167, 'eu_regulated'),
  ('basicblue124', 'BASIC BLUE 124', '67846-56-4', null, '91435', '{hair-dyeing}', 'III/305', false, 0, 1168, 'eu_regulated'),
  ('basicbrown17', 'BASIC BROWN 17', '68391-32-2', '269-944-0', '32071', '{hair-dyeing}', 'III/304', false, 0, 1169, 'eu_regulated'),
  ('basicorange31', 'BASIC ORANGE 31', '97404-02-9', '306-764-4', '41527', '{hair-dyeing}', null, false, 0, 1170, 'eu_regulated'),
  ('basicred51', 'BASIC RED 51', '77061-58-6', '278-601-4', '54821', '{hair-dyeing}', null, false, 0, 1171, 'eu_regulated'),
  ('basicred76', 'BASIC RED 76', '68391-30-0', '269-941-4', '32080', '{hair-dyeing}', null, false, 0, 1172, 'eu_regulated'),
  ('basicviolet2', 'BASIC VIOLET 2', '3248-91-7', '221-831-7', '54825', '{hair-dyeing}', 'IV/67', false, 0, 1173, 'eu_regulated'),
  ('basicyellow57', 'BASIC YELLOW 57', '68391-31-1', '269-943-5', '32085', '{hair-dyeing}', 'Annex III/I/274 - Directive 2012/21/EU', false, 0, 1174, 'eu_regulated'),
  ('basicyellow87', 'BASIC YELLOW 87', '68259-00-7', '269-503-2', '54828', '{hair-dyeing}', null, false, 0, 1175, 'eu_regulated'),
  ('behenamidedea', 'BEHENAMIDE DEA', '70496-39-8', null, '32095', '{foam-boosting,surfactant}', 'III/60', false, 0, 1176, 'eu_regulated'),
  ('benzalkoniumsaccharinate', 'BENZALKONIUM SACCHARINATE', '68989-01-5', '273-545-7', '32130', '{antimicrobial,antistatic,deodorant,preservative,surfactant}', 'V/54 III/65', false, 0, 1177, 'eu_regulated'),
  ('benzethoniumchloride', 'BENZETHONIUM CHLORIDE', '121-54-0', '204-479-9', '32132', '{antimicrobial,deodorant,preservative,surfactant}', 'V/53', false, 0, 1178, 'eu_regulated'),
  ('benzophenone', 'BENZOPHENONE', '119-61-9', '204-337-6', '74467', '{masking,uv-absorber}', null, false, 0, 1179, 'eu_regulated'),
  ('benzophenone5', 'BENZOPHENONE-5', '6628-37-1', '*613-918-7', '32144', '{uv-absorber,uv-filter}', 'VI/22', false, 0, 1180, 'eu_regulated'),
  ('benzoylperoxide', 'BENZOYL PEROXIDE', '94-36-0', '202-327-6', '41528', '{oxidising}', 'III/94', false, 0, 1181, 'eu_regulated'),
  ('benzyldimethylaminomorpholinophenylbutanone', 'BENZYL DIMETHYLAMINO MORPHOLINOPHENYL BUTANONE', '119313-12-1', null, '93152', '{binding}', null, false, 0, 1182, 'eu_regulated'),
  ('benzylhemiformal', 'BENZYLHEMIFORMAL', '14548-60-8', '238-588-8', '32161', '{preservative}', 'V/55', false, 0, 1183, 'eu_regulated'),
  ('benzylidenecamphorsulfonicacid', 'BENZYLIDENE CAMPHOR SULFONIC ACID', '56039-58-8', null, '32162', '{uv-absorber,uv-filter}', 'VI/9', false, 0, 1184, 'eu_regulated'),
  ('bisisobutylpeg14amodimethiconecopolymer', 'BIS-ISOBUTYL PEG-14/AMODIMETHICONE COPOLYMER', null, null, '54699', '{hair-conditioning,hair-fixing}', 'III/186', false, 0, 1185, 'eu_regulated'),
  ('bisisobutylpeg15amodimethiconecopolymer', 'BIS-ISOBUTYL PEG-15/AMODIMETHICONE COPOLYMER', null, null, '74953', '{hair-conditioning,hair-waving-or-straightening}', 'III/186', false, 0, 1186, 'eu_regulated'),
  ('bisisobutylpeg24ppg7dimethiconecopolymer', 'BIS-ISOBUTYL PEG-24/PPG-7/DIMETHICONE COPOLYMER', '158451-77-5 (generic)', null, '83233', '{film-forming,humectant}', 'III/186', false, 0, 1187, 'eu_regulated'),
  ('bisisobutylpegppg107dimethiconecopolymer', 'BIS-ISOBUTYL PEG/PPG-10/7/DIMETHICONE COPOLYMER', '158451-77-5 (generic)', null, '83232', '{emulsifying,surfactant}', 'III/186', false, 0, 1188, 'eu_regulated'),
  ('bisisobutylpegppg2035amodimethiconecopolymer', 'BIS-ISOBUTYL PEG/PPG-20/35/AMODIMETHICONE COPOLYMER', null, null, '84177', '{hair-conditioning}', 'III/186', false, 0, 1189, 'eu_regulated'),
  ('brainlipids', 'BRAIN LIPIDS', null, null, '54947', '{emollient,skin-conditioning}', 'II/419', false, 0, 1190, 'eu_regulated'),
  ('bromocresolgreen', 'BROMOCRESOL GREEN', '76-60-8', '200-972-8', '32228', '{cosmetic-colorant}', 'IV/152', false, 0, 1191, 'eu_regulated'),
  ('bromothymolblue', 'BROMOTHYMOL BLUE', '76-59-5', '200-971-2', '32229', '{cosmetic-colorant}', 'IV/151', false, 0, 1192, 'eu_regulated'),
  ('butoxydiglycol', 'BUTOXYDIGLYCOL', '112-34-5', '203-961-6', '31695', '{masking,solvent,viscosity-controlling}', 'III/187', false, 0, 1193, 'eu_regulated'),
  ('butoxyethanol', 'BUTOXYETHANOL', '111-76-2', '203-905-0', '31696', '{masking,solvent,viscosity-controlling}', 'III/188', false, 0, 1194, 'eu_regulated'),
  ('butylbenzoate', 'BUTYL BENZOATE', '136-60-7', '205-252-7', '31706', '{masking,preservative}', 'V/1a', false, 0, 1195, 'eu_regulated'),
  ('butylthioglycolate', 'BUTYL THIOGLYCOLATE', '10047-28-6', '233-156-5', '31719', '{hair-waving-or-straightening}', 'III/2b', false, 0, 1196, 'eu_regulated'),
  ('calciumbenzoate', 'CALCIUM BENZOATE', '2090-05-3', '218-235-4', '32313', '{preservative}', 'V/1a', false, 0, 1197, 'eu_regulated'),
  ('calciumfluoride', 'CALCIUM FLUORIDE', '7789-75-5', '232-188-7', '32323', '{antiplaque,oral-care}', 'III/30', false, 0, 1198, 'eu_regulated'),
  ('calciumfructoborate', 'CALCIUM FRUCTOBORATE', null, null, '55180', '{humectant,skin-conditioning}', 'III/1a', false, 0, 1199, 'eu_regulated'),
  ('calciumparaben', 'CALCIUM PARABEN', '69959-44-0', '274-235-4', '32338', '{preservative}', 'V/12', false, 0, 1200, 'eu_regulated'),
  ('calciumperoxide', 'CALCIUM PEROXIDE', '1305-79-9', '215-139-4', '32339', '{oxidising}', 'III/12', false, 0, 1201, 'eu_regulated'),
  ('calciumpropionate', 'CALCIUM PROPIONATE', '4075-81-4', '223-795-8', '32341', '{preservative}', 'V/2', false, 0, 1202, 'eu_regulated'),
  ('calciumsalicylate', 'CALCIUM SALICYLATE', '824-35-1', '212-525-4', '32344', '{preservative}', 'V/3', false, 0, 1203, 'eu_regulated'),
  ('calciumsorbate', 'CALCIUM SORBATE', '7492-55-9', '231-321-6', '32346', '{preservative}', 'V/4', false, 0, 1204, 'eu_regulated'),
  ('calciumstearate', 'CALCIUM STEARATE', '1592-23-0', '216-472-8', '32347', '{anticaking,cosmetic-colorant,emulsion-stabilising,viscosity-controlling}', 'IV/150', false, 0, 1205, 'eu_regulated'),
  ('calciumsulfate', 'CALCIUM SULFATE', '7778-18-9', '231-900-3', '32349', '{abrasive,bulking,opacifying}', 'IV/125', false, 0, 1206, 'eu_regulated'),
  ('calciumsulfide', 'CALCIUM SULFIDE', '20548-54-3', '243-873-5', '32350', '{depilatory}', 'III/23', false, 0, 1207, 'eu_regulated'),
  ('calciumthioglycolate', 'CALCIUM THIOGLYCOLATE', '814-71-1', '212-402-5', '32352', '{depilatory,keratolytic,reducing}', 'III/2a', false, 0, 1208, 'eu_regulated'),
  ('calciumthioglycolatehydroxide', 'CALCIUM THIOGLYCOLATE HYDROXIDE', '65208-41-5 / 29820-13-1', '- / 249-881-5', '82345', '{depilatory}', 'III/2a', false, 0, 1209, 'eu_regulated'),
  ('calciumundecylenate', 'CALCIUM UNDECYLENATE', '1322-14-1', '215-331-8', '32354', '{antimicrobial,preservative,viscosity-controlling}', 'V/18', false, 0, 1210, 'eu_regulated'),
  ('camphorbenzalkoniummethosulfate', 'CAMPHOR BENZALKONIUM METHOSULFATE', '52793-97-2', '258-190-8', '32378', '{antimicrobial,antistatic,uv-absorber,uv-filter}', 'VI/2', false, 0, 1211, 'eu_regulated'),
  ('canangaodorataflowerextract', 'CANANGA ODORATA FLOWER EXTRACT', '83863-30-3', '281-092-1', '55229', '{perfuming,skin-conditioning}', null, false, 0, 1212, 'eu_regulated'),
  ('capramidedea', 'CAPRAMIDE DEA', '136-26-5', '205-234-9', '32393', '{antistatic,foam-boosting,hair-conditioning,surfactant,viscosity-controlling}', 'III/60', false, 0, 1213, 'eu_regulated'),
  ('cedrusatlanticabarkextract', 'CEDRUS ATLANTICA BARK EXTRACT', '92201-55-3', '295-985-9', '55308', '{perfuming,skin-conditioning}', 'III/122', false, 0, 1214, 'eu_regulated'),
  ('cedrusatlanticabarkwater', 'CEDRUS ATLANTICA BARK WATER', '92201-55-3', '295-985-9', '55310', '{perfuming,skin-conditioning}', 'III/122', false, 0, 1215, 'eu_regulated'),
  ('cedrusatlanticaleafextract', 'CEDRUS ATLANTICA LEAF EXTRACT', '92201-55-3', '295-985-9', '84592', '{hair-conditioning,skin-conditioning}', 'III/122', false, 0, 1216, 'eu_regulated'),
  ('cedrusatlanticawoodextract', 'CEDRUS ATLANTICA WOOD EXTRACT', '92201-55-3', '295-985-9', '41367', '{perfuming}', 'III/122', false, 0, 1217, 'eu_regulated'),
  ('cerebrosides', 'CEREBROSIDES', '85116-74-1', '285-526-0', '55327', '{emollient,skin-conditioning,skin-protecting}', 'II/419', false, 0, 1218, 'eu_regulated'),
  ('cetalkoniumchloride', 'CETALKONIUM CHLORIDE', '122-18-9', '204-526-3', '32509', '{antimicrobial,antistatic,preservative}', 'III/65 V/54', false, 0, 1219, 'eu_regulated'),
  ('cetearalkoniumbromide', 'CETEARALKONIUM BROMIDE', null, null, '32510', '{antimicrobial,antistatic,preservative}', 'III/65 V/54', false, 0, 1220, 'eu_regulated'),
  ('ceteartrimoniumchloride', 'CETEARTRIMONIUM CHLORIDE', '68002-62-0', '268-075-4', '32549', '{antistatic,hair-conditioning,preservative}', 'V/44', false, 0, 1221, 'eu_regulated'),
  ('cetylpghydroxyethyldecanamide', 'CETYL-PG HYDROXYETHYL DECANAMIDE', '143378-76-1', null, '32624', '{skin-conditioning}', 'III/60', false, 0, 1222, 'eu_regulated'),
  ('cetylpghydroxyethylpalmitamide', 'CETYL-PG HYDROXYETHYL PALMITAMIDE', '110483-07-3', null, '32625', '{skin-conditioning}', 'III/60', false, 0, 1223, 'eu_regulated'),
  ('cetylaminehydrofluoride', 'CETYLAMINE HYDROFLUORIDE', '3151-59-5', '221-588-7', '32622', '{antiplaque,oral-care}', 'III/36', false, 0, 1224, 'eu_regulated'),
  ('chloraminet', 'CHLORAMINE T', '127-65-1', '204-854-7', '55258', '{antimicrobial}', 'III/5', false, 0, 1225, 'eu_regulated'),
  ('chlorhexidine', 'CHLORHEXIDINE', '55-56-1', '200-238-7', '32657', '{antimicrobial,oral-care,preservative}', 'V/42', false, 0, 1226, 'eu_regulated'),
  ('chloroacetamide', 'CHLOROACETAMIDE', '79-07-2', '201-174-2', '32661', '{preservative}', 'VI/41', false, 0, 1227, 'eu_regulated'),
  ('chlorobutanol', 'CHLOROBUTANOL', '57-15-8', '200-317-6', '32662', '{preservative}', 'V/11', false, 0, 1228, 'eu_regulated'),
  ('chlorophene', 'CHLOROPHENE', '120-32-1', '204-385-8', '32664', '{antimicrobial,preservative}', 'V/40', false, 0, 1229, 'eu_regulated'),
  ('chloroxylenol', 'CHLOROXYLENOL', '88-04-0 / 1321-23-9', '201-793-8 / 215-316-6', '32666', '{antimicrobial,deodorant,preservative}', 'V/26', false, 0, 1230, 'eu_regulated'),
  ('ci10006', 'CI 10006', '16143-80-9', '240-299-7', '32694', '{cosmetic-colorant}', 'IV/1', false, 0, 1231, 'eu_regulated'),
  ('ci10020', 'CI 10020', '19381-50-1', '243-010-2', '32695', '{cosmetic-colorant}', 'IV/2', false, 0, 1232, 'eu_regulated'),
  ('ci11680', 'CI 11680', '2512-29-0', '219-730-8', '32697', '{cosmetic-colorant}', 'IV/4', false, 0, 1233, 'eu_regulated'),
  ('ci11710', 'CI 11710', '6486-23-3', '229-355-1', '32698', '{cosmetic-colorant}', 'IV/5', false, 0, 1234, 'eu_regulated'),
  ('ci11725', 'CI 11725', '6371-96-6', '228-901-6', '32699', '{cosmetic-colorant}', 'IV/6', false, 0, 1235, 'eu_regulated'),
  ('ci11920', 'CI 11920', '2051-85-6', '218-131-9', '32700', '{cosmetic-colorant}', 'IV/7', false, 0, 1236, 'eu_regulated'),
  ('ci12010', 'CI 12010', '6535-42-8', '229-439-8', '32701', '{cosmetic-colorant}', 'IV/8', false, 0, 1237, 'eu_regulated'),
  ('ci12120', 'CI 12120', '2425-85-6', '219-372-2', '32703', '{cosmetic-colorant}', 'IV/10', false, 0, 1238, 'eu_regulated'),
  ('ci12370', 'CI 12370', '6535-46-2', '229-440-3', '32704', '{cosmetic-colorant}', 'IV/11', false, 0, 1239, 'eu_regulated'),
  ('ci12420', 'CI 12420', '6471-51-8', '229-315-3', '32705', '{cosmetic-colorant}', 'IV/12', false, 0, 1240, 'eu_regulated'),
  ('ci12480', 'CI 12480', '6410-40-8', '229-106-7', '32706', '{cosmetic-colorant}', 'IV/13', false, 0, 1241, 'eu_regulated'),
  ('ci12490', 'CI 12490', '6410-41-9', '229-107-2', '32707', '{cosmetic-colorant}', 'IV/14', false, 0, 1242, 'eu_regulated'),
  ('ci12700', 'CI 12700', '4314-14-1', '224-330-1', '32708', '{cosmetic-colorant}', 'IV/15', false, 0, 1243, 'eu_regulated'),
  ('ci13015', 'CI 13015', '2706-28-7', '220-293-0', '32709', '{cosmetic-colorant}', 'IV/16', false, 0, 1244, 'eu_regulated'),
  ('ci14270', 'CI 14270', '547-57-9', '208-924-8', '32710', '{cosmetic-colorant}', 'IV/17', false, 0, 1245, 'eu_regulated'),
  ('ci14815', 'CI 14815', '3257-28-1', '221-856-3', '32713', '{cosmetic-colorant}', 'IV/20', false, 0, 1246, 'eu_regulated'),
  ('ci15525', 'CI 15525', '5850-80-6', '227-456-5', '32715', '{cosmetic-colorant}', 'IV/22', false, 0, 1247, 'eu_regulated'),
  ('ci15580', 'CI 15580', '5850-87-3', '227-459-1', '32716', '{cosmetic-colorant}', 'IV/23', false, 0, 1248, 'eu_regulated'),
  ('ci15620', 'CI 15620', '1658-56-6', '216-760-3', '32717', '{cosmetic-colorant}', 'IV/24', false, 0, 1249, 'eu_regulated'),
  ('ci15630', 'CI 15630', '1248-18-6', '214-998-2', '32718', '{cosmetic-colorant}', 'IV/25', false, 0, 1250, 'eu_regulated'),
  ('ci15800', 'CI 15800', '6371-76-2', '228-899-7', '32719', '{cosmetic-colorant}', 'IV/26', false, 0, 1251, 'eu_regulated'),
  ('ci15865', 'CI 15865', '3564-21-4 / 5280-66-0', '222-642-2 / 226-102-7', '32721', '{cosmetic-colorant}', 'IV/28', false, 0, 1252, 'eu_regulated'),
  ('ci15980', 'CI 15980', '2347-72-0', '219-073-7', '32723', '{cosmetic-colorant}', 'IV/30', false, 0, 1253, 'eu_regulated'),
  ('ci16230', 'CI 16230', '1936-15-8', '217-705-6', '32727', '{cosmetic-colorant}', 'IV/34', false, 0, 1254, 'eu_regulated'),
  ('ci16290', 'CI 16290', '5850-44-2', '227-454-4', '32729', '{cosmetic-colorant}', 'IV/36', false, 0, 1255, 'eu_regulated'),
  ('ci18050', 'CI 18050', '3734-67-6', '223-098-9', '32731', '{cosmetic-colorant}', 'IV/38', false, 0, 1256, 'eu_regulated'),
  ('ci18130', 'CI 18130', '10236-37-0', null, '32732', '{cosmetic-colorant}', 'IV/39', false, 0, 1257, 'eu_regulated'),
  ('ci18690', 'CI 18690', '5601-29-6', '227-022-5', '32733', '{cosmetic-colorant}', 'IV/40', false, 0, 1258, 'eu_regulated'),
  ('ci18736', 'CI 18736', '6408-26-0', '229-051-9', '32734', '{cosmetic-colorant}', 'IV/41- Rinse-off products', false, 0, 1259, 'eu_regulated'),
  ('ci18820', 'CI 18820', '6359-82-6', '228-808-0', '32735', '{cosmetic-colorant}', 'IV/42', false, 0, 1260, 'eu_regulated'),
  ('ci18965', 'CI 18965', '6359-98-4', '228-819-0', '32736', '{cosmetic-colorant}', 'IV/43', false, 0, 1261, 'eu_regulated'),
  ('ci20040', 'CI 20040', '5979-28-2', '227-783-3', '32738', '{cosmetic-colorant}', 'IV/45', false, 0, 1262, 'eu_regulated'),
  ('ci20470', 'CI 20470', '1064-48-8', '213-903-1', '32739', '{cosmetic-colorant}', 'IV/46', false, 0, 1263, 'eu_regulated'),
  ('ci21100', 'CI 21100', '5102-83-0', '225-822-9', '32740', '{cosmetic-colorant}', 'IV/47', false, 0, 1264, 'eu_regulated'),
  ('ci21108', 'CI 21108', '5567-15-7', '226-939-8', '32741', '{cosmetic-colorant}', 'IV/48', false, 0, 1265, 'eu_regulated'),
  ('ci21230', 'CI 21230', '6706-82-7', '229-754-0', '32742', '{cosmetic-colorant}', 'IV/49', false, 0, 1266, 'eu_regulated'),
  ('ci24790', 'CI 24790', '13421-53-9', '236-531-1', '32743', '{cosmetic-colorant}', 'IV/50', false, 0, 1267, 'eu_regulated'),
  ('ci27755', 'CI 27755', '2118-39-0', '218-326-9', '32745', '{cosmetic-colorant}', 'IV/52', false, 0, 1268, 'eu_regulated'),
  ('ci40215', 'CI 40215', '1325-54-8 / 50814-31-8', '215-397-8 / 256-783-6', '32747', '{cosmetic-colorant}', 'IV/54', false, 0, 1269, 'eu_regulated'),
  ('ci40800', 'CI 40800', '116-32-5 / 7235-40-7 / 31797-85-0', '- 230-636-6 / -', '32748', '{cosmetic-colorant}', 'IV/55', false, 0, 1270, 'eu_regulated'),
  ('ci40820', 'CI 40820', '1962-15-8', '214-171-6', '32749', '{cosmetic-colorant}', 'IV/56', false, 0, 1271, 'eu_regulated'),
  ('ci40825', 'CI 40825', '1109-11-1', '214-173-7', '32750', '{cosmetic-colorant}', 'IV/57', false, 0, 1272, 'eu_regulated'),
  ('ci40850', 'CI 40850', '514-78-3', '208-187-2', '32751', '{cosmetic-colorant}', 'IV/58', false, 0, 1273, 'eu_regulated'),
  ('ci42045', 'CI 42045', '129-17-9', '204-934-1', '32752', '{cosmetic-colorant}', 'IV/59', false, 0, 1274, 'eu_regulated'),
  ('ci42080', 'CI 42080', '3486-30-4', '222-476-0', '32755', '{cosmetic-colorant}', 'IV/62', false, 0, 1275, 'eu_regulated'),
  ('ci42100', 'CI 42100', '4857-81-2', '225-458-0', '32757', '{cosmetic-colorant}', 'IV/64', false, 0, 1276, 'eu_regulated'),
  ('ci42170', 'CI 42170', '5863-51-4', '227-513-4', '32758', '{cosmetic-colorant}', 'IV/65', false, 0, 1277, 'eu_regulated'),
  ('ci42510', 'CI 42510', '632-99-5', '211-189-6', '32759', '{cosmetic-colorant}', 'IV/66 [III/256] II/1329 as hair dye', false, 0, 1278, 'eu_regulated'),
  ('ci42520', 'CI 42520', '3248-91-7', '221-831-7', '32760', '{cosmetic-colorant}', 'IV/67', false, 0, 1279, 'eu_regulated'),
  ('ci42735', 'CI 42735', '6505-30-2', '229-390-2', '32761', '{cosmetic-colorant}', 'IV/68', false, 0, 1280, 'eu_regulated'),
  ('ci44045', 'CI 44045', '2580-56-5', '219-943-6', '32762', '{cosmetic-colorant}', 'IV/69', false, 0, 1281, 'eu_regulated'),
  ('ci44090', 'CI 44090', '3087-16-9', '221-409-2', '32763', '{cosmetic-colorant}', 'IV/70', false, 0, 1282, 'eu_regulated'),
  ('ci45190', 'CI 45190', '6252-76-2', '228-377-9', '32765', '{cosmetic-colorant}', 'IV/72', false, 0, 1283, 'eu_regulated'),
  ('ci45220', 'CI 45220', '5873-16-5', '227-528-6', '32766', '{cosmetic-colorant}', 'IV/73', false, 0, 1284, 'eu_regulated'),
  ('ci45350', 'CI 45350', '518-47-8 / 2321-07-5 / 6417-85-2', '208-253-0 / 219-031-8 / 229-143-9', '32767', '{cosmetic-colorant}', 'IV/74', false, 0, 1285, 'eu_regulated'),
  ('ci45370', 'CI 45370', '4372-02-5 / 596-03-2', '224-468-2 / 209-876-0', '32768', '{cosmetic-colorant}', 'IV/75', false, 0, 1286, 'eu_regulated'),
  ('ci45396', 'CI 45396', '24545-86-6', '246-308-0', '32770', '{cosmetic-colorant}', 'IV/77', false, 0, 1287, 'eu_regulated'),
  ('ci45405', 'CI 45405', '6441-77-6', '229-225-4', '32771', '{cosmetic-colorant}', 'IV/78', false, 0, 1288, 'eu_regulated'),
  ('ci45430', 'CI 45430', '16423-68-0 / 12227-78-0', '240-474-8 / 235-440-4', '32774', '{cosmetic-colorant}', 'IV/80', false, 0, 1289, 'eu_regulated'),
  ('ci47000', 'CI 47000', '8003-22-3', '232-318-2', '32775', '{cosmetic-colorant}', 'IV/81', false, 0, 1290, 'eu_regulated'),
  ('ci50325', 'CI 50325', '6856-08-2', '229-951-1', '32777', '{cosmetic-colorant}', 'IV/83', false, 0, 1291, 'eu_regulated'),
  ('ci50420', 'CI 50420', '8005-03-6', null, '32778', '{cosmetic-colorant}', 'IV/84', false, 0, 1292, 'eu_regulated'),
  ('ci51319', 'CI 51319', '6358-30-1', '228-767-9', '32779', '{cosmetic-colorant}', 'IV/85', false, 0, 1293, 'eu_regulated'),
  ('ci58000', 'CI 58000', '72-48-0', '200-782-5', '32780', '{cosmetic-colorant}', 'IV/86', false, 0, 1294, 'eu_regulated'),
  ('ci59040', 'CI 59040', '6358-69-6', '228-783-6', '32781', '{cosmetic-colorant}', 'IV/87', false, 0, 1295, 'eu_regulated'),
  ('ci60724', 'CI 60724', '19286-75-0', '242-939-0', '32782', '{cosmetic-colorant}', 'IV/88', false, 0, 1296, 'eu_regulated'),
  ('ci61585', 'CI 61585', '4474-24-2', '224-748-4', '32787', '{cosmetic-colorant}', 'IV/93', false, 0, 1297, 'eu_regulated'),
  ('ci62045', 'CI 62045', '4368-56-3', '224-460-9', '32788', '{cosmetic-colorant}', 'IV/94', false, 0, 1298, 'eu_regulated'),
  ('ci69800', 'CI 69800', '81-77-6', '201-375-5', '32789', '{cosmetic-colorant}', 'IV/95', false, 0, 1299, 'eu_regulated'),
  ('ci69825', 'CI 69825', '130-20-1', '204-980-2', '32790', '{cosmetic-colorant}', 'IV/96', false, 0, 1300, 'eu_regulated'),
  ('ci71105', 'CI 71105', '4424-06-0', '224-597-4', '32791', '{cosmetic-colorant}', 'IV/97', false, 0, 1301, 'eu_regulated'),
  ('ci73000', 'CI 73000', '482-89-3', '207-586-9', '32792', '{cosmetic-colorant}', 'IV/98', false, 0, 1302, 'eu_regulated'),
  ('ci73015', 'CI 73015', '860-22-0', '212-728-8', '32793', '{cosmetic-colorant}', 'IV/99', false, 0, 1303, 'eu_regulated'),
  ('ci73385', 'CI 73385', '5462-29-3', '226-750-0', '32795', '{cosmetic-colorant}', 'IV/101', false, 0, 1304, 'eu_regulated'),
  ('ci73900', 'CI 73900', '1047-16-1', '213-879-2', '32796', '{cosmetic-colorant}', 'IV/102', false, 0, 1305, 'eu_regulated'),
  ('ci73915', 'CI 73915', '980-26-7', '213-561-3', '32797', '{cosmetic-colorant}', 'IV/103', false, 0, 1306, 'eu_regulated'),
  ('ci74100', 'CI 74100', '574-93-6', '209-378-3', '32798', '{cosmetic-colorant}', 'IV/104', false, 0, 1307, 'eu_regulated'),
  ('ci74180', 'CI 74180', '1330-38-7 / 1328-51-4', '215-537-8 / 215-523-1', '32800', '{cosmetic-colorant}', 'IV/106', false, 0, 1308, 'eu_regulated'),
  ('ci75100', 'CI 75100', '27876-94-4 / 89382-88-7', '248-708-0 /-', '32802', '{cosmetic-colorant}', 'IV/108', false, 0, 1309, 'eu_regulated'),
  ('ci75120', 'CI 75120', '1393-63-1 / 542-40-5', '215-735-4 / 208-810-8', '32803', '{cosmetic-colorant}', 'IV/109', false, 0, 1310, 'eu_regulated'),
  ('ci75125', 'CI 75125', '502-65-8', '207-949-1', '32804', '{cosmetic-colorant}', 'IV/110', false, 0, 1311, 'eu_regulated'),
  ('ci75130', 'CI 75130', '7235-40-7', '230-636-6', '32805', '{cosmetic-colorant}', 'IV/111', false, 0, 1312, 'eu_regulated'),
  ('ci75135', 'CI 75135', '3763-55-1', null, '32806', '{cosmetic-colorant}', 'IV/112', false, 0, 1313, 'eu_regulated'),
  ('ci75170', 'CI 75170', '73-40-5', '200-799-8', '32807', '{cosmetic-colorant}', 'IV/113', false, 0, 1314, 'eu_regulated'),
  ('ci75300', 'CI 75300', '458-37-7 / 94875-80-6', '207-280-5 / -', '32808', '{cosmetic-colorant}', 'IV/114', false, 0, 1315, 'eu_regulated'),
  ('ci75810', 'CI 75810', '11006-34-1 / 8049-84-1', '234-242-5 / 232-471-5', '32810', '{cosmetic-colorant,deodorant}', 'IV/116', false, 0, 1316, 'eu_regulated'),
  ('ci77002', 'CI 77002', '1332-73-6 / 21645-51-2 / 8011-94-7', '215-573-4 / 244-492-7 / -', '32812', '{cosmetic-colorant}', 'IV/118', false, 0, 1317, 'eu_regulated'),
  ('ci77004', 'CI 77004', '1302-78-9 / 1327-36-2 / 1332-58-7', '215-108-5 / 215-475-1 / 310-194-1', '32813', '{cosmetic-colorant}', 'IV/119', false, 0, 1318, 'eu_regulated'),
  ('ci77015', 'CI 77015', '1332-25-8 / 1309-37-1', '- / 215-168-2', '32815', '{cosmetic-colorant}', 'IV/121', false, 0, 1319, 'eu_regulated'),
  ('ci77220', 'CI 77220', '471-34-1', '207-439-9', '32818', '{cosmetic-colorant}', 'IV/124', false, 0, 1320, 'eu_regulated'),
  ('ci77231', 'CI 77231', '7778-18-9', '231-900-3', '32819', '{cosmetic-colorant}', 'IV/125', false, 0, 1321, 'eu_regulated'),
  ('ci77267', 'CI 77267', '8021-99-6', '232-421-2', '32821', '{cosmetic-colorant}', 'IV/127', false, 0, 1322, 'eu_regulated'),
  ('ci772681', 'CI 77268:1', '1339-82-8', '215-669-6', '32822', '{cosmetic-colorant}', 'IV/128', false, 0, 1323, 'eu_regulated'),
  ('ci77346', 'CI 77346', '1345-16-0', '310-193-6', '32825', '{cosmetic-colorant}', 'IV/131', false, 0, 1324, 'eu_regulated'),
  ('ci77400', 'CI 77400', '7440-50-8', '231-159-6', '32826', '{cosmetic-colorant}', 'IV/132', false, 0, 1325, 'eu_regulated'),
  ('ci77480', 'CI 77480', '7440-57-5', '231-165-9', '32827', '{cosmetic-colorant}', 'IV/133', false, 0, 1326, 'eu_regulated'),
  ('ci77489', 'CI 77489', '1345-25-1', '215-721-8', '32828', '{cosmetic-colorant}', 'IV/134', false, 0, 1327, 'eu_regulated'),
  ('ci77713', 'CI 77713', '546-93-0 / 7757-69-9', '208-915-9 / 231-817-2', '32833', '{cosmetic-colorant}', 'IV/139', false, 0, 1328, 'eu_regulated'),
  ('ci77745', 'CI 77745', '10124-54-6 / 14154-09-7', '233-341-0 / 237-997-9', '32835', '{cosmetic-colorant}', 'IV/141', false, 0, 1329, 'eu_regulated'),
  ('ci77820', 'CI 77820', '7440-22-4', '231-131-3', '32836', '{cosmetic-colorant}', 'IV/142', false, 0, 1330, 'eu_regulated'),
  ('ciclopiroxolamine', 'CICLOPIROX OLAMINE', '41621-49-2', '255-464-9', '32842', '{antidandruff,antimicrobial}', 'III/61', false, 0, 1331, 'eu_regulated'),
  ('cinnamomumcamphoraformosanaleafoilrectified', 'CINNAMOMUM CAMPHORA FORMOSANA LEAF OIL RECTIFIED', '92704-03-5', '296-431-9', '39318', '{perfuming}', 'II/360 R3', false, 0, 1332, 'eu_regulated'),
  ('cinnamomumcamphoraformosanarootextract', 'CINNAMOMUM CAMPHORA FORMOSANA ROOT EXTRACT', '92704-03-5', '296-431-9', '39319', '{perfuming}', 'II/360 R3', false, 0, 1333, 'eu_regulated'),
  ('cinnamomumcamphoraformosanarootoil', 'CINNAMOMUM CAMPHORA FORMOSANA ROOT OIL', '92704-03-5', '296-431-9', '39320', '{perfuming}', 'II/360 R3', false, 0, 1334, 'eu_regulated'),
  ('cinnamomumcamphoralinalooliferumrootextract', 'CINNAMOMUM CAMPHORA LINALOOLIFERUM ROOT EXTRACT', '91745-89-0', '294-760-2', '39325', '{perfuming}', 'II/360 R3', false, 0, 1335, 'eu_regulated'),
  ('cinnamomumcamphoralinalooliferumrootoil', 'CINNAMOMUM CAMPHORA LINALOOLIFERUM ROOT OIL', '91745-89-0', '294-760-2', '39326', '{perfuming}', 'II/360 R3', false, 0, 1336, 'eu_regulated'),
  ('cinnamomumcassialeafoil', 'CINNAMOMUM CASSIA LEAF OIL', '84961-46-6 / 8007-80-5', '284-635-0 / -', '75368', '{denaturant,masking,perfuming}', null, false, 0, 1337, 'eu_regulated'),
  ('citrusaurantifoliaflowerextract', 'CITRUS AURANTIFOLIA FLOWER EXTRACT', '90063-52-8', '290-010-3', '55477', '{astringent,skin-conditioning}', 'II/358 R1', false, 0, 1338, 'eu_regulated'),
  ('citrusaurantifoliaflowergaliumaparineextract', 'CITRUS AURANTIFOLIA FLOWER/GALIUM APARINE EXTRACT', null, null, '87280', '{skin-conditioning}', 'II/358 R1', false, 0, 1339, 'eu_regulated'),
  ('citrusaurantifoliaflowersambucusnigraflowerextract', 'CITRUS AURANTIFOLIA FLOWER/SAMBUCUS NIGRA FLOWER EXTRACT', null, null, '87281', '{skin-conditioning}', 'II/358 R1', false, 0, 1340, 'eu_regulated'),
  ('citrusaurantifoliafruitextract', 'CITRUS AURANTIFOLIA FRUIT EXTRACT', '90063-52-8', '290-010-3', '55479', '{skin-conditioning}', 'II/358 R1', false, 0, 1341, 'eu_regulated'),
  ('citrusaurantifoliafruitwater', 'CITRUS AURANTIFOLIA FRUIT WATER', '90063-52-8', '290-010-3', '82302', '{skin-conditioning}', 'II/358 R1', false, 0, 1342, 'eu_regulated'),
  ('citrusaurantifoliapeeloildistilled', 'CITRUS AURANTIFOLIA PEEL OIL DISTILLED', '90063-52-8', '290-010-3', '39367', '{perfuming}', 'II/358 R1', false, 0, 1343, 'eu_regulated'),
  ('citrusaurantifoliapeeloilexpressed', 'CITRUS AURANTIFOLIA PEEL OIL EXPRESSED', '90063-52-8', '290-010-3', '41387', '{perfuming}', 'II/358 R1', false, 0, 1344, 'eu_regulated'),
  ('citrusaurantifoliapeelpowder', 'CITRUS AURANTIFOLIA PEEL POWDER', '90063-52-8', '290-010-3', '55482', '{skin-conditioning}', 'II/358 R1', false, 0, 1345, 'eu_regulated'),
  ('citrusaurantifoliapeelwater', 'CITRUS AURANTIFOLIA PEEL WATER', '90063-52-8', '290-010-3', '84928', '{masking,perfuming}', 'II/358 R1', false, 0, 1346, 'eu_regulated'),
  ('citrusaurantiumamarafloweroil', 'CITRUS AURANTIUM AMARA FLOWER OIL', '68916-04-1 / 72968-50-4', '- / 277-143-2', '82488', '{masking,skin-conditioning}', null, false, 0, 1347, 'eu_regulated'),
  ('citrusaurantiumamarapeeloil', 'CITRUS AURANTIUM AMARA PEEL OIL', '68916-04-1', null, '91031', '{skin-conditioning}', null, false, 0, 1348, 'eu_regulated'),
  ('citrusaurantiumdulcisfloweroil', 'CITRUS AURANTIUM DULCIS FLOWER OIL', '8028-48-6', '232-433-8', '75211', '{astringent,masking,skin-conditioning,tonic}', null, false, 0, 1349, 'eu_regulated'),
  ('citrusgrandisfruitwater', 'CITRUS GRANDIS FRUIT WATER', '90045-43-5 / 8016-20-4', '289-904-6 / -', '55374', '{masking,perfuming,skin-conditioning}', 'II/358 R1', false, 0, 1350, 'eu_regulated'),
  ('citrusgrandispeelpowder', 'CITRUS GRANDIS PEEL POWDER', '90045-43-5 / 8016-20-4', '289-904-6 / -', '55377', '{absorbent,perfuming}', 'II/358 R1', false, 0, 1351, 'eu_regulated'),
  ('citrusgrandisparadisifruitwater', 'CITRUS GRANDIS/PARADISI FRUIT WATER', null, null, '55378', '{masking,skin-conditioning}', 'II/358 R1', false, 0, 1352, 'eu_regulated'),
  ('citruslimonflowerleafstemextract', 'CITRUS LIMON FLOWER/LEAF/STEM EXTRACT', '92346-89-9 / 84929-31-7', '296-174-2 / 284-515-8', '85112', '{masking,skin-conditioning,tonic}', 'II/358 R1', false, 0, 1353, 'eu_regulated'),
  ('citruslimonflowerleafstemoil', 'CITRUS LIMON FLOWER/LEAF/STEM OIL', '92346-89-9 / 84929-31-7', '296-174-2 / 284-515-8', '82550', '{masking}', 'II/358 R1', false, 0, 1354, 'eu_regulated'),
  ('citruslimonfruitoil', 'CITRUS LIMON FRUIT OIL', '8008-56-8', null, '85115', '{astringent,tonic}', 'II/358 R1', false, 0, 1355, 'eu_regulated'),
  ('citruslimonfruitpowder', 'CITRUS LIMON FRUIT POWDER', '92346-89-9 / 84929-31-7', '296-174-2 / 284-515-8', '85116', '{skin-conditioning}', 'II/358 R1', false, 0, 1356, 'eu_regulated'),
  ('citruslimonfruitwater', 'CITRUS LIMON FRUIT WATER', '92346-89-9 / 84929-31-7', '296-174-2 / 284-515-8', '85117', '{masking,skin-conditioning}', 'II/358 R1', false, 0, 1357, 'eu_regulated'),
  ('citruslimonjuiceextract', 'CITRUS LIMON JUICE EXTRACT', '92346-89-9 / 84929-31-7', '296-174-2 / 284-515-8', '85119', '{tonic}', 'II/358 R1', false, 0, 1358, 'eu_regulated'),
  ('citruslimonjuicepowder', 'CITRUS LIMON JUICE POWDER', '92346-89-9 / 84929-31-7', '296-174-2 / 284-515-8', '85120', '{skin-conditioning,tonic}', 'II/358 R1', false, 0, 1359, 'eu_regulated'),
  ('citruslimonleafcellextract', 'CITRUS LIMON LEAF CELL EXTRACT', '92346-89-9 / 84929-31-7', '296-174-2 / 284-515-8', '84774', '{skin-conditioning}', 'II/358 R1', false, 0, 1360, 'eu_regulated'),
  ('citruslimonleafextract', 'CITRUS LIMON LEAF EXTRACT', '84929-31-7', '284-515-8', '41401', '{perfuming}', 'II/358 R1', false, 0, 1361, 'eu_regulated'),
  ('citruslimonleafoil', 'CITRUS LIMON LEAF OIL', '92346-89-9 / 84929-31-7', '296-174-2 / 284-515-8', '85121', '{masking,perfuming}', 'II/358 R1', false, 0, 1362, 'eu_regulated'),
  ('citruslimonleafpeelstemoil', 'CITRUS LIMON LEAF/PEEL/STEM OIL', '92346-89-9 / 84929-31-7', '296-174-2 / 284-515-8', '84772', '{skin-conditioning}', 'II/358 R1', false, 0, 1363, 'eu_regulated'),
  ('citruslimonpeelcera', 'CITRUS LIMON PEEL CERA', '85085-28-5', '285-359-3', '84776', '{skin-conditioning}', 'II/358 R1', false, 0, 1364, 'eu_regulated'),
  ('citruslimonpeelpowder', 'CITRUS LIMON PEEL POWDER', '92346-89-9 / 84929-31-7', '296-174-2 / 284-515-8', '85125', '{absorbent,viscosity-controlling}', 'II/358 R1', false, 0, 1365, 'eu_regulated'),
  ('citruslimonpeelwater', 'CITRUS LIMON PEEL WATER', '92346-89-9 / 84929-31-7', '296-174-2 / 284-515-8', '85126', '{skin-conditioning}', 'II/358 R1', false, 0, 1366, 'eu_regulated'),
  ('citrusparadisifruitextract', 'CITRUS PARADISI FRUIT EXTRACT', '8016-20-4', null, '55431', '{skin-conditioning}', 'II/358 R1', false, 0, 1367, 'eu_regulated'),
  ('citrusparadisimpeeloilexpressed', 'CITRUS PARADISI M. PEEL OIL EXPRESSED', '90045-43-5', '289-904-6', '41412', '{perfuming}', 'II/358 R', false, 0, 1368, 'eu_regulated'),
  ('citrusparadisipeelextract', 'CITRUS PARADISI PEEL EXTRACT', '8016-20-4', null, '55433', '{perfuming,skin-conditioning}', 'II/358 R1', false, 0, 1369, 'eu_regulated'),
  ('citrusreticulataleafoil', 'CITRUS RETICULATA LEAF OIL', '8008-31-9 / 8014-17-3', '- / 284-521-0', '55436', '{masking,perfuming,skin-conditioning}', 'II/358 R1', false, 0, 1370, 'eu_regulated'),
  ('citrusreticulataleafwater', 'CITRUS RETICULATA LEAF WATER', '8008-31-9', null, '84792', '{skin-conditioning}', 'II/358 R1', false, 0, 1371, 'eu_regulated'),
  ('citrusreticulatapeelpowder', 'CITRUS RETICULATA PEEL POWDER', '8008-31-9', null, '55438', '{skin-conditioning}', 'II/358 R1', false, 0, 1372, 'eu_regulated'),
  ('citrusunshiucitrusreticulatacitrusiyofruitwater', 'CITRUS UNSHIU/CITRUS RETICULATA/CITRUS IYO FRUIT WATER', null, null, '85832', '{masking,perfuming}', 'II/358 R1', false, 0, 1373, 'eu_regulated'),
  ('cocamidedipa', 'COCAMIDE DIPA', null, null, '82664', '{emulsifying,surfactant,viscosity-controlling}', 'III/60', false, 0, 1374, 'eu_regulated'),
  ('cochineal', 'COCHINEAL', '1343-78-8', '215-680-6', '55405', '{cosmetic-colorant,hair-dyeing}', 'IV/115', false, 0, 1375, 'eu_regulated'),
  ('cocoalkoniumchloride', 'COCOALKONIUM CHLORIDE', '61789-71-7', '263-080-8', '32955', '{antistatic,hair-conditioning,preservative}', 'V/54', false, 0, 1376, 'eu_regulated'),
  ('cocotrimoniumchloride', 'COCOTRIMONIUM CHLORIDE', '61789-18-2', '263-038-9', '32980', '{antimicrobial,antistatic,preservative,surfactant}', 'V/44', false, 0, 1377, 'eu_regulated'),
  ('colloidalgold', 'COLLOIDAL GOLD', '7440-57-5', '231-165-9', '85793', '{antimicrobial,skin-conditioning}', null, false, 0, 1378, 'eu_regulated'),
  ('colloidalsilver', 'COLLOIDAL SILVER', '7440-22-4', '231-131-3', '83140', '{antimicrobial}', null, false, 0, 1379, 'eu_regulated'),
  ('commiphoraerythreaglabrescensgumextract', 'COMMIPHORA ERYTHREA GLABRESCENS GUM EXTRACT', '93686-00-1 / 100084-96-6', '297-649-7 / 309-134-7', '41425', '{perfuming}', 'III/183', false, 0, 1380, 'eu_regulated'),
  ('commiphoraerythreaglabrescensgumoil', 'COMMIPHORA ERYTHREA GLABRESCENS GUM OIL', '93686-00-1 / 100084-96-6', '297-649-7 / 309-134-7', '39375', '{perfuming}', 'III/183', false, 0, 1381, 'eu_regulated'),
  ('cornstarchacrylamidesodiumacrylatecopolymer', 'CORN STARCH/ACRYLAMIDE/SODIUM ACRYLATE COPOLYMER', null, null, '33045', '{antistatic,film-forming,hair-conditioning,hair-fixing,stabilising}', 'III/66', false, 0, 1382, 'eu_regulated'),
  ('cornamidedea', 'CORNAMIDE DEA', null, null, '55701', '{foam-boosting,surfactant,viscosity-controlling}', 'III/60', false, 0, 1383, 'eu_regulated'),
  ('cornamidecocamidedea', 'CORNAMIDE/COCAMIDE DEA', null, null, '55702', '{foam-boosting,surfactant,viscosity-controlling}', 'III/60', false, 0, 1384, 'eu_regulated'),
  ('cuminumcyminumfruitextract', 'CUMINUM CYMINUM FRUIT EXTRACT', '84775-51-9', '283-881-6', '41426', '{perfuming}', 'II/358 R1 III/156', false, 0, 1385, 'eu_regulated'),
  ('cuminumcyminumseedpowder', 'CUMINUM CYMINUM SEED POWDER', '84775-51-9', '283-881-6', '55615', '{skin-conditioning}', 'III/156', false, 0, 1386, 'eu_regulated'),
  ('cupressussempervirensbarkextract', 'CUPRESSUS SEMPERVIRENS BARK EXTRACT', '84696-07-1', '283-626-9', '55616', '{astringent,perfuming}', 'III/123', false, 0, 1387, 'eu_regulated'),
  ('cupressussempervirensfruitextract', 'CUPRESSUS SEMPERVIRENS FRUIT EXTRACT', '84696-07-1', '283-626-9', '55617', '{hair-conditioning,perfuming,skin-conditioning}', 'III/123', false, 0, 1388, 'eu_regulated'),
  ('cupressussempervirensleafextract', 'CUPRESSUS SEMPERVIRENS LEAF EXTRACT', '84696-07-1', '283-626-9', '41428', '{perfuming,skin-conditioning}', 'III/123', false, 0, 1389, 'eu_regulated'),
  ('cupressussempervirensleafoil', 'CUPRESSUS SEMPERVIRENS LEAF OIL', '84696-07-1', '283-626-9', '83058', '{masking,perfuming,skin-conditioning}', 'III/123', false, 0, 1390, 'eu_regulated'),
  ('cupressussempervirensleafwater', 'CUPRESSUS SEMPERVIRENS LEAF WATER', '84696-07-1', '283-626-9', '55618', '{skin-conditioning}', 'III/123', false, 0, 1391, 'eu_regulated'),
  ('cupressussempervirensleafnutstemoil', 'CUPRESSUS SEMPERVIRENS LEAF/NUT/STEM OIL', '84696-07-1 / 8013-86-3', '283-626-9 /-', '55619', '{emollient,masking,skin-conditioning}', 'III/123', false, 0, 1392, 'eu_regulated'),
  ('cupressussempervirensleafstemextract', 'CUPRESSUS SEMPERVIRENS LEAF/STEM EXTRACT', '84696-07-1', '283-626-9', '55620', '{skin-conditioning}', 'III/123', false, 0, 1393, 'eu_regulated'),
  ('cupressussempervirensseedextract', 'CUPRESSUS SEMPERVIRENS SEED EXTRACT', '84696-07-1', '283-626-9', '55621', '{perfuming,skin-conditioning}', 'III/123', false, 0, 1394, 'eu_regulated'),
  ('curcumin', 'CURCUMIN', '458-37-7', '207-280-5', '55538', '{antioxidant,cosmetic-colorant}', 'IV/114', false, 0, 1395, 'eu_regulated'),
  ('curryred', 'CURRY RED', '25956-17-6', '247-368-0', '33088', '{hair-dyeing}', 'III/191 IV/32', false, 0, 1396, 'eu_regulated'),
  ('daidzein', 'DAIDZEIN', '486-66-8', '207-635-4', '91424', '{skin-conditioning}', null, false, 0, 1397, 'eu_regulated'),
  ('daturastramoniumleafextract', 'DATURA STRAMONIUM LEAF EXTRACT', '84696-08-2', '283-627-4', '84665', '{skin-conditioning}', 'II/301', false, 0, 1398, 'eu_regulated'),
  ('dihematrimethylhexyldicarbamate', 'DI-HEMA TRIMETHYLHEXYL DICARBAMATE', '41137-60-4 / 72869-86-4', '- / 276-957-5', '55729', '{film-forming}', null, false, 0, 1399, 'eu_regulated'),
  ('diteacocamidediacetate', 'DI-TEA-COCAMIDE DIACETATE', null, null, '55977', '{chelating,cleansing,surfactant}', 'III/62', false, 0, 1400, 'eu_regulated'),
  ('diteaoleamidopeg2sulfosuccinate', 'DI-TEA-OLEAMIDO PEG-2 SULFOSUCCINATE', '85480-94-0', '287-374-0', '33711', '{cleansing,foam-boosting,hydrotrope,surfactant}', 'III/62', false, 0, 1401, 'eu_regulated'),
  ('diteapalmitoylaspartate', 'DI-TEA-PALMITOYL ASPARTATE', null, null, '33712', '{cleansing,surfactant}', 'III/62', false, 0, 1402, 'eu_regulated'),
  ('diaminopyrimidineoxide', 'DIAMINOPYRIMIDINE OXIDE', '74638-76-9', null, '33207', '{hair-conditioning,skin-conditioning}', 'III/93', false, 0, 1403, 'eu_regulated'),
  ('dibehenylmethylamine', 'DIBEHENYL METHYLAMINE', '61372-91-6', '262-740-2', '33220', '{antistatic,hair-conditioning}', 'III/62', false, 0, 1404, 'eu_regulated'),
  ('dibromohexamidineisethionate', 'DIBROMOHEXAMIDINE ISETHIONATE', '93856-83-8', '299-116-4', '33227', '{preservative}', 'V/15', false, 0, 1405, 'eu_regulated'),
  ('dibutyloxalate', 'DIBUTYL OXALATE', '2050-60-4', '218-092-8', '33231', '{chelating,hair-conditioning,plasticiser,solvent}', 'III/3', false, 0, 1406, 'eu_regulated'),
  ('dichlorobenzylalcohol', 'DICHLOROBENZYL ALCOHOL', '1777-82-8', '217-210-5', '33259', '{antimicrobial,preservative}', 'V/22', false, 0, 1407, 'eu_regulated'),
  ('dichlorophene', 'DICHLOROPHENE', '97-23-4', '202-567-1', '33262', '{antimicrobial,deodorant}', 'III/11', false, 0, 1408, 'eu_regulated'),
  ('dicocodimethylaminedilinoleate', 'DICOCODIMETHYLAMINE DILINOLEATE', null, null, '75684', '{emollient,emulsifying,hair-conditioning}', 'III/62', false, 0, 1409, 'eu_regulated'),
  ('diethylcaprylamide', 'DIETHYL CAPRYLAMIDE', '996-97-4', '213-639-7', '55840', '{masking,perfuming}', 'III/60', false, 0, 1410, 'eu_regulated'),
  ('diethyloxalate', 'DIETHYL OXALATE', '95-92-1', '202-464-1', '33280', '{chelating,hair-conditioning,masking,plasticiser,solvent}', 'III/3', false, 0, 1411, 'eu_regulated'),
  ('diethyleneglycoldimerdilinoleicacidcopolymer', 'DIETHYLENE GLYCOL/DIMER DILINOLEIC ACID COPOLYMER', null, null, '83114', '{film-forming,hair-conditioning,skin-conditioning,stabilising}', null, false, 0, 1412, 'eu_regulated'),
  ('diethyleneglycoldmapacrylamidepeg180hdicopolymer', 'DIETHYLENE GLYCOL/DMAP ACRYLAMIDE/PEG-180/HDI COPOLYMER', null, null, '55844', '{hair-conditioning,skin-conditioning,skin-protecting}', null, false, 0, 1413, 'eu_regulated'),
  ('dihydrogenatedtallowmethylamine', 'DIHYDROGENATED TALLOW METHYLAMINE', '61788-63-4', '262-991-8/627-132-7', '33337', '{emulsifying,hair-conditioning,surfactant}', 'III/62', false, 0, 1414, 'eu_regulated'),
  ('dihydroxyindole', 'DIHYDROXYINDOLE', '3131-52-0', '412-130-9', '33365', '{hair-dyeing}', 'Annex III/I/257 - Directive 2012/21/EU', false, 0, 1415, 'eu_regulated'),
  ('dihydroxyindolinehbr', 'DIHYDROXYINDOLINE HBR', '138937-28-7', '421-170-6', '55797', '{hair-dyeing}', 'III/204', false, 0, 1416, 'eu_regulated'),
  ('diisobutyloxalate', 'DIISOBUTYL OXALATE', '13784-89-9', '237-442-0', '33369', '{chelating,plasticiser,solvent}', 'III/3', false, 0, 1417, 'eu_regulated'),
  ('diisopropyloxalate', 'DIISOPROPYL OXALATE', '615-81-6', '210-448-0', '33377', '{chelating,plasticiser,solvent}', 'III/3', false, 0, 1418, 'eu_regulated'),
  ('dilithiumoxalate', 'DILITHIUM OXALATE', '553-91-3', '209-054-1', '33400', '{anticorrosive,chelating}', 'III/3', false, 0, 1419, 'eu_regulated'),
  ('dimethylbehenamine', 'DIMETHYL BEHENAMINE', '21542-96-1', '244-433-5', '33460', '{antistatic,hair-conditioning}', 'III/62', false, 0, 1420, 'eu_regulated'),
  ('dimethylcapramide', 'DIMETHYL CAPRAMIDE', '14433-76-2', '238-405-1', '55917', '{emulsion-stabilising,solvent}', 'III/60', false, 0, 1421, 'eu_regulated'),
  ('dimethylcocamine', 'DIMETHYL COCAMINE', '61788-93-0', '263-020-0', '33462', '{antistatic,emulsifying,emulsion-stabilising,hair-conditioning,surfactant}', 'III/62', false, 0, 1422, 'eu_regulated'),
  ('dimethylhydrogenatedtallowamine', 'DIMETHYL HYDROGENATED TALLOWAMINE', '61788-95-2', '263-022-1', '33469', '{antistatic,emulsifying,emulsion-stabilising,hair-conditioning}', 'III/62', false, 0, 1423, 'eu_regulated'),
  ('dimethyllauramine', 'DIMETHYL LAURAMINE', '112-18-5', '203-943-8', '33473', '{antistatic,hair-conditioning}', 'III/62', false, 0, 1424, 'eu_regulated'),
  ('dimethyllauraminedimerdilinoleate', 'DIMETHYL LAURAMINE DIMER DILINOLEATE', null, null, '75872', '{emollient,hair-conditioning,skin-conditioning}', 'III/62', false, 0, 1425, 'eu_regulated'),
  ('dimethyllauramineisostearate', 'DIMETHYL LAURAMINE ISOSTEARATE', '70729-87-2', '274-834-0', '33475', '{emollient,emulsion-stabilising,hair-conditioning,skin-conditioning}', 'III/62', false, 0, 1426, 'eu_regulated'),
  ('dimethyllauramineoleate', 'DIMETHYL LAURAMINE OLEATE', null, null, '75874', '{antistatic,hair-conditioning,skin-conditioning,viscosity-controlling}', 'III/62', false, 0, 1427, 'eu_regulated'),
  ('dimethylmyristamine', 'DIMETHYL MYRISTAMINE', '112-75-4', '204-002-4', '33480', '{antistatic,hair-conditioning}', 'III/62', false, 0, 1428, 'eu_regulated'),
  ('dimethyloxalate', 'DIMETHYL OXALATE', '553-90-2', '209-053-6', '33482', '{chelating,plasticiser,solvent}', 'III/3', false, 0, 1429, 'eu_regulated'),
  ('dimethylpalmitamine', 'DIMETHYL PALMITAMINE', '112-69-6', '203-997-2', '33486', '{antistatic,emulsifying,hair-conditioning}', 'III/62', false, 0, 1430, 'eu_regulated'),
  ('dimethylsoyamine', 'DIMETHYL SOYAMINE', '61788-91-8', '263-017-4', '33489', '{antistatic,emulsifying,hair-conditioning}', 'III/62', false, 0, 1431, 'eu_regulated'),
  ('dimethylstearamine', 'DIMETHYL STEARAMINE', '124-28-7', '204-694-8', '33490', '{antistatic,emulsifying,hair-conditioning}', 'III/62', false, 0, 1432, 'eu_regulated'),
  ('dimethyltallowamine', 'DIMETHYL TALLOWAMINE', '68814-69-7', '272-339-4', '33493', '{antistatic,emollient,emulsifying,hair-conditioning}', 'III/62', false, 0, 1433, 'eu_regulated'),
  ('dimethylolethylenethiourea', 'DIMETHYLOL ETHYLENE THIOUREA', '15534-95-9', '239-579-1', '33502', '{antimicrobial,hair-conditioning}', 'III/44', false, 0, 1434, 'eu_regulated'),
  ('dimethylpiperaziniumaminopyrazolopyridinehcl', 'DIMETHYLPIPERAZINIUM AMINOPYRAZOLOPYRIDINE HCL', '1256553-33-9', null, '94565', '{hair-dyeing}', null, false, 0, 1435, 'eu_regulated'),
  ('dimethyltolylamine', 'DIMETHYLTOLYLAMINE', '99-97-8', '202-805-4', '55929', '{nail-conditioning}', null, false, 0, 1436, 'eu_regulated'),
  ('dipeptide20hexapeptide40oligopeptide93rhpolypeptide68tetrapeptide35', 'DIPEPTIDE-20 HEXAPEPTIDE-40 OLIGOPEPTIDE-93 RH-POLYPEPTIDE-68 TETRAPEPTIDE-35', null, null, '89544', '{antioxidant,hair-conditioning,skin-conditioning}', 'II/416', false, 0, 1437, 'eu_regulated'),
  ('dipotassiumoxalate', 'DIPOTASSIUM OXALATE', '583-52-8', '209-506-8', '33555', '{anticorrosive,chelating}', 'III/3', false, 0, 1438, 'eu_regulated'),
  ('dipropyloxalate', 'DIPROPYL OXALATE', '615-98-5', '210-456-4', '33558', '{chelating,plasticiser,solvent}', 'III/3', false, 0, 1439, 'eu_regulated'),
  ('disodiumphenyldibenzimidazoletetrasulfonate', 'DISODIUM PHENYL DIBENZIMIDAZOLE TETRASULFONATE', '180898-37-7', null, '75792', '{uv-absorber,uv-filter}', 'VI/24', false, 0, 1440, 'eu_regulated'),
  ('disperseblack9', 'DISPERSE BLACK 9', '20721-50-0', '243-987-5', '75939', '{hair-dyeing}', 'Annex III/I/275 - Directive 2012/21/EU', false, 0, 1441, 'eu_regulated'),
  ('dispersered17', 'DISPERSE RED 17', '3179-89-3', '221-665-5', '33686', '{hair-dyeing}', null, false, 0, 1442, 'eu_regulated'),
  ('disperseviolet1', 'DISPERSE VIOLET 1', '128-95-0', '204-922-6', '33687', '{hair-dyeing}', null, false, 0, 1443, 'eu_regulated'),
  ('distearyldimethylaminedilinoleate', 'DISTEARYLDIMETHYLAMINE DILINOLEATE', null, null, '75961', '{antistatic,emollient,hair-conditioning}', 'III/62', false, 0, 1444, 'eu_regulated'),
  ('epsiloncaprolactonepegppg2334copolymer', 'EPSILON CAPROLACTONE PEG/PPG-23/34 COPOLYMER', null, null, '83156', '{emollient,hair-conditioning}', 'III/186', false, 0, 1445, 'eu_regulated'),
  ('ergocalciferol', 'ERGOCALCIFEROL', '50-14-6 / 1406-16-2', '200-014-9 / 215-797-2', '84565', '{skin-conditioning}', 'II/335', false, 0, 1446, 'eu_regulated'),
  ('estratetraenol', 'ESTRATETRAENOL', '1150-90-9', null, '82538', '{masking}', null, false, 0, 1447, 'eu_regulated'),
  ('ethanolaminedithiodiglycolate', 'ETHANOLAMINE DITHIODIGLYCOLATE', null, null, '75987', '{reducing}', 'III/61', false, 0, 1448, 'eu_regulated'),
  ('ethanolamineglycerophosphate', 'ETHANOLAMINE GLYCEROPHOSPHATE', '35907-34-7', null, '33798', '{skin-conditioning}', 'III/61', false, 0, 1449, 'eu_regulated'),
  ('ethanolaminethioglycolate', 'ETHANOLAMINE THIOGLYCOLATE', '126-97-6', '204-815-4', '33800', '{depilatory,hair-waving-or-straightening,reducing}', 'III/2a III/61', false, 0, 1450, 'eu_regulated'),
  ('ethylbenzoate', 'ETHYL BENZOATE', '93-89-0', '202-284-3', '33810', '{perfuming,preservative}', 'V/1a', false, 0, 1451, 'eu_regulated'),
  ('ethylcarbazidohyaluronaterhpolypeptide3', 'ETHYL CARBAZIDO HYALURONATE RH-POLYPEPTIDE-3', null, null, '95871', '{antioxidant,humectant}', null, false, 0, 1452, 'eu_regulated'),
  ('ethylcarbazidohyaluronaterhpolypeptide7', 'ETHYL CARBAZIDO HYALURONATE RH-POLYPEPTIDE-7', null, null, '94465', '{antioxidant,humectant}', null, false, 0, 1453, 'eu_regulated'),
  ('ethyllauroylarginatehcl', 'ETHYL LAUROYL ARGINATE HCL', '60372-77-2', '434-630-6', '56060', '{hair-conditioning,skin-conditioning}', 'III/197 V/58', false, 0, 1454, 'eu_regulated'),
  ('ethylpyrrolidone', 'ETHYL PYRROLIDONE', '2687-91-4', '220-250-6', '82478', '{solvent}', 'CMR 1B (repr 1B) Reg (EU) No 944/2013 - banned since 1st Jan 2015', false, 0, 1455, 'eu_regulated'),
  ('ethylthioglycolate', 'ETHYL THIOGLYCOLATE', '623-51-8', '210-800-3', '33850', '{depilatory,hair-waving-or-straightening,reducing}', 'III/2b', false, 0, 1456, 'eu_regulated'),
  ('ethylhexylethylhexanoate', 'ETHYLHEXYL ETHYLHEXANOATE', '7425-14-1', '231-057-1', '56015', '{emollient}', null, false, 0, 1457, 'eu_regulated'),
  ('eucalyptusglobulusleaftwigoil', 'EUCALYPTUS GLOBULUS LEAF/TWIG OIL', '84625-32-1', '283-406-2', '86457', '{masking,perfuming}', null, false, 0, 1458, 'eu_regulated'),
  ('eugeniacaryophyllusfloweroil', 'EUGENIA CARYOPHYLLUS FLOWER OIL', '8000-34-8 / 84961-50-2', '- / 284-638-7', '56031', '{masking}', null, false, 0, 1459, 'eu_regulated'),
  ('eugeniacaryophyllusleafoil', 'EUGENIA CARYOPHYLLUS LEAF OIL', '8015-97-2 / 8000-34-8 / 84961-50-2', '- / - / 284-638-7', '39967', '{masking,perfuming,skin-conditioning,tonic}', null, false, 0, 1460, 'eu_regulated'),
  ('eugeniacaryophyllusstemoil', 'EUGENIA CARYOPHYLLUS STEM OIL', '84961-50-2', '284-638-7', '39969', '{perfuming,skin-conditioning}', null, false, 0, 1461, 'eu_regulated'),
  ('everniafurfuracealichenextract', 'EVERNIA FURFURACEA LICHEN EXTRACT', '90028-67-4 / 68648-41-9 / 68917-40-8', '289-860-8 / - / -', '39973', '{perfuming}', 'III/92', false, 0, 1462, 'eu_regulated'),
  ('everniaprunastriextract', 'EVERNIA PRUNASTRI EXTRACT', '90028-68-5 / 9000-50-4 / 68917-10-2', '289-861-3 / - / -', '33916', '{perfuming}', 'III/91', true, 0, 1463, 'eu_regulated'),
  ('everniaprunastrilichenextract', 'EVERNIA PRUNASTRI LICHEN EXTRACT', '90028-68-5 / 9000-50-4 / 68917-10-2', '289-861-3 / - / -', '39974', '{perfuming}', 'III/91', false, 0, 1464, 'eu_regulated'),
  ('furfural', 'FURFURAL', '98-01-1', '202-627-7', '33965', '{solvent}', null, false, 0, 1465, 'eu_regulated'),
  ('gammaterpinene', 'GAMMA-TERPINENE', '99-85-4', '202-794-6', '41435', '{perfuming}', 'III/132', false, 0, 1466, 'eu_regulated'),
  ('gelatinlysinepolyacrylamidehydroxypropyltrimoniumchloride', 'GELATIN/LYSINE/POLYACRYLAMIDE HYDROXYPROPYLTRIMONIUM CHLORIDE', null, null, '33985', '{antistatic,hair-conditioning}', 'III/66', false, 0, 1467, 'eu_regulated'),
  ('genistein', 'GENISTEIN', '446-72-0', '207-174-9', '85188', '{skin-conditioning}', null, false, 0, 1468, 'eu_regulated'),
  ('geranial', 'GERANIAL', '141-27-5', '205-476-5', '41436', '{perfuming}', null, false, 0, 1469, 'eu_regulated'),
  ('glutaral', 'GLUTARAL', '111-30-8', '203-856-5', '34020', '{preservative}', 'V/48', false, 0, 1470, 'eu_regulated'),
  ('glycerylthioglycolate', 'GLYCERYL THIOGLYCOLATE', '30618-84-9', '250-264-8', '34112', '{hair-waving-or-straightening}', 'III/2b', false, 0, 1471, 'eu_regulated'),
  ('glyoxal', 'GLYOXAL', '107-22-2', '203-474-9', '34157', '{antimicrobial,perfuming}', 'III/194', false, 0, 1472, 'eu_regulated'),
  ('gold', 'GOLD', '7440-57-5', '231-165-9', '56471', '{cosmetic-colorant}', 'IV/133', false, 0, 1473, 'eu_regulated'),
  ('goldthioethylaminohyaluronicacid', 'GOLD THIOETHYLAMINO HYALURONIC ACID', null, null, '89536', '{skin-conditioning}', null, false, 0, 1474, 'eu_regulated'),
  ('guanine', 'GUANINE', '73-40-5', '200-799-8', '34175', '{opacifying}', 'IV/113', false, 0, 1475, 'eu_regulated'),
  ('hcblueno11', 'HC BLUE NO. 11', '23920-15-2', null, '34188', '{hair-dyeing}', 'III/196', false, 0, 1476, 'eu_regulated'),
  ('hcblueno12', 'HC BLUE NO. 12', '132885-85-9 / 104516-93-0', '407-020-2 / -', '34189', '{hair-dyeing}', 'III/225', false, 0, 1477, 'eu_regulated'),
  ('hcblueno14', 'HC BLUE NO. 14', '99788-75-7', '421-470-7', '34190', '{hair-dyeing}', 'Annex III/I/276 - Directive 2012/21/EU', false, 0, 1478, 'eu_regulated'),
  ('hcblueno15', 'HC BLUE NO. 15', '74578-10-2', '277-929-5', '56509', '{hair-dyeing}', null, false, 0, 1479, 'eu_regulated'),
  ('hcblueno17', 'HC BLUE NO. 17', '16517-75-2', null, '87521', '{hair-dyeing}', null, false, 0, 1480, 'eu_regulated'),
  ('hcblueno18', 'HC BLUE NO. 18', '852356-91-3', '1166834-57-6', '91428', '{}', null, false, 0, 1481, 'eu_regulated'),
  ('hcblueno2', 'HC BLUE NO. 2', '33229-34-4', '251-410-3', '34191', '{hair-dyeing}', 'III/247', false, 0, 1482, 'eu_regulated'),
  ('hcorangeno1', 'HC ORANGE NO. 1', '54381-08-7', '259-132-4', '34201', '{hair-dyeing}', 'Annex III/I/269 - Directive 2012/21/EU', false, 0, 1483, 'eu_regulated'),
  ('hcorangeno2', 'HC ORANGE NO. 2', '85765-48-6', '416-410-1', '34202', '{hair-dyeing}', 'III/208', false, 0, 1484, 'eu_regulated'),
  ('hcorangeno6', 'HC ORANGE NO. 6', '1449653-83-1', null, '91909', '{hair-dyeing}', null, false, 0, 1485, 'eu_regulated'),
  ('hcredno1', 'HC RED NO. 1', '2784-89-6', '220-494-3', '34204', '{hair-dyeing}', 'Annex III/I/270 - Directive 2012/21/EU', false, 0, 1486, 'eu_regulated'),
  ('hcredno10', 'HC RED NO. 10', '95576-89-9', null, '34205', '{hair-dyeing}', 'III/250', false, 0, 1487, 'eu_regulated'),
  ('hcredno11', 'HC RED NO. 11', '95576-92-4', null, '34206', '{hair-dyeing}', 'III/250', false, 0, 1488, 'eu_regulated'),
  ('hcredno13', 'HC RED NO. 13', '94158-13-1', '303-083-4', '34207', '{hair-dyeing}', 'III/237', false, 0, 1489, 'eu_regulated'),
  ('hcredno17', 'HC RED NO. 17', '1449471-67-3', null, '91910', '{hair-dyeing}', null, false, 0, 1490, 'eu_regulated'),
  ('hcredno18', 'HC RED NO. 18', null, null, '91430', '{hair-dyeing}', null, false, 0, 1491, 'eu_regulated'),
  ('hcredno3', 'HC RED NO. 3', '2871-01-4', '220-701-7', '34208', '{hair-dyeing}', null, false, 0, 1492, 'eu_regulated'),
  ('hcredno7', 'HC RED NO. 7', '24905-87-1', '246-521-9', '34209', '{hair-dyeing}', 'Annex III/I/266 - Directive 2012/21/EU', false, 0, 1493, 'eu_regulated'),
  ('hcvioletno1', 'HC VIOLET NO. 1', '82576-75-8', '417-600-7', '34212', '{hair-dyeing}', 'III/234', false, 0, 1494, 'eu_regulated'),
  ('hcvioletno2', 'HC VIOLET NO. 2', '104226-19-9', '410-910-3', '34213', '{hair-dyeing}', 'III/200', false, 0, 1495, 'eu_regulated'),
  ('hcyellowno10', 'HC YELLOW NO. 10', '109023-83-8', null, '34214', '{hair-dyeing}', 'III/231', false, 0, 1496, 'eu_regulated'),
  ('hcyellowno13', 'HC YELLOW NO. 13', '10442-83-8', '443-760-2', '34217', '{hair-dyeing}', 'Annex III/I/273 - Directive 2012/21/EU', false, 0, 1497, 'eu_regulated'),
  ('hcyellowno16', 'HC YELLOW NO. 16', '1184721-10-5', null, '91429', '{hair-dyeing}', null, false, 0, 1498, 'eu_regulated'),
  ('hcyellowno17', 'HC YELLOW NO. 17', '1450801-55-4', null, '91911', '{hair-dyeing}', 'III/300', false, 0, 1499, 'eu_regulated'),
  ('hcyellowno2', 'HC YELLOW NO. 2', '4926-55-0', '225-555-8', '34218', '{hair-dyeing}', 'Annex III/I/268 - Directive 2012/21/EU', false, 0, 1500, 'eu_regulated'),
  ('hcyellowno4', 'HC YELLOW NO. 4', '59820-43-8', '428-840-7', '76535', '{hair-dyeing}', 'Annex III/253', false, 0, 1501, 'eu_regulated'),
  ('hcyellowno7', 'HC YELLOW NO. 7', '104226-21-3', '146-420-6', '34222', '{hair-dyeing}', 'Annex III/I/272 - Directive 2012/21/EU', false, 0, 1502, 'eu_regulated'),
  ('hcyellowno9', 'HC YELLOW NO. 9', '86419-69-4', '415-480-1', '34224', '{hair-dyeing}', 'annex III/I/271 - Directive 2012/21/EU', false, 0, 1503, 'eu_regulated'),
  ('hema', 'HEMA', '868-77-9', '212-782-2', '56349', '{film-forming}', null, false, 0, 1504, 'eu_regulated'),
  ('hexadecanolactone', 'HEXADECANOLACTONE', '109-29-5', '203-662-0', '56367', '{masking,perfuming}', null, false, 0, 1505, 'eu_regulated'),
  ('hexamidine', 'HEXAMIDINE', '3811-75-4', null, '34259', '{preservative}', 'V/47', false, 0, 1506, 'eu_regulated'),
  ('hexamidinediisethionate', 'HEXAMIDINE DIISETHIONATE', '659-40-5', '211-533-5', '34260', '{antifoaming,emollient,preservative,skin-conditioning}', 'V/47', false, 0, 1507, 'eu_regulated'),
  ('hexamidinediparaben', 'HEXAMIDINE DIPARABEN', '93841-83-9', '299-055-3', '56372', '{preservative}', 'V/47', false, 0, 1508, 'eu_regulated'),
  ('hexamidineparaben', 'HEXAMIDINE PARABEN', null, null, '34261', '{preservative}', 'V/47', false, 0, 1509, 'eu_regulated'),
  ('hexetidine', 'HEXETIDINE', '141-94-6', '205-513-5', '34266', '{oral-care,preservative}', 'V/19', false, 0, 1510, 'eu_regulated'),
  ('hexylsalicylate', 'HEXYL SALICYLATE', '6259-76-3', '228-408-6', '76454', '{masking,perfuming}', null, false, 0, 1511, 'eu_regulated'),
  ('hydrogenatedpalmtrimoniumchloride', 'HYDROGENATED PALMTRIMONIUM CHLORIDE', null, null, '34377', '{antistatic,hair-conditioning,preservative}', 'V/44', false, 0, 1512, 'eu_regulated'),
  ('hydrogenatedtallowalkoniumchloride', 'HYDROGENATED TALLOWALKONIUM CHLORIDE', '61789-72-8', '263-081-3', '34401', '{antistatic,hair-conditioning,preservative}', 'III/65 V/54', false, 0, 1513, 'eu_regulated'),
  ('hydrogenatedtallowamidedea', 'HYDROGENATED TALLOWAMIDE DEA', '68440-32-4', '270-450-2', '34402', '{foam-boosting,stabilising,surfactant,viscosity-controlling}', 'III/60', false, 0, 1514, 'eu_regulated'),
  ('hydrogenatedtallowamine', 'HYDROGENATED TALLOWAMINE', '61788-45-2', '262-976-6', '34403', '{antistatic,emulsifying,stabilising,surfactant,viscosity-controlling}', 'III/61', false, 0, 1515, 'eu_regulated'),
  ('hydrogenatedtallowtrimoniumchloride', 'HYDROGENATED TALLOWTRIMONIUM CHLORIDE', '61788-78-1', '263-005-9', '34409', '{antistatic,hair-conditioning,preservative,surfactant}', 'V/44', false, 0, 1516, 'eu_regulated'),
  ('hydroquinone', 'HYDROQUINONE', '123-31-9', '204-617-8', '76687', '{stabilising}', 'II/1339 III/14', false, 0, 1517, 'eu_regulated'),
  ('hydroxyanthraquinoneaminopropylmethylmorpholiniummethosulfate', 'HYDROXYANTHRAQUINONE-AMINOPROPYL METHYL MORPHOLINIUM METHOSULFATE', '38866-20-5', '254-161-9', '34478', '{hair-dyeing}', null, false, 0, 1518, 'eu_regulated'),
  ('hydroxybenzomorpholine', 'HYDROXYBENZOMORPHOLINE', '26021-57-8', '247-415-5', '34480', '{hair-dyeing}', 'III/230', false, 0, 1519, 'eu_regulated'),
  ('hydroxyethoxyaminopyrazolopyridinehcl', 'HYDROXYETHOXY AMINOPYRAZOLOPYRIDINE HCL', '1079221-49-0', '695-745-7', '90628', '{hair-dyeing}', 'III/302', false, 0, 1520, 'eu_regulated'),
  ('hydroxyethylisostearyloxyisopropanolamine', 'HYDROXYETHYL ISOSTEARYLOXY ISOPROPANOLAMINE', '158314-47-7', null, '85032', '{emulsion-stabilising,skin-conditioning}', 'III/61', false, 0, 1521, 'eu_regulated'),
  ('hydroxyethyl2nitroptoluidine', 'HYDROXYETHYL-2-NITRO-P-TOLUIDINE', '100418-33-5', '408-090-7', '34508', '{hair-dyeing}', 'III/221', false, 0, 1522, 'eu_regulated'),
  ('hydroxyethyl34methylenedioxyanilinehcl', 'HYDROXYETHYL-3,4-METHYLENEDIOXYANILINE HCL', '94158-14-2', '303-085-5', '34509', '{hair-dyeing}', 'III/246', false, 0, 1523, 'eu_regulated'),
  ('hydroxyethylpphenylenediaminesulfate', 'HYDROXYETHYL-P-PHENYLENEDIAMINE SULFATE', '93841-25-9', '298-995-1', '34513', '{hair-dyeing}', 'Annex III/I/256 - Directive 2012/21/EU', false, 0, 1524, 'eu_regulated'),
  ('imidazole', 'IMIDAZOLE', '288-32-4', '206-019-2', '34566', '{buffering}', null, false, 0, 1525, 'eu_regulated'),
  ('indigoferatinctorialeafpowder', 'INDIGOFERA TINCTORIA LEAF POWDER', '84775-63-3', '283-892-6', '56712', '{skin-conditioning}', null, false, 0, 1526, 'eu_regulated'),
  ('iodinetrichloride', 'IODINE TRICHLORIDE', '865-44-1', '212-739-8', '56725', '{oral-care}', null, false, 0, 1527, 'eu_regulated'),
  ('isatin', 'ISATIN', '91-56-5', '202-077-8', '56779', '{hair-dyeing}', 'Annex III/I/260 - Directive 2012/21/EU', false, 0, 1528, 'eu_regulated'),
  ('isoamylallylglycolate', 'ISOAMYL ALLYLGLYCOLATE', '67634-00-8', '266-803-5', '56785', '{masking,perfuming}', 'III/147', false, 0, 1529, 'eu_regulated'),
  ('isobergamate', 'ISOBERGAMATE', '68683-20-5', '272-066-0', '40327', '{perfuming}', 'III/170', false, 0, 1530, 'eu_regulated'),
  ('isobutylbenzoate', 'ISOBUTYL BENZOATE', '120-50-3', '204-401-3', '34602', '{perfuming,preservative,solvent}', 'V/1a', false, 0, 1531, 'eu_regulated'),
  ('isocyclogeraniol', 'ISOCYCLOGERANIOL', '68527-77-5', '271-282-2', '40360', '{perfuming}', 'III/176', false, 0, 1532, 'eu_regulated'),
  ('isooctylthioglycolate', 'ISOOCTYL THIOGLYCOLATE', '25103-09-7', '246-613-9', '34671', '{hair-waving-or-straightening}', 'III/2b', false, 0, 1533, 'eu_regulated'),
  ('isopropanolamine', 'ISOPROPANOLAMINE', '78-96-6', '201-162-7', '34676', '{buffering}', 'III/61', false, 0, 1534, 'eu_regulated'),
  ('isopropanolaminelanolate', 'ISOPROPANOLAMINE LANOLATE', '85536-46-5', '287-529-2', '34677', '{cleansing}', 'III/61', false, 0, 1535, 'eu_regulated'),
  ('isopropylbenzoate', 'ISOPROPYL BENZOATE', '939-48-0', '213-361-6', '34684', '{perfuming,preservative}', 'V/1a', false, 0, 1536, 'eu_regulated'),
  ('isopropylthioglycolate', 'ISOPROPYL THIOGLYCOLATE', '7383-61-1', '230-956-6', '34707', '{hair-waving-or-straightening}', 'III/2b', false, 0, 1537, 'eu_regulated'),
  ('isopropylamine', 'ISOPROPYLAMINE', '75-31-0', '200-860-9', '34709', '{buffering}', 'III/61', false, 0, 1538, 'eu_regulated'),
  ('isopropylaminedodecylbenzenesulfonate', 'ISOPROPYLAMINE DODECYLBENZENESULFONATE', '26264-05-1', '247-556-2', '34710', '{cleansing,surfactant}', 'III/61', false, 0, 1539, 'eu_regulated'),
  ('isostearamidedea', 'ISOSTEARAMIDE DEA', '52794-79-3', '258-193-4', '34717', '{antistatic,foam-boosting,surfactant,viscosity-controlling}', 'III/60', false, 0, 1540, 'eu_regulated'),
  ('juniperusvirginianawoodoil', 'JUNIPERUS VIRGINIANA WOOD OIL', '85085-41-2', '285-370-3', '39767', '{perfuming}', null, false, 0, 1541, 'eu_regulated'),
  ('kojicacid', 'KOJIC ACID', '501-30-4', '207-922-4', '34801', '{antioxidant}', null, false, 0, 1542, 'eu_regulated'),
  ('lactamidedea', 'LACTAMIDE DEA', null, null, '57841', '{skin-conditioning}', null, false, 0, 1543, 'eu_regulated'),
  ('lactobacilluslaccalciumphosphorousmagnesiumzincferment', 'LACTOBACILLUS LAC/CALCIUM/PHOSPHOROUS/MAGNESIUM/ZINC FERMENT', null, null, '34817', '{skin-protecting}', 'III/24', false, 0, 1544, 'eu_regulated'),
  ('lactobacillusmilkmanganesezincfermentlysate', 'LACTOBACILLUS/MILK/MANGANESE/ZINC FERMENT LYSATE', null, null, '58023', '{skin-conditioning}', 'III/24', false, 0, 1545, 'eu_regulated'),
  ('lactoflavin', 'LACTOFLAVIN', '83-88-5', '201-507-1', '34829', '{cosmetic-colorant,hair-dyeing}', 'IV/145', false, 0, 1546, 'eu_regulated'),
  ('lanolinamidedea', 'LANOLINAMIDE DEA', '85408-88-4', '287-051-4', '34864', '{emulsifying,emulsion-stabilising,surfactant,viscosity-controlling}', 'III/60', false, 0, 1547, 'eu_regulated'),
  ('lauralkoniumbromide', 'LAURALKONIUM BROMIDE', '7281-04-1', '230-698-4', '34872', '{antistatic,preservative}', 'V/54', false, 0, 1548, 'eu_regulated'),
  ('lauralkoniumchloride', 'LAURALKONIUM CHLORIDE', '139-07-1', '205-351-5', '34873', '{antistatic,preservative}', 'V/54', false, 0, 1549, 'eu_regulated'),
  ('lauramidedea', 'LAURAMIDE DEA', '120-40-1', '204-393-1', '34875', '{antistatic,foam-boosting,surfactant,viscosity-controlling}', 'III/60', false, 0, 1550, 'eu_regulated'),
  ('lauramidedipa', 'LAURAMIDE DIPA', '54914-38-4', '259-395-5 (I)', '91560', '{emulsion-stabilising,hair-conditioning}', 'III/60', false, 0, 1551, 'eu_regulated'),
  ('lauramidemyristamidedea', 'LAURAMIDE/MYRISTAMIDE DEA', '97926-10-8', '308-224-3', '34878', '{antistatic,foam-boosting,surfactant,viscosity-controlling}', 'III/60', false, 0, 1552, 'eu_regulated'),
  ('laurtrimoniumbromide', 'LAURTRIMONIUM BROMIDE', '1119-94-4', '214-290-3', '34944', '{antistatic,hair-conditioning,preservative}', 'V/44', false, 0, 1553, 'eu_regulated'),
  ('laurtrimoniumchloride', 'LAURTRIMONIUM CHLORIDE', '112-00-5', '203-927-0', '34945', '{antistatic,emulsifying,preservative}', 'V/44', false, 0, 1554, 'eu_regulated'),
  ('lauryldimethiconepeg10phosphate', 'LAURYL DIMETHICONE PEG-10 PHOSPHATE', null, null, '83151', '{emollient,emulsifying,surfactant}', 'III/186', false, 0, 1555, 'eu_regulated'),
  ('lauryldimethiconepeg15crosspolymer', 'LAURYL DIMETHICONE PEG-15 CROSSPOLYMER', null, null, '56965', '{emulsifying,surfactant,viscosity-controlling}', 'III/186', false, 0, 1556, 'eu_regulated'),
  ('lauryldimethylaminecyclocarboxypropyloleate', 'LAURYL DIMETHYLAMINE CYCLOCARBOXYPROPYLOLEATE', null, null, '34957', '{antistatic,hair-conditioning}', 'III/62', false, 0, 1557, 'eu_regulated'),
  ('lavandulaangustifoliaflowerleafstemextract', 'LAVANDULA ANGUSTIFOLIA FLOWER/LEAF/STEM EXTRACT', '90063-37-9 / 84776-65-8', '289-995-2 / 283-994-0', '84226', '{flavouring,masking,oral-care,perfuming,skin-conditioning}', null, false, 0, 1558, 'eu_regulated'),
  ('lavandulahybridaextract', 'LAVANDULA HYBRIDA EXTRACT', '91722-69-9', '294-470-6', '34991', '{emollient}', null, false, 0, 1559, 'eu_regulated'),
  ('lavandulahybridaflowerextract', 'LAVANDULA HYBRIDA FLOWER EXTRACT', '91722-69-9', '294-470-6', '84113', '{masking}', null, false, 0, 1560, 'eu_regulated'),
  ('lavandulaintermediaextract', 'LAVANDULA INTERMEDIA EXTRACT', '92623-76-2', '296-408-3', '57063', '{masking}', null, false, 0, 1561, 'eu_regulated'),
  ('lavandulaintermediaflowerleafstemextract', 'LAVANDULA INTERMEDIA FLOWER/LEAF/STEM EXTRACT', '92623-76-2', '296-408-3', '85223', '{flavouring,masking,oral-care,perfuming}', null, false, 0, 1562, 'eu_regulated'),
  ('lavandulaintermediaflowerleafstemoil', 'LAVANDULA INTERMEDIA FLOWER/LEAF/STEM OIL', '92623-76-2', '296-408-3', '82827', '{perfuming}', null, false, 0, 1563, 'eu_regulated'),
  ('lecithinamidedea', 'LECITHINAMIDE DEA', '91053-51-9', '293-317-0', '34996', '{antistatic,foam-boosting,hair-conditioning,viscosity-controlling}', 'III/60', false, 0, 1564, 'eu_regulated'),
  ('linoleamidedea', 'LINOLEAMIDE DEA', '56863-02-6', '260-410-2', '35019', '{antistatic,foam-boosting,hair-conditioning,viscosity-controlling}', 'III/60', false, 0, 1565, 'eu_regulated'),
  ('liquidambarorientalisbalsamoil', 'LIQUIDAMBAR ORIENTALIS BALSAM OIL', '94891-27-7', '305-627-6', '41452', '{perfuming}', 'III/180', false, 0, 1566, 'eu_regulated'),
  ('liquidambarorientalisresinextract', 'LIQUIDAMBAR ORIENTALIS RESIN EXTRACT', '94891-27-7', '305-627-6', '86682', '{skin-conditioning}', 'III/180', false, 0, 1567, 'eu_regulated'),
  ('liquidambarstyracifluabalsamextract', 'LIQUIDAMBAR STYRACIFLUA BALSAM EXTRACT', '94891-28-8 / 8046-19-3', '305-628-1 / 232-458-4', '41453', '{perfuming}', 'III/181', false, 0, 1568, 'eu_regulated'),
  ('liquidambarstyracifluaoil', 'LIQUIDAMBAR STYRACIFLUA OIL', '8046-19-3 / 94891-28-8', '232-458-4 / 305-628-1', '57304', '{masking,perfuming}', 'III/181', false, 0, 1569, 'eu_regulated'),
  ('lithiumhydroxide', 'LITHIUM HYDROXIDE', '1310-65-2', '215-183-4', '35038', '{buffering,hair-waving-or-straightening}', 'III/15b', false, 0, 1570, 'eu_regulated'),
  ('lithiumsulfide', 'LITHIUM SULFIDE', '12136-58-2', '235-228-1', '35043', '{depilatory}', 'III/23', false, 0, 1571, 'eu_regulated'),
  ('lycopene', 'LYCOPENE', '502-65-8', '207-949-1', '57466', '{antioxidant}', 'IV/110', false, 0, 1572, 'eu_regulated'),
  ('lysophosphatidylethanolamine', 'LYSOPHOSPHATIDYLETHANOLAMINE', null, null, '57474', '{skin-conditioning}', 'III/61', false, 0, 1573, 'eu_regulated'),
  ('maminophenolhcl', 'M-AMINOPHENOL HCL', '51-81-0', '200-125-2', '35148', '{hair-dyeing}', 'III/217', false, 0, 1574, 'eu_regulated'),
  ('maminophenolsulfate', 'M-AMINOPHENOL SULFATE', '68239-81-6', '269-475-1', '35149', '{hair-dyeing}', 'III/217', false, 0, 1575, 'eu_regulated'),
  ('magnesiumascorbylborate', 'MAGNESIUM ASCORBYLBORATE', null, null, '85162', '{antioxidant,humectant,skin-conditioning}', null, false, 0, 1576, 'eu_regulated'),
  ('magnesiumbenzoate', 'MAGNESIUM BENZOATE', '553-70-8', '209-045-2', '35084', '{preservative}', 'V/1a', false, 0, 1577, 'eu_regulated'),
  ('magnesiumfluoride', 'MAGNESIUM FLUORIDE', '7783-40-6', '231-995-1', '35091', '{antiplaque,oral-care}', 'III/56', false, 0, 1578, 'eu_regulated'),
  ('magnesiumperoxide', 'MAGNESIUM PEROXIDE', '1335-26-8 / 14452-57-4', '215-627-7 / 238-438-1', '35114', '{oxidising}', 'III/12', false, 0, 1579, 'eu_regulated'),
  ('magnesiumpropionate', 'MAGNESIUM PROPIONATE', '557-27-7', '209-166-0', '35116', '{preservative}', 'V/2', false, 0, 1580, 'eu_regulated'),
  ('magnesiumsalicylate', 'MAGNESIUM SALICYLATE', '18917-89-0', '242-669-3', '35117', '{preservative}', 'V/3', false, 0, 1581, 'eu_regulated'),
  ('magnesiumsulfide', 'MAGNESIUM SULFIDE', '12032-36-9', '234-771-1', '35122', '{depilatory}', 'III/23', false, 0, 1582, 'eu_regulated'),
  ('magnesiumthioglycolate', 'MAGNESIUM THIOGLYCOLATE', '63592-16-5', '264-358-1', '35124', '{depilatory,hair-waving-or-straightening,reducing}', 'III/2a', false, 0, 1583, 'eu_regulated'),
  ('magnesiumteacocosulfate', 'MAGNESIUM/TEA-COCO-SULFATE', '226994-99-6', null, '35127', '{surfactant}', 'III/62', false, 0, 1584, 'eu_regulated'),
  ('meaophenylphenate', 'MEA O-PHENYLPHENATE', '84145-04-0', '282-227-7', '35179', '{preservative}', 'III/61 V/7', false, 0, 1585, 'eu_regulated'),
  ('meappg6laureth7carboxylate', 'MEA PPG-6 LAURETH-7 CARBOXYLATE', null, null, '77990', '{cleansing,surfactant}', 'III/61', false, 0, 1586, 'eu_regulated'),
  ('meabenzoate', 'MEA-BENZOATE', '4337-66-0', '224-387-2', '35180', '{preservative}', 'V/1a III/61', false, 0, 1587, 'eu_regulated'),
  ('meabiotinate', 'MEA-BIOTINATE', null, null, '57758', '{skin-conditioning}', 'III/61', false, 0, 1588, 'eu_regulated'),
  ('meaborate', 'MEA-BORATE', '10377-81-8', '233-829-3', '35181', '{buffering}', 'III/1a III/61', false, 0, 1589, 'eu_regulated'),
  ('meacocoate', 'MEA-COCOATE', '66071-80-5', '266-105-0', '57759', '{surfactant}', 'III/61', false, 0, 1590, 'eu_regulated'),
  ('meadicetearylphosphate', 'MEA-DICETEARYL PHOSPHATE', null, null, '35182', '{surfactant}', 'III/61', false, 0, 1591, 'eu_regulated'),
  ('meahydrolyzedcollagen', 'MEA-HYDROLYZED COLLAGEN', null, null, '77984', '{hair-conditioning,skin-conditioning}', 'III/61', false, 0, 1592, 'eu_regulated'),
  ('meahydrolyzedsilk', 'MEA-HYDROLYZED SILK', null, null, '35184', '{hair-conditioning,skin-conditioning}', 'III/61', false, 0, 1593, 'eu_regulated'),
  ('mealaurethsulfate', 'MEA-LAURETH SULFATE', '68184-04-3', null, '35186', '{cleansing,surfactant}', 'III/61', false, 0, 1594, 'eu_regulated'),
  ('mealaureth6carboxylate', 'MEA-LAURETH-6 CARBOXYLATE', null, null, '77988', '{cleansing,emulsifying,surfactant}', 'III/61', false, 0, 1595, 'eu_regulated'),
  ('mealaurylsulfate', 'MEA-LAURYL SULFATE', '4722-98-9', '225-214-3', '35188', '{cleansing,surfactant}', 'III/61', false, 0, 1596, 'eu_regulated'),
  ('meappg8steareth7carboxylate', 'MEA-PPG-8-STEARETH-7 CARBOXYLATE', null, null, '77991', '{cleansing,emulsifying}', 'III/61', false, 0, 1597, 'eu_regulated'),
  ('measulfite', 'MEA-SULFITE', '13427-63-9', '236-546-3', '57763', '{hair-fixing}', 'III/61', false, 0, 1598, 'eu_regulated'),
  ('meathiolactate', 'MEA-THIOLACTATE', '54266-38-5', '259-050-9', '35192', '{hair-waving-or-straightening}', 'III/61', false, 0, 1599, 'eu_regulated'),
  ('meaundecylenate', 'MEA-UNDECYLENATE', '56532-40-2', '260-247-7', '35193', '{cleansing,preservative}', 'V/18 III/61', false, 0, 1600, 'eu_regulated'),
  ('mesyloxybenzylisobutylbenzenesulfonamide', 'MESYLOXYBENZYL ISOBUTYLBENZENESULFONAMIDE', '853758-16-4', null, '88434', '{skin-conditioning}', 'II/307', false, 0, 1601, 'eu_regulated'),
  ('methenamine', 'METHENAMINE', '100-97-0', '202-905-8', '35256', '{preservative}', 'V/30', false, 0, 1602, 'eu_regulated'),
  ('methoxypeg100polyepsiloncaprolactone', 'METHOXY PEG-100/POLYEPSILON CAPROLACTONE', null, null, '57951', '{humectant,surfactant}', 'III/186', false, 0, 1603, 'eu_regulated'),
  ('methoxypeg114polyepsiloncaprolactone', 'METHOXY PEG-114/POLYEPSILON CAPROLACTONE', null, null, '57952', '{buffering,film-forming,hair-conditioning}', 'III/186', false, 0, 1604, 'eu_regulated'),
  ('methoxyethylacrylate', 'METHOXYETHYL ACRYLATE', '3121-61-7', '221-499-3 (I)', '94080', '{film-forming}', null, false, 0, 1605, 'eu_regulated'),
  ('methoxypropylaminocyclohexenylideneethoxyethylcyanoacetate', 'METHOXYPROPYLAMINO CYCLOHEXENYLIDENE ETHOXYETHYLCYANOACETATE', null, null, '89733', '{stabilising,uv-filter}', null, false, 0, 1606, 'eu_regulated'),
  ('methylalcohol', 'METHYL ALCOHOL', '67-56-1', '200-659-6', '35275', '{denaturant,solvent}', 'III/52', false, 0, 1607, 'eu_regulated'),
  ('methyldicocamine', 'METHYL DICOCAMINE', '61788-62-3', '262-990-2', '35286', '{antistatic}', 'III/62', false, 0, 1608, 'eu_regulated'),
  ('methyldiethanolamine', 'METHYL DIETHANOLAMINE', '105-59-9', '203-312-7', '88437', '{film-forming}', 'II/411', false, 0, 1609, 'eu_regulated'),
  ('methylpyrrolidone', 'METHYL PYRROLIDONE', '872-50-4', '212-828-1', '35322', '{solvent}', 'CMR1B', false, 0, 1610, 'eu_regulated'),
  ('methylthioglycolate', 'METHYL THIOGLYCOLATE', '2365-48-2', '219-121-7', '35328', '{hair-waving-or-straightening}', 'III/2b', false, 0, 1611, 'eu_regulated'),
  ('methylenediphenyldiisocyanate', 'METHYLENE DIPHENYL DIISOCYANATE', '101-68-8', '202-966-0', '95289', '{}', 'CMR2', false, 0, 1612, 'eu_regulated'),
  ('methyleneglycol', 'METHYLENE GLYCOL', '463-57-0', '207-339-5', '86678', '{antimicrobial,nail-conditioning}', null, false, 0, 1613, 'eu_regulated'),
  ('methylheptadienone', 'METHYLHEPTADIENONE', '1604-28-0', '216-507-7', '41459', '{perfuming}', 'III/178', false, 0, 1614, 'eu_regulated'),
  ('methylimidazoliumpropylpphenylenediaminehcl', 'METHYLIMIDAZOLIUMPROPYL P-PHENYLENEDIAMINE HCL', null, null, '94210', '{hair-dyeing}', null, false, 0, 1615, 'eu_regulated'),
  ('methylthiophenylmorpholinoisobutanone', 'METHYLTHIOPHENYL MORPHOLINO ISOBUTANONE', '71868-10-5', '400-600-6', '93153', '{binding}', null, false, 0, 1616, 'eu_regulated'),
  ('minkamidedea', 'MINKAMIDE DEA', '124046-27-1', null, '35370', '{foam-boosting,surfactant}', 'III/60', false, 0, 1617, 'eu_regulated'),
  ('minoxidilhyaluronamide', 'MINOXIDIL HYALURONAMIDE', null, null, '94509', '{humectant}', null, false, 0, 1618, 'eu_regulated'),
  ('minoxidiloxothiazolidinecarboxylate', 'MINOXIDIL OXOTHIAZOLIDINECARBOXYLATE', null, null, '93146', '{hair-conditioning,hair-fixing}', null, false, 0, 1619, 'eu_regulated'),
  ('minoxidilsuccinoyldecapeptide18', 'MINOXIDIL SUCCINOYL DECAPEPTIDE-18', null, null, '95016', '{skin-conditioning}', null, false, 0, 1620, 'eu_regulated'),
  ('minoxidilsuccinoyloligopeptide143', 'MINOXIDIL SUCCINOYL OLIGOPEPTIDE-143', null, null, '95017', '{skin-conditioning}', null, false, 0, 1621, 'eu_regulated'),
  ('mipac1215parethsulfate', 'MIPA C12-15 PARETH SULFATE', null, null, '76975', '{cleansing,surfactant}', 'III/61', false, 0, 1622, 'eu_regulated'),
  ('mipaborate', 'MIPA-BORATE', '68003-13-4', '268-109-8', '35377', '{viscosity-controlling}', 'III/1a III/61', false, 0, 1623, 'eu_regulated'),
  ('mipadodecylbenzenesulfonate', 'MIPA-DODECYLBENZENESULFONATE', '54590-52-2 / 42504-46-1', '259-249-0', '76977', '{cleansing,surfactant}', 'III/61', false, 0, 1624, 'eu_regulated'),
  ('mipalaurethsulfate', 'MIPA-LAURETH SULFATE', '83016-76-6 / 9062-04-8', null, '76978', '{cleansing,surfactant}', 'III/61', false, 0, 1625, 'eu_regulated'),
  ('mipalaurylsulfate', 'MIPA-LAURYL SULFATE', '21142-28-9', '244-238-5', '35380', '{cleansing,surfactant}', 'III/61', false, 0, 1626, 'eu_regulated'),
  ('mipamyristate', 'MIPA-MYRISTATE', null, null, '56881', '{foam-boosting,surfactant,viscosity-controlling}', 'III/61', false, 0, 1627, 'eu_regulated'),
  ('muskketone', 'MUSK KETONE', '81-14-1', '201-328-9', '35408', '{masking,perfuming}', 'III/97', false, 0, 1628, 'eu_regulated'),
  ('muskxylene', 'MUSK XYLENE', '81-15-2', '201-329-4', '56999', '{masking,perfuming}', 'III/96', false, 0, 1629, 'eu_regulated'),
  ('myristalkoniumchloride', 'MYRISTALKONIUM CHLORIDE', '139-08-2', '205-352-0', '35430', '{preservative}', 'V/54', false, 0, 1630, 'eu_regulated'),
  ('myristalkoniumsaccharinate', 'MYRISTALKONIUM SACCHARINATE', '23661-75-8', '245-813-3', '35431', '{preservative}', 'V/54', false, 0, 1631, 'eu_regulated'),
  ('myristamidedea', 'MYRISTAMIDE DEA', '7545-23-5', '231-426-7', '35432', '{antistatic,foam-boosting,viscosity-controlling}', 'III/60', false, 0, 1632, 'eu_regulated'),
  ('myristamidedipa', 'MYRISTAMIDE DIPA', '83270-36-4', '280-357-9 (I)', '94232', '{cleansing,foam-boosting,surfactant}', null, false, 0, 1633, 'eu_regulated'),
  ('myroxylonbalsamumpereiraebalsamextract', 'MYROXYLON BALSAMUM PEREIRAE BALSAM EXTRACT', '8007-00-9', '232-352-8', '40853', '{perfuming}', 'III/154', false, 0, 1634, 'eu_regulated'),
  ('myroxylonbalsamumpereiraebalsamoil', 'MYROXYLON BALSAMUM PEREIRAE BALSAM OIL', '8007-00-9', '232-352-8', '40854', '{perfuming}', 'III/154', false, 0, 1635, 'eu_regulated'),
  ('myroxylonpereiraeoil', 'MYROXYLON PEREIRAE OIL', '8007-00-9', '232-352-8', '57204', '{masking}', 'II/1136 (when used as a fragrance ingredient)', false, 0, 1636, 'eu_regulated'),
  ('myrtrimoniumbromide', 'MYRTRIMONIUM BROMIDE', '1119-97-7', '214-291-9', '35469', '{preservative}', 'V/44', false, 0, 1637, 'eu_regulated'),
  ('nnbis2hydroxyethyl2nitropphenylenediamine', 'N, N''-BIS(2-HYDROXYETHYL)-2-NITRO-P-PHENYLENEDIAMINE', '84041-77-0', '281-856-4', '35473', '{hair-dyeing}', null, false, 0, 1638, 'eu_regulated'),
  ('nnbis2hydroxyethylpphenylenediaminesulfate', 'N, N-BIS(2-HYDROXYETHYL)-P-PHENYLENEDIAMINE SULFATE', '54381-16-7', '259-134-5', '57209', '{hair-dyeing}', 'III/I/253 - Directive 2012/21/EU', false, 0, 1639, 'eu_regulated'),
  ('narcissusjonquillaextract', 'NARCISSUS JONQUILLA EXTRACT', '90064-25-8', '290-086-8', '35480', '{tonic}', null, false, 0, 1640, 'eu_regulated'),
  ('narcissuspoeticusextract', 'NARCISSUS POETICUS EXTRACT', null, null, '90499', '{skin-protecting}', null, false, 0, 1641, 'eu_regulated'),
  ('narcissuspseudonarcissusflowerextract', 'NARCISSUS PSEUDO-NARCISSUS FLOWER EXTRACT', '90064-27-0', '290-088-9', '57318', '{skin-conditioning}', null, false, 0, 1642, 'eu_regulated'),
  ('nematoderhpolypeptide47', 'NEMATODE RH-POLYPEPTIDE-47', null, null, '94298', '{emollient,humectant,skin-conditioning}', 'II/416', false, 0, 1643, 'eu_regulated'),
  ('neral', 'NERAL', '106-26-3', '203-379-2', '41460', '{perfuming}', null, false, 0, 1644, 'eu_regulated'),
  ('nitromethane', 'NITROMETHANE', '75-52-5', '200-876-6', '35508', '{anticorrosive}', 'III/18', false, 0, 1645, 'eu_regulated'),
  ('ophenylphenol', 'O-PHENYLPHENOL', '90-43-7', '201-993-5', '35733', '{preservative}', 'V/7', false, 0, 1646, 'eu_regulated'),
  ('octadecenylammoniumfluoride', 'OCTADECENYL-AMMONIUM FLUORIDE', null, null, '35583', '{antiplaque,oral-care}', 'III/39', false, 0, 1647, 'eu_regulated'),
  ('oleamidedea', 'OLEAMIDE DEA', '93-83-4', '202-281-7', '35649', '{antistatic,foam-boosting,viscosity-controlling}', 'III/60', false, 0, 1648, 'eu_regulated'),
  ('oleamidedipa', 'OLEAMIDE DIPA', null, null, '82612', '{emulsifying,surfactant,viscosity-controlling}', 'III/60', false, 0, 1649, 'eu_regulated'),
  ('oleamine', 'OLEAMINE', '112-90-3', '204-015-5/627-034-4', '35663', '{antistatic}', 'III/61', false, 0, 1650, 'eu_regulated'),
  ('oligopeptide107rhpolypeptide1', 'OLIGOPEPTIDE-107 RH-POLYPEPTIDE-1', null, null, '93193', '{skin-conditioning}', 'II/416', false, 0, 1651, 'eu_regulated'),
  ('oligopeptide123rhpolypeptide1', 'OLIGOPEPTIDE-123 RH-POLYPEPTIDE-1', null, null, '93192', '{skin-conditioning}', 'II/416', false, 0, 1652, 'eu_regulated'),
  ('oligopeptide123rhpolypeptide7', 'OLIGOPEPTIDE-123 RH-POLYPEPTIDE-7', null, null, '93191', '{skin-conditioning}', 'II/416', false, 0, 1653, 'eu_regulated'),
  ('oligopeptide127rhpolypeptide7', 'OLIGOPEPTIDE-127 RH-POLYPEPTIDE-7', null, null, '93673', '{emollient,skin-conditioning}', 'II/416', false, 0, 1654, 'eu_regulated'),
  ('olivamidedea', 'OLIVAMIDE DEA', '97043-79-3', '306-328-3', '35721', '{foam-boosting,surfactant}', 'III/60', false, 0, 1655, 'eu_regulated'),
  ('opopanaxchironiumresinextract', 'OPOPANAX CHIRONIUM RESIN EXTRACT', '93384-32-8', '297-241-9', '41462', '{perfuming}', 'III/184', false, 0, 1656, 'eu_regulated'),
  ('opopanaxchironiumresinsteamdistilledoil', 'OPOPANAX CHIRONIUM RESIN STEAM-DISTILLED OIL', '93384-32-8', '297-241-9', '41463', '{perfuming}', 'III/184', false, 0, 1657, 'eu_regulated'),
  ('oxalicacid', 'OXALIC ACID', '144-62-7', '205-634-3', '35766', '{chelating}', 'III/3', false, 0, 1658, 'eu_regulated'),
  ('oxyquinoline', 'OXYQUINOLINE', '148-24-3', '205-711-1', '35773', '{stabilising}', 'III/51', false, 0, 1659, 'eu_regulated'),
  ('oxyquinolinesulfate', 'OXYQUINOLINE SULFATE', '134-31-6', '205-137-1', '35775', '{antimicrobial,emulsion-stabilising}', 'III/51', false, 0, 1660, 'eu_regulated'),
  ('phydroxyanisole', 'P-HYDROXYANISOLE', '150-76-5', '205-769-8', '41529', '{antioxidant,reducing}', 'III/95', false, 0, 1661, 'eu_regulated'),
  ('pmethylaminophenol', 'P-METHYLAMINOPHENOL', '150-75-4', '205-768-2', '36625', '{hair-dyeing}', 'III/223', false, 0, 1662, 'eu_regulated'),
  ('pmethylhydrocinnamicaldehyde', 'P-METHYLHYDROCINNAMIC ALDEHYDE', '5406-12-2', '226-460-4', '40697', '{perfuming}', 'III/179', false, 0, 1663, 'eu_regulated'),
  ('paba', 'PABA', null, null, '91037', '{skin-conditioning}', null, false, 0, 1664, 'eu_regulated'),
  ('palmkernelamidedea', 'PALM KERNELAMIDE DEA', '73807-15-5', '277-612-1', '35788', '{emulsifying,emulsion-stabilising,foam-boosting,surfactant,viscosity-controlling}', 'III/60', false, 0, 1665, 'eu_regulated'),
  ('palmamidedea', 'PALMAMIDE DEA', null, null, '35792', '{emulsifying,emulsion-stabilising,foam-boosting,surfactant,viscosity-controlling}', 'III/60', false, 0, 1666, 'eu_regulated'),
  ('palmamine', 'PALMAMINE', null, null, '82846', '{antistatic}', 'III/61', false, 0, 1667, 'eu_regulated'),
  ('palmitamidedea', 'PALMITAMIDE DEA', '7545-24-6', '231-427-2', '35797', '{antistatic,foam-boosting,viscosity-controlling}', 'III/60', false, 0, 1668, 'eu_regulated'),
  ('peanutglycerides', 'PEANUT GLYCERIDES', '91744-77-3', '294-643-6', '35876', '{emulsifying,skin-conditioning}', null, false, 0, 1669, 'eu_regulated'),
  ('peanutoilpeg6esters', 'PEANUT OIL PEG-6 ESTERS', '68440-49-3', null, '77197', '{emollient}', null, false, 0, 1670, 'eu_regulated'),
  ('peanutamidemea', 'PEANUTAMIDE MEA', '93572-05-5', '297-433-2', '77198', '{emulsifying,emulsion-stabilising,foam-boosting,surfactant,viscosity-controlling}', null, false, 0, 1671, 'eu_regulated'),
  ('peanutamidemipa', 'PEANUTAMIDE MIPA', null, null, '35879', '{emulsifying,emulsion-stabilising,foam-boosting,surfactant,viscosity-controlling}', null, false, 0, 1672, 'eu_regulated'),
  ('peg10lauryldimethiconecrosspolymer', 'PEG-10/LAURYL DIMETHICONE CROSSPOLYMER', null, null, '57425', '{stabilising,surfactant,viscosity-controlling}', 'III/186', false, 0, 1673, 'eu_regulated'),
  ('peg15lauryldimethiconecrosspolymer', 'PEG-15/LAURYL DIMETHICONE CROSSPOLYMER', null, null, '57573', '{stabilising,viscosity-controlling}', 'III/186', false, 0, 1674, 'eu_regulated'),
  ('peg25paba', 'PEG-25 PABA', '116242-27-4', null, '78130', '{uv-absorber,uv-filter}', 'VI/13', false, 0, 1675, 'eu_regulated'),
  ('peg322dipphenylenediamine', 'PEG-3 2,2''-DI-P-PHENYLENEDIAMINE', null, null, '84991', '{hair-dyeing}', null, false, 0, 1676, 'eu_regulated'),
  ('peg90polyepsiloncaprolactone', 'PEG-90/POLYEPSILON CAPROLACTONE', null, null, '57523', '{emulsifying,humectant,surfactant}', 'III/186', false, 0, 1677, 'eu_regulated'),
  ('pegppg186dimethicone', 'PEG/PPG-18/6 DIMETHICONE', null, null, '83207', '{emollient}', 'III/186', false, 0, 1678, 'eu_regulated'),
  ('perillaldehyde', 'PERILLALDEHYDE', '2111-75-3', '218-302-8', '79499', '{masking,perfuming,skin-conditioning}', 'III/169', false, 0, 1679, 'eu_regulated'),
  ('phenoxyisopropanol', 'PHENOXYISOPROPANOL', '770-35-4', '212-222-7', '36524', '{preservative,solvent}', 'III/54 V/43', false, 0, 1680, 'eu_regulated'),
  ('phenylbenzoate', 'PHENYL BENZOATE', '93-99-2', '202-293-2', '36525', '{preservative}', 'V/1a', false, 0, 1681, 'eu_regulated'),
  ('phenylmercuricacetate', 'PHENYL MERCURIC ACETATE', '62-38-4', '200-532-5', '36527', '{preservative}', 'V/17', false, 0, 1682, 'eu_regulated'),
  ('phenylmercuricbenzoate', 'PHENYL MERCURIC BENZOATE', '94-43-9', '202-331-8', '36528', '{preservative}', 'V/17', false, 0, 1683, 'eu_regulated'),
  ('phenylmercuricbromide', 'PHENYL MERCURIC BROMIDE', '1192-89-8', '214-760-8', '59212', '{preservative}', 'V/17', false, 0, 1684, 'eu_regulated'),
  ('phenylenebisdiphenyltriazine', 'PHENYLENE BIS-DIPHENYLTRIAZINE', null, null, '89788', '{stabilising}', null, false, 0, 1685, 'eu_regulated'),
  ('piceamarianaleafextract', 'PICEA MARIANA LEAF EXTRACT', '91722-19-9', '294-420-3', '79808', '{masking}', 'III/118', false, 0, 1686, 'eu_regulated'),
  ('piceamarianaleafoil', 'PICEA MARIANA LEAF OIL', '91722-19-9', '294-420-3', '82448', '{masking,perfuming}', 'III/118', false, 0, 1687, 'eu_regulated'),
  ('pigmentred57', 'PIGMENT RED 57', '5858-81-1', '227-497-9', '36571', '{cosmetic-colorant}', 'IV/27', false, 0, 1688, 'eu_regulated'),
  ('pigmentred571', 'PIGMENT RED 57:1', '5281-04-9', '226-109-5', '79819', '{cosmetic-colorant}', 'IV/27', false, 0, 1689, 'eu_regulated'),
  ('pinuscembratwigleafextract', 'PINUS CEMBRA TWIG LEAF EXTRACT', '92202-04-5', '296-036-1', '41470', '{perfuming}', 'III/116', false, 0, 1690, 'eu_regulated'),
  ('pinuscembratwigleafextractacetylated', 'PINUS CEMBRA TWIG LEAF EXTRACT ACETYLATED', '94334-26-6', '305-102-1', '41469', '{perfuming}', 'III/117', false, 0, 1691, 'eu_regulated'),
  ('pinuscembratwigleafoil', 'PINUS CEMBRA TWIG LEAF OIL', '92202-04-5', '296-036-1', '41471', '{perfuming}', 'III/116', false, 0, 1692, 'eu_regulated'),
  ('pinusmugoleafoil', 'PINUS MUGO LEAF OIL', '90082-72-7 / 8000-26-8', '290-163-6 / -', '83260', '{masking,perfuming}', 'III/109', false, 0, 1693, 'eu_regulated'),
  ('pinusmugopumiliotwigleafextract', 'PINUS MUGO PUMILIO TWIG LEAF EXTRACT', '90082-73-8', '290-164-1', '41474', '{perfuming}', 'III/108', false, 0, 1694, 'eu_regulated'),
  ('pinusmugopumiliotwigleafoil', 'PINUS MUGO PUMILIO TWIG LEAF OIL', '90082-73-8', '290-164-1', '41475', '{perfuming}', 'III/108', false, 0, 1695, 'eu_regulated'),
  ('pinusmugotwigleafextract', 'PINUS MUGO TWIG LEAF EXTRACT', '90082-72-7', '290-163-6', '41473', '{perfuming}', 'III/109', false, 0, 1696, 'eu_regulated'),
  ('pinusmugotwigoil', 'PINUS MUGO TWIG OIL', '90082-72-7', '290-163-6', '41476', '{perfuming}', 'III/109', false, 0, 1697, 'eu_regulated'),
  ('pinusnigrabudneedleextract', 'PINUS NIGRA BUD/NEEDLE EXTRACT', '90082-74-9', '290-165-7', '85286', '{antimicrobial,antioxidant}', null, false, 0, 1698, 'eu_regulated'),
  ('pinusnigratwigleafextract', 'PINUS NIGRA TWIG LEAF EXTRACT', '90082-74-9', '290-165-7', '41477', '{perfuming}', 'III/111', false, 0, 1699, 'eu_regulated'),
  ('pinusnigratwigleafoil', 'PINUS NIGRA TWIG LEAF OIL', '90082-74-9', '290-165-7', '41478', '{perfuming}', 'III/111', false, 0, 1700, 'eu_regulated'),
  ('pinuspalustrisleafextract', 'PINUS PALUSTRIS LEAF EXTRACT', '97435-14-8', '306-895-7', '36587', '{tonic}', 'III/112', false, 0, 1701, 'eu_regulated'),
  ('pinuspalustrisoil', 'PINUS PALUSTRIS OIL', '8002-09-3', null, '79918', '{masking,perfuming}', 'III/112', false, 0, 1702, 'eu_regulated'),
  ('pinuspalustristwigleafextract', 'PINUS PALUSTRIS TWIG LEAF EXTRACT', '97435-14-8', '306-895-7', '41479', '{perfuming}', 'III/112', false, 0, 1703, 'eu_regulated'),
  ('pinuspalustristwigleafoil', 'PINUS PALUSTRIS TWIG LEAF OIL', '97435-14-8 / 8002-09-3', '306-895-7 / -', '41480', '{perfuming}', 'III/112', false, 0, 1704, 'eu_regulated'),
  ('pinuspinastertwigleafextract', 'PINUS PINASTER TWIG LEAF EXTRACT', '90082-75-0', '290-166-2', '41481', '{perfuming}', 'III/113', false, 0, 1705, 'eu_regulated'),
  ('pinuspinastertwigleafoil', 'PINUS PINASTER TWIG LEAF OIL', '90082-75-0', '290-166-2', '41482', '{perfuming}', 'III/113', false, 0, 1706, 'eu_regulated'),
  ('pinuspumilatwigleafextract', 'PINUS PUMILA TWIG LEAF EXTRACT', '97676-05-6', '307-681-6', '41483', '{perfuming}', 'III/114', false, 0, 1707, 'eu_regulated'),
  ('pinuspumilatwigleafoil', 'PINUS PUMILA TWIG LEAF OIL', '97676-05-6', '307-681-6', '41484', '{perfuming}', 'III/114', false, 0, 1708, 'eu_regulated'),
  ('pinusspeciestwigleafextract', 'PINUS SPECIES TWIG LEAF EXTRACT', '94266-48-5', '304-455-9', '41485', '{perfuming}', 'III/115', false, 0, 1709, 'eu_regulated'),
  ('pinusspeciestwigleafoil', 'PINUS SPECIES TWIG LEAF OIL', '94266-48-5', '304-455-9', '41486', '{perfuming}', 'III/115', false, 0, 1710, 'eu_regulated'),
  ('pinusstrobusbarkextract', 'PINUS STROBUS BARK EXTRACT', '90082-77-2', '290-168-3', '59494', '{skin-conditioning}', 'III/115', false, 0, 1711, 'eu_regulated'),
  ('pinusstrobusconeextract', 'PINUS STROBUS CONE EXTRACT', '90082-77-2 / 94266-48-5', '290-168-3 / 304-455-9', '59495', '{masking,perfuming}', 'III/115', false, 0, 1712, 'eu_regulated'),
  ('pinusstrobustwigoil', 'PINUS STROBUS TWIG OIL', '90082-77-2 / 94266-48-5', '290-168-3 / 304-455-9', '83158', '{masking}', 'III/115', false, 0, 1713, 'eu_regulated'),
  ('pinussylvestrisbudextract', 'PINUS SYLVESTRIS BUD EXTRACT', '84012-35-1', '281-679-2', '59497', '{perfuming,tonic}', 'III/110', false, 0, 1714, 'eu_regulated'),
  ('pinussylvestrisconeextract', 'PINUS SYLVESTRIS CONE EXTRACT', '84012-35-1 / 94266-48-5', '281-679-2 / 304-455-9', '79924', '{masking,perfuming}', 'III/110', false, 0, 1715, 'eu_regulated'),
  ('pinussylvestrisleafextract', 'PINUS SYLVESTRIS LEAF EXTRACT', '84012-35-1', '281-679-2', '36599', '{tonic}', 'III/110', false, 0, 1716, 'eu_regulated'),
  ('pinussylvestrisleafoil', 'PINUS SYLVESTRIS LEAF OIL', '8023-99-2 / 84012-35-1', '- / 281-679-2', '59498', '{masking}', 'III/110', false, 0, 1717, 'eu_regulated'),
  ('pinussylvestrisleafwater', 'PINUS SYLVESTRIS LEAF WATER', '84012-35-1', '281-679-2', '59499', '{perfuming,skin-conditioning}', 'III/110', false, 0, 1718, 'eu_regulated'),
  ('pinussylvestristwigleafextract', 'PINUS SYLVESTRIS TWIG LEAF EXTRACT', '84012-35-1', '281-679-2', '41487', '{perfuming}', 'III/110', false, 0, 1719, 'eu_regulated'),
  ('pinussylvestristwigleafoil', 'PINUS SYLVESTRIS TWIG LEAF OIL', '84012-35-1', '281-679-2', '41488', '{perfuming}', 'III/110', false, 0, 1720, 'eu_regulated'),
  ('platinum', 'PLATINUM', null, null, '89486', '{antimicrobial,antioxidant,skin-conditioning}', null, false, 0, 1721, 'eu_regulated'),
  ('polyacrylamidomethylbenzylidenecamphor', 'POLYACRYLAMIDOMETHYL BENZYLIDENE CAMPHOR', '113783-61-2', null, '36688', '{uv-absorber,uv-filter}', 'VI/11', false, 0, 1722, 'eu_regulated'),
  ('polyquaternium32', 'POLYQUATERNIUM-32', '35429-19-7', null, '79201', '{antistatic,film-forming}', 'III/66', false, 0, 1723, 'eu_regulated'),
  ('polyquaternium33', 'POLYQUATERNIUM-33', '69418-26-4', null, '79202', '{antistatic,film-forming}', 'III/66', false, 0, 1724, 'eu_regulated'),
  ('polyquaternium43', 'POLYQUATERNIUM-43', null, null, '58825', '{antistatic,film-forming}', 'III/66', false, 0, 1725, 'eu_regulated'),
  ('polyquaternium5', 'POLYQUATERNIUM-5', '26006-22-4', null, '36880', '{antistatic,film-forming}', 'III/66', false, 0, 1726, 'eu_regulated'),
  ('polyquaternium53', 'POLYQUATERNIUM-53', '84647-38-1', null, '58832', '{hair-conditioning}', 'III/66', false, 0, 1727, 'eu_regulated'),
  ('polyquaternium63', 'POLYQUATERNIUM-63', null, null, '58842', '{hair-conditioning,skin-conditioning}', 'III/66', false, 0, 1728, 'eu_regulated'),
  ('polyquaternium94', 'POLYQUATERNIUM-94', null, null, '85410', '{antistatic,film-forming,hair-conditioning,hair-fixing}', 'III/66', false, 0, 1729, 'eu_regulated'),
  ('polysilicone15', 'POLYSILICONE-15', '207574-74-1', '*606-621-9', '41309', '{uv-filter}', 'VI/26', false, 0, 1730, 'eu_regulated'),
  ('polyurethane46', 'POLYURETHANE-46', null, null, '89070', '{hair-conditioning}', 'III/62', false, 0, 1731, 'eu_regulated'),
  ('polyoxymethylenemelamineacrylatesacrylamide', 'POLY[OXYMETHYLENE MELAMINE ACRYLATES/ACRYLAMIDE]', null, null, '85388', '{film-forming}', 'III/66', false, 0, 1732, 'eu_regulated'),
  ('porphyridiumzincferment', 'PORPHYRIDIUM/ZINC FERMENT', null, null, '36924', '{skin-protecting}', 'III/24', false, 0, 1733, 'eu_regulated'),
  ('potassiumascorbylborate', 'POTASSIUM ASCORBYLBORATE', null, null, '59028', '{skin-conditioning}', 'III/1a', false, 0, 1734, 'eu_regulated'),
  ('potassiumbenzoate', 'POTASSIUM BENZOATE', '582-25-2', '209-481-3', '36934', '{preservative}', 'V/1a', false, 0, 1735, 'eu_regulated'),
  ('potassiumborate', 'POTASSIUM BORATE', '1332-77-0', '215-575-5', '36937', '{buffering}', 'III/1a III/1b', false, 0, 1736, 'eu_regulated'),
  ('potassiumbutylparaben', 'POTASSIUM BUTYLPARABEN', '38566-94-8', '254-009-1', '36938', '{preservative}', 'V/12', false, 0, 1737, 'eu_regulated'),
  ('potassiumchlorate', 'POTASSIUM CHLORATE', '3811-04-9', '223-289-7', '36947', '{oxidising}', 'III/6', false, 0, 1738, 'eu_regulated'),
  ('potassiumethylparaben', 'POTASSIUM ETHYLPARABEN', '36457-19-9', '253-048-1', '36973', '{preservative}', 'V/12', false, 0, 1739, 'eu_regulated'),
  ('potassiumfluoride', 'POTASSIUM FLUORIDE', '7789-23-3', '232-151-5', '36974', '{antiplaque,oral-care}', 'III/32', false, 0, 1740, 'eu_regulated'),
  ('potassiumfluorosilicate', 'POTASSIUM FLUOROSILICATE', '16871-90-2', '240-896-2', '36975', '{antiplaque,oral-care}', 'III/41', false, 0, 1741, 'eu_regulated'),
  ('potassiumfructoborate', 'POTASSIUM FRUCTOBORATE', null, null, '59121', '{skin-conditioning}', 'III/1a', false, 0, 1742, 'eu_regulated'),
  ('potassiummetabisulfite', 'POTASSIUM METABISULFITE', '16731-55-8 / 4429-42-9', '240-795-3 / -', '36994', '{hair-waving-or-straightening,preservative,reducing}', 'III/99 V/9', false, 0, 1743, 'eu_regulated'),
  ('potassiummethylparaben', 'POTASSIUM METHYLPARABEN', '26112-07-2', '247-464-2', '36997', '{preservative}', 'V/12', false, 0, 1744, 'eu_regulated'),
  ('potassiumophenylphenate', 'POTASSIUM O-PHENYLPHENATE', '13707-65-8', '237-243-9', '37007', '{preservative}', 'V/7', false, 0, 1745, 'eu_regulated'),
  ('potassiumparaben', 'POTASSIUM PARABEN', '16782-08-4', '240-830-2', '37011', '{preservative}', 'V/12', false, 0, 1746, 'eu_regulated'),
  ('potassiumpeanutate', 'POTASSIUM PEANUTATE', '61789-56-8', '263-069-8', '79644', '{cleansing,emulsifying}', null, false, 0, 1747, 'eu_regulated'),
  ('potassiumphenylbenzimidazolesulfonate', 'POTASSIUM PHENYLBENZIMIDAZOLE SULFONATE', null, null, '37015', '{uv-absorber,uv-filter}', 'VI/6', false, 0, 1748, 'eu_regulated'),
  ('potassiumpropionate', 'POTASSIUM PROPIONATE', '327-62-8', '206-323-5', '37018', '{preservative}', 'V/2', false, 0, 1749, 'eu_regulated'),
  ('potassiumpropylparaben', 'POTASSIUM PROPYLPARABEN', '84930-16-5', '284-597-5', '37019', '{preservative}', 'V/12', false, 0, 1750, 'eu_regulated'),
  ('potassiumsalicylate', 'POTASSIUM SALICYLATE', '578-36-9', '209-421-6', '37022', '{preservative}', 'V/3', false, 0, 1751, 'eu_regulated'),
  ('potassiumsulfide', 'POTASSIUM SULFIDE', '1312-73-8 / 37248-34-3', '215-197-0 / -', '79736', '{depilatory}', 'III/23', false, 0, 1752, 'eu_regulated'),
  ('potassiumsulfite', 'POTASSIUM SULFITE', '10117-38-1 / 23873-77-0', '233-321-1 / -', '37031', '{preservative,reducing}', 'III/99 V/9', false, 0, 1753, 'eu_regulated'),
  ('potassiumthioglycolate', 'POTASSIUM THIOGLYCOLATE', '34452-51-2', '252-038-4', '37035', '{depilatory,hair-waving-or-straightening}', 'III/2a', false, 0, 1754, 'eu_regulated'),
  ('potassiumundecylenate', 'POTASSIUM UNDECYLENATE', '6159-41-7', null, '37039', '{cleansing,emulsifying,preservative}', 'V/18', false, 0, 1755, 'eu_regulated'),
  ('propionicacid', 'PROPIONIC ACID', '79-09-4', '201-176-3', '37261', '{preservative}', 'V/2', false, 0, 1756, 'eu_regulated'),
  ('propylbenzoate', 'PROPYL BENZOATE', '2315-68-6', '219-020-8', '37266', '{perfuming,preservative}', 'V/1a', false, 0, 1757, 'eu_regulated'),
  ('pvphydrogenperoxide', 'PVP-HYDROGEN PEROXIDE', '135927-36-5', null, '58778', '{astringent,oral-care,oxidising}', 'III/12', false, 0, 1758, 'eu_regulated'),
  ('quaternium15', 'QUATERNIUM-15', '4080-31-3 / 51229-78-8', '223-805-0 / 426-020-3', '37406', '{preservative}', 'VI/31', false, 0, 1759, 'eu_regulated'),
  ('quinine', 'QUININE', '130-95-0', '205-003-2', '37459', '{denaturant,hair-conditioning,masking}', 'III/21', false, 0, 1760, 'eu_regulated'),
  ('redpetrolatum', 'RED PETROLATUM', '8009-03-8', '232-373-2', '79458', '{emollient,moisturising,uv-absorber}', 'II/904 (except if the full refining history is known and it can be shown that the substance from which it is produced is not a carcinogen)', false, 0, 1761, 'eu_regulated'),
  ('retinylacetate', 'RETINYL ACETATE', '127-47-9', '204-844-2', '37480', '{skin-conditioning}', null, false, 0, 1762, 'eu_regulated'),
  ('rhpolypeptide104', 'RH-POLYPEPTIDE-104', null, null, '95417', '{skin-protecting}', null, false, 0, 1763, 'eu_regulated'),
  ('rhpolypeptide11dipeptide19oligopeptide91hexapeptide40', 'RH-POLYPEPTIDE-11 DIPEPTIDE-19 OLIGOPEPTIDE-91 HEXAPEPTIDE-40', null, null, '89546', '{hair-conditioning,skin-conditioning,skin-protecting}', 'II/416', false, 0, 1764, 'eu_regulated'),
  ('rhpolypeptide111', 'RH-POLYPEPTIDE-111', null, null, '96169', '{}', null, false, 0, 1765, 'eu_regulated'),
  ('rhpolypeptide20', 'RH-POLYPEPTIDE-20', null, null, '95228', '{skin-conditioning}', null, false, 0, 1766, 'eu_regulated'),
  ('rhpolypeptide33', 'RH-POLYPEPTIDE-33', null, null, '90081', '{skin-conditioning,skin-protecting}', 'II/416', false, 0, 1767, 'eu_regulated'),
  ('rhpolypeptide45', 'RH-POLYPEPTIDE-45', null, null, '92965', '{skin-conditioning}', 'II/416', false, 0, 1768, 'eu_regulated'),
  ('rhpolypeptide47', 'RH-POLYPEPTIDE-47', null, null, '90040', '{emollient,humectant,skin-conditioning,skin-protecting}', 'II/416', false, 0, 1769, 'eu_regulated'),
  ('rhpolypeptide51', 'RH-POLYPEPTIDE-51', null, null, '88122', '{antioxidant,skin-protecting}', 'II/416', false, 0, 1770, 'eu_regulated'),
  ('rhpolypeptide52', 'RH-POLYPEPTIDE-52', null, null, '88123', '{skin-protecting}', 'II/416', false, 0, 1771, 'eu_regulated'),
  ('rhpolypeptide58', 'RH-POLYPEPTIDE-58', null, null, '89893', '{skin-conditioning,skin-protecting}', 'II/416', false, 0, 1772, 'eu_regulated'),
  ('rhpolypeptide59', 'RH-POLYPEPTIDE-59', null, null, '89798', '{skin-conditioning,skin-protecting}', 'II/416', false, 0, 1773, 'eu_regulated'),
  ('rhpolypeptide60', 'RH-POLYPEPTIDE-60', null, null, '92963', '{reducing,skin-conditioning}', 'II/416', false, 0, 1774, 'eu_regulated'),
  ('rhpolypeptide61', 'RH-POLYPEPTIDE-61', null, null, '92971', '{skin-conditioning}', 'II/416', false, 0, 1775, 'eu_regulated'),
  ('rhpolypeptide62', 'RH-POLYPEPTIDE-62', null, null, '89018', '{skin-conditioning,skin-protecting}', 'II/416', false, 0, 1776, 'eu_regulated'),
  ('rhpolypeptide63', 'RH-POLYPEPTIDE-63', null, null, '89928', '{antioxidant,skin-protecting}', 'II/416', false, 0, 1777, 'eu_regulated'),
  ('rhpolypeptide64', 'RH-POLYPEPTIDE-64', null, null, '90037', '{skin-conditioning,skin-protecting}', 'II/416', false, 0, 1778, 'eu_regulated'),
  ('rhpolypeptide65', 'RH-POLYPEPTIDE-65', null, null, '90135', '{hair-conditioning,skin-conditioning,skin-protecting}', 'II/416', false, 0, 1779, 'eu_regulated'),
  ('rhpolypeptide66', 'RH-POLYPEPTIDE-66', null, null, '90342', '{skin-conditioning}', 'II/416', false, 0, 1780, 'eu_regulated'),
  ('rhpolypeptide67', 'RH-POLYPEPTIDE-67', null, null, '90343', '{skin-conditioning}', 'II/416', false, 0, 1781, 'eu_regulated'),
  ('rhpolypeptide68', 'RH-POLYPEPTIDE-68', null, null, '89618', '{skin-conditioning}', 'II/416', false, 0, 1782, 'eu_regulated'),
  ('rhpolypeptide69', 'RH-POLYPEPTIDE-69', null, null, '90440', '{skin-conditioning}', 'II/416', false, 0, 1783, 'eu_regulated'),
  ('rhpolypeptide79', 'RH-POLYPEPTIDE-79', null, null, '91571', '{antioxidant,skin-protecting}', 'II/416', false, 0, 1784, 'eu_regulated'),
  ('rhpolypeptide82', 'RH-POLYPEPTIDE-82', null, null, '94629', '{skin-conditioning,skin-protecting}', 'II/416', false, 0, 1785, 'eu_regulated'),
  ('rhpolypeptide83', 'RH-POLYPEPTIDE-83', null, null, '92260', '{emollient,skin-conditioning}', 'II/416', false, 0, 1786, 'eu_regulated'),
  ('rhpolypeptide84', 'RH-POLYPEPTIDE-84', null, null, '93398', '{skin-conditioning}', 'II/416', false, 0, 1787, 'eu_regulated'),
  ('rhpolypeptide87', 'RH-POLYPEPTIDE-87', null, null, '94095', '{skin-conditioning}', 'II/416', false, 0, 1788, 'eu_regulated'),
  ('rhpolypeptide88', 'RH-POLYPEPTIDE-88', null, null, '94096', '{skin-conditioning}', 'II/416', false, 0, 1789, 'eu_regulated'),
  ('rhpolypeptide94', 'RH-POLYPEPTIDE-94', null, null, '96170', '{}', null, false, 0, 1790, 'eu_regulated'),
  ('rhpolypeptide95', 'RH-POLYPEPTIDE-95', null, null, '96171', '{}', null, false, 0, 1791, 'eu_regulated'),
  ('rhpolypeptide96', 'RH-POLYPEPTIDE-96', null, null, '94372', '{humectant,skin-conditioning,solvent,surfactant}', 'II/416', false, 0, 1792, 'eu_regulated'),
  ('ricerhpolypeptide45', 'RICE RH-POLYPEPTIDE-45', null, null, '93853', '{skin-conditioning,skin-protecting}', 'II/416', false, 0, 1793, 'eu_regulated'),
  ('ricebranamidedea', 'RICEBRANAMIDE DEA', null, null, '59251', '{foam-boosting,viscosity-controlling}', 'III/60', false, 0, 1794, 'eu_regulated'),
  ('ricinoleamidedea', 'RICINOLEAMIDE DEA', '40716-42-5', '255-051-3', '37502', '{antistatic,foam-boosting,surfactant,viscosity-controlling}', 'III/60', false, 0, 1795, 'eu_regulated'),
  ('rosaalbaflowerextract', 'ROSA ALBA FLOWER EXTRACT', '93334-48-6', '297-122-1', '40969', '{emollient,perfuming}', null, false, 0, 1796, 'eu_regulated'),
  ('rosacaninafloweroil', 'ROSA CANINA FLOWER OIL', '84696-47-9', '283-652-0', '59263', '{emollient,masking}', null, false, 0, 1797, 'eu_regulated'),
  ('rosacentifoliafloweroil', 'ROSA CENTIFOLIA FLOWER OIL', '84604-12-6', '283-289-8', '79757', '{masking,tonic}', null, false, 0, 1798, 'eu_regulated'),
  ('rosagallicafloweroil', 'ROSA GALLICA FLOWER OIL', '84604-13-7', '283-290-3', '59346', '{emollient,masking}', null, false, 0, 1799, 'eu_regulated'),
  ('rosamoschataoil', 'ROSA MOSCHATA OIL', null, null, '79761', '{astringent,emollient,masking,tonic}', null, false, 0, 1800, 'eu_regulated'),
  ('rosarugosafloweroil', 'ROSA RUGOSA FLOWER OIL', '92347-25-6', '296-213-3', '83588', '{masking}', null, false, 0, 1801, 'eu_regulated'),
  ('roseketone5', 'ROSE KETONE-5', '33673-71-1', '251-632-0', '41493', '{perfuming}', 'III/164', false, 0, 1802, 'eu_regulated'),
  ('rutagraveolensherboil', 'RUTA GRAVEOLENS HERB OIL', '84929-47-5', '284-531-5', '41495', '{perfuming}', 'II/358 R1', false, 0, 1803, 'eu_regulated'),
  ('rutagraveolensleafrootstemextract', 'RUTA GRAVEOLENS LEAF/ROOT/STEM EXTRACT', '84929-47-5', '284-531-5', '84274', '{skin-conditioning,skin-protecting}', 'II/358 R1', false, 0, 1804, 'eu_regulated'),
  ('saccharomycesgoldferment', 'SACCHAROMYCES/GOLD FERMENT', null, null, '59535', '{skin-conditioning}', 'II/296', false, 0, 1805, 'eu_regulated'),
  ('saccharomycesgoldfermentlysatefiltrate', 'SACCHAROMYCES/GOLD FERMENT LYSATE FILTRATE', null, null, '59536', '{skin-conditioning}', 'II/296', false, 0, 1806, 'eu_regulated'),
  ('saccharomyceszincirongermaniumcoppermagnesiumsiliconferment', 'SACCHAROMYCES/ZINC/IRON/GERMANIUM/COPPER/MAGNESIUM/SILICON FERMENT', null, null, '59630', '{astringent}', 'III/24', false, 0, 1807, 'eu_regulated'),
  ('salicylaldehyde', 'SALICYLALDEHYDE', '90-02-8', '201-961-0', '40983', '{perfuming}', null, false, 0, 1808, 'eu_regulated'),
  ('santalol', 'SANTALOL', '11031-45-1', '234-262-4', '41088', '{perfuming}', null, false, 0, 1809, 'eu_regulated'),
  ('sassafrasofficinalebarkextract', 'SASSAFRAS OFFICINALE BARK EXTRACT', null, null, '83459', '{skin-conditioning}', 'II/360 R3', false, 0, 1810, 'eu_regulated'),
  ('sassafrasofficinalebarkrootextract', 'SASSAFRAS OFFICINALE BARK/ROOT EXTRACT', null, null, '58286', '{skin-conditioning,tonic}', 'II/360 R3', false, 0, 1811, 'eu_regulated'),
  ('sassafrasofficinalerootoil', 'SASSAFRAS OFFICINALE ROOT OIL', '8006-80-2', null, '58287', '{masking}', 'II/360 R3', false, 0, 1812, 'eu_regulated'),
  ('scentenal', 'SCENTENAL', '86803-90-9', null, '41100', '{perfuming}', 'III/171', false, 0, 1813, 'eu_regulated'),
  ('sclareol', 'SCLAREOL', '515-03-7', '208-194-0', '41103', '{perfuming}', null, false, 0, 1814, 'eu_regulated'),
  ('seleniumsulfide', 'SELENIUM SULFIDE', '7488-56-4', '231-303-8', '37650', '{antidandruff,hair-conditioning}', 'III/49', false, 0, 1815, 'eu_regulated'),
  ('sesamidedea', 'SESAMIDE DEA', '124046-35-1', null, '37664', '{foam-boosting,surfactant,viscosity-controlling}', 'III/60', false, 0, 1816, 'eu_regulated'),
  ('sesamidedipa', 'SESAMIDE DIPA', null, null, '82824', '{emulsifying,surfactant,viscosity-controlling}', 'III/60', false, 0, 1817, 'eu_regulated'),
  ('silkwormrhpolypeptide47', 'SILKWORM RH-POLYPEPTIDE-47', null, null, '94297', '{emollient,humectant,skin-conditioning}', 'II/416', false, 0, 1818, 'eu_regulated'),
  ('silkwormrhpolypeptide69', 'SILKWORM RH-POLYPEPTIDE-69', null, null, '93865', '{humectant,skin-conditioning}', 'II/416', false, 0, 1819, 'eu_regulated'),
  ('silver', 'SILVER', '7440-22-4', '231-131-3', '91080', '{cosmetic-colorant,deodorant,skin-conditioning}', 'IV/142 CI 77820', false, 0, 1820, 'eu_regulated'),
  ('silverchloride', 'SILVER CHLORIDE', '7783-90-6', '232-033-3', '37704', '{preservative}', 'V/52', false, 0, 1821, 'eu_regulated'),
  ('silvercitrate', 'SILVER CITRATE', '36701-38-9', null, '82665', '{antimicrobial,deodorant}', null, false, 0, 1822, 'eu_regulated'),
  ('silvernitrate', 'SILVER NITRATE', '7761-88-8', '231-853-9', '37706', '{hair-dyeing}', 'III/48', false, 0, 1823, 'eu_regulated'),
  ('sodiumacrylatesodiumacryloyldimethyltaurateacrylamidecopolymer', 'SODIUM ACRYLATE/SODIUM ACRYLOYLDIMETHYL TAURATE/ACRYLAMIDE COPOLYMER', null, null, '58708', '{anticaking,emulsion-stabilising,opacifying,viscosity-controlling}', 'III/66', false, 0, 1824, 'eu_regulated'),
  ('sodiumacryloyldimethyltaurateacrylamidevpcopolymer', 'SODIUM ACRYLOYLDIMETHYL TAURATE/ACRYLAMIDE/VP COPOLYMER', null, null, '58714', '{emulsion-stabilising,opacifying,viscosity-controlling}', 'III/66', false, 0, 1825, 'eu_regulated'),
  ('sodiumbisulfite', 'SODIUM BISULFITE', '7631-90-5', '231-548-0', '37740', '{antioxidant,preservative,reducing}', 'III/99 V/9', false, 0, 1826, 'eu_regulated'),
  ('sodiumborate', 'SODIUM BORATE', '1330-43-4 / 1303-96-4', '215-540-4 (both)', '37742', '{buffering}', 'III/1a III/1b', false, 0, 1827, 'eu_regulated'),
  ('sodiumbutylparaben', 'SODIUM BUTYLPARABEN', '36457-20-2', '253-049-7', '37746', '{preservative}', 'V/12', false, 0, 1828, 'eu_regulated'),
  ('sodiumchlorate', 'SODIUM CHLORATE', '7775-09-9', '231-887-4', '37812', '{deodorant,oxidising}', 'III/6', false, 0, 1829, 'eu_regulated'),
  ('sodiumethylparaben', 'SODIUM ETHYLPARABEN', '35285-68-8', '252-487-6', '37868', '{preservative}', 'V/12', false, 0, 1830, 'eu_regulated'),
  ('sodiumfluorosilicate', 'SODIUM FLUOROSILICATE', '16893-85-9', '240-934-8', '37870', '{antiplaque,oral-care}', 'III/40', false, 0, 1831, 'eu_regulated'),
  ('sodiumformate', 'SODIUM FORMATE', '141-53-7', '205-488-0', '37871', '{buffering,preservative}', 'V/14', false, 0, 1832, 'eu_regulated'),
  ('sodiumfructoborate', 'SODIUM FRUCTOBORATE', null, null, '59078', '{humectant,skin-conditioning}', 'III/1a', false, 0, 1833, 'eu_regulated'),
  ('sodiumhydroxymethylglycinate', 'SODIUM HYDROXYMETHYLGLYCINATE', '70161-44-3', '274-357-8', '37892', '{hair-conditioning,preservative}', 'V/51', false, 0, 1834, 'eu_regulated'),
  ('sodiumnitrite', 'SODIUM NITRITE', '7632-00-0', '231-555-9', '37980', '{anticorrosive}', 'III/17', false, 0, 1835, 'eu_regulated'),
  ('sodiumoxalate', 'SODIUM OXALATE', '62-76-0', '200-550-3', '38007', '{anticorrosive,chelating}', 'III/3', false, 0, 1836, 'eu_regulated'),
  ('sodiumparaben', 'SODIUM PARABEN', '114-63-6 / 85080-04-2', '204-051-1 / -', '38016', '{preservative}', 'V/12', false, 0, 1837, 'eu_regulated'),
  ('sodiumpeanutamphoacetate', 'SODIUM PEANUTAMPHOACETATE', null, null, '59540', '{cleansing,foam-boosting,hair-conditioning,surfactant}', null, false, 0, 1838, 'eu_regulated'),
  ('sodiumpeanutate', 'SODIUM PEANUTATE', '61789-57-9', '263-070-3', '79984', '{cleansing,emulsifying,surfactant,viscosity-controlling}', null, false, 0, 1839, 'eu_regulated'),
  ('sodiumperborate', 'SODIUM PERBORATE', '15120-21-5 / 7632-04-4 / 11138-47-9', '239-172-9 / 231-556-4 / 234-390-0', '38025', '{oral-care,oxidising}', 'III/1a III/12', false, 0, 1840, 'eu_regulated'),
  ('sodiumphenylbenzimidazolesulfonate', 'SODIUM PHENYLBENZIMIDAZOLE SULFONATE', '5997-53-5', null, '38029', '{uv-absorber,uv-filter}', 'VI/6', false, 0, 1841, 'eu_regulated'),
  ('sodiumpropionate', 'SODIUM PROPIONATE', '137-40-6', '205-290-4', '38042', '{preservative}', 'V/2', false, 0, 1842, 'eu_regulated'),
  ('sodiumpropylparaben', 'SODIUM PROPYLPARABEN', '35285-69-9', '252-488-1', '38044', '{preservative}', 'V/12', false, 0, 1843, 'eu_regulated'),
  ('sodiumsorbate', 'SODIUM SORBATE', '7757-81-5', '231-819-3', '38059', '{preservative}', 'V/4', false, 0, 1844, 'eu_regulated'),
  ('sodiumstyreneacrylatescopolymer', 'SODIUM STYRENE/ACRYLATES COPOLYMER', '9010-92-8', null, '80106', '{film-forming,opacifying,viscosity-controlling}', null, false, 0, 1845, 'eu_regulated'),
  ('sodiumsulfide', 'SODIUM SULFIDE', '1313-82-2', '215-211-5', '38094', '{depilatory}', 'III/23', false, 0, 1846, 'eu_regulated'),
  ('sodiumthioglycolate', 'SODIUM THIOGLYCOLATE', '367-51-1', '206-696-4', '38102', '{antioxidant,depilatory,hair-waving-or-straightening,reducing}', 'III/2a', false, 0, 1847, 'eu_regulated'),
  ('sodiumundecylenate', 'SODIUM UNDECYLENATE', '3398-33-2', '222-264-8', '38116', '{cleansing,emulsifying,preservative,surfactant}', 'V/18', false, 0, 1848, 'eu_regulated'),
  ('sodiumzinccetylphosphate', 'SODIUM ZINC CETYL PHOSPHATE', null, null, '59732', '{astringent,skin-conditioning,skin-protecting}', 'III/24', false, 0, 1849, 'eu_regulated'),
  ('sodiummealaureth2sulfosuccinate', 'SODIUM/MEA LAURETH-2 SULFOSUCCINATE', null, null, '80238', '{cleansing,emulsifying,foam-boosting,hydrotrope,surfactant}', 'III/61', false, 0, 1850, 'eu_regulated'),
  ('sodiumteac1213pareth3sulfate', 'SODIUM/TEA C12-13 PARETH-3 SULFATE', null, null, '59735', '{skin-conditioning}', 'III/62', false, 0, 1851, 'eu_regulated'),
  ('sodiumtealauroylcollagenaminoacids', 'SODIUM/TEA-LAUROYL COLLAGEN AMINO ACIDS', null, null, '80239', '{antistatic,hair-conditioning,surfactant}', 'III/62', false, 0, 1852, 'eu_regulated'),
  ('sodiumtealauroylhydrolyzedcollagen', 'SODIUM/TEA-LAUROYL HYDROLYZED COLLAGEN', '68920-59-2', null, '80240', '{antistatic,cleansing,hair-conditioning,skin-conditioning,surfactant}', 'III/62', false, 0, 1853, 'eu_regulated'),
  ('sodiumtealauroylhydrolyzedkeratin', 'SODIUM/TEA-LAUROYL HYDROLYZED KERATIN', null, null, '80241', '{antistatic,cleansing,hair-conditioning,skin-conditioning,surfactant}', 'III/62', false, 0, 1854, 'eu_regulated'),
  ('sodiumtealauroylkeratinaminoacids', 'SODIUM/TEA-LAUROYL KERATIN AMINO ACIDS', null, null, '80242', '{antistatic,cleansing,hair-conditioning,surfactant}', 'III/62', false, 0, 1855, 'eu_regulated'),
  ('sodiumteaundecylenoylalginate', 'SODIUM/TEA-UNDECYLENOYL ALGINATE', '224580-93-2', null, '38127', '{emulsion-stabilising,hair-conditioning,skin-conditioning}', 'III/62', false, 0, 1856, 'eu_regulated'),
  ('sodiumteaundecylenoylcarrageenan', 'SODIUM/TEA-UNDECYLENOYL CARRAGEENAN', '224580-91-0', null, '38128', '{emulsion-stabilising,hair-conditioning,skin-conditioning}', 'III/62', false, 0, 1857, 'eu_regulated'),
  ('sodiumteaundecylenoylcollagenaminoacids', 'SODIUM/TEA-UNDECYLENOYL COLLAGEN AMINO ACIDS', null, null, '78518', '{antistatic,cleansing,hair-conditioning,surfactant}', 'III/62', false, 0, 1858, 'eu_regulated'),
  ('sodiumteaundecylenoylhydrolyzedcollagen', 'SODIUM/TEA-UNDECYLENOYL HYDROLYZED COLLAGEN', null, null, '78519', '{antistatic,cleansing,hair-conditioning,skin-conditioning,surfactant}', 'III/62', false, 0, 1859, 'eu_regulated'),
  ('sodiumteaundecylenoylhydrolyzedcornprotein', 'SODIUM/TEA-UNDECYLENOYL HYDROLYZED CORN PROTEIN', '222400-08-0', null, '78520', '{cleansing,hair-conditioning,skin-conditioning,surfactant}', 'III/62', false, 0, 1860, 'eu_regulated'),
  ('sodiumteaundecylenoylhydrolyzedsoyprotein', 'SODIUM/TEA-UNDECYLENOYL HYDROLYZED SOY PROTEIN', '222400-11-5', null, '78521', '{cleansing,hair-conditioning,skin-conditioning,surfactant}', 'III/62', false, 0, 1861, 'eu_regulated'),
  ('sodiumteaundecylenoylhydrolyzedwheatprotein', 'SODIUM/TEA-UNDECYLENOYL HYDROLYZED WHEAT PROTEIN', '222400-10-4', null, '78522', '{cleansing,hair-conditioning,skin-conditioning,surfactant}', 'III/62', false, 0, 1862, 'eu_regulated'),
  ('soyamidedea', 'SOYAMIDE DEA', '68425-47-8', '270-355-6', '38202', '{emulsifying,emulsion-stabilising,foam-boosting,surfactant,viscosity-controlling}', 'III/60', false, 0, 1863, 'eu_regulated'),
  ('soyamine', 'SOYAMINE', '61790-18-9', '263-112-0', '38209', '{antistatic,emulsifying}', 'III/61', false, 0, 1864, 'eu_regulated'),
  ('soytrimoniumchloride', 'SOYTRIMONIUM CHLORIDE', '61790-41-8', '263-134-0', '38214', '{antistatic,emulsifying,hair-conditioning,preservative,surfactant}', 'V/44', false, 0, 1865, 'eu_regulated'),
  ('starchacrylatesacrylamidecopolymer', 'STARCH/ACRYLATES/ACRYLAMIDE COPOLYMER', null, null, '38234', '{binding,film-forming,viscosity-controlling}', 'III/66', false, 0, 1866, 'eu_regulated'),
  ('stearalkoniumchloride', 'STEARALKONIUM CHLORIDE', '122-19-0', '204-527-9', '38237', '{antistatic,preservative,surfactant}', 'III/65 V/54', false, 0, 1867, 'eu_regulated'),
  ('stearamidedea', 'STEARAMIDE DEA', '93-82-3', '202-280-1', '38242', '{antistatic,foam-boosting,viscosity-controlling}', 'III/60', false, 0, 1868, 'eu_regulated'),
  ('stearamine', 'STEARAMINE', '124-30-1', '204-695-3', '38267', '{antistatic}', 'III/61', false, 0, 1869, 'eu_regulated'),
  ('steartrimoniumbromide', 'STEARTRIMONIUM BROMIDE', '1120-02-1', '214-294-5', '38312', '{antistatic,hair-conditioning,preservative}', 'V/44', false, 0, 1870, 'eu_regulated'),
  ('steartrimoniumchloride', 'STEARTRIMONIUM CHLORIDE', '112-03-8', '203-929-1', '38313', '{antistatic,hair-conditioning,preservative}', 'V/44 III/286', false, 0, 1871, 'eu_regulated'),
  ('strontiumacetate', 'STRONTIUM ACETATE', '543-94-2', '208-854-8', '38353', '{oral-care,soothing}', 'III/58', false, 0, 1872, 'eu_regulated'),
  ('strontiumchloride', 'STRONTIUM CHLORIDE', '10476-85-4', '233-971-6', '38354', '{oral-care,skin-conditioning,soothing}', 'III/57', false, 0, 1873, 'eu_regulated'),
  ('strontiumchloridehexahydrate', 'STRONTIUM CHLORIDE HEXAHYDRATE', '10025-70-4', null, '58895', '{oral-care,skin-conditioning}', 'III/57', false, 0, 1874, 'eu_regulated'),
  ('strontiumhydroxide', 'STRONTIUM HYDROXIDE', '18480-07-4 / 1311-10-0', '242-367-1', '38355', '{buffering}', 'III/63', false, 0, 1875, 'eu_regulated'),
  ('strontiumperoxide', 'STRONTIUM PEROXIDE', '1314-18-7', '215-224-6', '38356', '{bleaching,oxidising}', 'III/12 III/64', false, 0, 1876, 'eu_regulated'),
  ('strontiumsulfide', 'STRONTIUM SULFIDE', '1314-96-1', '215-249-2', '38357', '{depilatory}', 'III/23', false, 0, 1877, 'eu_regulated'),
  ('strontiumthioglycolate', 'STRONTIUM THIOGLYCOLATE', '38337-95-0', '253-888-9', '38358', '{depilatory,hair-waving-or-straightening,reducing}', 'III/2a', false, 0, 1878, 'eu_regulated'),
  ('sulfatedpeanutoil', 'SULFATED PEANUT OIL', '73138-79-1', '277-298-6', '38405', '{cleansing,foaming,surfactant}', null, false, 0, 1879, 'eu_regulated'),
  ('sulfurizedtearicinoleate', 'SULFURIZED TEA-RICINOLEATE', '222721-88-2', null, '38412', '{hair-conditioning}', 'III/62', false, 0, 1880, 'eu_regulated'),
  ('sunfloweramidemea', 'SUNFLOWERAMIDE MEA', '69227-24-3', '273-927-3', '83859', '{cleansing,foam-boosting,viscosity-controlling}', 'III/61', false, 0, 1881, 'eu_regulated'),
  ('tallamidedea', 'TALLAMIDE DEA', '68155-20-4', '268-949-5', '38444', '{foam-boosting,surfactant,viscosity-controlling}', 'III/60', false, 0, 1882, 'eu_regulated'),
  ('tallowalkoniumchloride', 'TALLOWALKONIUM CHLORIDE', '61789-75-1', '263-085-5', '38456', '{antistatic,preservative,surfactant}', 'III/65 V/54', false, 0, 1883, 'eu_regulated'),
  ('tallowamidedea', 'TALLOWAMIDE DEA', '68140-08-9', '268-772-3', '38457', '{antistatic,emulsifying,emulsion-stabilising,foam-boosting,surfactant,viscosity-controlling}', 'III/60', false, 0, 1884, 'eu_regulated'),
  ('tallowtrimoniumchloride', 'TALLOWTRIMONIUM CHLORIDE', '8030-78-2', '232-447-4', '38468', '{antistatic,hair-conditioning,preservative,surfactant}', 'V/44', false, 0, 1885, 'eu_regulated'),
  ('teac1417alkylsecsulfonate', 'TEA C14-17 ALKYL SEC SULFONATE', null, null, '86878', '{cleansing,foam-boosting,hydrotrope}', 'III/62', false, 0, 1886, 'eu_regulated'),
  ('teaabietoylhydrolyzedcollagen', 'TEA-ABIETOYL HYDROLYZED COLLAGEN', '68918-77-4', null, '80605', '{antistatic,cleansing,hair-conditioning,skin-conditioning,skin-protecting,surfactant}', 'III/62', false, 0, 1887, 'eu_regulated'),
  ('teaacrylatesacrylonitrogenscopolymer', 'TEA-ACRYLATES/ACRYLONITROGENS COPOLYMER', null, null, '80606', '{film-forming}', 'III/62', false, 0, 1888, 'eu_regulated'),
  ('teaacrylatesethylhexylacrylatecopolymer', 'TEA-ACRYLATES/ETHYLHEXYL ACRYLATE COPOLYMER', null, null, '60082', '{film-forming}', 'III/62', false, 0, 1889, 'eu_regulated'),
  ('teac1015alkylsulfate', 'TEA-C10-15 ALKYL SULFATE', null, null, '38484', '{foaming,surfactant}', 'III/62', false, 0, 1890, 'eu_regulated'),
  ('teac1115alkylsulfate', 'TEA-C11-15 ALKYL SULFATE', null, null, '60084', '{cleansing,surfactant}', 'III/62', false, 0, 1891, 'eu_regulated'),
  ('teac1115parethsulfate', 'TEA-C11-15 PARETH SULFATE', null, null, '60169', '{emulsifying,surfactant}', 'III/62', false, 0, 1892, 'eu_regulated'),
  ('teac1213alkylphosphate', 'TEA-C12-13 ALKYL PHOSPHATE', null, null, '60118', '{surfactant}', 'III/62', false, 0, 1893, 'eu_regulated'),
  ('teac1213alkylsulfate', 'TEA-C12-13 ALKYL SULFATE', '223704-69-6', null, '38485', '{cleansing,foaming,surfactant}', 'III/62', false, 0, 1894, 'eu_regulated'),
  ('teac1213pareth3sulfate', 'TEA-C12-13 PARETH-3 SULFATE', null, null, '60119', '{emulsifying,surfactant}', 'III/62', false, 0, 1895, 'eu_regulated'),
  ('teac1214alkylphosphate', 'TEA-C12-14 ALKYL PHOSPHATE', null, null, '60120', '{cleansing,surfactant}', 'III/62', false, 0, 1896, 'eu_regulated'),
  ('teac1214alkylsulfate', 'TEA-C12-14 ALKYL SULFATE', '90583-18-9', '292-216-9', '38486', '{cleansing,foaming,surfactant}', 'III/62', false, 0, 1897, 'eu_regulated'),
  ('teac1215alkylsulfate', 'TEA-C12-15 ALKYL SULFATE', '68815-25-8', '272-364-0', '38487', '{cleansing,foaming,surfactant}', 'III/62', false, 0, 1898, 'eu_regulated'),
  ('teac818perfluoroalkylethylphosphate', 'TEA-C8-18 PERFLUOROALKYLETHYL PHOSPHATE', null, null, '82544', '{hair-conditioning,skin-conditioning,surfactant}', 'III/62', false, 0, 1899, 'eu_regulated'),
  ('teacanolate', 'TEA-CANOLATE', null, null, '80626', '{cleansing,emulsifying,foaming,surfactant}', 'III/62', false, 0, 1900, 'eu_regulated'),
  ('teacarbomer', 'TEA-CARBOMER', null, null, '80627', '{gel-forming,viscosity-controlling}', 'III/62', false, 0, 1901, 'eu_regulated'),
  ('teacocamidediacetate', 'TEA-COCAMIDE DIACETATE', null, null, '60121', '{chelating,cleansing,surfactant}', 'III/62', false, 0, 1902, 'eu_regulated'),
  ('teacocosulfate', 'TEA-COCO-SULFATE', null, null, '80629', '{cleansing,foaming,surfactant}', 'III/62', false, 0, 1903, 'eu_regulated'),
  ('teacocoate', 'TEA-COCOATE', '61790-64-5', '263-155-5', '38490', '{cleansing,emulsifying,foaming,surfactant}', 'III/62', false, 0, 1904, 'eu_regulated'),
  ('teacocoylalaninate', 'TEA-COCOYL ALANINATE', null, null, '60122', '{cleansing,hair-conditioning,surfactant}', 'III/62', false, 0, 1905, 'eu_regulated'),
  ('teacocoylglutamate', 'TEA-COCOYL GLUTAMATE', '68187-29-1', '269-084-6', '38492', '{cleansing,hair-conditioning,surfactant}', 'III/62', false, 0, 1906, 'eu_regulated'),
  ('teacocoylglutaminate', 'TEA-COCOYL GLUTAMINATE', null, null, '60123', '{cleansing,surfactant}', 'III/62', false, 0, 1907, 'eu_regulated'),
  ('teacocoylglycinate', 'TEA-COCOYL GLYCINATE', null, null, '60124', '{cleansing,emulsifying,surfactant}', 'III/62', false, 0, 1908, 'eu_regulated'),
  ('teacocoylhydrolyzedcollagen', 'TEA-COCOYL HYDROLYZED COLLAGEN', '68952-16-9', null, '38493', '{antistatic,cleansing,hair-conditioning,skin-conditioning,surfactant}', 'III/62', false, 0, 1909, 'eu_regulated'),
  ('teacocoylhydrolyzedsoyprotein', 'TEA-COCOYL HYDROLYZED SOY PROTEIN', null, null, '80632', '{antistatic,hair-conditioning,skin-conditioning}', 'III/62', false, 0, 1910, 'eu_regulated'),
  ('teacocoylsarcosinate', 'TEA-COCOYL SARCOSINATE', '68411-96-1', null, '38495', '{cleansing,foaming,hair-conditioning,surfactant}', 'III/62', false, 0, 1911, 'eu_regulated'),
  ('teadextrinoctenylsuccinate', 'TEA-DEXTRIN OCTENYLSUCCINATE', null, null, '60125', '{emollient,emulsifying,emulsion-stabilising,hair-conditioning,humectant,skin-conditioning,surfactant}', 'III/62', false, 0, 1912, 'eu_regulated'),
  ('teadiethanolaminoethylpolyisobutenylsuccinate', 'TEA-DIETHANOLAMINOETHYL POLYISOBUTENYLSUCCINATE', '67762-80-5', null, '60126', '{emulsifying,surfactant}', 'III/62', false, 0, 1913, 'eu_regulated'),
  ('teadimethiconepeg7phosphate', 'TEA-DIMETHICONE PEG-7 PHOSPHATE', '175893-65-9', null, '60127', '{cleansing,emulsifying,surfactant}', 'III/62', false, 0, 1914, 'eu_regulated'),
  ('teaglyceryldimaleate', 'TEA-GLYCERYL DIMALEATE', null, null, '60130', '{hair-conditioning}', 'III/62', false, 0, 1915, 'eu_regulated'),
  ('teahydrochloride', 'TEA-HYDROCHLORIDE', '637-39-8', '211-284-2', '38499', '{viscosity-controlling}', 'III/62', false, 0, 1916, 'eu_regulated'),
  ('teahydrogenatedcocoate', 'TEA-HYDROGENATED COCOATE', null, null, '60131', '{cleansing,surfactant}', 'III/62', false, 0, 1917, 'eu_regulated'),
  ('teahydrogenatedtallowoylglutamate', 'TEA-HYDROGENATED TALLOWOYL GLUTAMATE', null, null, '60132', '{cleansing,hair-conditioning,surfactant}', 'III/62', false, 0, 1918, 'eu_regulated'),
  ('teahydroiodide', 'TEA-HYDROIODIDE', '7601-53-8', '231-508-2', '80637', '{buffering,skin-conditioning}', 'III/62', false, 0, 1919, 'eu_regulated'),
  ('teaisostearate', 'TEA-ISOSTEARATE', '88120-12-1', '289-375-1', '80638', '{cleansing,emulsifying,hair-conditioning,surfactant}', 'III/62', false, 0, 1920, 'eu_regulated'),
  ('teaisostearoylhydrolyzedcollagen', 'TEA-ISOSTEAROYL HYDROLYZED COLLAGEN', null, null, '80639', '{cleansing,hair-conditioning,skin-conditioning,surfactant}', 'III/62', false, 0, 1921, 'eu_regulated'),
  ('tealaneth5sulfate', 'TEA-LANETH-5 SULFATE', null, null, '80641', '{emulsifying,skin-conditioning,surfactant}', 'III/62', false, 0, 1922, 'eu_regulated'),
  ('tealauraminopropionate', 'TEA-LAURAMINOPROPIONATE', '14171-00-7', '238-015-1', '80642', '{antistatic,cleansing,foam-boosting,hair-conditioning,surfactant}', 'III/62', false, 0, 1923, 'eu_regulated'),
  ('tealaurate', 'TEA-LAURATE', '2224-49-9', '218-749-9', '80643', '{emulsifying,foaming,surfactant}', 'III/62', false, 0, 1924, 'eu_regulated'),
  ('tealauratemyristate', 'TEA-LAURATE/MYRISTATE', null, null, '60133', '{cleansing,emulsifying,surfactant}', 'III/62', false, 0, 1925, 'eu_regulated'),
  ('tealaurethsulfate', 'TEA-LAURETH SULFATE', '27028-82-6', null, '80644', '{cleansing,emulsifying,foaming,surfactant}', 'III/62', false, 0, 1926, 'eu_regulated'),
  ('tealaureth4phosphate', 'TEA-LAURETH-4 PHOSPHATE', null, null, '60134', '{emulsifying,surfactant}', 'III/62', false, 0, 1927, 'eu_regulated'),
  ('tealauroylcollagenaminoacids', 'TEA-LAUROYL COLLAGEN AMINO ACIDS', null, null, '80645', '{cleansing,hair-conditioning,skin-conditioning,surfactant}', 'III/62', false, 0, 1928, 'eu_regulated'),
  ('tealauroylglutamate', 'TEA-LAUROYL GLUTAMATE', '53576-49-1', '258-636-1', '38510', '{cleansing,hair-conditioning,surfactant}', 'III/62', false, 0, 1929, 'eu_regulated'),
  ('tealauroylhydrolyzedcollagen', 'TEA-LAUROYL HYDROLYZED COLLAGEN', null, null, '80647', '{cleansing,hair-conditioning,skin-conditioning,surfactant}', 'III/62', false, 0, 1930, 'eu_regulated'),
  ('tealauroylkeratinaminoacids', 'TEA-LAUROYL KERATIN AMINO ACIDS', null, null, '80648', '{antistatic,cleansing,hair-conditioning,skin-conditioning,surfactant}', 'III/62', false, 0, 1931, 'eu_regulated'),
  ('tealauroyllactylate', 'TEA-LAUROYL LACTYLATE', null, null, '38513', '{emulsifying,surfactant}', 'III/62', false, 0, 1932, 'eu_regulated'),
  ('tealauroylmethylaminopropionate', 'TEA-LAUROYL METHYLAMINOPROPIONATE', '89353-55-9', null, '38514', '{cleansing,surfactant}', 'III/62', false, 0, 1933, 'eu_regulated'),
  ('tealauroylsarcosinate', 'TEA-LAUROYL SARCOSINATE', '16693-53-1', '240-736-1', '80663', '{antistatic,cleansing,foaming,hair-conditioning,surfactant}', 'III/62', false, 0, 1934, 'eu_regulated'),
  ('tealauroylmyristoylaspartate', 'TEA-LAUROYL/MYRISTOYL ASPARTATE', null, null, '60170', '{cleansing,hair-conditioning,surfactant}', 'III/62', false, 0, 1935, 'eu_regulated'),
  ('tealaurylphosphate', 'TEA-LAURYL PHOSPHATE', null, null, '60171', '{cleansing,foam-boosting,surfactant}', 'III/62', false, 0, 1936, 'eu_regulated'),
  ('tealaurylsulfate', 'TEA-LAURYL SULFATE', '139-96-8', '205-388-7', '38517', '{cleansing,emulsifying,foaming,surfactant}', 'III/62', false, 0, 1937, 'eu_regulated'),
  ('teamyristaminopropionate', 'TEA-MYRISTAMINOPROPIONATE', '61791-98-8', '263-210-3', '80666', '{antistatic,cleansing,foaming,hair-conditioning,surfactant}', 'III/62', false, 0, 1938, 'eu_regulated'),
  ('teamyristate', 'TEA-MYRISTATE', '41669-40-3', '255-486-9', '38519', '{cleansing,emulsifying,surfactant}', 'III/62', false, 0, 1939, 'eu_regulated'),
  ('teamyristoylhydrolyzedcollagen', 'TEA-MYRISTOYL HYDROLYZED COLLAGEN', '69430-23-5', null, '80668', '{antistatic,cleansing,hair-conditioning,skin-conditioning,surfactant}', 'III/62', false, 0, 1940, 'eu_regulated'),
  ('teaoleate', 'TEA-OLEATE', '2717-15-9', '220-311-7', '38521', '{cleansing,emulsifying,surfactant}', 'III/62', false, 0, 1941, 'eu_regulated'),
  ('teaoleoylhydrolyzedcollagen', 'TEA-OLEOYL HYDROLYZED COLLAGEN', null, null, '80670', '{antistatic,cleansing,hair-conditioning,skin-conditioning,surfactant}', 'III/62', false, 0, 1942, 'eu_regulated'),
  ('teaoleoylsarcosinate', 'TEA-OLEOYL SARCOSINATE', '17736-08-2', '241-727-5', '80671', '{antistatic,cleansing,foaming,hair-conditioning,surfactant}', 'III/62', false, 0, 1943, 'eu_regulated'),
  ('teaoleylsulfate', 'TEA-OLEYL SULFATE', null, null, '80672', '{cleansing,emulsifying,foaming,surfactant}', 'III/62', false, 0, 1944, 'eu_regulated'),
  ('teapalmkernelsarcosinate', 'TEA-PALM KERNEL SARCOSINATE', null, null, '80673', '{antistatic,cleansing,foaming,hair-conditioning,surfactant}', 'III/62', false, 0, 1945, 'eu_regulated'),
  ('teapalmitate', 'TEA-PALMITATE', '49719-60-0', '256-444-2', '38526', '{cleansing,emulsifying,surfactant}', 'III/62', false, 0, 1946, 'eu_regulated'),
  ('teapeg3cocamidesulfate', 'TEA-PEG-3 COCAMIDE SULFATE', '73246-94-3', null, '38528', '{cleansing,emulsifying,foaming,hydrotrope,surfactant}', 'III/62', false, 0, 1947, 'eu_regulated'),
  ('teapeg50hydrogenatedcastoroilsuccinate', 'TEA-PEG-50 HYDROGENATED CASTOR OIL SUCCINATE', null, null, '60172', '{emulsifying}', 'III/62', false, 0, 1948, 'eu_regulated'),
  ('teaphenylbenzimidazolesulfonate', 'TEA-PHENYLBENZIMIDAZOLE SULFONATE', '73705-00-7', null, '38529', '{uv-absorber,uv-filter}', 'III/62 VI/6', false, 0, 1949, 'eu_regulated'),
  ('tearosinate', 'TEA-ROSINATE', '61790-65-5', '263-156-0', '80679', '{cleansing,surfactant,viscosity-controlling}', 'III/62', false, 0, 1950, 'eu_regulated'),
  ('teasorbate', 'TEA-SORBATE', null, null, '38533', '{antimicrobial,preservative}', 'III/62 V/4', false, 0, 1951, 'eu_regulated'),
  ('teastearate', 'TEA-STEARATE', '4568-28-9', '224-945-5', '38534', '{cleansing,emulsifying,surfactant}', 'III/62', false, 0, 1952, 'eu_regulated'),
  ('teatallate', 'TEA-TALLATE', '68132-46-7 / 67784-78-5', '268-638-4 / 267-053-1', '38536', '{cleansing,emulsifying,surfactant}', 'III/62', false, 0, 1953, 'eu_regulated'),
  ('teatridecylbenzenesulfonate', 'TEA-TRIDECYLBENZENESULFONATE', '61886-59-7', '263-296-2', '38537', '{cleansing,surfactant}', 'III/62', false, 0, 1954, 'eu_regulated'),
  ('teaundecylenate', 'TEA-UNDECYLENATE', '84471-25-0', '282-908-9', '38538', '{cleansing,preservative,surfactant}', 'III/62 V/18', false, 0, 1955, 'eu_regulated'),
  ('teaundecylenoylhydrolyzedcollagen', 'TEA-UNDECYLENOYL HYDROLYZED COLLAGEN', '68951-91-7', null, '80687', '{antidandruff,antistatic,cleansing,hair-conditioning,skin-conditioning,surfactant}', 'III/62', false, 0, 1956, 'eu_regulated'),
  ('terpenealcoholsacetates', 'TERPENE ALCOHOLS ACETATES', '69103-01-1', '273-868-3', '41507', '{perfuming}', 'III/127', false, 0, 1957, 'eu_regulated'),
  ('terpenesandterpenoidssinpine', 'TERPENES AND TERPENOIDS SINPINE', '68917-63-5', '272-842-9', '41510', '{perfuming}', 'III/130', false, 0, 1958, 'eu_regulated'),
  ('tetraaminopyrimidinesulfate', 'TETRAAMINOPYRIMIDINE SULFATE', '5392-28-9', '226-393-0', '60226', '{hair-dyeing}', 'Annex III/I/255 - Directive 2012/21EU', false, 0, 1959, 'eu_regulated'),
  ('tetrabromophenolblue', 'TETRABROMOPHENOL BLUE', '4430-25-5', '224-622-9', '60227', '{hair-dyeing}', null, false, 0, 1960, 'eu_regulated'),
  ('tetrahydrofurfurylalcohol', 'TETRAHYDROFURFURYL ALCOHOL', '97-99-4', '202-625-6', '80723', '{masking,solvent}', 'CMR 1B - Reg (EU) n. 605/2014 - data of application 1st Jan 2016', false, 0, 1961, 'eu_regulated'),
  ('tetramethrin', 'TETRAMETHRIN', '7696-12-0', '231-711-6', '60243', '{antimicrobial}', null, false, 0, 1962, 'eu_regulated'),
  ('tetrapotassiumetidronate', 'TETRAPOTASSIUM ETIDRONATE', '14860-53-8', '238-928-5', '38566', '{chelating}', 'III/53', false, 0, 1963, 'eu_regulated'),
  ('thimerosal', 'THIMEROSAL', '54-64-8', '200-210-4', '38582', '{preservative}', 'V/16', false, 0, 1964, 'eu_regulated'),
  ('thioglycolicacid', 'THIOGLYCOLIC ACID', '68-11-1', '200-677-4', '38587', '{antioxidant,depilatory,hair-waving-or-straightening,reducing}', 'III/2a', false, 0, 1965, 'eu_regulated'),
  ('thujaoccidentalisbarkextract', 'THUJA OCCIDENTALIS BARK EXTRACT', '90131-58-1', '290-370-1', '59764', '{skin-conditioning}', 'III/119', false, 0, 1966, 'eu_regulated'),
  ('thujaoccidentalisleafoil', 'THUJA OCCIDENTALIS LEAF OIL', '90131-58-1 / 8007-20-3', '290-370-1', '80246', '{masking,perfuming,tonic}', 'III/119', false, 0, 1967, 'eu_regulated'),
  ('thujaoccidentalisrootextract', 'THUJA OCCIDENTALIS ROOT EXTRACT', '90131-58-1', '290-370-1', '59737', '{skin-conditioning}', 'III/119', false, 0, 1968, 'eu_regulated'),
  ('thujaoccidentalisstemoil', 'THUJA OCCIDENTALIS STEM OIL', '90131-58-1', '290-370-1', '41515', '{perfuming}', 'III/119', false, 0, 1969, 'eu_regulated'),
  ('tipaacrylatesethylhexylacrylatecopolymer', 'TIPA-ACRYLATES/ETHYLHEXYL ACRYLATE COPOLYMER', null, null, '59765', '{film-forming}', 'III/62', false, 0, 1970, 'eu_regulated'),
  ('tipalaurethsulfate', 'TIPA-LAURETH SULFATE', '107600-36-2', null, '38614', '{cleansing,foaming,surfactant}', 'III/62', false, 0, 1971, 'eu_regulated'),
  ('tipalaurylsulfate', 'TIPA-LAURYL SULFATE', '66161-60-2', '266-195-1', '80263', '{cleansing,emulsifying,foaming,surfactant}', 'III/62', false, 0, 1972, 'eu_regulated'),
  ('tipamyristate', 'TIPA-MYRISTATE', null, null, '59766', '{cleansing,surfactant}', 'III/62', false, 0, 1973, 'eu_regulated'),
  ('tipastearate', 'TIPA-STEARATE', '10042-67-8', '233-129-8', '80264', '{cleansing,emulsifying,surfactant}', 'III/62', false, 0, 1974, 'eu_regulated'),
  ('toluene', 'TOLUENE', '108-88-3', '203-625-9', '80281', '{antioxidant,solvent}', 'III/185', false, 0, 1975, 'eu_regulated'),
  ('tosylamide', 'TOSYLAMIDE', '70-55-3 / 88-19-7', '200-741-1 / 201-808-8', '59784', '{plasticiser}', 'II/307', false, 0, 1976, 'eu_regulated'),
  ('transroseketone5', 'TRANS-ROSE KETONE-5', '39872-57-6', '254-663-8', '41520', '{perfuming}', 'III/159', false, 0, 1977, 'eu_regulated'),
  ('transgenicnematoderhpolypeptide47', 'TRANSGENIC NEMATODE RH-POLYPEPTIDE-47', null, null, '89942', '{emollient,humectant,skin-conditioning}', 'II/416', false, 0, 1978, 'eu_regulated'),
  ('transgenicricerhpolypeptide45', 'TRANSGENIC RICE RH-POLYPEPTIDE-45', null, null, '87484', '{skin-conditioning,skin-protecting}', 'II/416', false, 0, 1979, 'eu_regulated'),
  ('transgenicsilkwormrhpolypeptide47', 'TRANSGENIC SILKWORM RH-POLYPEPTIDE-47', null, null, '89941', '{emollient,humectant,skin-conditioning}', 'II/416', false, 0, 1980, 'eu_regulated'),
  ('transgenicsilkwormrhpolypeptide69', 'TRANSGENIC SILKWORM RH-POLYPEPTIDE-69', null, null, '91582', '{humectant,skin-conditioning}', 'II/416', false, 0, 1981, 'eu_regulated'),
  ('triclocarban', 'TRICLOCARBAN', '101-20-2', '202-924-1', '38662', '{deodorant,preservative}', 'III/100 V/23', false, 0, 1982, 'eu_regulated'),
  ('triisopropanolamine', 'TRIISOPROPANOLAMINE', '122-20-3', '204-528-4', '38722', '{buffering}', 'III/62', false, 0, 1983, 'eu_regulated'),
  ('trilaurylamine', 'TRILAURYLAMINE', '102-87-4', '203-063-4', '38735', '{antistatic}', 'III/62', false, 0, 1984, 'eu_regulated'),
  ('trimethylbenzoyldiphenylphosphineoxide', 'TRIMETHYLBENZOYL DIPHENYLPHOSPHINE OXIDE', '75980-60-8', '278-355-8', '87159', '{skin-conditioning}', null, false, 0, 1985, 'eu_regulated'),
  ('trimethylolpropanetriacrylate', 'TRIMETHYLOLPROPANE TRIACRYLATE', '15625-89-5', '239-701-3', '59859', '{film-forming,hair-conditioning,hair-fixing}', null, false, 0, 1986, 'eu_regulated'),
  ('trioctyldodecylborate', 'TRIOCTYLDODECYL BORATE', null, null, '38754', '{emollient}', 'III/1a', false, 0, 1987, 'eu_regulated'),
  ('tripeptide46hexapeptide40oligopeptide96oligopeptide91tetrapeptide38rhpolypeptide9', 'TRIPEPTIDE-46 HEXAPEPTIDE-40 OLIGOPEPTIDE-96 OLIGOPEPTIDE-91 TETRAPEPTIDE-38 RH-POLYPEPTIDE-9', null, null, '90642', '{hair-conditioning,skin-conditioning}', 'II/416', false, 0, 1988, 'eu_regulated'),
  ('trisbiphenyltriazine', 'TRIS-BIPHENYL TRIAZINE', '31274-51-8', null, '83271', '{uv-absorber}', null, false, 0, 1989, 'eu_regulated'),
  ('turpentine', 'TURPENTINE', '8006-64-2 / 9005-90-7 / 8052-14-0', '232-350-7 / 232-688-5 / -', '41521', '{perfuming}', 'III/124 III/125 III/126', false, 0, 1990, 'eu_regulated'),
  ('undecylenamidedea', 'UNDECYLENAMIDE DEA', '25377-64-4', '246-914-5', '38823', '{antidandruff,antimicrobial,antistatic,foam-boosting,hair-conditioning,viscosity-controlling}', 'III/60', false, 0, 1991, 'eu_regulated'),
  ('undecylenicacid', 'UNDECYLENIC ACID', '112-38-9', '203-965-8', '38829', '{cleansing,emulsifying,preservative,surfactant}', 'V/18', false, 0, 1992, 'eu_regulated'),
  ('ureaperoxide', 'UREA PEROXIDE', '124-43-6', '204-701-4', '38839', '{oxidising}', 'III/12', false, 0, 1993, 'eu_regulated'),
  ('vinylacetate', 'VINYL ACETATE', '108-05-4', '203-545-4', '38882', '{film-forming}', 'CMR 2 (carc.2) Reg (EU) No 944/2013- banned since 1st Jan 2015', false, 0, 1994, 'eu_regulated'),
  ('wheatgermamidedea', 'WHEAT GERMAMIDE DEA', '124046-39-5', null, '38903', '{foam-boosting,skin-conditioning,surfactant,viscosity-controlling}', 'III/60', false, 0, 1995, 'eu_regulated'),
  ('zincacetate', 'ZINC ACETATE', '557-34-6', '209-170-2', '38949', '{antimicrobial}', 'III/24', false, 0, 1996, 'eu_regulated'),
  ('zincascorbate', 'ZINC ASCORBATE', '134343-96-7', null, '60270', '{antioxidant,oral-care,skin-protecting}', 'III/24', false, 0, 1997, 'eu_regulated'),
  ('zincaspartate', 'ZINC ASPARTATE', '36393-20-1', '253-012-5', '38951', '{skin-conditioning}', 'III/24', false, 0, 1998, 'eu_regulated'),
  ('zincborate', 'ZINC BORATE', '1332-07-6', '215-566-6', '38952', '{antimicrobial}', 'III/1a III/24', false, 0, 1999, 'eu_regulated'),
  ('zinccocethsulfate', 'ZINC COCETH SULFATE', null, null, '60273', '{cleansing,emulsifying,surfactant}', 'III/24', false, 0, 2000, 'eu_regulated'),
  ('zinccocosulfate', 'ZINC COCO-SULFATE', null, null, '60274', '{cleansing,emulsifying,surfactant}', 'III/24', false, 0, 2001, 'eu_regulated'),
  ('zinccysteinate', 'ZINC CYSTEINATE', null, null, '60275', '{antimicrobial}', 'III/24', false, 0, 2002, 'eu_regulated'),
  ('zincdibutyldithiocarbamate', 'ZINC DIBUTYLDITHIOCARBAMATE', '136-23-2', '205-232-8', '38957', '{antimicrobial,antioxidant}', 'III/24', false, 0, 2003, 'eu_regulated'),
  ('zincformaldehydesulfoxylate', 'ZINC FORMALDEHYDE SULFOXYLATE', '24887-06-7', '246-515-6', '80779', '{reducing}', 'III/24', false, 0, 2004, 'eu_regulated'),
  ('zincglutamate', 'ZINC GLUTAMATE', '1949-15-1 / 14269-55-7 / 34992-53-5', '- / - / 252-309-7', '38962', '{deodorant,skin-conditioning}', 'III/24', false, 0, 2005, 'eu_regulated'),
  ('zincglycinate', 'ZINC GLYCINATE', '14281-83-5', '238-173-1', '60301', '{buffering}', 'III/24', false, 0, 2006, 'eu_regulated'),
  ('zinchydrolyzedcollagen', 'ZINC HYDROLYZED COLLAGEN', null, null, '80783', '{antistatic,hair-conditioning,skin-conditioning}', 'III/24', false, 0, 2007, 'eu_regulated'),
  ('zinchydrolyzedhyaluronate', 'ZINC HYDROLYZED HYALURONATE', null, null, '88125', '{humectant,skin-conditioning}', 'III/24', false, 0, 2008, 'eu_regulated'),
  ('zincmagnesiumaspartate', 'ZINC MAGNESIUM ASPARTATE', null, null, '60303', '{antimicrobial,buffering,skin-protecting}', 'III/24', false, 0, 2009, 'eu_regulated'),
  ('zincpentadecenetricarboxylate', 'ZINC PENTADECENE TRICARBOXYLATE', null, null, '38971', '{anticaking,skin-conditioning,surfactant}', 'III/24', false, 0, 2010, 'eu_regulated'),
  ('zincperoxide', 'ZINC PEROXIDE', '1314-22-3', '215-226-7', '38972', '{oxidising}', 'III/12', false, 0, 2011, 'eu_regulated'),
  ('zincphenolsulfonate', 'ZINC PHENOLSULFONATE', '127-82-2', '204-867-8', '38973', '{antimicrobial,astringent,deodorant}', 'III/25', false, 0, 2012, 'eu_regulated'),
  ('zincsalicylate', 'ZINC SALICYLATE', '16283-36-6', '240-380-7', '60305', '{antimicrobial}', 'III/24', false, 0, 2013, 'eu_regulated'),
  ('zincthiosalicylate', 'ZINC THIOSALICYLATE', '16742-82-8', null, '60307', '{antioxidant,hair-conditioning,skin-conditioning}', 'III/24', false, 0, 2014, 'eu_regulated'),
  ('zincundecylenoylhydrolyzedwheatprotein', 'ZINC UNDECYLENOYL HYDROLYZED WHEAT PROTEIN', null, null, '60308', '{emulsion-stabilising,hair-conditioning,skin-conditioning}', 'III/24', false, 0, 2015, 'eu_regulated'),
  ('zirconiumdioxide', 'ZIRCONIUM DIOXIDE', '1314-23-4', '215-227-2', '84985', '{opacifying}', null, false, 0, 2016, 'eu_regulated')
on conflict (inci_key) do nothing;

-- Chất gây dị ứng hương liệu phải ghi nhãn (Phụ lục III, gồm danh sách mở rộng của Quy định (EU) 2023/1545)
update public.inci_catalog set is_fragrance_allergen = true where inci_key in (
  '1methyl4methylvinylcyclohexene', '6methylcoumarin', 'acetylcedrene', 'alphadamascone', 'alphaisomethylionone', 'alphaterpinene', 'amylcinnamal', 'amylcinnamylalcohol', 'amylsalicylate', 'anethole', 'anisealcohol', 'benzaldehyde', 'benzylalcohol', 'benzylbenzoate', 'benzylcinnamate', 'benzylsalicylate', 'betacaryophyllene', 'camphor', 'canangaodorataflowerextract', 'canangaodoratafloweroil', 'carvone', 'cedrusatlanticabarkextract', 'cedrusatlanticabarkoil', 'cedrusatlanticabarkwater', 'cedrusatlanticaleafextract', 'cedrusatlanticawoodextract', 'cinnamal', 'cinnamomumcassialeafoil', 'cinnamylalcohol', 'citral', 'citronellol', 'citrusaurantiumamarafloweroil', 'citrusaurantiumamarapeeloil', 'citrusaurantiumbergamiapeeloil', 'citrusaurantiumdulcisfloweroil', 'citrusaurantiumdulcispeeloil', 'coumarin', 'eucalyptusglobulusleaftwigoil', 'eugeniacaryophyllusfloweroil', 'eugeniacaryophyllusleafoil', 'eugeniacaryophyllusstemoil', 'eugenol', 'everniafurfuracealichenextract', 'everniaprunastriextract', 'everniaprunastrilichenextract', 'farnesol', 'geranial', 'geraniol', 'geranylacetate', 'hexadecanolactone', 'hexamethylindanopyran', 'hexylcinnamal', 'hydroxycitronellal', 'isoeugenol', 'isoeugenylacetate', 'jasminumofficinaleflowerextract', 'juniperusvirginianawoodoil', 'lavandulaangustifoliaflowerleafstemextract', 'lavandulahybridaextract', 'lavandulahybridaflowerextract', 'lavandulaintermediaextract', 'lavandulaintermediaflowerleafstemextract', 'lavandulaintermediaflowerleafstemoil', 'limonene', 'linalool', 'linalylacetate', 'menthaviridisleafoil', 'menthol', 'methyl2octynoate', 'methylsalicylate', 'myroxylonbalsamumpereiraebalsamextract', 'myroxylonbalsamumpereiraebalsamoil', 'myroxylonpereiraeoil', 'narcissusjonquillaextract', 'narcissuspoeticusextract', 'narcissuspseudonarcissusflowerextract', 'neral', 'pelargoniumgraveolensfloweroil', 'pinene', 'pinusmugoleafoil', 'pinusmugotwigleafextract', 'pinusmugotwigoil', 'pinuspumilatwigleafextract', 'pinuspumilatwigleafoil', 'rosaalbaflowerextract', 'rosacaninafloweroil', 'rosacentifoliafloweroil', 'rosagallicafloweroil', 'rosamoschataoil', 'rosarugosafloweroil', 'salicylaldehyde', 'santalol', 'sclareol', 'terpineol', 'terpinolene', 'tetramethylacetyloctahydronaphthalenes', 'trimethylbenzenepropanol', 'turpentine', 'vanillin'
);

insert into public.inci_eu_annex_entries (annex, ref, part, substance, product_types, max_text, max_pct, scope, basis, other_text, warnings, labelling_allergen, regulation, updated_on) values
  ('III', '2a', 'a', 'Thioglycolic acid and its salts', 'Hair products', '(i) 8% (ii) 11%', null, 'specific', null, '(a) (i) General use ready for use pH 7 to 9.5 (ii) Professional use ready for use pH 7 to 9.5
(b) ready for use pH 7 to 12.7
(c) ready for use pH 7 to 9.5
(d) ready for use pH 7 to 9,5', 'Conditions of use:
(a) (b) (c) (d)
Avoid contact with eyes
Rinse eyes immediately if product comes into contact with them.
(a) (c) (d)
Wear suitable gloves
Warnings to be printed on the label:
(a)(i) (b) (c)
Contains thioglycolate
Follow the instructions
Keep out of reach of children
(a)(ii) (d)
For professional use only
Contains thioglycolate
Follow the instructions''', false, '(EU) 2015/1190', '27/07/2020'),
  ('III', '2a', 'b', 'Thioglycolic acid and its salts', 'Depilatories', '5%', 5.0, 'specific', 'as_is', '(a) (i) General use ready for use pH 7 to 9.5 (ii) Professional use ready for use pH 7 to 9.5
(b) ready for use pH 7 to 12.7
(c) ready for use pH 7 to 9.5
(d) ready for use pH 7 to 9,5', 'Conditions of use:
(a) (b) (c) (d)
Avoid contact with eyes
Rinse eyes immediately if product comes into contact with them.
(a) (c) (d)
Wear suitable gloves
Warnings to be printed on the label:
(a)(i) (b) (c)
Contains thioglycolate
Follow the instructions
Keep out of reach of children
(a)(ii) (d)
For professional use only
Contains thioglycolate
Follow the instructions''', false, '(EU) 2015/1190', '27/07/2020'),
  ('III', '2a', 'c', 'Thioglycolic acid and its salts', 'Hair rinse-off products', '2%', 2.0, 'specific', 'as_is', '(a) (i) General use ready for use pH 7 to 9.5 (ii) Professional use ready for use pH 7 to 9.5
(b) ready for use pH 7 to 12.7
(c) ready for use pH 7 to 9.5
(d) ready for use pH 7 to 9,5', 'Conditions of use:
(a) (b) (c) (d)
Avoid contact with eyes
Rinse eyes immediately if product comes into contact with them.
(a) (c) (d)
Wear suitable gloves
Warnings to be printed on the label:
(a)(i) (b) (c)
Contains thioglycolate
Follow the instructions
Keep out of reach of children
(a)(ii) (d)
For professional use only
Contains thioglycolate
Follow the instructions''', false, '(EU) 2015/1190', '27/07/2020'),
  ('III', '2a', 'd', 'Thioglycolic acid and its salts', 'Products intended for eyelash waving', '11% The abovementioned percentages are calculated as thioglycollic acid', 11.0, 'specific', 'other', '(a) (i) General use ready for use pH 7 to 9.5 (ii) Professional use ready for use pH 7 to 9.5
(b) ready for use pH 7 to 12.7
(c) ready for use pH 7 to 9.5
(d) ready for use pH 7 to 9,5', 'Conditions of use:
(a) (b) (c) (d)
Avoid contact with eyes
Rinse eyes immediately if product comes into contact with them.
(a) (c) (d)
Wear suitable gloves
Warnings to be printed on the label:
(a)(i) (b) (c)
Contains thioglycolate
Follow the instructions
Keep out of reach of children
(a)(ii) (d)
For professional use only
Contains thioglycolate
Follow the instructions''', false, '(EU) 2015/1190', '27/07/2020'),
  ('III', '2b', '', 'Thioglycolic acid esters', 'Hair waving or straightening products', '(a) 8% 
(b) 11% 
The abovementioned percentages are calculated as thioglycollic acid', null, 'specific', null, '(a) General use
ready for use pH 6 to 9.5 
(b) Professional use
ready for use pH 6 to 9.5', 'Conditions of use:
(a) (b)
May cause sensitization in the event of skin contact 
Avoid contact with eyes 
In the event of contact with eyes, rinse immediately with plenty of water and seek medical advice 
Wear suitable gloves
Warnings:
Contains thioglycolate 
Follow the instructions
Keep out of reach of children
(b) For professional use only', false, '(EC) 2009/1223', '17/10/2010'),
  ('III', '3', '', 'Oxalic acid, its esters and alkaline salts', 'Hair products', '5%', 5.0, 'specific', 'as_is', 'Professional use', 'For professional use only', false, '(EC) 2009/1223', '17/10/2010'),
  ('III', '4', '', 'Ammonia', null, '6% (as NH3)', 6.0, 'all', 'other', null, 'Above 2%: Contains ammonia', false, '(EC) 2009/1223', '17/10/2010'),
  ('III', '5', '', 'Tosylchloramide sodium (INN)', null, '0.2%', 0.2, 'all', 'as_is', null, null, false, '(EC) 2009/1223', '17/10/2010'),
  ('III', '6', 'a', 'Chlorates of alkali metals', 'Toothpaste', '5%', 5.0, 'specific', 'as_is', null, null, false, '(EC) 2009/1223', '04/11/2010'),
  ('III', '6', 'b', 'Chlorates of alkali metals', 'Other products', '3%', 3.0, 'other', 'as_is', null, null, false, '(EC) 2009/1223', '04/11/2010'),
  ('III', '8a', '', 'p-Phenylenediamine and its salts', 'Hair dye substance in oxidative hair dye products', null, null, 'specific', null, '(a) General use
(b) Professional use For (a) and (b): After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 2 % calculated as free base', '(a) To be printed on the label: The mixing ratio. ‘ Hair colourants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary “black henna” tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary “black henna” tattoo in the past. Contains phenylenediamines. Do not use to dye eyelashes or eyebrows.''
(b) To be printed on the label: The mixing ratio. ‘For professional use only. Hair colourants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary “black henna” tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary “black henna” tattoo in the past. Contains phenylenediamines. Wear suitable gloves.''', false, '(EC) 2013/344', '03/03/2015'),
  ('III', '8b', '', 'p- Phenylene-diamine and its salts', 'Products intended for colouring eyelashes', null, null, 'specific', null, 'After mixing under oxidative conditions the maximum concentration applied to eyelashes must not exceed 2 % calculated as free base.
For professional use only.', 'To be printed on the label: The mixing ratio. “For professional use only. This product can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase the risk of allergy. Eyelashes shall not be coloured if the consumer: — has a rash on the face or sensitive, irritated and damaged scalp, — has experienced any reaction after colouring hair or eyelashes, — has experienced a reaction to a temporary ‘black henna'' tattoo in the past. Rinse eyes immediately if product comes into contact with them. Contains phenylenediamines. Wear suitable gloves.” ''', false, '(EC) 2013/1197', '12/02/2014'),
  ('III', '8c', '', 'Ethanol, 2,2′-[(2-nitro-1,4-phenylene)diimino]bis-(9CI)', '(a) Hair dye substance in oxidative hair dye products 
(b) Hair dye substance in non-oxidative hair dye products', '(b) As from 3 September 2017: 1,5 %', 1.5, 'specific', 'other', '(a) As from 3 September 2017, after mixing under oxidative conditions the maximum concentration applied to hair must not exceed 1,0 % 
For (a) and (b), as from 3 September 2017: 
— Do not use with nitrosating agents 
— Maximum nitrosamine content: 50 μg/kg 
— Keep in nitrite-free containers', 'a) As from 3 March 2018, to be printed on the label: 
The mixing ratio. “Hair colourants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. 
Do not colour your hair if: 
— you have a rash on your face or sensitive, irritated and damaged scalp, 
— you have ever experienced any reaction after colouring your hair,
— you have experienced a reaction to a temporary ‘black henna'' tattoo in the past”.''', false, '(EC) 2009/1223', '28/07/2020'),
  ('III', '8', '', 'N-substituted derivatives of p- Phenylenediamine and their salts; N- substituted derivatives of o-Phenylenediamine (1 ), with exception of those derivatives listed elsewhere in this Annex and under reference numbers 1309, 1311, and 1312 in Annex II', 'Hair dye substance in oxidative hair dye products', '(a) General use
(b) Professional use 
For (a) and (b): After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 3 % calculated as free base', null, 'specific', null, '(1 ) These substances may be used singly or in combination provided that the sum of the ratios of the levels of each of them in the cosmetic product expressed with reference to the maximum level authorised for each of them does not exceed 1.''', '(a) To be printed on the label: The mixing ratio. “ Hair colourants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ‘black henna'' tattoo in the past. Contains phenylenediamines. Do not use to dye eyelashes or eyebrows”
(b) To be printed on the label: The mixing ratio. “For professional use only Hair colourants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy.
Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ‘black henna'' tattoo in the past. Contains phenylenediamines. Wear suitable gloves”', false, '(EC) 2013/344', '17/06/2014'),
  ('III', '9a', '', 'Toluene-2,5-diamine 
Toluene-2,5-diamine sulphate', '(a) Products intended for colouring eyelashes
(b) Products intended for colouring eyelashes', null, null, 'specific', null, '(a) (i) General use
(a) (ii) Professional use
(b) Professional use
For (a) and (b): After mixing under oxidative conditions the maximum concentration applied to hair or eyelashes must not exceed 2,0 % (cal­culated as free base) or 3,6 % (calculated as sulfate salt)', '(a) To be printed on the label: 
The mixing ratio.
'' Hair colourants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16.
Temporary “black henna” tattoos may increase your risk of allergy. Do not colour your hair if:
— you have a rash on your face or sensitive, irritated and damaged scalp,
— you have ever experienced any reaction after colouring your hair,
— you have experienced a reaction to a temporary “black henna” tattoo in the past.
Contains phenylenediamines (toluenediamines)
(a) (i) Do not use to dye eyelashes.
(a) (ii) Wear suitable gloves. For professional use only.''
(b) As from 3 March 2018, to be printed on the label: The mixing ratio.
'' This product can cause severe allergic reactions. Read and follow instructions.
This product is not intended for use on persons under the age of 16. Temporary “black henna” tattoos may increase the risk of allergy.
Eyelashes shall not be coloured if the consumer:
— has a rash on the face or sensitive, irritated and damaged scalp,
— has experienced any reaction after colouring hair or eyelashes,
— has experienced a reaction to a temporary “black henna” tattoo in the past.
Rinse eyes immediately if product comes into contact with them.
Contains phenylenediamines (toluenediamines).
Wear suitable gloves.
For professional use only''.', false, '(EC) 2013/1197', '02/09/2022'),
  ('III', '9b', '', '1-Methyl-2,6-bis-(2-hydroxyethylamino)-benzene', 'Hair dye substance in oxidative hair dye products', null, null, 'specific', null, 'As from 3 September 2017, after mixing under oxidative conditions the maximum concentration applied to hair must not exceed 1,0 %
—Do not use with nitrosating agents
—Maximum nitrosamine content: 50 μg/kg
—Keep in nitrite-free containers', 'As from 3 March 2018, to be printed on the label:
The mixing ratio.
Hair colourants can cause severe allergic reactions.
Read and follow instructions.
This product is not intended for use on persons under the age of 16.
Temporary ‘black henna'' tattoos may increase your risk of allergy.
Do not colour your hair if:
—you have a rash on your face or sensitive, irritated and damaged scalp,
—you have ever experienced any reaction after colouring your hair,
—you have experienced a reaction to a temporary ‘black henna'' tattoo in the past”.''', false, '(EC) 2009/1223', '05/08/2019'),
  ('III', '9', '', 'Methylphenylenediamines, their N-substituted derivatives and their salts (1) with the exception of the substance under reference number 9a in this annex and substances under reference numbers 364, 1310 and 1313 in Annex II', 'Hair dye substance in oxidative hair dye products', '(a) General use
(b) Professional use
For (a) and (b): After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 5 % calculated as free base', null, 'specific', null, null, '(a) To be printed on the label: The mixing ratio. “ Hair colourants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ‘black henna'' tattoo in the past.
Contains phenylenediamines (toluenediamines). Do not use to dye eyelashes or eyebrows.”
(b) To be printed on the label: The mixing ratio. “For professional use only Hair colourants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ‘black henna'' tattoo in the past. Contains phenylenediamines (toluenediamines). Wear suitable gloves.”', false, '(EC) 2013/344', '17/06/2014'),
  ('III', '10', '', 'Diaminophenols (1)', 'Oxidising colouring agents for hair dyeing', '10% (as free base)', 10.0, 'specific', 'other', '(a) General use
Not to be used on eyebrows
(b) Professional use', '(a) Can cause an allergic reaction
Do not use to dye eyleashes or eyebrows
(b) For professional use only
Can cause an allergic reaction
Wear suitable gloves', false, '(EC) 2009/1223', '17/10/2010'),
  ('III', '11', '', 'Dichlorophen', null, '0.5%', 0.5, 'all', 'as_is', null, 'Contains Dichlorophen', false, '(EC) 2009/1223', '04/11/2010'),
  ('III', '12', 'a', 'Hydrogen peroxide and other compounds or mixtures that release hydrogen peroxide, including carbamide peroxide and zinc peroxide, with the exception of the following substances in Annex II: No 1397, 1398, 1399', 'Hair products', '12 % of H2O2 (40 volumes), present or released', 12.0, 'specific', 'as_is', '(e) To be only sold to dental practitioners. For each cycle of use, first use by dental practitioners as defined under Directive 2005/36/EC of the European Parliament and of the Council* or under their direct supervision if an equivalent level of safety is ensured.
Afterwards to be provided to the consumer to complete the cycle of use.
Not to be used on a person under 18 years of age.
(f) For professional use only', '(a) (f) Wear suitable gloves 
(a) (b) (c) (e) 
Contains hydrogen peroxide 
Avoid contact with eyes 
Rinse immediately if product comes into contact with them.
(e) Concentration of H2O2 present or released indicated in percentage. 
Not to be used on a person under 18 years of age. 
To be only sold to dental practitioners. For each cycle of use, the first use to be only done by dental practitioners or under their direct supervision if an equivalent level of safety is ensured.
Afterwards to be provided to the consumer to complete the cycle of use.
f) To be printed on the label:
‘For professional use only.
Avoid contact with eyes. 
Rinse eyes immediately if product comes into contact with them. 
Contains hydrogen peroxide', false, '(EU) 2019/831', '27/07/2020'),
  ('III', '12', 'b', 'Hydrogen peroxide and other compounds or mixtures that release hydrogen peroxide, including carbamide peroxide and zinc peroxide, with the exception of the following substances in Annex II: No 1397, 1398, 1399', 'Skin products', '4 % of H2O2, present or released', 4.0, 'specific', 'as_is', '(e) To be only sold to dental practitioners. For each cycle of use, first use by dental practitioners as defined under Directive 2005/36/EC of the European Parliament and of the Council* or under their direct supervision if an equivalent level of safety is ensured.
Afterwards to be provided to the consumer to complete the cycle of use.
Not to be used on a person under 18 years of age.
(f) For professional use only', '(a) (f) Wear suitable gloves 
(a) (b) (c) (e) 
Contains hydrogen peroxide 
Avoid contact with eyes 
Rinse immediately if product comes into contact with them.
(e) Concentration of H2O2 present or released indicated in percentage. 
Not to be used on a person under 18 years of age. 
To be only sold to dental practitioners. For each cycle of use, the first use to be only done by dental practitioners or under their direct supervision if an equivalent level of safety is ensured.
Afterwards to be provided to the consumer to complete the cycle of use.
f) To be printed on the label:
‘For professional use only.
Avoid contact with eyes. 
Rinse eyes immediately if product comes into contact with them. 
Contains hydrogen peroxide', false, '(EU) 2019/831', '27/07/2020'),
  ('III', '12', 'c', 'Hydrogen peroxide and other compounds or mixtures that release hydrogen peroxide, including carbamide peroxide and zinc peroxide, with the exception of the following substances in Annex II: No 1397, 1398, 1399', 'Nail hardening products', '2 % of H2O2, present or released', 2.0, 'specific', 'as_is', '(e) To be only sold to dental practitioners. For each cycle of use, first use by dental practitioners as defined under Directive 2005/36/EC of the European Parliament and of the Council* or under their direct supervision if an equivalent level of safety is ensured.
Afterwards to be provided to the consumer to complete the cycle of use.
Not to be used on a person under 18 years of age.
(f) For professional use only', '(a) (f) Wear suitable gloves 
(a) (b) (c) (e) 
Contains hydrogen peroxide 
Avoid contact with eyes 
Rinse immediately if product comes into contact with them.
(e) Concentration of H2O2 present or released indicated in percentage. 
Not to be used on a person under 18 years of age. 
To be only sold to dental practitioners. For each cycle of use, the first use to be only done by dental practitioners or under their direct supervision if an equivalent level of safety is ensured.
Afterwards to be provided to the consumer to complete the cycle of use.
f) To be printed on the label:
‘For professional use only.
Avoid contact with eyes. 
Rinse eyes immediately if product comes into contact with them. 
Contains hydrogen peroxide', false, '(EU) 2019/831', '27/07/2020'),
  ('III', '12', 'd', 'Hydrogen peroxide and other compounds or mixtures that release hydrogen peroxide, including carbamide peroxide and zinc peroxide, with the exception of the following substances in Annex II: No 1397, 1398, 1399', 'Oral products, including mouth rinse, tooth paste and tooth whitening or bleaching products', '≤ 0,1 % of H2O2, present or released', 0.1, 'specific', 'as_is', '(e) To be only sold to dental practitioners. For each cycle of use, first use by dental practitioners as defined under Directive 2005/36/EC of the European Parliament and of the Council* or under their direct supervision if an equivalent level of safety is ensured.
Afterwards to be provided to the consumer to complete the cycle of use.
Not to be used on a person under 18 years of age.
(f) For professional use only', '(a) (f) Wear suitable gloves 
(a) (b) (c) (e) 
Contains hydrogen peroxide 
Avoid contact with eyes 
Rinse immediately if product comes into contact with them.
(e) Concentration of H2O2 present or released indicated in percentage. 
Not to be used on a person under 18 years of age. 
To be only sold to dental practitioners. For each cycle of use, the first use to be only done by dental practitioners or under their direct supervision if an equivalent level of safety is ensured.
Afterwards to be provided to the consumer to complete the cycle of use.
f) To be printed on the label:
‘For professional use only.
Avoid contact with eyes. 
Rinse eyes immediately if product comes into contact with them. 
Contains hydrogen peroxide', false, '(EU) 2019/831', '27/07/2020'),
  ('III', '12', 'e', 'Hydrogen peroxide and other compounds or mixtures that release hydrogen peroxide, including carbamide peroxide and zinc peroxide, with the exception of the following substances in Annex II: No 1397, 1398, 1399', 'Tooth whitening or bleaching products', '> 0,1 % ≤ 6 % of H2O2, present or released', null, 'specific', null, '(e) To be only sold to dental practitioners. For each cycle of use, first use by dental practitioners as defined under Directive 2005/36/EC of the European Parliament and of the Council* or under their direct supervision if an equivalent level of safety is ensured.
Afterwards to be provided to the consumer to complete the cycle of use.
Not to be used on a person under 18 years of age.
(f) For professional use only', '(a) (f) Wear suitable gloves 
(a) (b) (c) (e) 
Contains hydrogen peroxide 
Avoid contact with eyes 
Rinse immediately if product comes into contact with them.
(e) Concentration of H2O2 present or released indicated in percentage. 
Not to be used on a person under 18 years of age. 
To be only sold to dental practitioners. For each cycle of use, the first use to be only done by dental practitioners or under their direct supervision if an equivalent level of safety is ensured.
Afterwards to be provided to the consumer to complete the cycle of use.
f) To be printed on the label:
‘For professional use only.
Avoid contact with eyes. 
Rinse eyes immediately if product comes into contact with them. 
Contains hydrogen peroxide', false, '(EU) 2019/831', '27/07/2020'),
  ('III', '12', 'f', 'Hydrogen peroxide and other compounds or mixtures that release hydrogen peroxide, including carbamide peroxide and zinc peroxide, with the exception of the following substances in Annex II: No 1397, 1398, 1399', 'Products intended for eyelashes', '2 % of H2O2, present or released', 2.0, 'specific', 'as_is', '(e) To be only sold to dental practitioners. For each cycle of use, first use by dental practitioners as defined under Directive 2005/36/EC of the European Parliament and of the Council* or under their direct supervision if an equivalent level of safety is ensured.
Afterwards to be provided to the consumer to complete the cycle of use.
Not to be used on a person under 18 years of age.
(f) For professional use only', '(a) (f) Wear suitable gloves 
(a) (b) (c) (e) 
Contains hydrogen peroxide 
Avoid contact with eyes 
Rinse immediately if product comes into contact with them.
(e) Concentration of H2O2 present or released indicated in percentage. 
Not to be used on a person under 18 years of age. 
To be only sold to dental practitioners. For each cycle of use, the first use to be only done by dental practitioners or under their direct supervision if an equivalent level of safety is ensured.
Afterwards to be provided to the consumer to complete the cycle of use.
f) To be printed on the label:
‘For professional use only.
Avoid contact with eyes. 
Rinse eyes immediately if product comes into contact with them. 
Contains hydrogen peroxide', false, '(EU) 2019/831', '27/07/2020'),
  ('III', '14', '', 'Hydroquinone', 'Artificial nail systems', '0.02% (after mixing for use)', 0.02, 'specific', 'as_is', 'Professional use', 'For professional use only 
- Avoid skin contact 
- Read directions for use carefully', false, '(EC) 2013/344', '14/05/2013'),
  ('III', '15a', '', 'Potassium or sodium hydroxide', '(a) Nail cuticle solvent
(b) Hair straightener
(c) pH adjuster for depilatories
(d) Other uses as pH adjuster
Callosity softener/remover (entry 15d)', '(a) 5%
(b) 2% (General use) and 4.5% (Professional use)
Entry 15d: 1,5%', null, 'specific', null, '(b)
1. General use
2. Professional use
(c) up to pH 12.7
(d) up to pH 11
15 d Contains alcakali, Avoid contact with eyes
Keep out of reach of chindren ans Read directions for use carefully', '(a) Contains alkali 
Avoid contact with eyes 
Can cause blindness 
Keep out of reach of children
(b) 1. Contains alkali
Avoid contact with eyes 
Can cause blindness 
Keep out of reach of children
2. For professional use only 
Avoid contact with eyes 
Can cause blindness
(c) Keep out of reach of children 
Avoid contact with eyes', false, '(EU) 2016/622', '11/01/2024'),
  ('III', '15b', '', 'Lithium hydroxide', '(a) Hair straightener
(b) pH ajuster for depilatories
(c) Other uses as pH ajuster (for rinse-off products only)', '(a) 
1. 2% (6)
2. 4.5% (6)', null, 'specific', null, '(a)
1. General use
2. Professional use
(b) pH < 12.7
(c) pH < 11', '(a) 
1. Contains alkali 
Avoid contact with eyes 
Can cause blindness 
Keep out of reach of children
2. Avoid contact with eyes 
Can cause blindness
(b) Contains alkali 
Keep out of reach of children 
Avoid contact with eyes', false, '(EC) 2009/1223', '17/10/2010'),
  ('III', '15c', '', 'Calcium hydroxide', '(a) Hair straighteners containing two components: calcium hydroxide and a guanidine salt
(b) pH ajuster for depilatories
(c) Other uses (e.g. pH adjuster, processing aid)', '(a) 7% (as calcium hydroxide)', 7.0, 'specific', 'other', '(b) pH < 12.7
(c) pH < 11', '(a) Contains alkali
Avoid contact with eyes 
Keep out of reach of children 
Can cause blindness
(b) Contains alkali 
Keep out of reach of children 
Avoid contact with eyes', false, '(EC) 2009/1223', '17/10/2010'),
  ('III', '16', '', '1-Naphthol and its salts', 'Hair dye substance in oxidative hair dye products', null, null, 'specific', null, 'After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 1 % calculated as free base', 'Hair colourants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ‘black henna'' tattoo in the past', false, '(EC) 2013/344', '14/05/2013'),
  ('III', '17', '', 'Sodium nitrite', 'Rust inhibitor', '0.2%', 0.2, 'specific', 'as_is', 'Not to be used with secondary and/or tertiary amines or other substances forming nitrosamines', null, false, '(EC) 2009/1223', '17/10/2010'),
  ('III', '18', '', 'Nitromethane', 'Rust inhibitor', '0.3%', 0.3, 'specific', 'as_is', null, null, false, '(EC) 2009/1223', '17/10/2010'),
  ('III', '19', '', 'Moved or deleted', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '03/10/2016'),
  ('III', '21', 'a', 'Cinchonan-9-ol, 6''-methoxy-, (8.alpha.,9R)- its salts', 'Hair rinse-off products', '0.5% (as quinine base)', 0.5, 'specific', 'other', null, null, false, '(EC) 2009/1223', '17/10/2010'),
  ('III', '21', 'b', 'Cinchonan-9-ol, 6''-methoxy-, (8.alpha.,9R)- its salts', 'Hair leave-on products', '0.2% (as quinine base)', 0.2, 'specific', 'other', null, null, false, '(EC) 2009/1223', '17/10/2010'),
  ('III', '22', '', '1,3-benzenediol', '(a) Hair dye substance in oxidative hair dye products
(b) Products intended for colouring eyelashes
(c) Hair lotions and shampoos', '(c) 0,5%', 0.5, 'specific', 'as_is', '(For (a) and (b): After mixing under oxidative conditions the maximum concentration applied to hair or eyeslashes must not exceed 1,25 % 
(b) Professional use only', '(a) To be printed on the label: The mixing ratio. “ Hair colorants can cause severe allergic reactions.
Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ‘black henna'' tattoo in the past. Contains resorcinol. Rinse hair well after application. Rinse eyes immediately if product comes into contact with them.‘Do not use to dye eyelashes.
(b) To be printed on the label: The mixing ratio. “For professional use only. Contains resorcinol. This product can cause severe allergic reactions. Read and follow instructions.This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase the risk of allergy. Eyelashes shall not be coloured if the consumer: — has a rash on the face or sensitive, irritated and damaged scalp, — has experienced any reaction after colouring hair or eyelashes, — has experienced a reaction to a temporary ‘black henna'' tattoo in the past. Rinse eyes immediately if product comes into contact with them.”
(c) Contains resorcinol.''', false, '(EC) 2013/1197', '11/11/2022'),
  ('III', '23', 'a', '(a) Alkali sulphides 
(b) Alkaline earth sulphides', 'Depilatories', '2% (as sulphur)', 2.0, 'specific', 'other', 'pH', '(a) (b) 
Keep out of reach of children 
Avoid contact with eyes', false, '(EC) 2009/1223', '17/10/2010'),
  ('III', '23', 'b', '(a) Alkali sulphides 
(b) Alkaline earth sulphides', 'Depilatories', '6% (as sulphur)', 6.0, 'specific', 'other', 'pH', '(a) (b) 
Keep out of reach of children 
Avoid contact with eyes', false, '(EC) 2009/1223', '17/10/2010'),
  ('III', '24', 'a', 'Water-soluble zinc salts with the exception of zinc 4- hydroxy-benzene sulphonate (entry 25 of Annex III)', 'Toothpaste intended for users above 1 year of age', '1 % (as zinc)', 1.0, 'specific', 'other', null, null, false, '(EU) 2026/909', '28/04/2026'),
  ('III', '24', 'b', 'Water-soluble zinc salts with the exception of zinc 4- hydroxy-benzene sulphonate (entry 25 of Annex III)', 'Toothpaste intended for children between 6 months and 1 year of age', '0,72 % (as zinc)', 0.72, 'specific', 'other', null, null, false, '(EU) 2026/909', '28/04/2026'),
  ('III', '24', 'c', 'Water-soluble zinc salts with the exception of zinc 4- hydroxy-benzene sulphonate (entry 25 of Annex III)', 'Mouthwash intended for users above 6 years of age', '0,1 % (as zinc)', 0.1, 'specific', 'other', null, null, false, '(EU) 2026/909', '28/04/2026'),
  ('III', '24', 'd', 'Water-soluble zinc salts with the exception of zinc 4- hydroxy-benzene sulphonate (entry 25 of Annex III)', 'Other products', '1 % (as zinc)', 1.0, 'other', 'other', null, null, false, '(EU) 2026/909', '28/04/2026'),
  ('III', '25', '', 'Zinc 4-hydroxybenzene sulphonate', 'Deodorants, antiperspirants and astringent lotions', '6% (as % of anhydrous substance)', 6.0, 'specific', 'other', null, 'Avoid contact with eyes', false, '(EC) 2009/1223', '17/10/2010'),
  ('III', '26', '', 'Ammonium monofluorophosphate', 'Oral products', '0,15 % calculated as F. 
When mixed with other fluorine compounds permitted under this Annex, total F concentration must not exceed 0,15 %', 0.15, 'specific', 'other', null, 'Contains ammonium monofluorophosphate. 
For any toothpaste with compounds containing fluorine in a concentration of 0,1 to 0,15 % calculated as F unless it is already labelled as contra-indicated for children (e.g. “for adult use only”) the following labelling is obligatory: “Children of 6 years and younger: use a pea-sized amount for supervised brushing to minimise swallowing. 
In case of intake of fluoride from other sources consult a dentist or doctor.”', false, '(EC) 2013/344', '14/05/2013'),
  ('III', '27', '', 'Sodium monofluorophosphate', 'Oral products', '0.15% calculated as F.
When mixed with other fluorine compounds permitted under this Annex, total F concentration must not exceed 0.15%', 0.15, 'specific', 'other', null, 'Contains sodium monofluorophosphate 
For any toothpaste with compounds containing fluorine in a concentration of 0.1 to 0.15% calculated as F unless it is already labelled as contra-indicated for children (e.g. "for adult use only") the following labelling is obligatory:
"Children of 6 years and younger: use a pea-sized amount for supervised brushing to minimise swallowing. In case of intake of fluoride from other sources consult a dentist or doctor."', false, '(EC) 2013/344', '14/05/2013'),
  ('III', '28', '', 'Potassium monofluorophosphate', 'Oral products', '0.15% calculated as F.
When mixed with other fluorine compounds permitted under this Annex, total F concentration must not exceed 0.15%', 0.15, 'specific', 'other', null, 'Contains potassium monofluorophosphate 
For any toothpaste with compounds containing fluorine in a concentration of 0.1 to 0.15% calculated as F unless it is already labelled as contra-indicated for children (e.g. "for adult use only") the following labelling is obligatory:
"Children of 6 years and younger: use a pea-sized amount for supervised brushing to minimise swallowing. In case of intake of fluoride from other sources consult a dentist or doctor."', false, '(EC) 2013/344', '14/05/2013'),
  ('III', '29', '', 'Calcium monofluorophosphate', 'Oral products', '0,15 % calculated as F. 
When mixed with other fluorine compounds permitted under this Annex, total F concentration must not exceed 0,15 %', 0.15, 'specific', 'other', null, 'Contains calcium monofluorophosphate. 
For any toothpaste with compounds containing fluorine in a concentration of 0,1 to 0,15 % calculated as F unless it is already labelled as contra-indicated for children (e.g. “for adult use only”) the following labelling is obligatory: “Children of 6 years and younger: use a pea-sized amount for supervised brushing to minimise swallowing. In case of intake of fluoride from other sources consult a dentist or doctor.”', false, '(EC) 2013/344', '14/05/2013'),
  ('III', '30', '', 'Calcium fluoride', 'Oral products', '0.15% calculated as F.
When mixed with other fluorine compounds permitted under this Annex, total F concentration must not exceed 0.15%', 0.15, 'specific', 'other', null, 'Contains calcium fluoride 
For any toothpaste with compounds containing fluorine in a concentration of 0.1 to 0.15% calculated as F unless it is already labelled as contra-indicated for children (e.g. "for adult use only") the following labelling is obligatory:
"Children of 6 years and younger: use a pea-sized amount for supervised brushing to minimise swallowing. In case of intake of fluoride from other sources consult a dentist or doctor."', false, '(EC) 2013/344', '14/05/2013'),
  ('III', '31', '', 'Sodium fluoride', 'Oral products', '0,15 % calculated as F. 
When mixed with other fluorine compounds permitted under this Annex, total F concentration must not exceed 0,15 %', 0.15, 'specific', 'other', null, 'Contains sodium fluoride 
For any toothpaste with compounds containing fluorine in a concentration of 0.1 to 0.15% calculated as F unless it is already labelled as contra-indicated for children (e.g. "for adult use only") the following labelling is obligatory:
"Children of 6 years and younger: use a pea-sized amount for supervised brushing to minimise swallowing. In case of intake of fluoride from other sources consult a dentist or doctor."', false, '(EC) 2013/344', '14/05/2013'),
  ('III', '32', '', 'Potassium fluoride', 'Oral products', '0,15 % calculated as F. 
When mixed with other fluorine compounds permitted under this Annex, total F concentration must not exceed 0,15 %', 0.15, 'specific', 'other', null, 'Contains potassium fluoride 
For any toothpaste with compounds containing fluorine in a concentration of 0.1 to 0.15% calculated as F unless it is already labelled as contra-indicated for children (e.g. "for adult use only") the following labelling is obligatory:
"Children of 6 years and younger: use a pea-sized amount for supervised brushing to minimise swallowing. In case of intake of fluoride from other sources consult a dentist or doctor."', false, '(EC) 2013/344', '14/05/2013'),
  ('III', '33', '', 'Ammonium fluoride', 'Oral products', '0,15 % calculated as F. 
When mixed with other fluorine compounds permitted under this Annex, total F concentration must not exceed 0,15 %', 0.15, 'specific', 'other', null, 'Contains ammonium fluoride. 
For any toothpaste with compounds containing fluorine in a concentration of 0,1 to 0,15 % calculated as F unless it is already labelled as contra-indicated for children (e.g. “for adult use only”) the following labelling is obligatory: “Children of 6 years and younger: use a pea-sized amount for supervised brushing to minimise swallowing. In case of intake of fluoride from other sources consult a dentist or doctor.”', false, '(EC) 2013/344', '14/05/2013'),
  ('III', '34', '', 'Aluminium fluoride', 'Oral products', '0,15 % calculated as F. 
When mixed with other fluorine compounds permitted under this Annex, total F concentration must not exceed 0,15 %', 0.15, 'specific', 'other', null, 'Contains aluminium fluoride. 
For any toothpaste with compounds containing fluorine in a concentration of 0,1 to 0,15 % calculated as F unless it is already labelled as contra-indicated for children (e.g. “for adult use only”) the following labelling is obligatory: “Children of 6 years and younger: use a pea-sized amount for supervised brushing to minimise swallowing. In case of intake of fluoride from other sources consult a dentist or doctor.”', false, '(EC) 2013/344', '14/05/2013'),
  ('III', '35', '', 'Stannous Fluoride', 'Oral products', '0,15 % calculated as F. 
When mixed with other fluorine compounds permitted under this Annex, total F concentration must not exceed 0,15 %', 0.15, 'specific', 'other', null, 'Contains stannous fluoride 
For any toothpaste with compounds containing fluorine in a concentration of 0.1 to 0.15% calculated as F unless it is already labelled as contra-indicated for children (e.g. "for adult use only") the following labelling is obligatory:
"Children of 6 years and younger: use a pea-sized amount for supervised brushing to minimise swallowing. In case of intake of fluoride from other sources consult a dentist or doctor."', false, '(EC) 2013/344', '14/05/2013'),
  ('III', '36', '', 'Cetylamine Hydrofluoride', 'Oral products', '0,15 % calculated as F. 
When mixed with other fluorine compounds permitted under this Annex, total F concentration must not exceed 0,15 %', 0.15, 'specific', 'other', null, 'Contains Cetylamine hydrofluoride.
For any toothpaste with compounds containing fluorine in a concentration of 0,1 to 0,15 % calculated as F unless it is already labelled as contra-indicated for children (e.g. “for adult use only”) the following labelling is obligatory: “Children of 6 years and younger: use a pea-sized amount for supervised brushing to minimise swallowing. In case of intake of fluoride from other sources consult a dentist or doctor.”', false, '(EC) 2013/344', '14/05/2013'),
  ('III', '37', '', '3-(N-Hexadecyl-N-2-hydroxyethylammonio) propylbis (2-hydroxyethyl) ammonium difluoride', 'Oral products', '0,15 % calculated as F.
 When mixed with other fluorine compounds permitted under this Annex, total F concentration must not exceed 0,15 %', 0.15, 'specific', 'other', null, 'Contains 3-(N-Hexadecyl-N-2-hydroxyethylammonio) propylbis (2-hydroxyethyl) ammonium difluoride 
For any toothpaste with compounds containing fluorine in a concentration of 0.1 to 0.15% calculated as F unless it is already labelled as contra-indicated for children (e.g. "for adult use only")labelling is obligatory:Children of 6 years and younger: use a pea-sized amount for supervised brushing to minimise swallowing. In case of intake of fluoride from other sources consult a dentist or doctor', false, '(EC) 2013/344', '14/05/2013'),
  ('III', '38', '', 'N,N'',N''-Tris(polyoxyethylene)-N-hexadecylpropylenediamine dihydrofluoride', 'Oral products', '0,15 % calculated as F. 
When mixed with other fluorine compounds permitted under this Annex, total F concentration must not exceed 0,15 %', 0.15, 'specific', 'other', null, 'Contains N,N'',N''-tris(polyoxyethylene)-N-hexadecylpropylenediamine dihydrofluoride 
For any toothpaste with compounds containing fluorine in a concentration of 0.1 to 0.15% calculated as F unless it is already labelled as contra-indicated for children (e.g. "for adult use only") the labelling is obligatory:"Children of 6 years and younger: use a pea-sized amount for supervised brushing to minimise swallowing. In case of intake of fluoride from other sources consult a dentist or doctor"', false, '(EC) 2013/344', '14/05/2013'),
  ('III', '39', '', 'Octadecenyl- Ammonium Fluoride', 'Oral products', '0,15 % calculated as F. 
When mixed with other fluorine compounds permitted under this Annex, total F concentration must not exceed 0,15 %', 0.15, 'specific', 'other', null, 'Contains octadecenyl-ammonium fluoride.
For any toothpaste with compounds containing fluorine in a concentration of 0,1 to 0,15 % calculated as F unless it is already labelled as contra-indicated for children (e.g. “for adult use only”) the following labelling is obligatory: “Children of 6 years and younger: use a pea-sized amount for supervised brushing to minimise swallowing. In case of intake of fluoride from other sources consult a dentist or doctor.”', false, '(EC) 2013/344', '05/07/2023'),
  ('III', '40', '', 'Sodium Fluorosilicate', 'Oral products', '0,15 % calculated as F. 
When mixed with other fluorine compounds permitted under this Annex, total F concentration must not exceed 0,15 %', 0.15, 'specific', 'other', null, 'Contains sodium fluorosilicate 
For any toothpaste with compounds containing fluorine in a concentration of 0.1 to 0.15% calculated as F unless it is already labelled as contra-indicated for children (e.g. "for adult use only") the following labelling is obligatory:
"Children of 6 years and younger: use a pea-sized amount for supervised brushing to minimise swallowing. In case of intake of fluoride from other sources consult a dentist or doctor."', false, '(EC) 2013/344', '14/05/2013'),
  ('III', '41', '', 'Potassium Fluorosilicate', 'Oral products', '0,15 % calculated as F. 
When mixed with other fluorine compounds permitted under this Annex, total F concentration must not exceed 0,15 %', 0.15, 'specific', 'other', null, 'Contains potassium fluorosilicate 
For any toothpaste with compounds containing fluorine in a concentration of 0.1 to 0.15% calculated as F unless it is already labelled as contra-indicated for children (e.g. "for adult use only") the following labelling is obligatory:
"Children of 6 years and younger: use a pea-sized amount for supervised brushing to minimise swallowing. In case of intake of fluoride from other sources consult a dentist or doctor."', false, '(EC) 2013/344', '14/05/2013'),
  ('III', '42', '', 'Ammonium fluorosilicate', 'Oral products', '0.15% calculated as F.
When mixed with other fluorine compounds permitted under this Annex, total F concentration must not exceed 0.15%', 0.15, 'specific', 'other', null, 'Contains ammonium fluorosilicate 
For any toothpaste with compounds containing fluorine in a concentration of 0.1 to 0.15% calculated as F unless it is already labelled as contra-indicated for children (e.g. "for adult use only") the following labelling is obligatory:
"Children of 6 years and younger: use a pea-sized amount for supervised brushing to minimise swallowing. In case of intake of fluoride from other sources consult a dentist or doctor."', false, '(EC) 2013/344', '14/05/2013'),
  ('III', '43', '', 'Magnesium Fluorosilicate', 'Oral products', '0,15 % calculated as F. 
When mixed with other fluorine compounds permitted under this Annex, total F concentration must not exceed 0,15 %', 0.15, 'specific', 'other', null, 'Contains magnesium fluorosilicate 
For any toothpaste with compounds containing fluorine in a concentration of 0.1 to 0.15% calculated as F unless it is already labelled as contra-indicated for children (e.g. "for adult use only") the following labelling is obligatory:
"Children of 6 years and younger: use a pea-sized amount for supervised brushing to minimise swallowing. In case of intake of fluoride from other sources consult a dentist or doctor."', false, '(EC) 2013/344', '14/05/2013'),
  ('III', '44', 'a', '1,3-Bis(hydroxymethyl)imidazolidine-2-thione', 'Hair products', '2%', 2.0, 'specific', 'as_is', '(a) Not to be used in aerosol dispensers (sprays)
(b) pH < 4', 'Contains Dimethylol ethylene thiourea', false, '(EC) 2009/1223', '17/10/2010'),
  ('III', '44', 'b', '1,3-Bis(hydroxymethyl)imidazolidine-2-thione', 'Nail products', '2%', 2.0, 'specific', 'as_is', '(a) Not to be used in aerosol dispensers (sprays)
(b) pH < 4', 'Contains Dimethylol ethylene thiourea', false, '(EC) 2009/1223', '17/10/2010'),
  ('III', '45', '', 'Benzyl Alcohol', '(a) Solvent
(b) Fragrance/ aromatic compositions/ their raw materials', null, null, 'specific', null, 'For purposes other than inhibiting the development of microorganisms in the product. This purpose has to be apparent from the presentation of the product. The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds:
— 0,001 % in leave-on products
— 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '46', '', '6-Methylcoumarin', 'Oral products', '0.003%', 0.003, 'specific', 'as_is', 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds:
— 0,001 % in leave-on products
— 0,01 % in rinse-off products', null, true, '(EU) 2023/1545', '11/09/2023'),
  ('III', '47', '', 'Nicomethanol Hydrofluoride', 'Oral products', '0,15 % calculated as F. 
When mixed with other fluorine compounds permitted under this Annex, total F concentration must not exceed 0,15 %', 0.15, 'specific', 'other', null, 'Contains nicomethanol hydrofluoride 
For any toothpaste with compounds containing fluorine in a concentration of 0.1 to 0.15% calculated as F unless it is already labelled as contra-indicated for children (e.g. "for adult use only") the following labelling is obligatory:
"Children of 6 years and younger: use a pea-sized amount for supervised brushing to minimise swallowing. In case of intake of fluoride from other sources consult a dentist or doctor."', false, '(EC) 2013/344', '14/05/2013'),
  ('III', '48', '', 'Silver nitrate', 'Only for colouring eyelashes and eyebrows', '4%', 4.0, 'specific', 'as_is', null, 'Contains silver nitrate 
Rinse eyes immediately if product comes into contact with them', false, '(EC) 2009/1223', '17/10/2010'),
  ('III', '49', '', 'Selenium sulfide', 'Antidandruff shampoos', '1%', 1.0, 'specific', 'as_is', null, 'Contains selenium disulphide
Avoid contact with eyes or damaged skin', false, '(EC) 2009/1223', '17/10/2010'),
  ('III', '50', '', 'Aluminium zirconium chloride hydroxide complexes AlxZr(OH)yClz and the aluminium zirconium chloride hydroxide glycine complexes', 'Anti-perspirants', '20% (as anhydrous aluminium zirconium chloride hydroxide)
5.4% (as zirconium)', null, 'specific', null, '1. The ratio of the number of aluminium atoms to that of zirconium atoms must be between 2 and 10
2. The ratio of the number of (Al+Zr) atoms to that of chlorine atoms must be between 0.9 and 2.1
3. Not to be used in aerosols dispensers (sprays)', 'Do not apply to irritated or damaged skin', false, '(EC) 2009/1223', '17/10/2010'),
  ('III', '51', 'a', 'bis(8-hydroxyquinolinium) sulphate', 'Stabilizer for hydrogen peroxide in rinse-off hair products', '(0,3 % as base)', 0.3, 'specific', 'other', null, null, false, '(EU) 2019/1966', '31/07/2020'),
  ('III', '51', 'b', 'bis(8-hydroxyquinolinium) sulphate', 'Stabilizer for hydrogen peroxide in leave-on hair products', '(0,03 % as base)', 0.03, 'specific', 'other', null, null, false, '(EU) 2019/1966', '31/07/2020'),
  ('III', '52', '', 'Methanol', 'Denaturant for ethanol and isopropyl alcohol', '5% (as a % of ethanol and isopropyl alcohol)', 5.0, 'specific', 'other', null, null, false, '(EC) 2009/1223', '17/10/2010'),
  ('III', '53', 'a', '(1-Hydroxyethylidene)diphosphonic acid and its salts', 'Hair product', '1.5% (as etidronic acid)', 1.5, 'specific', 'other', null, null, false, '(EC) 2009/1223', '17/10/2010'),
  ('III', '53', 'b', '(1-Hydroxyethylidene)diphosphonic acid and its salts', 'Soap', '0.2% (as etidronic acid)', 0.2, 'specific', 'other', null, null, false, '(EC) 2009/1223', '17/10/2010'),
  ('III', '54', '', '1-Phenoxypropan-2-ol (8)', 'Rinse-off products 
Not to be used in oral products', '2%', 2.0, 'specific', 'as_is', 'For purposes other than inhibiting the development of micro-organisms in the product. This purpose has to be apparent from the presentation of the product', null, false, '(EC) 2009/1223', '09/11/2010'),
  ('III', '55', '', 'Moved or deleted', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '03/10/2016'),
  ('III', '56', '', 'Magnesium fluoride', 'Oral products', '0,15 % calculated as F. 
When mixed with other fluorine compounds permitted under this Annex, total F concentration must not exceed 0,15 %', 0.15, 'specific', 'other', null, 'Contains magnesium fluoride 
For any toothpaste with compounds containing fluorine in a concentration of 0.1 to 0.15% calculated as F unless it is already labelled as contra-indicated for children (e.g. "for adult use only") the following labelling is obligatory:
"Children of 6 years and younger: use a pea-sized amount for supervised brushing to minimise swallowing. In case of intake of fluoride from other sources consult a dentist or doctor."', false, '(EC) 2013/344', '14/05/2013'),
  ('III', '57', 'a', 'Strontium chloride hexahydrate', 'Oral products', '3.5% (as strontium) 
When mixed with other permitted strontium products the total strontium content must not exceed 3.5%', 3.5, 'specific', 'other', null, 'Contains strontium chloride
Frequent use by children is not advisable', false, '(EC) 2009/1223', '17/10/2010'),
  ('III', '57', 'b', 'Strontium chloride hexahydrate', 'Shampoo and face products', '2.1% (as strontium)
When mixed with other permitted strontium products the total strontium content must not exceed 2.1%', 2.1, 'specific', 'other', null, 'Contains strontium chloride
Frequent use by children is not advisable', false, '(EC) 2009/1223', '17/10/2010'),
  ('III', '58', '', 'Strontium acetate hemihydrate', 'Oral products', '3.5% (as strontium)
When mixed with other permitted strontium products the total strontium content must not exceed 3.5%', 3.5, 'specific', 'other', null, 'Contains strontium acetate
Frequent use by children is not advisable', false, '(EC) 2009/1223', '17/10/2010'),
  ('III', '59', '', 'Talc: Hydrated magnesium silicate', '(a) Powdery products intended to be used for children under 3 years of age
(b) Other products', null, null, 'other', null, null, '(a) Keep powder away from children''s nose and mouth', false, '(EC) 2009/1223', '22/10/2024'),
  ('III', '60', '', 'Fatty acid dialkylamides and dialkanolamides', null, 'Maximum secondary amine content: 0.5%', 0.5, 'all', 'as_is', 'Do not use with nitrosating systems
- Maximum secondary amine content: 5% (applies to raw materials) 
- Maximum nitrosamine content: 50 microgram/kg 
- Keep in nitrite-free containers', null, false, '(EC) 2009/1223', '20/01/2023'),
  ('III', '61', '', 'Monoalkylamines, monoalkanolamines and their salts', null, 'Maximum secondary amine content: 0.5%', 0.5, 'all', 'as_is', 'Do not use with nitrosating systems
- Minimum purity: 99% 
- Maximum secondary amine content: 0.5% (applies to raw materials) 
- Maximum nitrosamine content: 50 microgram/kg 
- Keep in nitrite-free containers', null, false, '(EC) 2009/1223', '18/06/2019'),
  ('III', '62', '', 'Trialkylamines, trialkanolamines and their salts', '(a) Leave-on products
(b) Rinse-off products', '(a) 2.5%', 2.5, 'specific', 'as_is', '(a) (b)
- Do not use with nitrosating systems 
- Minimum purity: 99%
- Maximum secondary amine content: 0.5% (applies to raw materials) 
- Maximum nitrosamine content: 50 microgram/kg 
- Keep in nitrite-free containers', null, false, '(EC) 2009/1223', '17/10/2010'),
  ('III', '63', '', 'Strontium hydroxide', 'pH-adjuster for depilatories', '3.5% (as strontium)', 3.5, 'specific', 'other', 'pH', 'Keep out of reach of children
Avoid contact with the eyes', false, '(EC) 2009/1223', '17/10/2010'),
  ('III', '64', '', 'Strontium peroxide', 'Rinse-off hair products', '4.5% (as strontium)', 4.5, 'specific', 'other', 'All products must meet the hydrogen peroxide release requirements
Professional use', 'Avoid contact with eyes
Rinse eyes immediately if product comes into contact with them
For professional use only
Wear suitable gloves', false, '(EC) 2009/1223', '17/10/2010'),
  ('III', '65', '', 'Benzalkonium chloride, bromide and saccharinate (9)', 'Rinse-off hair (head) products', '3% (as benzalkonium chloride)', 3.0, 'specific', 'other', 'In the final products the concentrations of benzalkonium chloride, bromide and saccharinate with an alkyl chain of C14, or less must not exceed 0.1% (as benzalkonium chloride)
For purposes other than inhibiting the development of micro-organismes in the product. This purpose has to be apparent from the presentation of the product', 'Avoid contact with the eyes', false, '(EC) 2009/1223', '04/11/2010'),
  ('III', '66', '', 'Polyacrylamides', '(a) Body leave-on products
(b) Other products', null, null, 'other', null, '(a) Maximum residual acrylamide content 0.1mg/kg
(b) Maximum residual acrylamide content 0.5mg/kg', null, false, '(EC) 2009/1223', '17/10/2010'),
  ('III', '67', '', '2-Benzylideneheptanal', null, null, null, 'all', null, 'The presence of the substance must be indicated in the list of ingredients referred to in Article 19(1)g when its concentration exceeds: 
- 0.001% in leave-on products
- 0.01% in rinse-off products', null, true, '(EC) 2009/1223', '17/10/2010'),
  ('III', '69', '', 'Cinnamyl alcohol', null, null, null, 'all', null, 'The presence of the substance must be indicated in the list of ingredients referred to in Article 19(1)g when its concentration exceeds: 
- 0.001% in leave-on products
- 0.01% in rinse-off products', null, true, '(EC) 2009/1223', '17/10/2010'),
  ('III', '70', 'a', '3,7-Dimethyl-2,6-octadienal; (E)-3,7- dimethylocta-2,6- dienal; (Z)-3,7- dimethylocta-2,6- dienal', 'Lip make-up products, lipstick, lip salves', '0,11 %', 0.11, 'specific', 'as_is', 'The presence of the substance or substances shall be indicated as ‘Citral'' in the list of ingredients referred to in Article 19(1), point (g), when the concentration of the substance or substances exceeds:
— 0,001 % in leave-on products
— 0,01 % in rinse-off products.', null, true, '(EU) 2026/909', '28/04/2026'),
  ('III', '70', 'b', '3,7-Dimethyl-2,6-octadienal; (E)-3,7- dimethylocta-2,6- dienal; (Z)-3,7- dimethylocta-2,6- dienal', 'Deodorants and antiperspirants', '0,032 %', 0.032, 'specific', 'as_is', 'The presence of the substance or substances shall be indicated as ‘Citral'' in the list of ingredients referred to in Article 19(1), point (g), when the concentration of the substance or substances exceeds:
— 0,001 % in leave-on products
— 0,01 % in rinse-off products.', null, true, '(EU) 2026/909', '28/04/2026'),
  ('III', '70', 'c', '3,7-Dimethyl-2,6-octadienal; (E)-3,7- dimethylocta-2,6- dienal; (Z)-3,7- dimethylocta-2,6- dienal', 'Eye products, face make-up and make-up remover', '0,65 %', 0.65, 'specific', 'as_is', 'The presence of the substance or substances shall be indicated as ‘Citral'' in the list of ingredients referred to in Article 19(1), point (g), when the concentration of the substance or substances exceeds:
— 0,001 % in leave-on products
— 0,01 % in rinse-off products.', null, true, '(EU) 2026/909', '28/04/2026'),
  ('III', '70', 'd', '3,7-Dimethyl-2,6-octadienal; (E)-3,7- dimethylocta-2,6- dienal; (Z)-3,7- dimethylocta-2,6- dienal', 'Fragrance products (hydroalcoholic and non-hydroalcoholic, spray and non-spray)', '0,6 %', 0.6, 'specific', 'as_is', 'The presence of the substance or substances shall be indicated as ‘Citral'' in the list of ingredients referred to in Article 19(1), point (g), when the concentration of the substance or substances exceeds:
— 0,001 % in leave-on products
— 0,01 % in rinse-off products.', null, true, '(EU) 2026/909', '28/04/2026'),
  ('III', '70', 'e', '3,7-Dimethyl-2,6-octadienal; (E)-3,7- dimethylocta-2,6- dienal; (Z)-3,7- dimethylocta-2,6- dienal', 'Leave-on skin products (except lip products, deodorants and antiperspirants, fragrance products, eye products, face make-up and make-up remover) and nail products', '0,15 %', 0.15, 'specific', 'as_is', 'The presence of the substance or substances shall be indicated as ‘Citral'' in the list of ingredients referred to in Article 19(1), point (g), when the concentration of the substance or substances exceeds:
— 0,001 % in leave-on products
— 0,01 % in rinse-off products.', null, true, '(EU) 2026/909', '28/04/2026'),
  ('III', '70', 'f', '3,7-Dimethyl-2,6-octadienal; (E)-3,7- dimethylocta-2,6- dienal; (Z)-3,7- dimethylocta-2,6- dienal', 'Oral products', '0,35 %', 0.35, 'specific', 'as_is', 'The presence of the substance or substances shall be indicated as ‘Citral'' in the list of ingredients referred to in Article 19(1), point (g), when the concentration of the substance or substances exceeds:
— 0,001 % in leave-on products
— 0,01 % in rinse-off products.', null, true, '(EU) 2026/909', '28/04/2026'),
  ('III', '70', 'g', '3,7-Dimethyl-2,6-octadienal; (E)-3,7- dimethylocta-2,6- dienal; (Z)-3,7- dimethylocta-2,6- dienal', 'Hair leave-on products', '1,2 %', 1.2, 'specific', 'as_is', 'The presence of the substance or substances shall be indicated as ‘Citral'' in the list of ingredients referred to in Article 19(1), point (g), when the concentration of the substance or substances exceeds:
— 0,001 % in leave-on products
— 0,01 % in rinse-off products.', null, true, '(EU) 2026/909', '28/04/2026'),
  ('III', '70', 'h', '3,7-Dimethyl-2,6-octadienal; (E)-3,7- dimethylocta-2,6- dienal; (Z)-3,7- dimethylocta-2,6- dienal', 'Skin and hair rinse-off products
(i) Leave-on products for the anogenital area (baby wipes and intimate wipes)', '1,2 %
(i) 0,063 %', null, 'specific', null, 'The presence of the substance or substances shall be indicated as ‘Citral'' in the list of ingredients referred to in Article 19(1), point (g), when the concentration of the substance or substances exceeds:
— 0,001 % in leave-on products
— 0,01 % in rinse-off products.', null, true, '(EU) 2026/909', '28/04/2026'),
  ('III', '71', '', 'Phenol, 2-methoxy-4-(2-propenyl)', null, null, null, 'all', null, 'The presence of the substance must be indicated in the list of ingredients referred to in Article 19(1)g when its concentration exceeds:
- 0.001% in leave-on products
- 0.01% in rinse-off products', null, true, '(EC) 2009/1223', '17/10/2010'),
  ('III', '72', '', 'Hydroxycitronellal', '(a) Oral products
(b) Other products', '(b) 1,0 %', 1.0, 'other', 'as_is', '(a) (b) The presence of the substance must be indicated in the list of ingredients referred to in Article 19(1)(g) when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products', null, true, '(EC) 2013/344', '14/05/2013'),
  ('III', '73', '', 'Phenol, 2-methoxy-4-(1-propenyl);
(E)-2-methoxy-4-(prop-1-enyl)phenol;(trans-Isoeugenol); 
(Z)-2-methoxy-4-(prop-1-enyl)phenol;(cis-Isoeugenol)', '(a) Oral products
(b) Other products', 'b) 0,02 %', 0.02, 'other', 'as_is', '(a) (b) The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds:
— 0,001 % in leave-on products
— 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '11/09/2023'),
  ('III', '74', '', '2-Pentyl-3-phenylprop-2-en-1-ol', null, null, null, 'all', null, 'The presence of the substance must be indicated in the list of ingredients referred to in Article 19(1)g when its concentration exceeds: 
- 0.001% in leave-on products
- 0.01% in rinse-off products', null, true, '(EC) 2009/1223', '17/10/2010'),
  ('III', '75', 'a', 'Benzyl salicylate', 'Fragrance products (hydroalcoholic and non-hydroalcoholic, spray and non-spray)', '4 %', 4.0, 'specific', 'as_is', 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds:
— 0,001 % in leave-on products
— 0,01 % in rinse-off products.', null, true, '(EU) 2026/909', '28/04/2026'),
  ('III', '75', 'b', 'Benzyl salicylate', 'Rinse-off skin and hair products (except shower gel/bath products)', '0,5 %', 0.5, 'specific', 'as_is', 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds:
— 0,001 % in leave-on products
— 0,01 % in rinse-off products.', null, true, '(EU) 2026/909', '28/04/2026'),
  ('III', '75', 'c', 'Benzyl salicylate', 'Shower gel/bath products', '1,3 %', 1.3, 'specific', 'as_is', 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds:
— 0,001 % in leave-on products
— 0,01 % in rinse-off products.', null, true, '(EU) 2026/909', '28/04/2026'),
  ('III', '75', 'd', 'Benzyl salicylate', 'Leave-on skin and hair products (non-spray/non-aerosol) (except body lotion)', '0,5 %', 0.5, 'specific', 'as_is', 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds:
— 0,001 % in leave-on products
— 0,01 % in rinse-off products.', null, true, '(EU) 2026/909', '28/04/2026'),
  ('III', '75', 'e', 'Benzyl salicylate', 'Leave-on hair products (spray/aerosol)', '0,5 %', 0.5, 'specific', 'as_is', 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds:
— 0,001 % in leave-on products
— 0,01 % in rinse-off products.', null, true, '(EU) 2026/909', '28/04/2026'),
  ('III', '75', 'f', 'Benzyl salicylate', 'Body lotion', '0,7 %', 0.7, 'specific', 'as_is', 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds:
— 0,001 % in leave-on products
— 0,01 % in rinse-off products.', null, true, '(EU) 2026/909', '28/04/2026'),
  ('III', '75', 'g', 'Benzyl salicylate', 'Face make-up and make-up remover products', '0,2 %', 0.2, 'specific', 'as_is', 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds:
— 0,001 % in leave-on products
— 0,01 % in rinse-off products.', null, true, '(EU) 2026/909', '28/04/2026'),
  ('III', '75', 'h', 'Benzyl salicylate', 'Oral products
(i) Deodorant products (spray/aerosol)', '0,004 % 
(i) 0,91 %', null, 'specific', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds:
— 0,001 % in leave-on products
— 0,01 % in rinse-off products.', null, true, '(EU) 2026/909', '28/04/2026'),
  ('III', '76', '', '2-Propenal, 3-phenyl', null, null, null, 'all', null, 'The presence of the substance must be indicated in the list of ingredients referred to in Article 6(1)g when its concentration exceeds: 
- 0.001% in leave-on products
- 0.01% in rinse-off products', null, true, '(EC) 2009/1223', '17/10/2010'),
  ('III', '77', '', '2H-1-Benzopyran-2-one', null, null, null, 'all', null, 'The presence of the substance must be indicated in the list of ingredients referred to in Article 19(1)g when its concentration exceeds: 
- 0.001% in leave-on products
- 0.01% in rinse-off products', null, true, '(EC) 2009/1223', '17/10/2010'),
  ('III', '78', '', '2,6-Octadien-1-ol, 3,7-dimethyl-, (2E)', null, null, null, 'all', null, 'The presence of the substance must be indicated in the list of ingredients referred to in Article 19(1)g when its concentration exceeds: 
- 0.001% in leave-on products
- 0.01% in rinse-off products', null, true, '(EC) 2009/1223', '17/10/2010'),
  ('III', '80', '', '4-Methoxybenzyl alcohol', null, null, null, 'all', null, 'The presence of the substance must be indicated in the list of ingredients referred to in Article 19(1)g when its concentration exceeds: 
- 0.001% in leave-on products
- 0.01% in rinse-off products', null, true, '(EC) 2009/1223', '04/11/2010'),
  ('III', '81', '', '2-Propenoic acid, 3-phenyl-, phenylmethyl ester', null, null, null, 'all', null, 'The presence of the substance must be indicated in the list of ingredients referred to in Article 19(1)g when its concentration exceeds: 
- 0.001% in leave-on products
- 0.01% in rinse-off products', null, true, '(EC) 2009/1223', '17/10/2010'),
  ('III', '82', '', '2,6,10-Dodecatrien-1-ol, 3,7,11-trimethyl', null, null, null, 'all', null, 'The presence of the substance must be indicated in the list of ingredients referred to in Article 19(1)g when its concentration exceeds: 
- 0.001% in leave-on products
- 0.01% in rinse-off products', null, true, '(EC) 2009/1223', '17/10/2010'),
  ('III', '84', '', '1,6-Octadien-3-ol, 3,7-dimethyl', null, null, null, 'all', null, 'The presence of the substance must be indicated in the list of ingredients referred to in Article 19(1)g when its concentration exceeds: 
- 0.001% in leave-on products
- 0.01% in rinse-off products', null, true, '(EC) 2009/1223', '17/10/2010'),
  ('III', '85', '', 'Benzyl benzoate', null, null, null, 'all', null, 'The presence of the substance must be indicated in the list of ingredients referred to in Article 19(1)g when its concentration exceeds: 
- 0.001% in leave-on products
- 0.01% in rinse-off products', null, true, '(EC) 2009/1223', '17/10/2010'),
  ('III', '86', '', 'Citronellol/ (±) 3,7-Dimethyl-6-octen-1-ol;
(3R)-3,7-dimethyloct-6-en-1-ol;
(3S)-3,7-dimethyloct-6-en-1-ol;', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds:
— 0,001 % in leave-on products
— 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '11/09/2023'),
  ('III', '87', '', '2-Benzylideneoctanal', null, null, null, 'all', null, 'The presence of the substance must be indicated in the list of ingredients referred to in Article 19(1)g when its concentration exceeds: 
- 0.001% in leave-on products
- 0.01% in rinse-off products', null, true, '(EC) 2009/1223', '17/10/2010'),
  ('III', '88', '', '1-methyl-4-prop- 1-en-2-yl- cyclohexene; dl-limonene (racemic); Dipentene
(R)-p- mentha-1,8-diene; (d-limonene);
(S)-p- mentha-1,8-diene; (l-limonene);', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products. The peroxide value for each substance shall be less than 20 mmoles/L (This limit applies to the substance and not to the finished cosmetic product).', null, true, '(EU) 2023/1545', '11/09/2023'),
  ('III', '89', '', 'Methyl 2-Octynoate', '(a) Oral products
(b) Other products', '(b) 0.01% when used alone
When present in combination with methyl octine carbonate, the combined level in the finished product shall not exceed 0,01 % (of which methyl octine carbonate shall not be more than 0,002 %)', null, 'other', null, '(a)(b)
The presence of the substance must be indicated in the list of ingredients referred to in Article 19(1)(g) when its concentration exceeds: 
- 0.001% in leave-on products
- 0.01% in rinse-off products', null, true, '(EC) 2013/344', '17/05/2013'),
  ('III', '90', '', '3-Methyl-4-(2,6,6-trimethyl-2-cyclohexen-1-yl)-3-buten-2-one', null, null, null, 'all', null, 'The presence of the substance must be indicated in the list of ingredients referred to in Article 19(1)g when its concentration exceeds: 
- 0.001% in leave-on products
- 0.01% in rinse-off products', null, true, '(EC) 2009/1223', '17/10/2010'),
  ('III', '91', '', 'Oak moss extract', null, null, null, 'all', null, 'The presence of the substance must be indicated in the list of ingredients referred to in Article 19(1)g when its concentration exceeds: 
- 0.001% in leave-on products
- 0.01% in rinse-off products', null, true, '(EC) 2009/1223', '17/10/2010'),
  ('III', '92', '', 'Treemoss extract', null, null, null, 'all', null, 'The presence of the substance must be indicated in the list of ingredients referred to in Article 19(1)g when its concentration exceeds: 
- 0.001% in leave-on products
- 0.01% in rinse-off products', null, true, '(EC) 2009/1223', '17/10/2010'),
  ('III', '93', '', '2,4-Pyrimidinediamine, 3-oxide', 'Hair products', '1.5%', 1.5, 'specific', 'as_is', null, null, false, '(EC) 2009/1223', '04/11/2010'),
  ('III', '94', '', 'Dibenzoyl peroxide', 'Artificial nail systems', '0.7% (after mixing for use)', 0.7, 'specific', 'as_is', 'Professional use', 'For professional use only 
Avoid skin contact
Read directions for use carefully', false, '(EC) 2009/1223', '04/11/2010'),
  ('III', '95', '', 'Hydroquinone methylether / Mequinol', 'Artificial nail systems', '0.02% (after mixing for use)', 0.02, 'specific', 'as_is', 'Professional use', 'For professional use only
Avoid skin contact 
Read directions for use carefully', false, '(EC) 2009/1223', '04/11/2010'),
  ('III', '96', '', '5-tert-Butyl-2,4,6-trinitro-m-xylene', 'All cosmetic products, with the exception of oral products
Note: ''Due to environmental concerns, musk xylene is included in the authorisation list (Annex IV) of REACH. Musk xylene cannot be placed on the market or used unless authorisation has been granted under REACH''', '(a) 1.0% in fine fragrance
(b) 0.4% in eau de toilette
(c) 0.03% in other products', null, 'specific', null, null, null, false, '(EC) 2009/1223', '01/04/2021'),
  ('III', '97', '', '4''-tert-Butyl-2'',6''-dimethyl-3'',5''-dinitroacetophenone', 'All cosmetic products, with the exception of oral care products', '(a) 1.4% in fine fragrance
(b) 0.56% in eau de toilette
(c) 0.042% in other products', null, 'specific', null, null, null, false, '(EC) 2009/1223', '23/05/2022'),
  ('III', '98', 'a', 'Benzoic acid, 2-hydroxy', 'Rinse-off hair products', '3.0%', 3.0, 'specific', 'as_is', '(a) (b) (c)
Not to be used in preparations for children under 3 years of age. Not to be used in applications that may lead to exposure of the end-user''s lungs by inhalation. Not to be used in oral products. For purposes other than inhibiting the development of micro-organisms in the product. This purpose has to be apparent from the presentation of the product.
These levels are inclusive of any use of salicylic acid.', '(a) (b) (c)
Not to be used for children under 3 years of age*
* Solely for products which might be used for children under 3 years of age.', false, '(EU) 2021/850', '07/12/2023'),
  ('III', '98', 'b', 'Benzoic acid, 2-hydroxy', 'Other products except body lotion, eye shadow, mascara, eyeliner, lipstick, roll-on deodorant', '2.0%', 2.0, 'other', 'as_is', '(a) (b) (c)
Not to be used in preparations for children under 3 years of age. Not to be used in applications that may lead to exposure of the end-user''s lungs by inhalation. Not to be used in oral products. For purposes other than inhibiting the development of micro-organisms in the product. This purpose has to be apparent from the presentation of the product.
These levels are inclusive of any use of salicylic acid.', '(a) (b) (c)
Not to be used for children under 3 years of age*
* Solely for products which might be used for children under 3 years of age.', false, '(EU) 2021/850', '07/12/2023'),
  ('III', '98', 'c', 'Benzoic acid, 2-hydroxy', 'Body lotion, eye shadow, mascara, eyeliner, lipstick, roll-on deodorant', '0.5%', 0.5, 'specific', 'as_is', '(a) (b) (c)
Not to be used in preparations for children under 3 years of age. Not to be used in applications that may lead to exposure of the end-user''s lungs by inhalation. Not to be used in oral products. For purposes other than inhibiting the development of micro-organisms in the product. This purpose has to be apparent from the presentation of the product.
These levels are inclusive of any use of salicylic acid.', '(a) (b) (c)
Not to be used for children under 3 years of age*
* Solely for products which might be used for children under 3 years of age.', false, '(EU) 2021/850', '07/12/2023'),
  ('III', '99', 'a', 'Inorganic sulfites and bisulfites (12)', 'Oxidative hair dye products', '0.67% (as free SO2)', 0.67, 'specific', 'other', 'For purposes other than inhibiting the development of micro-organisms in the product. This purpose has to be apparent from the presentation of the product', null, false, '(EC) 2009/1223', '17/10/2010'),
  ('III', '99', 'b', 'Inorganic sulfites and bisulfites (12)', 'Hair straightening products', '6.7% (as free SO2)', 6.7, 'specific', 'other', 'For purposes other than inhibiting the development of micro-organisms in the product. This purpose has to be apparent from the presentation of the product', null, false, '(EC) 2009/1223', '17/10/2010'),
  ('III', '99', 'c', 'Inorganic sulfites and bisulfites (12)', 'Self-tanning products for the face', '0.45% (as free SO2)', 0.45, 'specific', 'other', 'For purposes other than inhibiting the development of micro-organisms in the product. This purpose has to be apparent from the presentation of the product', null, false, '(EC) 2009/1223', '17/10/2010'),
  ('III', '99', 'd', 'Inorganic sulfites and bisulfites (12)', 'Other self-tanning products', '0.40% (as free SO2)', 0.4, 'other', 'other', 'For purposes other than inhibiting the development of micro-organisms in the product. This purpose has to be apparent from the presentation of the product', null, false, '(EC) 2009/1223', '17/10/2010'),
  ('III', '100', '', '1-(4-Chlorophenyl)-3-(3,4-dichlorophenyl)urea (13)', 'Rinse-off products', '1.5%', 1.5, 'rinse_off', 'as_is', 'Purity criteria: 
3, 3'', 4, 4''-Tetrachloroazobenzene', null, false, '(EC) 2009/1223', '04/11/2010'),
  ('III', '102', 'a', '1,2-Dimethoxy-4-(2-propenyl)-benzene', 'Fine fragrance', '0.01%', 0.01, 'specific', 'as_is', null, null, false, '(EC) 2009/1223', '20/10/2010'),
  ('III', '102', 'b', '1,2-Dimethoxy-4-(2-propenyl)-benzene', 'Eau de toilette', '0.004%', 0.004, 'specific', 'as_is', null, null, false, '(EC) 2009/1223', '20/10/2010'),
  ('III', '102', 'c', '1,2-Dimethoxy-4-(2-propenyl)-benzene', 'Fragrance cream', '0.002%', 0.002, 'specific', 'as_is', null, null, false, '(EC) 2009/1223', '20/10/2010'),
  ('III', '102', 'd', '1,2-Dimethoxy-4-(2-propenyl)-benzene', 'Other leave-on products and oral products', '0.0002%', 0.0002, 'other', 'as_is', null, null, false, '(EC) 2009/1223', '20/10/2010'),
  ('III', '102', 'e', '1,2-Dimethoxy-4-(2-propenyl)-benzene', 'Rinse-off products', '0.001%', 0.001, 'rinse_off', 'as_is', null, null, false, '(EC) 2009/1223', '20/10/2010'),
  ('III', '103', '', 'Abies alba oil and extract', null, null, null, 'all', null, 'Peroxide value less than 10 mmoles/L (15 )', '(15 ) This limit applies to the substance and not to the finished cosmetic product.''', false, '(EC) 2013/344', '17/05/2013'),
  ('III', '105', '', 'Abies pectinata oil and extract', null, null, null, 'all', null, 'Peroxide value less than 10 mmoles/L (15 )', '(15 ) This limit applies to the substance and not to the finished cosmetic product.''', false, '(EC) 2013/344', '17/05/2013'),
  ('III', '106', '', 'Abies sibirica oil and extract', null, null, null, 'all', null, 'Peroxide value less than 10 mmoles/L (15 )', '(15 ) This limit applies to the substance and not to the finished cosmetic product.''', false, '(EC) 2012/1000', '17/05/2013'),
  ('III', '107', '', 'Abies balsamea oil and extract', null, null, null, 'all', null, 'Peroxide value less than 10 mmoles/L (15 )', '(15 ) This limit applies to the substance and not to the finished cosmetic product.''', false, '(EC) 2013/344', '17/05/2013'),
  ('III', '108', '', 'Pinus mugo pumilio oil and extract', null, null, null, 'all', null, 'Peroxide value less than 10 mmoles/L (15 )', '(15 ) This limit applies to the substance and not to the finished cosmetic product.''', false, '(EC) 2013/344', '17/05/2013'),
  ('III', '109', '', 'Pinus mugo leaf and twig oil and extract', null, null, null, 'all', null, 'The presence of the substance or substances shall be indicated as ‘Pinus Mugo'' in the list of ingredients referred to in Article 19(1), point (g), when the concentration of the substance or substances exceeds:
— 0,001 % in leave-on products
— 0,01 % in rinse-off products.
The peroxide value shall be less than 10 mmoles/L (This limit applies to the substance and not to the finished cosmetic product).', null, true, '(EU) 2023/1545', '11/09/2023'),
  ('III', '110', '', 'Pinus sylvestris oil and extract', null, null, null, 'all', null, 'Peroxide value less than 10 mmoles/L (15 )', '(15 ) This limit applies to the substance and not to the finished cosmetic product.''', false, '(EC) 2013/344', '17/05/2013'),
  ('III', '111', '', 'Pinus nigra oil and extract', null, null, null, 'all', null, 'Peroxide value less than 10 mmoles/L (15 )', '(15 ) This limit applies to the substance and not to the finished cosmetic product.''', false, '(EC) 2013/344', '17/05/2013'),
  ('III', '112', '', 'Pinus palustris oil and extract', null, null, null, 'all', null, 'Peroxide value less than 10 mmoles/L (15 )', '(15 ) This limit applies to the substance and not to the finished cosmetic product.''', false, '(EC) 2013/344', '17/05/2013'),
  ('III', '113', '', 'Pinus pinaster oil and extract', null, null, null, 'all', null, 'Peroxide value less than 10 mmoles/L (15 )', '(15 ) This limit applies to the substance and not to the finished cosmetic product.''', false, '(EC) 2013/344', '17/05/2013'),
  ('III', '114', '', 'Pinus pumila leaf and twig oil and extract', null, null, null, 'all', null, 'The presence of the substance or substances shall be indicated as ‘Pinus Pumila'' in the list of ingredients referred to in Article 19(1), point (g), when the concentration of the substance or substances exceeds:
— 0,001 % in leave-on products
— 0,01 % in rinse-off products.
The peroxide value shall be less than 10 mmoles/L. (This limit applies to the substance and not to the finished cosmetic product)', null, true, '(EU) 2023/1545', '11/09/2023'),
  ('III', '115', '', 'Pinus species oil and extract', null, null, null, 'all', null, 'Peroxide value less than 10 mmoles/L (15 )', '(15 ) This limit applies to the substance and not to the finished cosmetic product.''', false, '(EC) 2013/344', '17/05/2013'),
  ('III', '116', '', 'Pinus cembra oil and extract', null, null, null, 'all', null, 'Peroxide value less than 10 mmoles/L (15)', '(15 ) This limit applies to the substance and not to the finished cosmetic product.''', false, '(EC) 2013/344', '17/05/2013'),
  ('III', '117', '', 'Pinus cembra extract acetylated', null, null, null, 'all', null, 'Peroxide value less than 10 mmoles/L (15)', '(15 ) This limit applies to the substance and not to the finished cosmetic product.''', false, '(EC) 2013/344', '17/05/2013'),
  ('III', '118', '', 'Picea Mariana Oil and Extract', null, null, null, 'all', null, 'Peroxide value less than 10 mmoles/L (15 )', '(15 ) This limit applies to the substance and not to the finished cosmetic product.''', false, '(EC) 2013/344', '17/05/2013'),
  ('III', '119', '', 'Thuja Occidentalis Oil and Extract', null, null, null, 'all', null, 'Peroxide value less than 10 mmoles/L (15)', '(15 ) This limit applies to the substance and not to the finished cosmetic product.''', false, '(EC) 2013/344', '17/05/2013'),
  ('III', '121', '', '3-Carene;
3,7,7-Trimethylbicyclo[4.1.0]hept-3-ene (isodiprene)', null, null, null, 'all', null, 'Peroxide value less than 10 mmoles/L (15 )', '(15 ) This limit applies to the substance and not to the finished cosmetic product.''', false, '(EC) 2013/344', '17/05/2013'),
  ('III', '122', '', 'Cedrus atlantica oil and extract', null, null, null, 'all', null, 'The presence of the substance or substances shall be indicated as ‘Cedrus Atlantica Oil/ Extract'' in the list of ingredients referred to in Article 19(1), point (g), when the concentration of the substance or substances exceeds:
— 0,001 % in leave-on products
— 0,01 % in rinse-off products.
The peroxide value shall be less than 10 mmoles/L (This limit applies to the substance and not to the finished cosmetic product)', null, true, '(EU) 2023/1545', '11/09/2023'),
  ('III', '123', '', 'Cupressus sempervirens oil and extract', null, null, null, 'all', null, 'Peroxide value less than 10 mmoles/L (15)', '(15 ) This limit applies to the substance and not to the finished cosmetic product.''', false, '(EC) 2013/344', '17/05/2013'),
  ('III', '124', '', 'Turpentine gum (Pinus spp.); Turpentine oil and rectified oil; Turpentine, steam distilled (Pinus spp.)', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products. The peroxide value for each substance shall be less than 10 mmoles/L. (This limit applies to the substance and not to the finished cosmetic product).', null, true, '(EU) 2023/1545', '11/09/2023'),
  ('III', '127', '', 'Terpene alcohols acetates', null, null, null, 'all', null, 'Peroxide value less than 10 mmoles/L (15)', '(15 ) This limit applies to the substance and not to the finished cosmetic product.''', false, '(EC) 2013/344', '17/05/2013'),
  ('III', '128', '', 'Terpene hydrocarbons', null, null, null, 'all', null, 'Peroxide value less than 10 mmoles/L (15)', '(15 ) This limit applies to the substance and not to the finished cosmetic product.''', false, '(EC) 2013/344', '17/05/2013'),
  ('III', '129', '', 'Terpenes and terpenoids with the exception of limonene (d-, l-, and dl-isomers) listed under reference numbers 88, 167 and 168 of this Annex III', null, null, null, 'all', null, 'Peroxide value less than 10 mmoles/L (15)', '(15 ) This limit applies to the substance and not to the finished cosmetic product.''', false, '(EC) 2013/344', '17/05/2013'),
  ('III', '130', '', 'Terpenes and terpenoids', null, null, null, 'all', null, 'Peroxide value less than 10 mmoles/L', null, false, '(EC) 2013/344', '16/06/2014'),
  ('III', '131', '', 'p-Mentha-1,3-diene', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products. The peroxide value shall be less than 10 mmoles/L (This limit applies to the substance and not to the finished cosmetic product).', null, true, '(EU) 2023/1545', '11/09/2023'),
  ('III', '132', '', 'gamma-Terpinene;
p-Mentha-1,4-diene', null, null, null, 'all', null, 'Peroxide value less than 10 mmoles/L (15)', '(15 ) This limit applies to the substance and not to the finished cosmetic product.''', false, '(EC) 2013/344', '17/05/2013'),
  ('III', '133', '', 'p-Mentha-1,4(8)- diene', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products The peroxide value shall be less than 10 mmoles/L (This limit applies to the substance and not to the finished cosmetic product).', null, true, '(EU) 2023/1545', '11/09/2023'),
  ('III', '134', '', 'Acetyl hexamethyl indan;
1,1,2,3,3,6-Hexamethylindan-5-yl methyl ketone', '(a) Leave-on products
(b) Rinse-off products', '(a) 2%', 2.0, 'specific', 'as_is', null, null, false, '(EC) 2013/344', '17/05/2013'),
  ('III', '135', '', 'Allyl butyrate;
2-Propenyl Butanoate', null, null, null, 'all', null, 'Level of free allyl alcohol in the ester should be less than 0.1%', null, false, '(EC) 2013/344', '17/05/2013'),
  ('III', '136', '', 'Allyl cinnamate;
2-Propenyl 3-Phenyl-2-propenoate', null, null, null, 'all', null, 'Level of free allyl alcohol in the ester should be less than 0.1%', null, false, '(EC) 2013/344', '17/05/2013'),
  ('III', '137', '', 'Allyl cyclohexylacetate;
2-Propenyl Cyclohexaneacetate', null, null, null, 'all', null, 'Level of free allyl alcohol in the ester should be less than 0.1%', null, false, '(EC) 2013/344', '17/05/2013'),
  ('III', '138', '', 'Allyl cyclohexylpropionate;
2-Propenyl 3-Cyclohexanepropanoate', null, null, null, 'all', null, 'Level of free allyl alcohol in the ester should be less than 0.1%', null, false, '(EC) 2013/344', '17/05/2013'),
  ('III', '139', '', 'Allyl heptanoate;
2-Propenyl heptanoate', null, null, null, 'all', null, 'Level of free allyl alcohol in the ester should be less than 0.1%', null, false, '(EC) 2013/344', '17/05/2013'),
  ('III', '140', '', 'Allyl caproate;
Allyl hexanoate', null, null, null, 'all', null, 'Level of free allyl alcohol in the ester should be less than 0.1%', null, false, '(EC) 2013/344', '17/05/2013'),
  ('III', '141', '', 'Allyl isovalerate;
2-Propenyl 3-Methylbutanoate', null, null, null, 'all', null, 'Level of free allyl alcohol in the ester should be less than 0.1%', null, false, '(EC) 2013/344', '17/05/2013'),
  ('III', '142', '', 'Allyl octanoate;
2-Allyl caprylate', null, null, null, 'all', null, 'Level of free allyl alcohol in the ester should be less than 0.1%', null, false, '(EC) 2013/344', '17/05/2013'),
  ('III', '143', '', 'Allyl phenoxyacetate;
2-Propenyl Phenoxyacetate', null, null, null, 'all', null, 'Level of free allyl alcohol in the ester should be less than 0.1%', null, false, '(EC) 2013/344', '17/05/2013'),
  ('III', '144', '', 'Allyl phenylacetate;
2-Propenyl Benzeneacetate', null, null, null, 'all', null, 'Level of free allyl alcohol in the ester should be less than 0.1%', null, false, '(EC) 2013/344', '17/05/2013'),
  ('III', '145', '', 'Allyl 3,5,5-trimethylhexanoate', null, null, null, 'all', null, 'Level of free allyl alcohol in the ester should be less than 0.1%', null, false, '(EC) 2013/344', '17/05/2013'),
  ('III', '146', '', 'Allyl cyclohexyloxyacetate', null, null, null, 'all', null, 'Level of free allyl alcohol in the ester should be less than 0.1%', null, false, '(EC) 2013/344', '17/05/2013'),
  ('III', '147', '', 'Allyl isoamyloxyacetate', null, null, null, 'all', null, 'Level of free allyl alcohol in the ester should be less than 0.1%', null, false, '(EC) 2013/344', '17/05/2013'),
  ('III', '148', '', 'Allyl 2-methylbutoxyacetate', null, null, null, 'all', null, 'Level of free allyl alcohol in the ester should be less than 0.1%', null, false, '(EC) 2013/344', '17/05/2013'),
  ('III', '149', '', 'Allyl nonanoate', null, null, null, 'all', null, 'Level of free allyl alcohol in the ester should be less than 0.1%', null, false, '(EC) 2013/344', '10/10/2016'),
  ('III', '150', '', 'Allyl propionate', null, null, null, 'all', null, 'Level of free allyl alcohol in the ester should be less than 0.1%', null, false, '(EC) 2013/344', '17/05/2013'),
  ('III', '151a', '', 'Allyl phenethyl ether', null, null, null, 'all', null, 'Level of free allyl alcohol in the ether should be less than 0.1%', null, false, '(EC) 2013/344', '17/05/2013'),
  ('III', '151', '', 'Allyl trimethylhexanoate', null, null, null, 'all', null, 'Level of free allyl alcohol in the ester should be less than 0.1%', null, false, '(EC) 2013/344', '17/05/2013'),
  ('III', '152', '', 'Allyl heptine carbonate
(allyl oct-2-ynoate)', null, '0.002%', 0.002, 'all', 'as_is', 'This material shall not be used in combination with any other 2- alkynoic acid ester (e.g. methyl heptine carbonate)', null, false, '(EC) 2013/344', '17/05/2013'),
  ('III', '153', '', 'Amylcyclopentenone;
2-Pentylcyclopent-2-en-1-one', null, '0.1%', 0.1, 'all', 'as_is', null, null, false, '(EC) 2013/344', '17/05/2013'),
  ('III', '154', '', 'Myroxylon balsamum var. pereirae; extracts and distillates; Balsam Peru oil, absolute and anhydrol (Balsam Oil Peru)', null, '0.4%', 0.4, 'all', 'as_is', 'The presence of the substance or substances shall be indicated as ‘Myroxylon Pereirae Oil/ Extract'' in the list of ingredients referred to in Article 19(1), point (g), when the concentration of the substance or substances exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '155', '', '4-tert.-Butyldihydrocinnamaldehyde;
3-(4-tert-Butylphenyl)propionaldehyde', null, '0.6%', 0.6, 'all', 'as_is', null, null, false, '(EC) 2013/344', '17/05/2013'),
  ('III', '156', '', 'Cuminum cyminum oil and extract', '(a) Leave-on products
(b) Rinse-off products', '(a) 0.4% of Cumin oil', 0.4, 'specific', 'as_is', null, null, false, '(EC) 2013/344', '17/05/2013'),
  ('III', '157', '', '1-(2,6,6-trimethyl-2-cyclohexen-1-yl)-2-buten-1-one; 1-(2,6,6-Trimethylcyclohexa-1,3-dien-1-yl)-2-buten-1-one; 1-(2,6,6-Trimethyl-3-cyclohexen-1-yl)-2-buten-1-one; (Z)-1-(2,6,6-trimethyl-1-cyclohexen-1-yl)-2-buten-1-one; (E)-1-(2,6,6-Trimethyl-1-cyclohexen-1-yl)-2-buten-1-one', '(a) Oral products
(b) Other products', '(b) 0.02%', 0.02, 'other', 'as_is', '(a) (b)
The presence of the substance or substances shall be indicated as ‘Rose Ketones'' in the list of ingredients referred to in Article 19(1), point (g), when the concentration of the substance or substances exceeds:
— 0,001 % in leave-on products
— 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '15/09/2023'),
  ('III', '159', '', 'trans-Rose ketone-5 (see note 16)
(E)-1-(2,4,4-Trimethyl-2-cyclohexen-1-yl)-2-buten-1-one 
(Isodamascone)', null, '0.02%', 0.02, 'all', 'as_is', null, null, false, '(EC) 2013/344', '23/05/2013'),
  ('III', '164', '', 'Rose ketone-5 (see note 16)
1-(2,4,4-Trimethyl-2-cycloehexen-1-yl)-2-buten-1-one', null, '0.02%', 0.02, 'all', 'as_is', null, null, false, '(EC) 2013/344', '23/05/2013'),
  ('III', '166', '', 'trans-2-hexenal', '(a) Oral products
(b) Other products', '(b) 0.002%', 0.002, 'other', 'as_is', null, null, false, '(EC) 2013/344', '23/05/2013'),
  ('III', '169', '', 'p-Mentha-1,8-dien-7-al', '(a) Oral products
(b) Other products', '(b) 0.1%', 0.1, 'other', 'as_is', null, null, false, '(EC) 2013/344', '23/05/2013'),
  ('III', '170', '', 'Isobergamate; Menthadiene-7-methyl formate', null, '0.1%', 0.1, 'all', 'as_is', null, null, false, '(EC) 2013/344', '23/05/2013'),
  ('III', '171', '', 'Methoxy dicyclopentadiene carboxaldehyde; Octahydro-5-methoxy-4,7-Methano-1H-indene-2-carboxaldehyde', null, '0.5%', 0.5, 'all', 'as_is', null, null, false, '(EC) 2013/344', '23/05/2013'),
  ('III', '172', '', '3-Methylnon-2-enenitrile', null, '0.2%', 0.2, 'all', 'as_is', null, null, false, '(EC) 2013/344', '23/05/2013'),
  ('III', '173', '', 'Methyl octine carbonate; Methyl non-2-ynoate', '(a) Oral products
(b) Others products', '(b) 0.002% when used alone
When present in combination with methyl heptine carbonate, the combined level in the finished product should not exceed 0.01% (of which methyl octine carbonate should not be more than 0.002%)', null, 'specific', null, null, null, false, '(EC) 2013/344', '23/05/2013'),
  ('III', '174', '', 'Amylvinylcarbinyl acetate; 1-Octen-3-yl acetate', '(a) Oral products
(b) Other products', '(b) 0.3%', 0.3, 'other', 'as_is', null, null, false, '(EC) 2013/344', '23/05/2013'),
  ('III', '175', '', '3-Propylidene-1(3H)- isobenzofuranone; 3-Propylidenephthalide', '(a) Oral products
(b) Other produts', '(b) 0.01%', 0.01, 'specific', 'as_is', '(a) The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '11/09/2023'),
  ('III', '176', '', 'Isocyclogeraniol; 2,4,6-Trimethyl-3-cyclohexene-1-methanol', null, '0.5%', 0.5, 'all', 'as_is', null, null, false, '(EC) 2013/344', '23/05/2013'),
  ('III', '177', '', '2-Hexylidene cyclopentanone', '(a) Oral products
(b) Other products', '(b) 0.06%', 0.06, 'other', 'as_is', null, null, false, '(EC) 2013/344', '23/05/2013'),
  ('III', '178', '', 'Methyl heptadienone; 6-Methyl-3,5-heptadien-2-one', '(a) Oral products
(b) Other products', '(b) 0.002%', 0.002, 'other', 'as_is', null, null, false, '(EC) 2013/344', '23/05/2013'),
  ('III', '179', '', 'p-methylhydrocinnamic aldehyde; Cresylpropionaldehyde; p-Methyldihydrocinnamaldehyde', null, '0.2%', 0.2, 'all', 'as_is', null, null, false, '(EC) 2013/344', '23/05/2013'),
  ('III', '180', '', 'Liquidambar orientalis oil and extract (styrax)', null, '0.6%', 0.6, 'all', 'as_is', null, null, false, '(EC) 2013/344', '23/05/2013'),
  ('III', '181', '', 'Liquidambar styraciflua oil and extract (styrax)', null, '0.6%', 0.6, 'all', 'as_is', null, null, false, '(EC) 2013/344', '12/06/2026'),
  ('III', '182', '', '1-(5,6,7,8-Tetrahydro-3,5,5,6,8,8,-hexamethyl-2-naphthyl)ethan-1-one (AHTN)', 'All cosmetic products with the exception of oral products', '(a) leave-on products: 0.1%
except:hydroalcoholic products: 1% fine fragrance: 2.5%fragrance cream: 0.5%
(b) rinse-off products: 0.2%', null, 'specific', null, null, null, false, '(EC) 2013/344', '23/05/2013'),
  ('III', '183', '', 'Commiphora erythrea engler var. glabrescens engler gum extract and oil', null, '0.6%', 0.6, 'all', 'as_is', null, null, false, '(EC) 2013/344', '24/05/2013'),
  ('III', '184', '', 'Opopanax chironium resin', null, '0.6%', 0.6, 'all', 'as_is', null, null, false, '(EC) 2013/344', '24/05/2013'),
  ('III', '185', '', 'Toluene', 'Nail products', '25%', 25.0, 'specific', 'as_is', null, 'Keep out of reach of children. To be used by adults only', false, '(EC) 2013/344', '24/05/2013'),
  ('III', '186', '', '2,2''-oxydiethanol
Diethylene glycol (DEG)', 'As traces in ingredients', '0.1%', 0.1, 'specific', 'as_is', null, null, false, '(EC) 2013/344', '24/05/2013'),
  ('III', '187', '', 'Diethylene glycol monobutyl ether (DEGBE)', 'Solvent in hair dye products', '9%', 9.0, 'specific', 'as_is', 'No use in aerosol dispensers (sprays)', null, false, '(EC) 2013/344', '24/05/2013'),
  ('III', '188', 'a', 'Ethylene glycol monobutyl ether (EGBE)', 'Solvent in oxidative hair dye products', '4.0%', 4.0, 'specific', 'as_is', '(a) (b) No use in aerosol dispensers (sprays)', null, false, '(EC) 2013/344', '24/05/2013'),
  ('III', '188', 'b', 'Ethylene glycol monobutyl ether (EGBE)', 'Solvent in non-oxidative hair dye products', '2.0%', 2.0, 'specific', 'as_is', '(a) (b) No use in aerosol dispensers (sprays)', null, false, '(EC) 2013/344', '24/05/2013'),
  ('III', '189', '', 'Trisodium 5-hydroxy-1-(4-sulphophenyl)-4-(4-sulphophenylazo)pyrazole-3-carboxylate and aluminium lake (see note 17).
CI 19140', 'Hair dye substance in non-oxidative hair dye products', '0.5%', 0.5, 'specific', 'as_is', null, null, false, '(EC) 2013/344', '13/08/2020'),
  ('III', '190', '', 'Benzenemethanaminium, N-ethyl-N-[4-[[4-[ethyl-[(3-sulfophenyl)-methyl]-amino]-phenyl](2-sulfophenyl)methylene]-2,5-cyclohexadien-1-ylidene]-3-sulfo, inner salts, disodium salt and its ammonium and aluminium salts (15); Acid Blue Acid Blue 9 Ammonium salt; CI 42090.
(see note 17)', 'Hair dye substance in non-oxidative hair dye products', '0.5%', 0.5, 'specific', 'as_is', null, null, false, '(EC) 2013/344', '12/08/2020'),
  ('III', '191', '', 'Disodium 6-hydroxy-5-[(2-methoxy-4-sulphonato-m-tolyl)azo]naphthalene-2-sulphonate (15); CI 16035.
(see note 17)', 'Hair dye substance in non-oxidative hair dye products', '0.4%', 0.4, 'specific', 'as_is', null, null, false, '(EC) 2013/344', '14/08/2020'),
  ('III', '192', '', 'Trisodium 1-(1-naphthylazo)-2-hydroxynaphthalene-4'',6,8-trisulphonate and aluminium lake (Cl 16255) (see note 17).', 'Hair dye substance in non-oxidative hair dye products', '0.5%', 0.5, 'specific', 'as_is', null, null, false, '(EC) 2013/344', '14/08/2020'),
  ('III', '193', '', 'Hydrogen 3,6-bis(diethylamino)-9-(2,4-disulphonatophenyl)xanthylium, sodium salt; CI 45100 (see note 17)', '(a) Hair dye substance in oxidative hair dye products
(b) Hair dye substance in non-oxidative hair dye products', '(b) 0.6%', 0.6, 'specific', 'as_is', '(a) After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 1.5%.', 'a) To be printed on the label: The mixing ratio. “ Hair colourants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp,— you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ‘black henna'' tattoo in the past.', false, '(EC) 2013/344', '05/06/2014'),
  ('III', '194', '', 'Glyoxal', null, '100 mg/kg', null, 'all', null, null, null, false, '(EC) 2013/344', '10/02/2015'),
  ('III', '195', '', 'Sodium 1-amino-4-(cyclohexylamino)-9,10-dihydro-9,10-dioxoanthracene-2-sulphonate; CI 62045 (see note 17)', 'Hair dye substance in non-oxidative hair dye products', '0.5%', 0.5, 'specific', 'as_is', 'Do not use with nitrosating systems
- Maximum nitrosamine content: 50 microgram/kg
- Keep in nitrite-free containers', null, false, '(EC) 2013/344', '14/08/2020'),
  ('III', '196', '', '1-[(2''-Methoxyethyl)amino]-2-nitro-4-[di-(2''-hydroxyethyl)amino]benzene (see note 17)', 'Hair dye substance in non-oxidative hair dye products', '2.0%', 2.0, 'specific', 'as_is', 'Do not use with nitrosating systems
- Maximum nitrosamine content: 50 microgram/kg
- Keep in nitrite-free containers', null, false, '(EC) 2013/344', '29/05/2013'),
  ('III', '197', '', 'Ethyl Lauroyl Arginate HCl', '(a) soap (b) anti- dandruff shampoos (c) deodorants, not in form of spray', '0,8 %', 0.8, 'specific', 'as_is', 'For purposes other than inhibiting the development of micro- organisms in the product. This purpose has to be apparent from the presentation of the product', null, false, '(EC) 2013/344', '10/06/2015'),
  ('III', '198', '', '2,2′-[(4-Aminophenyl))imino]bis (ethanol) sulphate; N,N-bis(2-Hydroxyethyl)- p-Phenylenediamine Sulfate', 'Hair dye substance in oxidative hair dye products', null, null, 'specific', null, 'After mixing under oxidative conditionsthe maximum concentration applied to hair must not exceed 2,5% (calculated as sulphate)
- Do not use with nitrosating agents
- Maximum nitrosamine content: 50 microgram/Kg', 'To be printed on the label:
Hair colorants can cause severe allergic reactions', false, '(EU) 2013/658', '12/06/2026'),
  ('III', '199', '', '1,3-Benzenediol, 4-Chlororesorcinol', 'Hair dye substance in oxidative hair dye products', null, null, 'specific', null, 'After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 2.5%', 'To be printed on the label:
Hair colorants can cause severe allergic reactions.', false, '(EU) 2013/658', '09/09/2013'),
  ('III', '200', '', '1-Propanol, 3-[[4-[bis(2-hydroxyethyl)amino]-2-nitrophenyl]amino] (see note 17)', 'Hair dye substance in non-oxidative hair dye products', '2.0%', 2.0, 'specific', 'as_is', 'Do not use with nitrosating agents
- Maximum nitrosamine content: 50 microgram/kg
- Keep in nitrite-free containers', 'Can cause allergic reaction', false, '(EC) 2013/344', '30/05/2013'),
  ('III', '201', '', 'Phenol, 2-Chloro-6-(ethylamino)-4-nitro- (see note 17)', 'a) Hair dye substance in oxidative hair dye product
b) Hair dye substance in non-oxidative hair dye product', '3.0%', 3.0, 'specific', 'as_is', 'a) Afther mixing oxidative conditions the maximum concentration applied to hair must not exceed 1,5%
(a) and (b)
- Do not use with nitrosating systems 
- Maximum nitrosamine content: 50 microgram/kg 
- Keep in nitrite-free containers', 'Can cause allergic reaction', false, '(EC) 2013/344', '05/06/2014'),
  ('III', '202', '', '4,4''-[1,3-Propanediylbis(oxy)]bisbenzene-1,3-diamine and its tetrahydrochloride salt (see note 17)', '(a) Hair dye substance in oxidative hair dye products', null, null, 'specific', null, '(a) After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 1.2% calculated as free base (1.8% as tetrahydrochloride salt).', '(a) The mixing ratio:
 Hair colorants can cause severe allergic reactions. 
(b) Can cause allergic reaction', false, '(EC) 2013/344', '25/07/2013'),
  ('III', '203', '', '6-Methoxy-N2-methyl-2,3-pyridinediamine hydrochloride and dihydrochloride salt', '(a) Hair dye substance in oxidative hair dye products
(b) Hair dye substance in non-oxidative hair dye products
(c) Products intended for colouring eyelashes', '(b) 0.68% as free base (1.0% as dihydrochloride)', null, 'specific', null, 'For (a) and (c): After mixing under oxidative conditions the maximum use concentration applied to hair or eyeslashes must not exceed 0.68% calculated as free base (1.0% as dihydrochloride).
For (a) (b) and (c):
- Do not use with nitrosating agents
- Maximum nitrosamine content: 50 microgram/kg
- Keep in nitrite-free containers
(c) For professional use only', '(a) To be printed on the label: The mixing ratio. “ Hair colorants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16.
Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ‘black henna'' tattoo in the past
(b) Can cause allergic reaction
(c) To be printed on the label: The mixing ratio. “For professional use only. This product can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16.Temporary ‘black henna'' tattoos may increase the risk of allergy. Eyelashes shall not be coloured if the consumer: — has a rash on the face or sensitive, irritated and damaged scalp, — has experienced any reaction after colouring hair or eyelashes, — has experienced a reaction to a temporary ‘black henna'' tattoo in the past. Rinse eyes immediately if product comes into contact with them.” ''', false, '(EC) 2013/1197', '10/02/2014'),
  ('III', '204', '', '2,3-Dihydro-1H-indole-5,6-diol and its hydrobromide salt (see note 17).', 'Hair dye substance in non-oxidative hair dye products', '2.0%', 2.0, 'specific', 'as_is', null, 'Can cause allergic reaction
- You have ever experienced any reaction afther colouring your hair
- You have experienced a reaction to a temporary ''black henna'' tattoo in the past', false, '(EC) 2013/344', '27/05/2013'),
  ('III', '205', '', '1-Hydroxy-3-nitro-4-(3-hydroxypropylamino)benzene (see note 17)', '(a) Hair dye substance in oxidative hair dye products
(b) Hair dye substance in non-oxidative hair dye products', '(b) 2.6%', 2.6, 'specific', 'as_is', '(a) After mixing under oxidative conditions the maximum use concentration applied to hair must not exceed 2.6% calculated as free base.
For (a) and (b):
- Do not use with nitrosating systems
- Maximum nitrosamine content: 50 microgram/kg
- Keep in nitrite-free containers', '(a) To be printed on the label: The mixing ratio. “ Hair colourants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy.
Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ''black henna'' tattoo in the past.', false, '(EC) 2013/344', '05/06/2014'),
  ('III', '206', '', '3-(2-Hydroxyethyl)-p- phenylenediammonium sulphate', '(a) Hair dye sub­stance in oxidat­ive hair dye products
(b) Products in­tended for col­ouring eyelashes', null, null, 'specific', null, '(a) After mixing under ox­idative conditions the maximum concentra­tion applied to hair must not exceed 2,0 % (calculated as sulphate)
(b) After mixing under ox­idative conditions the maximum concentra­tion applied to eye­lashes must not exceed 1,75 % (calculated as free base)
(b) Professional use', '(a) To be printed on the la­bel: The mixing ratio. “Hair colourants can cause severe allergic reac­tions. Read and follow instruc­tions. This product is not in­tended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irri­tated and damaged scalp, — you have ever experi­enced any reaction after colouring your hair, — you have experienced a reaction to a tempor­ary ‘black henna'' tattoo in the past.”
(b) As from 3 March 2018, to be printed on the la­bel: The mixing ratio. “This product can cause severe allergic reactions. Read and follow instruc­tions. This product is not in­tended for use on persons under the age of 16. Tem­porary ‘black henna'' tattoos may increase the risk of al­lergy. Eyelashes shall not be co­loured if the consumer: — has a rash on the face or sensitive, irritated and damaged scalp, — has experienced any re­action after colouring hair or eyelashes, — has experienced a reac­tion to a temporary ‘black henna'' tattoo in the past. For professional use only. Rinse eyes immediately if product comes into contact with them”', false, '(EU) 2017/237', '27/07/2020'),
  ('III', '207', '', '1H-Indole-5,6-diol', '(a) Hair dye substance in oxidative hair dye products', null, null, 'specific', null, '(a) After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 0,5%', 'To be printed on the label:
Hair colorants can cause severe allergic reactions.', false, '(EU) 2013/658', '09/09/2013'),
  ('III', '208', '', '1-(beta-Aminoethyl)amino-4-(beta-hydroxyethyl)oxy-2-nitrobenzene and its salts', 'Hair dye substance in non-oxidative hair dye products', '1.0%', 1.0, 'specific', 'as_is', 'Do not use with nitrosating systems
- Maximum nitrosamine content: 50 microgram/kg
- Keep in nitritefree containes', 'Hair colorants can cause severe allergic reactions. 
Read and follow instructions.
.', false, '(EC) 2013/344', '24/07/2013'),
  ('III', '209', '', '1H-Indol-6-ol', 'Hair dye substance in oxidative hair dye products', null, null, 'specific', null, 'After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 0,5%.', 'To be printied on the label:
Hair colorants can cause severe allergic reactions.', false, '(EU) 2013/658', '09/09/2013'),
  ('III', '210', '', '1H-Indole-2,3-Dione', 'Hair dye substance in non-oxidative hair dye products', '1.6%', 1.6, 'specific', 'as_is', null, 'Hair colorants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if:
— you have a rash on your face or sensitive, irritated and damaged scalp, 
— you have ever experienced any reaction after colouring your hair, 
— you have experienced a reaction to a temporary ‘black henna'' tattoo in the past.''', false, '(EU) 2013/658', '16/06/2014'),
  ('III', '211', '', '2-Aminopyridin-3-ol; 2-Amino-3-Hydroxypyridine', '(a) Hair dye sub­stance in oxidat­ive hair dye products
(b) Products in­tended for col­ouring eyelashes', null, null, 'specific', null, '(a) After mixing under ox­idative conditions the maximum concentra­tion applied to hair must not exceed 1,0 %
(b) After mixing under ox­idative conditions the maximum concentra­tion applied to eye­lashes must not exceed 0,5 % 
(b) Professional use', '(a) To be printed on the la­bel: The mixing ratio. “Hair colourants can cause severe allergic reac­tions. Read and follow instruc­tions. This product is not in­tended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irri­tated and damaged scalp, — you have ever experi­enced any reaction after colouring your hair, — you have experienced a reaction to a tempor­ary b‘lack henna'' tattoo in the past.” 
(b) As from 3 March 2018, to be printed on the la­bel: The mixing ratio. “This product can cause severe allergic reactions. Read and follow instruc­tions. This product is not in­tended for use on persons under the age of 16. Tem­porary ‘black henna'' tattoos may increase the risk of al­lergy. Eyelashes shall not be co­loured if the consumer: — has a rash on the face or sensitive, irritated and damaged scalp, — has experienced any re­action after colouring hair or eyelashes,— has experienced a reac­tion to a temporary ‘black henna'' tattoo in the past. For professional use only. Rinse eyes immediately if product comes into contact with them”', false, '(EU) 2017/237', '27/07/2020'),
  ('III', '212', '', '2-Methyl-1-naphthyl acetate', 'Hair dye substance in oxidative hair dye products', null, null, 'specific', null, 'After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 2,0% (When both 2-Methyl-1-Naphthol and 1-Acetoxy-2-Methylnaphthalene are present in a hair dye formulation, the maximum concentration on the head of 2-Methyl-1-Naphthol should not exceed 2,0%)', null, false, '(EU) 2013/658', '09/09/2013'),
  ('III', '213', '', '1-Hydroxy-2-methylnaphthalene', 'Hair dye substance in oxidative hair dye products', null, null, 'specific', null, 'After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 2,0% (When both 2-Methyl-1-Naphthol and 1-Acetoxy-2-Methylnaphthalene are present in a hair dye formulation, the maximum concentration on the head of 2-Methyl-1-Naphthol should not exceed 2,0%).', 'To be printed on the label:
Hair colorants can cause severe allergic reactions.', false, '(EU) 2013/658', '09/09/2013'),
  ('III', '214', '', 'Disodium 5,7-dinitro-8-oxido-2- naphthalenesulfonate CI 1036', '(a) Hair dye substance in oxidative hair dye products
(b) Hair dye substance in non-oxidative hair dye products', '(b) 0,2%', 0.2, 'specific', 'as_is', '(a) After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 1,0%', 'To be printed on the label:
Hair colorants can cause severe allergic reactions', false, '(EU) 2013/658', '09/09/2013'),
  ('III', '215', '', '4-Amino-3-nitrophenol', '(a) Hair dye substance in oxidative hair dye products
(b)Hair dye substance in non-oxidative hair dye products', '(b) 1.0%', 1.0, 'specific', 'as_is', '(a) After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 1,5 %', '(a) and (b) “ Hair colourants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp,EN L 114/40 OJ EU25.4.2013 — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ...', false, '(EC) 2013/344', '05/06/2014'),
  ('III', '216', '', 'Naphthalene-2,7-diol', '(a) Hair dye substance in oxidative hair dye products
(b) Hair dye substance in non- oxidative hair dye products', '(b) 1,0 %', 1.0, 'specific', 'as_is', 'a) After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 1,0 %', '(a) To be printed on the label: The mixing ratio. “ Hair colourants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ‘black henna'' tattoo in the past.', false, '(EC) 2013/344', '05/06/2014'),
  ('III', '217', '', 'm-Aminophenol and its salts', '(a) Hair dye substance in oxidative hair dye products
(b) Products intended for colouring eyelashes', null, null, 'specific', null, 'For (a) and (b): After mixing under oxidative conditions the maximum concentration applied to hair or eyelashes must not exceed 1,2 %
(b) For professional use only', '(a) To be printed on the label: The mixing ratio. “ Hair colorants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy.Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ‘black henna'' tattoo in the past.”
(b) To be printed on the label: The mixing ratio. “For professional use only. This product can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase the risk of allergy. Eyelashes shall not be coloured if the consumer: — has a rash on the face or sensitive, irritated and damaged scalp, — has experienced any reaction after colouring hair or eyelashes,— has experienced a reaction to a temporary ‘black henna'' tattoo in the past. Rinse eyes immediately if product comes into contact with them.”', false, '(EC) 2013/1197', '14/02/2014'),
  ('III', '218', '', '6-Hydroxy-3,4- dimethyl-2-pyridone', 'Hair dye substance in oxidative hair dye products', null, null, 'specific', null, 'After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 1,0 %', 'To be printed on the label: The mixing ratio. “ Hair colourants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a tempor', false, '(EC) 2013/344', '05/06/2014'),
  ('III', '219', '', '1-Hydroxy-3-nitro- 4-(3-hydroxypropy lamino)benzene', '(a) Hair dye substance in oxidative hair dye products 
(b) Hair dye substance in non-oxidative hair dye products', '(b) 2,6 %', 2.6, 'specific', 'as_is', '(a) After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 2,6 % calculated as free base. For (a) and (b): — Do not use with nitro sating agents — Maximum nitrosamine content: 50 μg /kg — Keep in nitrite-free containers', '(a) To be printed on the label: The mixing ratio. ‘ Hair colourants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary “black henna” tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary “black henna” tattoo in the past.''', false, '(EC) 2009/1223', '04/10/2023'),
  ('III', '220', '', '1-[(2′-Methoxye thyl)amino]-2-nitro- 4-[di-(2′-hydroxye thyl)amino]ben zene', 'Hair dye substance in non-oxidative hair dye products', '2,0 %', 2.0, 'specific', 'as_is', '— Do not use with nitro sating agents
— Maximum nitrosamine content: 50 μg /kg
— Keep in nitrite-free containers', null, false, '(EC) 2009/1223', '04/10/2023'),
  ('III', '221', '', '2-(4-Methyl-2-nitroanilino)ethanol', '(a) Hair dye substance in oxidative hair dye products
(b) Hair dye substance in non-oxidative hair dye products', '(b) 1,0%', 1.0, 'specific', 'as_is', '(a) After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 1,0%
For (a) and (b):
- Do not use with nitrosating agents
- Maximum nitrosamine content 50 microgram/Kg
- Keep in nitrite-free containers', 'To be printed on the label:
Hair colorants can use severe allergic reactions', false, '(EU) 2013/658', '09/09/2013'),
  ('III', '222', '', '1-Hydroxy-2-beta-hydroxyethylamino-4,6-dinitrobenzene', '(a) Hair dye substance in oxidative hair day products 
(b) Hair dye substance in non-oxidative hair day products', '(b) 2.0%', 2.0, 'specific', 'as_is', '(a) After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 1,5%
For (a) and (b):
- Do not use with nitrosating agents
- Maximum nitrosamine content: 50 microgram/kg
- Kep in nitrite-free containers', '(a) To be printed on the label: The mixing ratio. “ Hair colourants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ‘black henna'' tattoo in', false, '(EC) 2013/344', '05/06/2014'),
  ('III', '223', '', '4-Methylaminophenol and its salts', 'Hair dye in oxidative hair dye products', null, null, 'specific', null, 'Afther mixing under oxidative conditions the maximum concentration applied to hair must not exceed 0,68% (as sulphate)
- Do not use with nitrosating agents
- Maximum nitrosamine content: 50 microgram/Kg
- Keep in nitrite-free containers', 'Hair colourants can cause severe allergic reactions', false, '(EC) 2013/344', '30/05/2013'),
  ('III', '224', '', '1-Propanol, 3-[[4-[bis(2-hydroxyethyl)amino]-2-nitrophenyl]amino]', 'Hair dye substance in non-oxidative hair dye products', '2,0 %', 2.0, 'specific', 'as_is', '— Do not use with nitrosating agents
— Maximum nitrosamine content: 50 μg /kg
— Keep in nitrite-free containers', 'Can cause allergic reaction', false, '(EC) 2009/1223', '04/10/2023'),
  ('III', '225', '', '1-(beta-Hydroxyethyl)amino-2-nitro-4-N-ethyl-N-(beta-hydroxyethyl)aminobenzene and its hydrocloride', '(a) Hair dye substance in oxidative hair dye products
(b) Hair dye substance in non-oxidative hair dye products', '(b) 1.5% (as hydrocloride)', 1.5, 'specific', 'other', '(a) After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 0.75% (as hydrochloride)
For (a) and (b):
- Do not use with nitrosating agents
-Maximum nitrosamine content: 50 microgram/Kg
- Keep in nitrite-free containers', '(a) To be printed on the label: The mixing ratio. “ Hair colourants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ‘black henna'' tattoo in the past.', false, '(EC) 2013/344', '05/06/2014'),
  ('III', '226', '', '4,4′-[1,3-Propanediylbis(oxy)]bisbenzene-1,3-diamine and its tetrahydrochloride salt', '(a) Hair dye substance in oxidative hair dye products
(b) Hair dye substance in non-oxidative hair dye products', '(b) 1,2 % as free base (1,8 % as tetrahydrochloride salt)', null, 'specific', null, '(a) After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 1,2 % calculated as free base (1,8 % as tetrahydrochloride salt).', '(a) To be printed on the label:
The mixing ratio.
‘imageHair colourants can cause severe allergic reactions.
Read and follow instructions.
This product is not intended for use on persons under the age of 16.
Temporary “black henna” tattoos may increase your risk of allergy.
Do not colour your hair if:
— you have a rash on your face or sensitive, irritated and damaged scalp,
— you have ever experienced any reaction after colouring your hair,
— you have experienced a reaction to a temporary “black henna” tattoo in the past.''
(b) Can cause allergic reaction', false, '(EC) 2009/1223', '04/10/2023'),
  ('III', '227', '', '3-Amino-2,4-dichlorophenol and its hydrochloride', '(a) Hair dye substance oxidative hair dye products
(b) Hair dye substance in non-oxidative hair dye products', '(b) 1,5% (as hydrochloride)', 1.5, 'specific', 'other', 'After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 1,5% (as hydrochloride)', '(a) To be printed on the label: The mixing ratio. “ Hair colourants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ‘black henna'' tattoo in the past.', false, '(EC) 2013/344', '12/06/2026'),
  ('III', '228', '', '3-Methyl-1-phenyl-5-pyrazolone', 'Hair dye subtance in oxidative hair dye products', null, null, 'specific', null, 'After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 0.25%.', 'To be printed on the label: The mixing ratio. “ Hair colourants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ‘black henna'' tattoo in the past.', false, '(EC) 2013/344', '05/06/2014'),
  ('III', '229', '', '5-[(2-hydroxyethyl)amino]-o-cresol', '(a) Hair dye substance in oxidatie hair dye products.
(b) Products intended for colouring eyelashes', null, null, 'specific', null, 'For (a) and (b): After mixing under oxidative conditions the maximum concentration applied to hair or eyelashes must not exceed 1,5%
- Do not use with nitrosating agents
- Maximum nitrosamine content: 50 microgram/Kg
- Keep in nitrite-free containers', '(a) To be printed on the label: The mixing ratio. “ Hair colorants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ‘black henna'' tattoo in the past.”
(b) To be printed on the label: The mixing ratio. “For professional use only. This product can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase the risk of allergy. Eyelashes shall not be coloured if the consumer: — has a rash on the face or sensitive, irritated and damaged scalp, — has experienced any reaction after colouring hair or eyelashes, — has experienced a reaction to a temporary ‘black henna'' tattoo in the past. Rinse eyes immediately if product comes into contact with them.” ''', false, '(EC) 2013/1197', '12/02/2014'),
  ('III', '230', '', '2,3-Dihydro-2H-1,4-benzoxazin-6-ol', 'Hair dye substance in oxidative hair dye products', null, null, 'specific', null, 'After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 1.0%
- Do not use with nitrosating agents
- Maximum nitrosamine content: 50 micrograme/Kg
-Keep in nitrite-free containers', 'To be printed on the label: The mixing ratio. “ Hair colourants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair,— you have experienced a reaction to a temporary ‘black henna'' tattoo in the past.', false, '(EC) 2013/344', '29/11/2023'),
  ('III', '231', '', '1,5-Di-(beta-hydroxyethylamino)-2-nitro-4-chlorobenzene (see note 17)', 'Hair dye substance in non-oxidative hair dyes products', '0.1%', 0.1, 'specific', 'as_is', 'Do not use with nitrosating agents
- Maximum nitrosamine content: 50 microgram/kg
- Keep in nitrite-free containers', null, false, '(EC) 2013/344', '30/04/2014'),
  ('III', '232', '', '3,5-Diamino-2,6-dimethoxypyridine and its salts', 'Hair dye substance in oxidative hair dye products', null, null, 'specific', null, 'After mixing under xidative conditions the maximum concentration applied to hair must not exceed 0.25% (as hydrochloride)', 'Can cause allergic reaction', false, '(EC) 2013/344', '22/07/2013'),
  ('III', '234', '', 'Ethanol, 2-[(4-amino-2-methyl-5-nitrophenyl)amino]- and its salts', '(a) Hair dye substance in oxidative hair dye products
(b) Hair dye substance in non-oxidative hair dye products', '(b) 0.28%', 0.28, 'specific', 'as_is', 'a) Afther mixing under oxidative conditions the maximum concentration applied to hair must not exceed 0.25%
For (a) and (b)
- Do not use with nitrosating agents
- Maximum nitrosamines content: 50 microgram/kg
- Keep in nitrie-free containetrs', 'Hair colorants can cause severe allergic reactions. 
Read and follow instructions.', false, '(EC) 2013/344', '24/07/2013'),
  ('III', '235', '', '2-[3-(Methylamino)-4-nitrophenoxy]ethanol (see note 17)', 'Hair due substance in non-oxidative hair dye products', '0 15%', 15.0, 'specific', 'as_is', 'Do not use with nitrosating agents
- Maximum nitrosamine content: 50 micrograme/Kg
- Keep in nitrite-free containers', null, false, '(EC) 2013/344', '24/07/2013'),
  ('III', '236', '', '2-[(2-methoxy-4-nitrophenyl)amino]ethanol and its salts', 'Hair dye substance in non-oxidative hair dye products', '0.2%%', 0.2, 'specific', 'as_is', 'Do not use with nitrosating agents
- Maximum nitrosamine content: 50 microgram/Kg
- Keep in nitrite-free containers', null, false, '(EC) 2013/344', '24/07/2013'),
  ('III', '237', '', '2,2''-[(4-Amino-3-nitrophenyl)imino]bisethanol hydrochloride and its salts', '(a) Hair due substance in oxidative hair dye products
(b) Hair due substance in non-oxidative hair dye products', '(b) 2.5% (as hydro-chloride)', 2.5, 'specific', 'other', 'a) After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 1.25% (as hydrochloride)', 'Hair colourants can cause seere allergic reactions
Read and follow instructions', false, '(EC) 2013/344', '24/07/2013'),
  ('III', '238', '', 'Naphthalene-1,5-diol and its salts', 'a) Hair dye substance in oxidative hair dye products
b) Hair dye substance in non-oxidative hair dye products', 'b) 1.0%', 1.0, 'specific', 'as_is', 'a) After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 1.0%', 'Hair colourants can cause severe allergic reactions
Read and follow instrctions', false, '(EC) 2013/344', '24/07/2013'),
  ('III', '239', '', 'Hydroxypropyl bis(N-hydroxyethyl-p-phenylenediamine) and its tetrahydro-chloride', 'Hair dye substance in oxidative hair dye products', null, null, 'specific', null, 'After mixing under oxidative conditions the maximumconcentration applied to hair must not exceed 0.4% (as tetrahydro-chloride)', 'Hair colourants can cause severe allergic reactions
Read and follow instructions', false, '(EC) 2013/344', '25/07/2013'),
  ('III', '240', '', '4-Nitro-1,2-phenylenediamine', 'Hair dye substance in oxidative hair dye products', null, null, 'specific', null, 'After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 0,5%', 'To be printing on the label:
Hair colorants can cause severe allergic reactions.', false, '(EU) 2013/658', '09/09/2013'),
  ('III', '241', '', '5-Amino-o-cresol', '(a) Hair dye substance in oxidative hair dye products
(b) Products intented for colouring eyelashes', null, null, 'specific', null, 'For (a) and (b): After mixing under oxidative conditions the maximum concentration applied to hair or eyelashes must not exceed 1,5 %
(b) For professional use only.', '(a) To be printed on the label: The mixing ratio. “ Hair colorants can cause severe allergic reactions.Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ‘black henna'' tattoo in the past.”
(b) To be printed on the label: The mixing ratio. “For professional use only. This product can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase the risk of allergy. Eyelashes shall not be coloured if the consumer:— has a rash on the face or sensitive, irritated and damaged scalp,— has experienced any reaction after colouring hair or eyelashes, — has experienced a reaction to a temporary ‘black henna'' tattoo in the past. Rinse eyes immediately if product comes into contact with them.”', false, '(EC) 2013/1197', '12/02/2014'),
  ('III', '242', '', '2,4-Diaminophenoxyethanol, its hydrochloride and its sulphate', '(a) Hair dye substance in oxidative hair dye products
(b) Products intended for colouring eyelashes', null, null, 'specific', null, 'For (a) and (b): After mixing under oxidative conditions the maximum concentration applied to hair or eyelashes must not exceed 2,0 % (as hydrochloride)
(b) For professional use only.', '(a) To be printed on the label: The mixing ratio. “ Hair colorants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ‘black henna'' tattoo in the past.”
(b) To be printed on the label: The mixing ratio.“For professional use only. This product can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase the risk of allergy. Eyelashes shall not be coloured if the consumer: — has a rash on the face or sensitive, irritated and damaged scalp, — has experienced any reaction after colouring hair or eyelashes, — has experienced a reaction to a temporary ‘black henna'' tattoo in the past. Rinse eyes immediately if product comes into contact with them.”', false, '(EC) 2013/1197', '14/02/2014'),
  ('III', '243', '', '1,3-benzenediol, 2-methyl', '(a) Hair dye sub­stance in oxidat­ive hair dye products
(b) Hair dye sub­stance in non-oxidative hair dye products
(c) Products in­tended for col­ouring eyelashes', '(b) 1.8 %', 1.8, 'specific', 'as_is', '(a) After mixing under ox­idative conditions the maximum concentra­tion applied to hair must not exceed 1,8 %
(c) After mixing under ox­idative conditions the maximum concentra­tion applied to eye­lashes must not exceed 1,25 %
(c) Professional use', '(a) To be printed on the la­bel: The mixing ratio. “Hair colourants can cause severe allergic reac­tions. Read and follow instruc­tions. This product is not in­tended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irri­tated and damaged scalp, — you have ever experi­enced any reaction after colouring your hair, — you have experienced a reaction to a tempor­ary ‘black henna'' tattoo in the past.” 
(c) As from 3 March 2018, to be printed on the la­bel: The mixing ratio. “This product can cause severe allergic reactions. Read and follow instruc­tions. This product is not in­tended for use on persons under the age of 16. Tem­porary ‘black henna'' tattoos may increase the risk of al­lergy. Eyelashes shall not be co­loured if the consumer: — has a rash on the face or sensitive, irritated and damaged scalp, — has experienced any re­action after colouring hair or eyelashes, — has experienced a reac­tion to a temporary ‘black henna'' tattoo in the past. For professional use only. Rinse eyes immediately if product comes into contact with them”', false, '(EU) 2017/237', '27/07/2020'),
  ('III', '244', '', '4-Amino-m-cresol', '(a) Hair dye substance in oxidative hair dye products
(b) Products intended for colouring eyelashes', null, null, 'specific', null, 'For (a) and (b): After mixing under oxidative conditions the maximum concentration applied to hair or eyelashes must not exceed 1,5 %
b) For professional use only.', '(a) To be printed on the label: The mixing ratio. “ Hair colorants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ‘black henna'' tattoo in the past.”
(b) To be printed on the label: The mixing ratio. “For professional use only. This product can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase the risk of allergy. Eyelashes shall not be coloured if the consumer: — has a rash on the face or sensitive, irritated and damaged scalp,— has experienced any reaction after colouring hair or eyelashes, — has experienced a reaction to a temporary ‘black henna'' tattoo in the past. Rinse eyes immediately if product comes into contact with them.”', false, '(EC) 2013/1197', '12/02/2014'),
  ('III', '245', '', '2-[(3-Amino-4-methoxyphenyl)amino]ethanol and its sulphate', '(a) Hair dye substance in oxidative hair dye products
(b) Products intended for colouring eyelashes', null, null, 'specific', null, 'For (a) and (b): After mixing under oxidative conditions the maximum concentration applied to hair or eyelashes must not exceed 1,5 % (as sulphate) 
— Do not use with nitrosating agents 
— Maximum nitrosamine content: 50 μg /kg 
— Keep in nitrite-free containers
(b) For professsional use only.', '(a) To be printed on the label: The mixing ratio. “ Hair colorants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ‘black henna'' tattoo in the past.”
(b) To be printed on the label: The mixing ratio.
“For professional use only. This product can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase the risk of allergy. Eyelashes shall not be coloured if the consumer: — has a rash on the face or sensitive, irritated and damaged scalp, — has experienced any reaction after colouring hair or eyelashes, — has experienced a reaction to a temporary ‘black henna'' tattoo in the past. Rinse eyes immediately if product comes into contact with them.” ''', false, '(EC) 2013/1197', '14/02/2014'),
  ('III', '246', '', 'Hydroxyethyl-3,4-methylenedioxyaniline and its hydrochloride', 'Hair dye substance in oxidative hair dye products', null, null, 'specific', null, 'After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 1.5%
- Do not use with nitrosating agents
- Maximum nitrosamine content: 50 microgram/Kg
- Keep in nitrite-free containers', 'Hair colourants can use severe allergic reactions
Read and folow instructions', false, '(EC) 2013/344', '29/11/2023'),
  ('III', '247', '', '2,2''-[[4-[(2-Hydroxyethyl)amino]-3-nitrophenyl]imino]bisethanol (see note 17)', 'Hair dye substance in non-oxidative hair dye products', '2.8%', 2.8, 'specific', 'as_is', 'Do not use nitrosating agents
- Maximum nitrosamine content: 50 microgram/Kg
- Keep in nitrite-free containers', 'Can cause allergic reaction', false, '(EC) 2013/344', '26/07/2013'),
  ('III', '248', '', '4-[(2-Hydroxyethyl)amino-3-nitrophenol', '(a) Hair dye substance in oxidative hair dye products
(b) Hair dye substance in non-oxidative hair dye products', '(b) 1.85 %', 1.85, 'specific', 'as_is', '(a) After mixing under oxidative conditions themaximum concentration applied to hair must not exceed 3.0%
For (a) and (b):
- Do not use with nitrosating agents
- Maximum nitrosamine content: 50 microgram/Kg
- Keep in nitrite-free containers', 'For (a) and (b):
Hair colourants can use severe allergic reactions
Read and follow intructions', false, '(EC) 2013/344', '26/07/2013'),
  ('III', '249', '', '1-(.beta.-Ureidoethyl)amino-4-nitrobenzene', '(a) Hair dye substance in oxidative hair dye products 
(b) Hair dye substance in non-oxidative hair dye products', '(b) 0.5%', 0.5, 'specific', 'as_is', '(a) After mixing under oxidative conditions the maximum concentratio applied to hair must not exceed 0.25%
For (a) and (b):
- Do not use with notrosating agents
- Maximum nitrosamine content: 50 microgram/Kg', 'For (a) and (b):
Hair colourants can cause severe allergic reactions
Read and follow instructions', false, '(EC) 2013/344', '26/07/2013'),
  ('III', '250', '', '1-amino-2-nitro-4-(2'',3''-dihydroxypropyl)amino-5-chlorobenzene and 1,4-bis-(2'',3''-dihydroxypropyl)amino-2-nitro-5-chlorobenzene and its salts', '(a) Hair dye substance in oxidative hair dye products
(b) Hair dye substance in non-oxidative hair dye products', '(b) 1.0%', 1.0, 'specific', 'as_is', '(a) After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 1%', 'Hair colourants can cause severe allergic reactions
Read and folow instructions', false, '(EC) 2013/344', '26/07/2013'),
  ('III', '251', 'a', 'Phenol, 2-Chloro-6-(ethylamino)-4-nitro- and its salts', 'Oxidising colouring agents for hair dyeing', '3.0%', 3.0, 'specific', 'as_is', 'In combination with hydrogen peroxide the maximum use concentration upon application is 1.5%
Not to be used after 31.12.2009', null, false, '(EC) 2009/1223', '18/10/2010'),
  ('III', '251', 'b', 'Phenol, 2-Chloro-6-(ethylamino)-4-nitro- and its salts', 'Non-oxidising colouring agents for hair dyeing', '3.0%', 3.0, 'specific', 'as_is', 'In combination with hydrogen peroxide the maximum use concentration upon application is 1.5%
Not to be used after 31.12.2009', null, false, '(EC) 2009/1223', '18/10/2010'),
  ('III', '251', '', '2-(4-Amino-3-nitroanilino)ethanol', 'Hair dye substance in non-oxidative hair dye products', '1,0%', 1.0, 'specific', 'as_is', 'Do not use with nitrosating agents
- Maximum notrosamine content: 50 micrograme/Kg
- Keep in nitrite-free containers', 'Hair colorants can cause severe allergic reactions', false, '(EU) 2013/658', '09/09/2013'),
  ('III', '252', '', '2-Amino-6-chloro-4-nitrophenol', '(a) Hair dye substance in oxidative hair dye products
(b) Hair dye substance in non- oxidative hair dye products', '(b) 2.0%', 2.0, 'specific', 'as_is', '(a) After mixing under oxidative conditions the maximum concentraion applied to hair must not exceed 2.0%', '(a) To be printed on the label: The mixing ratio. ‘ Hair colourants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary “black henna” tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary “black henna” tattoo in the past.
(b) ‘ Hair colourants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary “black henna” tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary “black henna” tattoo in the past.''', false, '(EC) 2013/344', '08/07/2015'),
  ('III', '253', '', '2-[bis(2-Hydroxye­thyl)amino]-5-nitro­phenol', 'Hair dye substance in non-oxidative hair dye products', '1,5 %', 1.5, 'specific', 'as_is', '— Do not use with nitro­sating agents 
— Maximum nitrosamine content: 50 μg/kg
— Keep in nitrite-free containers', null, false, '(EC) 2009/1223', '12/08/2020'),
  ('III', '254', '', 'Disodium 5-amino-4-hydroxy-3-(phenylazo)naphathlene-2,7-disulphonate (see note 17); (CI 17200)', 'Hair dye substance in non-oxidative hair dye products', '0.5 %', 0.5, 'specific', 'as_is', null, null, false, '(EC) 2013/344', '14/08/2020'),
  ('III', '255', '', '2-[(2-Nitrophenyl)amino] ethanol', '(a) Hair dye substance in oxidative hair dye products
(b) Hair dye substance in non-oxidative hair dye products', '(b) 1,0%', 1.0, 'specific', 'as_is', '(a) After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 0,75%
For (a) and (b):
- Do not use with nitrosating agents
- Maximum nitrosamine content: 50 microgram/Kg
- Keep in nitrite-free containers', 'To be printed on the label:
Hair colorants can cause allergic reactions.', false, '(EU) 2013/658', '09/09/2013'),
  ('III', '256', '', '4-[(2-Nitrophenyl)amino]phenol', 'Hair day substance in non-oxidative hair dye products', '1.0%', 1.0, 'specific', 'as_is', null, null, false, '(EU) 2013/658', '09/09/2013'),
  ('III', '257', 'a', 'Laureth-9', 'Leave-on products', '3,0 %', 3.0, 'leave_on', 'as_is', null, null, false, '(EU) 2013/483', '16/06/2015'),
  ('III', '257', 'b', 'Laureth-9', 'Rinse-off products', '4,0 %', 4.0, 'rinse_off', 'as_is', null, null, false, '(EU) 2013/483', '16/06/2015'),
  ('III', '258', '', '2-Nitro-N1-phenyl-benzene-1,4- diamine', 'Hair dye substance in non-oxidative hair dye products', '1,0%', 1.0, 'specific', 'as_is', null, 'Hair colorants can cause severe allergic reactions.', false, '(EU) 2013/658', '09/09/2013'),
  ('III', '259', '', '1-Methoxy-3-(β-aminoethyl) amino-4-nitrobenzene, hydrochloride', 'Hair dye substance in non-oxidative hair dye products', '0,5% (calculated as hydrochloride)', 0.5, 'specific', 'other', 'Do not use with nitrosating agents
- Maximum nitrosamine content: 50 microgram/Kg
- Keep in nitrite-free containers', null, false, '(EU) 2013/658', '09/09/2013'),
  ('III', '260', '', '1-(4''-Aminophenylazo)-2-methyl- 4-(bis-2-hydroxyethyl) aminobenzene', 'Hair dye substance in oxidative hair dye products', '0,25%', 0.25, 'specific', 'as_is', null, null, false, '(EU) 2013/658', '09/09/2013'),
  ('III', '261', '', 'N-(2-Hydroxyethyl)-2-nitro-4- trifluormethyl-aniline', '(a) After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 2,5%
For (a) and (b):
- Do not use with nitrosating agents
- Maximum nitrosamine content: 50 microgram/Kg
- Keep in nitrite-free containers', null, null, 'specific', null, null, 'To be printed on the label:
Hair colorants can cause severe allergic reactions', false, '(EU) 2013/658', '09/09/2013'),
  ('III', '262', '', 'Benzenaminium, 3-[(4,5-dihydro- 3-methyl-5-oxo-1-phenyl-1H- pyrazol-4-yl)azo]-N,N,Ntrimethyl-, chloride', 'Hair dye substance in non-oxidative hair dye products', '2,0%', 2.0, 'specific', 'as_is', null, null, false, '(EU) 2013/658', '12/02/2014'),
  ('III', '263', '', 'Ethanol, 2,2′-[[4-[(4-aminophenyl) azo]phenyl]imino]bis', 'Hair dye substance in non-oxidative hair dye products', '0,3% (of the mixture in the ratio 1:1 of 2,2'' -[4-(4-aminopheny-lazo)pheny-limino]diethanol and lignosulfate)', 0.3, 'specific', 'as_is', null, null, false, '(EU) 2013/658', '12/06/2026'),
  ('III', '264', '', '9,10-Anthracenedione, 1,4-bis [(2,3-dihydroxypropyl)amino]', 'Hair dye substance in non-oxidative hair dye products', '0,3%', 0.3, 'specific', 'as_is', 'Do not use with nitrosating agents
- Maximum nitrosamine content: 50 microgram/Kg
- Keep in nitrite-free containers', null, false, '(EU) 2013/658', '09/09/2013'),
  ('III', '265', '', '1,4-Diaminoanthraquinone', 'Hair dye substance in non-oxidative hair dye products', '0.5%', 0.5, 'specific', 'as_is', 'Impurity of Disperse Red 15 in Disperse Violet 1 for hair dye formulations should be < 1 % (w/w)', null, false, '(EC) 2013/1197', '16/06/2014'),
  ('III', '266', '', 'Ethanol, 2-((4- amino-2-nitrophenyl)amino)', 'a) Hair dye substance in oxidative hair dye products
(b) Hair dye substance in non-oxidative hair dye products', '(b) 3,0%', 3.0, 'specific', 'as_is', '(a) After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 0,45 %
For (a) and (b): 
— Do not use with nitrosating agents 
— Maximum nitrosamine content: 50 μg/kg 
— Keep in nitrite-free containers', 'For (a): To be printed on the label: The mixing ratio.
For (a) and (b): “ Hair colorants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ‘black', false, '(EC) 2013/1197', '16/06/2014'),
  ('III', '267', '', '[7-Hydroxy-8-[(2- methoxyphenyl)azo]-2-naphthyl]trimethylammonium chloride', 'Hair dye substance non-oxidative hair dye products', '2,0 %', 2.0, 'specific', 'as_is', null, null, false, '(EC) 2013/1197', '17/06/2014'),
  ('III', '269', '', 'Phenol, 2-Amino- 5-Ethyl-, Hydrochloride', 'Hair dye substance in oxidative hair dye products', null, null, 'specific', null, 'After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 1,0 %', 'To be printed on the label: The mixing ratio. “ Hair colorants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: 
— you have a rash on your face or sensitive, irritated and damaged scalp, 
— you have ever experienced any reaction after colouring your hair,
— you have experienced a reaction to a temporary ‘black henna'' tattoo in the past."', false, '(EC) 2013/1197', '16/06/2014'),
  ('III', '270', '', 'Fluorescein, 2'',4'',5'',7''-tetrabromo-4,5,6,7- tetrachloro-, disodium salt (CI 45410)', '(a) Hair dye substance in oxidative hair dye products
(b) Hair dye substance in non-oxidative hair dye products', '(b) 0,4 %', 0.4, 'specific', 'as_is', '(a) After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 2,0 %', '(a) To be printed on the label: The mixing ratio. “ Hair colorants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: 
— you have a rash on your face or sensitive, irritated and damaged scalp, 
— you have ever experienced any reaction after colouring your hair,
 — you have experienced a reaction to a temporary ‘black henna'' tattoo in the past.”', false, '(EC) 2013/1197', '14/08/2020'),
  ('III', '271', '', 'Mixture of (1), (2) & (3) in dispersing agent (lignosulphate):
(1) 9,10-Anthracenedione- 1,4-bis[(2- Hydroxyethyl)amino]
(2) 9,10-Anthracenedione-1- [(2-Hydroxyethyl)amino]- 4-[(3- Hydroxypropyl)amino]
(3) 9,10-anthracenedione- 1,4-bis[(3- hydroxypropyl)amino', 'Hair dye substance in non-oxidative hair dye products', '2,0 %', 2.0, 'specific', 'as_is', null, null, false, '(EC) 2013/1197', '16/06/2014'),
  ('III', '272', '', '4-Aminophenol', '(a) Hair dye sub­stance in oxidat­ive hair dye products
(b) Products in­tended for col­ouring eyelashes', null, null, 'specific', null, '(a) (b) After mixing under oxidative condit­ions the maximum concentration ap­plied to hair or eyelashes must not exceed 0,9 %
(b) Professional use', '(a) To be printed on the la­bel: The mixing ratio. “Hair colourants can cause severe allergic reac­tions. Read and follow instruc­tions.This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irri­tated and damaged scalp, — you have ever experi­enced any reaction after colouring your hair, — you have experienced a reaction to a tempor­ary ‘black henna'' tattoo in the past.” (b) As from 3 March 2018, to be printed on the la­bel: The mixing ratio. “This product can cause severe allergic reactions. Read and follow instruc­tions. This product is not in­tended for use on persons under the age of 16. Tem­porary ‘black henna'' tattoos may increase the risk of al­lergy. 
Eyelashes shall not be co­loured if the consumer: — has a rash on the face or sensitive, irritated and damaged scalp, — has experienced any re­action after colouring hair or eyelashes, — has experienced a reac­tion to a temporary ‘black henna'' tattoo in the past. For professional use only. Rinse eyes immediately if product comes into contact with them”', false, '(EU) 2017/237', '27/07/2020'),
  ('III', '273', '', '4,5-Diamino-1-(2- hydroxyethyl)-1H- pyrazole', 'Hair dye substance in oxidative hair dye products', null, null, 'specific', null, 'After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 3,0 %', 'To be printed on the label: The mixing ratio.
Hair colorants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ‘black henna'' tattoo in the past".', false, '(EC) 2013/1197', '16/06/2014'),
  ('III', '274', '', 'Quinolinium, 4- formyl-1-methyl-, salt with 4- methylbenzenesulfonic acid (1:1)', 'Hair dye substance in oxidative hair dye products', null, null, 'specific', null, 'After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 2,5 %', 'To be printed on the label: The mixing ratio. “ Hair colorants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp,— you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ‘black henna'' tattoo in the past.”', false, '(EC) 2013/1197', '16/06/2014'),
  ('III', '275', '', 'Pyridinium, 1- methyl-4-[( methylphenylhydrazono)methyl]-, methyl sulfate', '(a) Hair dye substance in oxidative hair dye products
(b) Hair dye substance in non-oxidative hair dye products', '(b) 1,0 %', 1.0, 'specific', 'as_is', '(a) After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 1,0 %', '(a) To be printed on the label: The mixing ratio. “ Hair colorants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ‘black henna'' tattoo in the past.”', false, '(EC) 2013/1197', '16/06/2014'),
  ('III', '276', '', '2-[(4-Aminophenyl)azo]-1,3- dimethyl-1H-imidazolium chloride', '(a) Hair dye substance in oxidative hair dye products
(b) Hair dye substance in non-oxidative hair dye products', '(b) 1,0 %', 1.0, 'specific', 'as_is', null, '(a) To be printed on the label: The mixing ratio.
“ Hair colorants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. 
Do not colour your hair if:
— you have a rash on your face or sensitive, irritated and damaged scalp,
— you have ever experienced any reaction after colouring your hair, 
— you have experienced a reaction to a temporary ‘black henna'' tattoo in the past.”', false, '(EC) 2013/1197', '11/12/2020'),
  ('III', '277', '', '2,6-Pyridinediamine, 3-(3- pyridinylazo)', '(a) Hair dye substance in oxidative hair dye products
b) Hair dye substance in non-oxidative hair dye products', '(b) 0.25 %', 0.25, 'specific', 'as_is', '(a) After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 0,25 %', '(a) To be printed on the label: The mixing ratio. “ Hair colorants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16.
Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ‘black henna'' tattoo in the past.”', false, '(EC) 2013/1197', '16/06/2014'),
  ('III', '278', '', '4-((4-Amino-3- methylphenyl)(4- imino-3-methyl- 2,5-cyclohexadien-1- ylidene)methyl)-2- methylphenylamine monohydrochloride (CI 42520)', 'a) Hair dye substance in oxidative hair dye products
b) Hair dye substance in non-oxidative hair dye products', '0.5 %', 0.5, 'specific', 'as_is', '(a) After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 1,0 %', 'a) To be printed on the label: The mixing ratio. “ Hair colorants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp,— you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ‘black henna'' tattoo in the past.”', false, '(EC) 2013/1197', '12/06/2026'),
  ('III', '279', '', '2,3-Diamino-6,7- dihydro-1H,5H- pyrazolo[1,2-a] Pyrazol-1-one dimethanesulfonate', 'Hair dye substance in oxidative hair dye products', null, null, 'specific', null, 'After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 2,0 %', 'To be printed on the label: The mixing ratio. “ Hair colorants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ‘black henna'' tattoo in the past.”', false, '(EC) 2013/1197', '16/06/2014'),
  ('III', '280', '', '2-Amino-4,6-dinitrophenol and 2- amino-4,6-dinitrophenol, sodium salt', '(a) Hair dye substance in oxidative hair dye products
(b) Hair dye substance in non-oxidative hair dye products', '(b) 0.6 %', 0.6, 'specific', 'as_is', '(a) After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 0,6 %', '(a) To be printed on the label: The mixing ratio.
“ Hair colorants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ‘black henna'' tattoo in the past.”', false, '(EC) 2013/1197', '16/06/2014'),
  ('III', '281', '', '1-Methylamino-2- nitro-5-(2,3-dihydroxy-propyloxy)- benzene', '(a) Hair dye substance in oxidative hair dye products
(b) Hair dye substance in non-oxidative hair dye products', '(b) 1.0 %', 1.0, 'specific', 'as_is', 'a) After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 0,8 %
For (a) and (b):
— Do not use with nitrosating agents
— Maximum nitrosamine content: 50 μg/kg 
— Keep in nitrite-free containers', '(a) To be printed on the label: The mixing ratio. “ Hair colorants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16
Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: 
— you have a rash on your face or sensitive, irritated and damaged scalp,
— you have ever experienced any reaction after colouring your hair, 
— you have experienced a reaction to a temporary ‘black henna'' tattoo in the past.”', false, '(EC) 2013/1197', '16/06/2014'),
  ('III', '282', '', '1-Propanaminium, 3-[[9,10-dihydro- 4-(methylamino)- 9,10-dioxo-1- anthracenyl] amino]-N,N- dimethyl-N- propyl-, bromide', 'Hair dye substance in non-oxidative hair dye products', '3,0 %', 3.0, 'specific', 'as_is', '— Do not use with nitrosating agents 
— Maximum nitrosamine content: 50 μg/kg 
— Keep in nitrite-free containers', null, false, '(EC) 2013/1197', '16/06/2014'),
  ('III', '283', '', '3-amino-2-chlor- 6-methylphenol 
3-amino-4-chloro- 6-methylphenol HCl', '(a) Hair dye substance in oxidative hair dye products
(b) Hair dye substance in non-oxidative hair dye products', '(b) 0.5 %', 0.5, 'specific', 'as_is', null, '(a) To be printed on the label: The mixing ratio. “ Hair colorants can cause severe allergic reactions. Read and follow instructions.
This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ‘black henna'' tattoo in the past.”', false, '(EC) 2013/1197', '16/06/2014'),
  ('III', '284', '', 'Phenol, 2,2''- methylenebis[4- amino-], dihydrochloride', '(a) Hair dye substance in oxidative hair dye products
(b) Hair dye substance in non-oxidative hair dye products', '(b) 1.0 %', 1.0, 'specific', 'as_is', '(a) After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 1,0 %', '(a) To be printed on the label: The mixing ratio. “ Hair colorants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy.Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ‘black henna'' tattoo in the past.”', false, '(EC) 2013/1197', '24/10/2021'),
  ('III', '285', '', 'Pyridine-2,6- diyldiamine', '(a) Hair dye substance in oxidative hair dye products
(b) Products intended for colouring eyelashes', null, null, 'specific', null, 'For (a) and (b): After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 0,15 %
(b) For professional use only.', '(a) To be printed on the label: The mixing ratio. “ Hair colorants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair,— you have experienced a reaction to a temporary ‘black henna'' tattoo in the past.”
b) To be printed on the label: The mixing ratio. “For professional use only. This product can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase the risk of allergy. Eyelashes shall not be coloured if the consumer: — has a rash on the face or sensitive, irritated and damaged scalp, — has experienced any reaction after colouring hair or eyelashes, — has experienced a reaction to a temporary ‘black henna'' tattoo in the past. Rinse eyes immediately if product comes into contact with them.” ''', false, '(EC) 2013/1197', '16/06/2014'),
  ('III', '286', 'a', 'C16-alkyltrimethylammonium chloride
C18-alkyltrimethyammonium chloride', 'Rinse-off hair products', '2,5% for the individual concentrarions or the sum of the individual concentrations of cetrimonium chloride and streartrimonium chloride', 2.5, 'specific', 'as_is', 'For purposes other than inhibiting the development of microorganisms in the product. The purpose has to be apparent from the presentation of the product.', null, false, '(EU) 2014/866', '22/06/2015'),
  ('III', '286', 'b', 'C16-alkyltrimethylammonium chloride
C18-alkyltrimethyammonium chloride', 'Leave-on hair products', '1,0% for the individual concentrarions or the sum of the individual concentrations of cetrimonium chloride and streartrimonium chloride', 1.0, 'specific', 'as_is', 'For purposes other than inhibiting the development of microorganisms in the product. The purpose has to be apparent from the presentation of the product.', null, false, '(EU) 2014/866', '22/06/2015'),
  ('III', '286', 'c', 'C16-alkyltrimethylammonium chloride
C18-alkyltrimethyammonium chloride', 'Leave-on face products', '0,5% for the individual concentrarions or the sum of the individual concentrations of cetrimonium chloride and streartrimonium chloride', 0.5, 'specific', 'as_is', 'For purposes other than inhibiting the development of microorganisms in the product. The purpose has to be apparent from the presentation of the product.', null, false, '(EU) 2014/866', '22/06/2015'),
  ('III', '287', 'a', 'C22-alkyltrimethylammonium chloride', 'Rinse-off hair products', '5,0% for the individual concentration of behentrimonium chloride or the sum of the individual concentrations of cetrimonium chloride, steartrimonium chloride and behentrimonium chloride, while at the same time respecting the relevant maximum concentration for the sum of cetrimonium chloride and streartrimonium chloride set out in entry 286.', 5.0, 'specific', 'as_is', 'For purposes other than inhibiting the development of microorganisms in the product. The purpose has to be apparent from the presentation of the product.', null, false, '(EU) 2014/866', '22/06/2015'),
  ('III', '287', 'b', 'C22-alkyltrimethylammonium chloride', 'Leave-on hair products', '3,0% for the individual concentration of behentrimonium chloride or the sum of the individual concentrations of cetrimonium chloride, steartrimonium chloride and behentrimonium chloride, while at the same time respecting the relevant maximum concentration for the sum of cetrimonium chloride and streartrimonium chloride set out in entry 286.', 3.0, 'specific', 'as_is', 'For purposes other than inhibiting the development of microorganisms in the product. The purpose has to be apparent from the presentation of the product.', null, false, '(EU) 2014/866', '22/06/2015'),
  ('III', '287', 'c', 'C22-alkyltrimethylammonium chloride', 'Leave-on face products', '3,0% for the individual concentration of behentrimonium chloride or the sum of the individual concentrations of cetrimonium chloride, steartrimonium chloride and behentrimonium chloride, while at the same time respecting the relevant maximum concentration for the sum of cetrimonium chloride and streartrimonium chloride set out in entry 286.', 3.0, 'specific', 'as_is', 'For purposes other than inhibiting the development of microorganisms in the product. The purpose has to be apparent from the presentation of the product.', null, false, '(EU) 2014/866', '22/06/2015'),
  ('III', '288', '', '3-[(4-amino-3- methyl-9,10-dioxo-9,10-dihydroanthracen-1- yl)amino]-N,N,N -trimethylpropan-1-aminium, methylsulfate salt', '(a) Hair dye substance in oxidative hair dye products
(b) Hair dye substance in non-oxidative hair dye products', '(b) 2,0%', 2.0, 'specific', 'as_is', '(a) After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 2,0 %
For (a) and (b):
- Maximum nitrosamine content: 50 microgram/Kilogram
- Keep in nitritew-free containers', '(a) To be printed on the label: The mixing ratio
Hair colorants can cause severe allergic reactions.
Read and folow instructions.
This product is not intended for use on persons under the age of 16.
Temporary "black henna" tatoos may increase your risk of allergy.
Do not colour your hair if:
- you have a rash on your face or sensitive, irritated and damaged scalp,
- you have ever experienced any reaction after colouring your hair,
- you have experienced a reaction to a temporary "black henna" tattoo in the past.', false, '(EU) 2015/1190', '05/08/2015'),
  ('III', '289', '', 'Phosphoric acid compound with 4-[(2,6-dichlorophenyl) (4-imino- 3,5-dimethyl-2,5- cyclohexadien-1- ylidene) methyl]- 2,6-dimethylaniline (1:1)', '(a) Hair dye substance in oxidative hair dye products
(b) Hair dye substance in non-oxidative hair dye products', '(b) 0,2 %', 0.2, 'specific', 'as_is', '(a) After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 0,2 %', '(a) To be printed on the label: The mixing ratio
Hair colorants can cause severe allergic reactions.
Read and follow instructions.
This product is not intended for use on persons under the age of 16.
Temporary "black henna" tattoos may increase your risk of allergy.
Do not colour your hair if:
- you have a rash on your face or sensitive, irritated and damaged scalp,
- you have ever experienced any reaction after colouring your hair,
- you have experienced a reaction to a temporary "black henna" tattoo in the past.', false, '(EU) 2015/1190', '05/08/2015'),
  ('III', '290', '', 'Disodium 2,2′- (9,10-dioxoanthracene-1,4-diyldiimino)bis(5- methylsulphonate)', 'Hair dye substance in non-oxidative hair dye products', '0,3 %', 0.3, 'specific', 'as_is', null, null, false, '(EU) 2015/1190', '05/08/2015'),
  ('III', '291', '', 'Sodium, 4- [(9,10-dihydro-4- hydroxy-9,10-dioxo-1-anthryl) amino]toluene-3- sulphonate', 'Hair dye substance in non-oxidative hair dye products', '0,5 %', 0.5, 'specific', 'as_is', null, null, false, '(EU) 2015/1190', '12/08/2020'),
  ('III', '292', '', '1,4-Benzenediamine, 2-(methoxymethyl)
1,4-Benzenediamine, 2-(methoxymethyl)-, sulfate', '(a) Hair dye substance in oxidative hair dye products
(b) Products intended for colouring eyelashes', null, null, 'specific', null, '(a) (b) After mixing under oxidative conditions the maximum concentration applied to hair or eyelashes must not exceed 1,8 % (calculated as free base)
(b) Professional use', '(a) To be printed on the label: The mixing ratio.
‘! Hair colorants can cause severe allergic reactions.
Read and follow instructions.
This product is not intended for use on persons under the age of 16. Temporary “black henna” tattoos may increase your risk of allergy.
Do not colour your hair if:
— you have a rash on your face or sensitive, irritated and damaged scalp,
— you have ever experienced any reaction after colouring your hair,
— you have experienced a reaction to a temporary “black henna” tattoo in the past.''
(b) To be printed on the label: The mixing ratio.
 ‘! This product can cause severe allergic reactions. Read and follow instructions.
 This product is not intended for use on persons under the age of 16. Temporary “black henna” tattoos may increase the risk of allergy.
 Eyelashes shall not be coloured if the consumer:
— has a rash on the face or sensitive, irritated and damaged scalp,
— has experienced any reaction after colouring hair or eyelashes,
— has experienced a reaction to a temporary “black henna” tattoo in the past.
For professional use only.
Rinse eyes immediately if product comes into contact with them.''', false, '(EU) 2020/1683', '23/11/2020'),
  ('III', '293', '', '1-N-Methylmorpholiniumpropylamino-4-hydroxyanthraquinone, methyl sulfate', 'Hair dye substance in non-oxidative hair dye products', '0,5 %', 0.5, 'specific', 'as_is', '—Do not use with nitrosating agents
—Maximum nitrosamine content: 50 μg/kg
 — Keep in nitrite-free containers', 'To be printed on the label: “Hair colorants can cause severe allergic reactions. 
Read and follow instructions. 
This product is not intended for use on persons under the age of 16. 
Temporary “black henna” tattoos may increase your risk of allergy. 
Do not colour your hair if: 
— you have a rash on your face or sensitive, irritated and damaged scalp, 
— you have ever experienced any reaction after colouring your hair, 
—you have experienced a reaction to a temporary “black henna” tattoo in the past.”', false, '(EU) 2015/1190', '05/08/2015'),
  ('III', '294', '', 'Ethanol, 2,2′-[[3- methyl-4-[(E)-(4- nitrophenyl)azo] phenyl]imino]bis', '(a)Hair dye substance in oxidative hair dye products 
(b)Hair dye substance in non-oxidative hair dye products', '(b) 0,2 %', 0.2, 'specific', 'as_is', '(a) After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 2,0 % 
For (a) and (b): 
—Do not use with nitrosating agents 
—Maximum nitrosamine content: 50 μg/kg 
— Keep in nitrite-free containetrs', '(a)To be printed on the label: The mixing ratio. “Hair colorants can cause severe allergic reactions. 
Read and follow instructions. 
This product is not intended for use on persons under the age of 16.
Temporary “black henna” tattoos may increase your risk of allergy. 
Do not colour your hair if:
— you have a rash on your face or sensitive, irritated and damaged scalp, 
— you have ever experienced any reaction after colouring your hair, 
—you have experienced a reaction to a temporary “black henna” tattoo in the past.”''', false, '(EU) 2015/1190', '05/08/2015'),
  ('III', '295', '', '4-Amino-5-hydroxy-3-(4-nitrophenylazo)-6- (phenylazo)-2,7- naphthalenedisulfonic acid, disodium salt', 'Hair dye substance in non-oxidative hair dye products', '0,5 %', 0.5, 'specific', 'as_is', null, null, false, '(EU) 2015/1190', '05/08/2015'),
  ('III', '296', '', 'Disodium 3-hydroxy-4-[(E)-(4- methyl-2-sulfonatophenyl)diazenyl]-2-naphthoate', 'Hair dye substance in non-oxidative hair dye products', '0,4 %', 0.4, 'specific', 'as_is', null, null, false, '(EU) 2015/1190', '05/08/2015'),
  ('III', '297', 'a', '2-(2-ethoxyethoxy)ethanol Diethylene Glycol Monoethyl Ether (DEGEE), Ethoxydiglycol', 'Oxidative hair day products', '7%', 7.0, 'specific', 'as_is', '(a) to (e):
The level of ethylene glycol impurity in Ethoxydiglycol must be ≤ 0,1 %. 
Not to be used in eye products and oral products', null, false, '(EU) 2016/314', '24/10/2018'),
  ('III', '297', 'b', '2-(2-ethoxyethoxy)ethanol Diethylene Glycol Monoethyl Ether (DEGEE), Ethoxydiglycol', 'Non-oxidative hair dye products', '5%', 5.0, 'specific', 'as_is', '(a) to (e):
The level of ethylene glycol impurity in Ethoxydiglycol must be ≤ 0,1 %. 
Not to be used in eye products and oral products', null, false, '(EU) 2016/314', '24/10/2018'),
  ('III', '297', 'c', '2-(2-ethoxyethoxy)ethanol Diethylene Glycol Monoethyl Ether (DEGEE), Ethoxydiglycol', 'Rinse-off products other than hair dye products', '10%', 10.0, 'specific', 'as_is', '(a) to (e):
The level of ethylene glycol impurity in Ethoxydiglycol must be ≤ 0,1 %. 
Not to be used in eye products and oral products', null, false, '(EU) 2016/314', '24/10/2018'),
  ('III', '297', 'd', '2-(2-ethoxyethoxy)ethanol Diethylene Glycol Monoethyl Ether (DEGEE), Ethoxydiglycol', 'Other non-spray cosmetic products', '2,6%', 2.6, 'other', 'as_is', '(a) to (e):
The level of ethylene glycol impurity in Ethoxydiglycol must be ≤ 0,1 %. 
Not to be used in eye products and oral products', null, false, '(EU) 2016/314', '24/10/2018'),
  ('III', '297', 'e', '2-(2-ethoxyethoxy)ethanol Diethylene Glycol Monoethyl Ether (DEGEE), Ethoxydiglycol', 'The following spray products: fine fragrances, hair sprays, antiperspirant and deodorant', '2,6%', 2.6, 'specific', 'as_is', '(a) to (e):
The level of ethylene glycol impurity in Ethoxydiglycol must be ≤ 0,1 %. 
Not to be used in eye products and oral products', null, false, '(EU) 2016/314', '24/10/2018'),
  ('III', '298', '', 'Di[2-[4-[(E)-2-[4- [bis(2-hydroxyethyl)aminophenyl]vinyl]pyridin-1- ium] butanoyl]aminoethyl]di-sulfanyl dichloride', 'Hair dye substance in non-oxidative hair dye products', 'As from 3 September 2017: 0,5 %', 0.5, 'specific', 'other', 'As from 3 September 2017:
— Do not use with nitrosating agents 
— Maximum nitrosamine content: 50 μg/kg 
— Keep in nitrite-free containers', null, false, '(EU) 2017/237', '27/07/2020'),
  ('III', '299', '', 'Di[2-[4-[(E)-2- [2,4,5-trimethoxyphenyl]vinyl]pyridinin-1-ium]butanoyl]aminoethyl]disulfanyl dichloride', 'Hair dye substance in non-oxidative hair dye products', 'As from 3 September 2017: 0,5 %', 0.5, 'specific', 'other', null, 'As from 3 March 2018: “Hair colourants can cause severe allergic reac­tions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tat­toos may increase your risk of allergy. 
Do not colour your hair if:
— you have a rash on your face or sensitive, irritated and damaged scalp, 
— you have ever experi­enced any reaction after colouring your hair, 
— you have experienced a re­action to a temporary ‘black henna'' tattoo in the past.', false, '(EU) 2017/237', '27/07/2020'),
  ('III', '300', '', '1H-Pyrazole-4,5- diamine, 1-hexyl-, sulfate (2:1)', 'Hair dye substance in oxidative hair dye products', null, null, 'specific', null, 'As from 3 September 2017, after mixing under oxidative conditions the maximum concentration applied to hair must not exceed 1,0 %', 'As from 3 March 2018, to be printed on the label: The mixing ratio. ‘Hair colourants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. 
Temporary “black henna” tattoos may increase your risk of allergy. 
Do not colour your hair if:
— you have a rash on your face or sensitive, irritated and damaged scalp, 
— you have ever experienced any reaction after colouring your hair, 
— you have experienced a reaction to a temporary “black henna” tattoo in the past.''', false, '(EU) 2017/237', '27/07/2020'),
  ('III', '301', '', '4-Hydroxy-2,5,6- triaminopyrimidine sulfate', 'Hair dye substance in oxidative hair dye products', null, null, 'specific', null, 'As from 3 September 2017, after mixing under oxidative conditions the maximum concentration applied to hair must not exceed 0,5 %', 'As from 3 March 2018, to be printed on the label: The mixing ratio. ‘ Hair colourants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary “black henna” tattoos may increase your risk of allergy.
Do not colour your hair if: 
— you have a rash on your face or sensitive, irritated and damaged scalp,
— you have ever experienced any reaction after colouring your hair, 
— you have experienced a reaction to a temporary “black henna” tattoo in the past.''', false, '(EU) 2017/237', '27/07/2020'),
  ('III', '302', '', '2-[(3-Aminopyrazolo[1,5-a]pyridin-2- yl)oxy]ethanol hydrochloride', 'Hair dye substance in oxidative hair dye products', null, null, 'specific', null, 'As from 3 September 2017, after mixing under oxidative conditions the maximum concentration applied to hair must not exceed 2,0 %', 'As from 3 March 2018, to be printed on the label: The mixing ratio. ‘Hair colourants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary “black henna” tattoos may increase your risk of allergy.
Do not colour your hair if: 
— you have a rash on your face or sensitive, irritated and damaged scalp, 
— you have ever experienced any reaction after colouring your hair, 
— you have experienced a reaction to a temporary “black henna” tattoo in the past.''', false, '(EU) 2017/237', '27/07/2020'),
  ('III', '303', '', 'Phenol, 3-amino-2,6- dimethyl', 'Hair dye substance in oxidative hair dye products', null, null, 'specific', null, 'As from 3 September 2017, after mixing under oxidative conditions the maximum concentration applied to hair must not exceed 2,0 %', 'As from 3 March 2018, to be printed on the label: The mixing ratio. ‘ Hair colourants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary “black henna” tattoos may increase your risk of allergy.
Do not colour your hair if: 
— you have a rash on your face or sensitive, irritated and damaged scalp, 
— you have ever experienced any reaction after colouring your hair, 
— you have experienced a reaction to a temporary “black henna” tattoo in the past.''', false, '(EU) 2017/237', '27/07/2020'),
  ('III', '304', '', '2-Naphthalenaminium, 8-[(4- amino-3-nitrophenyl)azo]-7-hydroxy- N,N,N-trimethyl-, chloride', 'Hair dye substance in non-oxidative hair dye products', 'As from 3 September 2017: 2,0 %', 2.0, 'specific', 'other', null, null, false, '(EU) 2017/237', '27/07/2020'),
  ('III', '305', '', '3-Amino-7- (dimethylamino)-2- methoxyphenoxazin- 5-ium chloride', 'Hair dye substance in non-oxidative hair dye products', 'As from 3 September 2017: 0,5 %', 0.5, 'specific', 'other', 'As from 3 September 2017: — Do not use with nitrosating agents — Maximum nitrosamine content: 50 μg/kg — Keep in nitrite-free containers', 'As from 3 March 2018: ‘ Hair colourants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary “black henna” tattoos may increase your risk of allergy.
Do not colour your hair if: 
— you have a rash on your face or sensitive, irritated and damaged scalp, 
— you have ever experienced any reaction after colouring your hair, 
— you have experienced a reaction to a temporary “black henna” tattoo in the past''.', false, '(EU) 2017/237', '27/07/2020'),
  ('III', '306', '', 'Peanut oil, extracts and derivatives', null, null, null, 'all', null, 'Maximum concentration of peanut proteins: 0,5 ppm (22 )', null, false, '(EU) 2017/2228', '12/06/2026'),
  ('III', '307', '', 'Hydrolyzed wheat protein', null, null, null, 'all', null, 'Maximum molecular weight average of the peptides in hydrolysates: 3,5 kDa (23 )', null, false, '(EU) 2017/2228', '27/07/2020'),
  ('III', '308', 'a', 'Tagetes minuta flower extract; Tagetes minuta flower oil', 'Leave-on products', '0,01 %', 0.01, 'leave_on', 'as_is', 'For (a) and (b): Alpha terthienyl (terthiophen) content in the extract/oil ≤ 0,35 %.
For (a): Not to be used in sunscreen products and products marketed for exposure to natural/artificial UV light.
For (a) and (b): In case of combined use with Tagetes patula (entry 309), the total combined content of Tagetes in ready for use preparation shall not exceed the maximum concentration limits set out in column (g).', null, false, '(EU) 2018/978', '27/07/2020'),
  ('III', '308', 'b', 'Tagetes minuta flower extract; Tagetes minuta flower oil', 'Rinse-off products', '0,1 %', 0.1, 'rinse_off', 'as_is', 'For (a) and (b): Alpha terthienyl (terthiophen) content in the extract/oil ≤ 0,35 %.
For (a): Not to be used in sunscreen products and products marketed for exposure to natural/artificial UV light.
For (a) and (b): In case of combined use with Tagetes patula (entry 309), the total combined content of Tagetes in ready for use preparation shall not exceed the maximum concentration limits set out in column (g).', null, false, '(EU) 2018/978', '27/07/2020'),
  ('III', '309', 'a', 'Tagetes patula flower extract; Tagetes patula flower oil', 'Leave-on products', '0,01 %', 0.01, 'leave_on', 'as_is', 'For (a) and (b): Alpha terthienyl (terthiophen) content in the extract/oil ≤ 0,35 %.
For (a): Not to be used in sunscreen products and products marketed for exposure to natural/artificial UV light.
For (a) and (b): In case of combined use with Tagetes minuta (entry 308), the total combined content of Tagetes in ready for use preparation shall not exceed the maximum concentration limits set out in column (g).', null, false, '(EU) 2018/978', '27/07/2020'),
  ('III', '309', 'b', 'Tagetes patula flower extract; Tagetes patula flower oil', 'Rinse-off products', '0,1 %', 0.1, 'rinse_off', 'as_is', 'For (a) and (b): Alpha terthienyl (terthiophen) content in the extract/oil ≤ 0,35 %.
For (a): Not to be used in sunscreen products and products marketed for exposure to natural/artificial UV light.
For (a) and (b): In case of combined use with Tagetes minuta (entry 308), the total combined content of Tagetes in ready for use preparation shall not exceed the maximum concentration limits set out in column (g).', null, false, '(EU) 2018/978', '27/07/2020'),
  ('III', '310', '', '1-(4-Chlorophenoxy)-1-(imidazol-1-yl)-3,3-dimethylbutan-2-one', 'Rinse-off anti-dandruff shampoo', '2,0 %', 2.0, 'specific', 'as_is', 'For purposes other than inhibiting the development of micro-organisms in the product. This purpose has to be apparent from the presentation of the product.', null, false, '(EU) 2019/698', '28/07/2020'),
  ('III', '312', '', '2-Furaldehyde', null, '0,001 %', 0.001, 'all', 'as_is', null, null, false, '(EU) 2019/831', '26/11/2020'),
  ('III', '313', '', '2-Hydroxyethyl Methacrylate', 'Nail products', null, null, 'specific', null, 'Professional use only', 'For professional use only.
Can cause an allergic reaction.', false, '(EU) 2020/1682', '24/11/2020'),
  ('III', '314', '', '11,14-Dioxa-2,9-diazaheptadec-16-enoic Acid, 4,4,6,16-tetramethyl-10,15-dioxo, 2-[(2-methyl-1-oxo-2-propenyl)oxy]ethyl ester', 'Nail products', null, null, 'specific', null, 'Professional use only', 'For professional use only.
Can cause an allergic reaction.', false, '(EU) 2020/1682', '24/11/2020'),
  ('III', '315', '', '4-(3-aminopyrazolo[1,5-A]pyridin-2-yl)-1,1-dimethylpiperazin-1-ium chloride hydrochloride', 'Hair dye substance in oxidative hair dye products.', null, null, 'specific', null, 'As from 3 June 2021, after mixing under oxidative conditions the maximum concentration applied to hair must not exceed 2 % (calculated as free base).', 'As from 3 December 2021, to be printed on the label: The mixing ratio.
‘! Hair colorants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary “black henna” tattoos may increase your risk of allergy.
Do not colour your hair if:
— you have a rash on your face or sensitive, irritated and damaged scalp,
— you have ever experienced any reaction after colouring your hair,
— you have experienced a reaction to a temporary “black henna” tattoo in the past.''', false, '(EU) 2020/1683', '24/11/2020'),
  ('III', '316', '', '1-(3-((4-Aminophenyl)amino)propyl)-3-methyl-1H-imidazol-3-ium chloride hydrochloride', 'Hair dye substance in oxidative hair dye products.', null, null, 'specific', null, 'As from 3 June 2021, after mixing under oxidative conditions the maximum concentration applied to hair must not exceed 2 % (calculated as free base).', 'As from 3 December 2021, to be printed on the label:
The mixing ratio.
‘! Hair colorants can cause severe allergic reactions.
Read and follow instructions.
This product is not intended for use on persons under the age of 16. Temporary “black henna” tattoos may increase your risk of allergy.
Do not colour your hair if:
— you have a rash on your face or sensitive, irritated and damaged scalp,
— you have ever experienced any reaction after colouring your hair,
— you have experienced a reaction to a temporary “black henna” tattoo in the past.''', false, '(EU) 2020/1683', '24/11/2020'),
  ('III', '317', '', 'Di-[2-[(E)-2-[4-[bis(2-hydroxyethyl)aminophenyl]vinyl]pyridin-1-ium]-ethyl]disulphide dimethanesulfonate', 'Hair dye substance in non-oxidative hair dye products', 'As from 3 June 2021: 0,5 %', 0.5, 'specific', 'other', 'Methanesulfonates impurities, in particular ethyl methanesulfonate shall not be present.', null, false, '(EU) 2020/1683', '24/11/2020'),
  ('III', '318', '', 'Sodium 4-[(2-hydroxy-1-naphthyl)azo]benzene sulfonate', 'Hair dye substance in non-oxidative hair dye products.', 'As from 3 June 2021: 0,5 %.', 0.5, 'specific', 'other', null, null, false, '(EU) 2020/1683', '24/11/2020'),
  ('III', '319', '', 'Phenol, 4,4''-(4,5,6,7-tetrabromo-1,1-dioxido-3H-2,1-benzoxathiol-3-ylidene)bis[2,6-dibromo', '(a) Hair dye substance in oxidative hair dye products
(b) Hair dye substance in non-oxidative hair dye products', '(b) As from 3 June 2021: 0,2 %', 0.2, 'specific', 'other', '(a) As from 3 June 2021, after mixing under oxidative conditions the maximum concentration applied to hair must not exceed 0,2 % (calculated as free base).', '(a) As from 3 December 2021, to be printed on the label:
The mixing ratio.
‘Image 5 Hair colorants can cause severe allergic reactions.
Read and follow instructions.
This product is not intended for use on persons under the age of 16. Temporary “black henna” tattoos may increase your risk of allergy.
Do not colour your hair if:
— you have a rash on your face or sensitive, irritated and damaged scalp,
— you have ever experienced any reaction after colouring your hair,
— you have experienced a reaction to a temporary “black henna” tattoo in the past.''', false, '(EU) 2020/1683', '24/11/2020'),
  ('III', '320', '', 'Indigofera tinctoria, dried and pulverised leaves of Indigofera tinctoria L', 'Hair dye substance in non-oxidative hair dye products.', 'As from 3 June 2021: 25 %.', 25.0, 'specific', 'other', null, null, false, '(EU) 2020/1683', '24/11/2020'),
  ('III', '321', '', 'Titanium dioxide in powder form containing 1 % or more of particles with aerodynamic diameter ≤ 10 μm', '(a) face products in loose powder form
(b) hair aerosol spray pro­ducts
(c) other products', '(a) 25 %;
(b) 1,4 % for general consu­mers, and 1.1 % for pro­fessional use.', null, 'other', null, 'a) (b) Only in the pigmentary form
(c) Not to be used in applications that may lead to exposure of the end-user''s lungs by inhalation', null, false, '(EU) 2021/850', '23/03/2022'),
  ('III', '322', 'a', '1,3-Dihydroxy-2-propanone', 'Hair dye substance in non-oxidative hair dye products (*)', '6,25 %', 6.25, 'specific', 'as_is', null, null, false, '(EU) 2021/1099', '18/10/2021'),
  ('III', '322', 'b', '1,3-Dihydroxy-2-propanone', 'Self-tanning products (*)
(*) From 26 January 2022 hair dye and self-tanning products containing that substance and not complying with the restrictions shall not be placed on the Union market. From 22 April 2022 hair dye and self-tanning products containing that substance and not complying with the restrictions shall not be made available on the Union market', '10 %', 10.0, 'specific', 'as_is', null, null, false, '(EU) 2021/1099', '18/10/2021'),
  ('III', '323', 'a', 'Methyl-N-methylanthranilate', 'Leave-on products', '0,1 %', 0.1, 'leave_on', 'as_is', 'For (a): Not to be used in sunscreen products and products marketed for exposure to natural or artificial UV light.
For (a) and (b):
— Do not use with nitrosating agents
— Maximum nitrosamine content: 50 μg/kg
— Keep in nitrite-free containers', null, false, '(EU) 2022/135', '27/07/2022'),
  ('III', '323', 'b', 'Methyl-N-methylanthranilate', 'Rinse-off products', '0,2 %', 0.2, 'rinse_off', 'as_is', 'For (a): Not to be used in sunscreen products and products marketed for exposure to natural or artificial UV light.
For (a) and (b):
— Do not use with nitrosating agents
— Maximum nitrosamine content: 50 μg/kg
— Keep in nitrite-free containers', null, false, '(EU) 2022/135', '27/07/2022'),
  ('III', '324', 'a', 'Methyl 2-hydroxybenzoate', 'Leave-on skin products (except face makeup, spray/aerosol body lotion, spray/aerosol deodorant and hydroalcoholic-based fragrances) and leave on hair products (except spray/aerosol products)', '0,06 %', 0.06, 'specific', 'as_is', 'Not to be used in preparations for children under 6 years of age, with the exception of (k) “Toothpaste”. The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '11/09/2023'),
  ('III', '324', 'b', 'Methyl 2-hydroxybenzoate', 'Face makeup (except lip products, eye makeup and makeup remover)', '0,05 %', 0.05, 'specific', 'as_is', 'Not to be used in preparations for children under 6 years of age, with the exception of (k) “Toothpaste”. The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '11/09/2023'),
  ('III', '324', 'c', 'Methyl 2-hydroxybenzoate', 'Eye makeup and makeup remover', '0,002 %', 0.002, 'specific', 'as_is', 'Not to be used in preparations for children under 6 years of age, with the exception of (k) “Toothpaste”. The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '11/09/2023'),
  ('III', '324', 'd', 'Methyl 2-hydroxybenzoate', 'Leave-on hair products (spray/aerosol)', '0,009 %', 0.009, 'specific', 'as_is', 'Not to be used in preparations for children under 6 years of age, with the exception of (k) “Toothpaste”. The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '11/09/2023'),
  ('III', '324', 'e', 'Methyl 2-hydroxybenzoate', 'Deodorant spray/aerosol', '0,003 %', 0.003, 'specific', 'as_is', 'Not to be used in preparations for children under 6 years of age, with the exception of (k) “Toothpaste”. The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '11/09/2023'),
  ('III', '324', 'f', 'Methyl 2-hydroxybenzoate', 'Body lotion spray/aerosol', '0,04 %', 0.04, 'specific', 'as_is', 'Not to be used in preparations for children under 6 years of age, with the exception of (k) “Toothpaste”. The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '11/09/2023'),
  ('III', '324', 'g', 'Methyl 2-hydroxybenzoate', 'Rinse-off skin products (except hand wash) and rinse-off hair products', '0,06 %', 0.06, 'rinse_off', 'as_is', 'Not to be used in preparations for children under 6 years of age, with the exception of (k) “Toothpaste”. The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '11/09/2023'),
  ('III', '324', 'h', 'Methyl 2-hydroxybenzoate', 'Hand wash 
(i) Hydroalcoholic-based fragrances 
(j) Lip products 
(k) Toothpaste 
(l) Mouthwash intended for children aged 6–10 years
(m) Mouthwash intended for children above 10 years of age and adults
(n) Mouth spray', '0,6 % 
(i) 0,6 %
(j) 0,03 %
(k) 2,52 %
(l) 0,1 %
(m) 0,6 %
(n) 0,65 %', null, 'specific', null, 'Not to be used in preparations for children under 6 years of age, with the exception of (k) “Toothpaste”. The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '11/09/2023'),
  ('III', '325', 'a', '2,6-Di-Tert-Butyl-4-Methylphenol', 'Mouthwash', '0,001 %', 0.001, 'specific', 'as_is', 'From 1 July 2023 cosmetic products containing that substance and not complying with the restrictions shall not be placed on the Union market. From 1 January 2024 cosmetic products containing that substance and not complying with the restrictions shall not be made available on the Union market.', null, false, '(EU) 2022/2195', '11/11/2022'),
  ('III', '325', 'b', '2,6-Di-Tert-Butyl-4-Methylphenol', 'Toothpaste', '0,1 %', 0.1, 'specific', 'as_is', 'From 1 July 2023 cosmetic products containing that substance and not complying with the restrictions shall not be placed on the Union market. From 1 January 2024 cosmetic products containing that substance and not complying with the restrictions shall not be made available on the Union market.', null, false, '(EU) 2022/2195', '11/11/2022'),
  ('III', '325', 'c', '2,6-Di-Tert-Butyl-4-Methylphenol', 'Other leave-on and rinse-off products', '0,8 %', 0.8, 'other', 'as_is', 'From 1 July 2023 cosmetic products containing that substance and not complying with the restrictions shall not be placed on the Union market. From 1 January 2024 cosmetic products containing that substance and not complying with the restrictions shall not be made available on the Union market.', null, false, '(EU) 2022/2195', '11/11/2022'),
  ('III', '326', '', '1H-Indene-1,3(2H)-dione, 2-(2-quinolinyl)-, sulfonated, sodium salts (CI 47005)', 'Non-oxidative hair dye products', '0,5 %', 0.5, 'specific', 'as_is', 'From 1 July 2023 non-oxidative hair dye products containing that substance and not complying with the restrictions shall not be placed on the Union market. From 1 January 2024 non-oxidative hair dye products containing that substance and not complying with the restrictions shall not be made available on the Union market.
For use as a colorant, see Annex IV, entry No 82.', null, false, '(EU) 2022/2195', '11/11/2022'),
  ('III', '327', '', '[3R-(3α,3aβ,7β,8aα)]- 1-(2,3,4,7,8,8a- hexahydro-3,6,8,8-tetramethyl- 1H-3a,7-methanoazulen-5-yl)ethan- 1-one', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '328', '', 'Pentyl-2-hydroxy- benzoate', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '329', '', '1-Methoxy-4-(1E)- 1-propen-1-yl- benzene (trans- Anethole)', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '330', '', 'Benzaldehyde', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '14/09/2023'),
  ('III', '331', '', 'Bornan-2-one; 1,7,7-Trimethylbi- cyclo[2.2.1]- 2-heptanone', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '14/09/2023'),
  ('III', '332', '', '(1R,4E,9S)-4,11,11-- Trimethyl- 8-methylenebicyclo [7.2.0]undec- 4-ene', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '333', '', '2-methyl-5-(prop- 1-en-2-yl)cyclohex- 2-en-1-one;(5R)- 2-Methyl-5-prop- 1-en-2-ylcyclohex- 2-en-1-one;(5S)- 2-Methyl-5-prop- 1-en-2-ylcyclohex- 2-en-1-one', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '14/09/2023'),
  ('III', '334', '', '2-Methyl-1-phenyl- 2-propyl acetate; Dimethylbenzyl Carbinyl Acetate', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '335', '', 'Oxacyclohepta- decan-2-one', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '336', '', '1,3,4,6,7,8-Hexahydro-4,6,6,7,8,8-hexamethylcyclopenta-γ-2-benzopyran', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds:
— 0,001 % in leave-on products
— 0,01 % in rinse-off products', null, true, '(EU) 2023/1545', '14/09/2023'),
  ('III', '337', '', '3,7-Dimethyl octa-1,6-diene-3-yl acetate', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '338', '', 'Menthol; dl-menthol; l-menthol; d-menthol', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '14/09/2023'),
  ('III', '339', '', '3-Methyl- 5-(2,2,3-Trimethyl- 3-Cyclopentenyl) pent-4-en-2-ol', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '340', '', 'o-Hydroxy- benzaldehyde', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '341', '', '5-(2,3-Dimethyl- tricyclo[2.2.1.02,6]- hept-3-yl)- 2-methylpent-2-en- 1-ol (alpha-Santalol); (1S-(1a,2a(Z),4a))- 2-Methyl- 5-(2-methyl- 3-methylenebicyclo [2.2.1]hept-2-yl)- 2-penten-1-ol (beta-Santalol)', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '342', '', '[1R-(1alpha)]-alpha- Ethenyldecahydro- 2-hydroxy-a,2,5,5,8a- pentamethyl- 1-naphthalenepropanol', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '343', '', '2-(4-methylcyclohex- 3-en-1-yl)propan- 2-ol; p-Menth-1-en- 8-ol (alpha- Terpineol); 1-methyl- 4-(1-methylvinyl) cyclohexan-1-ol (beta-Terpineol); 1-methyl- 4-(1-methylethylidene)cyclohexan-1-ol (gamma-Terpineol)', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '344', '', '1-(1,2,3,4,5,6,7,8-octahydro-2,3,8,8-tetramethyl- 2-naphthyl)ethan- 1-one; 1-(1,2,3,4,5,6,7,8-octahydro-2,3,5,5-tetramethyl- 2-naphthyl)ethan- 1-one; 1-(1,2,3,5,6,7,8,8a- octahydro-2,3,8,8-tetramethyl- 2-naphthyl)ethan- 1-one; 1-(1,2,3,4,6,7,8,8a- octahydro-2,3,8,8-tetramethyl- 2-naphthyl)ethan- 1-o', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '345', '', '3-(2,2-Dimethyl- 3-hydroxypropyl) toluene', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '346', '', '4-Hydroxy- 3-methoxybenz- aldehyde', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '347', '', 'Cananga odorata flower oil and extract; Ylang Ylang flower oil and extract', null, null, null, 'all', null, 'The presence of the substance or substances shall be indicated as ‘Cananga Odorata Oil/Extract'' in the list of ingredients referred to in Article 19(1), point (g), when the concentration exceeds of the substance or substances: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '348', '', 'Cinnamomum cassia leaf Oil', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '349', '', 'Cinnamomum zeylanicum bark oil', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '350', '', 'Citrus aurantium amara and dulcis flower oil', null, null, null, 'all', null, 'The presence of the substance or substances shall be indicated as ‘Citrus Aurantium Flower Oil'' in the list of ingredients referred to in Article 19(1), point (g), when the concentration of the substance or substances exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '351', '', 'Citrus aurantium amara and dulcis peel oil', null, null, null, 'all', null, 'The presence of the substance or substances shall be indicated as ‘Citrus Aurantium Peel Oil'' in the list of ingredients referred to in Article 19(1), point (g), when the concentration of the substance or substances exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '352', '', 'Citrus aurantium bergamia oil (Bergamot oil)', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '353', '', 'Citrus limon oil', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds:
— 0,001 % in leave-on products
— 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '354', '', 'Cymbopogon citratus / schoenanthus/ flexuosus oils', null, null, null, 'all', null, 'The presence of the substance or substances shall be indicated as ‘Lemongrass Oil'' in the list of ingredients referred to in Article 19(1), point (g), when the concentration of the substance or substances exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '355', '', 'Eucalyptus globulus oil', null, null, null, 'all', null, 'The presence of the substance or substances shall be indicated as ‘Eucalyptus Globulus Oil'' in the list of ingredients referred to in Article 19(1), point (g), when the concentration of the substance or substances exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '356', '', 'Eugenia caryophyllus oil', null, null, null, 'all', null, 'The presence of the substance or substances shall be indicated as ‘Eugenia Caryophyllus Oil'' in the list of ingredients referred to in Article 19(1), point (g), when the concentration of the substance or substances exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '357', '', 'Jasminum grandiflorum / officinale oil and extract', null, null, null, 'all', null, 'The presence of the substance or substances shall be indicated as ‘Jasmine Oil/Extract'' in the list of ingredients referred to in Article 19(1), point (g), when the concentration of the substance or substances exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '358', '', 'Juniperus virginiana oil', null, null, null, 'all', null, 'The presence of the substance or substances shall be indicated as ‘Juniperus Virginiana Oil'' in the list of ingredients referred to in Article 19(1), point (g), when the concentration of the substance or substances exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '359', '', 'Laurus nobilis oil', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '360', '', 'Lavandula hybrida oil/extract; Lavandula intermedia oil/extract; Lavandula angustifolia oil/extract', null, null, null, 'all', null, 'The presence of the substance or substances shall be indicated ‘Lavandula Oil/ Extract'' in the list of ingredients referred to in Article 19(1), point (g), when the concentration of the substance or substances exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '361', '', 'Mentha piperita oil', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '362', '', 'Mentha spicata oil (spearmint oil)', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '363', '', 'Narcissus poeticus/ pseudonarcissus/ jonquilla/tazetta extract', null, null, null, 'all', null, 'The presence of the substance or substances shall be indicated as ‘Narcissus Extract'' in the list of ingredients referred to in Article 19(1), point (g), when the concentration of the substance or substances exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '364', '', 'Pelargonium graveolens oil', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '365', '', 'Pogostemon cablin oil', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '366', '', 'Rosa damascena flower oil/extract; Rosa alba flower oil/extract; Rosa canina flower oil; Rosa centifolia oil/extract; Rosa gallica flower oil; Rosa moschata flower oil; Rosa rugosa flower oil', null, null, null, 'all', null, 'The presence of the substance or substances shall be indicated as ‘Rose Flower Oil/Extract'' in the list of ingredients referred to in Article 19(1), point (g), when the concentration of the substance or substances exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '367', '', 'Santalum album oil', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '368', '', 'Phenol, 2-methoxy- 4-(2-propenyl)-, acetate', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '15/09/2023'),
  ('III', '369', '', '2,6-Octadien-1-ol, 3,7-dimethyl- ,1-acetate, (2E)', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '370', '', '2-Methoxy-4-prop- 1-enylphenyl acetate', null, null, null, 'all', null, 'The presence of the substance shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when its concentration exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products.', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '371', '', '2,6,6-Trimethylbi- cyclo[3.1.1]hept- 2-ene (alpha-Pinene); 6,6-Dimethyl- 2-methylenebicyclo [3.1.1]heptane (beta- Pinene)', null, null, null, 'all', null, 'The presence of the substance or the substances shall be indicated in the list of ingredients referred to in Article 19(1), point (g), when the concentration of the substance or the substances exceeds: — 0,001 % in leave-on products — 0,01 % in rinse-off products. The peroxide value shall be less than 10 mmoles/L (This limit applies to the substance and not to the finished cosmetic product).', null, true, '(EU) 2023/1545', '03/10/2023'),
  ('III', '372', 'a', 'Hydroxyapatite', 'Toothpaste', '10 %', 10.0, 'specific', 'as_is', 'For (a) and (b): Not to be used in applications that may lead to exposure of the end-user''s lungs by inhalation.
Only nanomaterials having the following characteristics are allowed:
— [composed of] rod-shaped particles of which at least 95,8 % (in particle number) have an aspect ratio less than 3, and the remaining 4,2 % have an aspect ratio not exceeding 4,9;
— the particles are not coated or surface modified', null, false, '(EU) 2024/858', '04/06/2024'),
  ('III', '372', 'b', 'Hydroxyapatite', 'Mouthwash', '0,465 %', 0.465, 'specific', 'as_is', 'For (a) and (b): Not to be used in applications that may lead to exposure of the end-user''s lungs by inhalation.
Only nanomaterials having the following characteristics are allowed:
— [composed of] rod-shaped particles of which at least 95,8 % (in particle number) have an aspect ratio less than 3, and the remaining 4,2 % have an aspect ratio not exceeding 4,9;
— the particles are not coated or surface modified', null, false, '(EU) 2024/858', '04/06/2024'),
  ('III', '373', '', 'Genisteol; 4'',5,7-Trihydroxyisoflavone; 5,7-dihydroxy-3-(4-hydroxyphenyl)-4-benzopyrone', null, '0,007 %', 0.007, 'all', 'as_is', 'From 1 February 2025 cosmetic products containing that substance and not complying with the conditions shall not be placed on the Union market. From 1 November 2025 cosmetic products containing that substance and not complying with the conditions shall not be made available on the Union market.', null, false, '(EU) 2024/996', '04/04/2024'),
  ('III', '374', '', 'Daidzeol; 4'',7-Dihydroxyisoflavone; 7-hydroxy-3-(4-hydroxyphenyl)-4-benzopyrone', null, '0,02 %', 0.02, 'all', 'as_is', 'From 1 February 2025 cosmetic products containing that substance and not complying with the conditions shall not be placed on the Union market. From 1 November 2025 cosmetic products containing that substance and not complying with the conditions shall not be made available on the Union market.', null, false, '(EU) 2024/996', '04/04/2024'),
  ('III', '375', '', '5-Hydroxy-2-(hydroxymethyl)-4H-pyrane-4-one', 'Face and hand products', '1 %', 1.0, 'specific', 'as_is', 'From 1 February 2025 cosmetic products containing that substance and not complying with the conditions shall not be placed on the Union market. From 1 November 2025 cosmetic products containing that substance and not complying with the conditions shall not be made available on the Union market.', null, false, '(EU) 2024/996', '04/04/2024'),
  ('III', '376', 'a', '(2E,4E,6E,8E)-3,7-dimethyl-9-(2,6,6-trimethylcyclohexen-1-yl)nona-2,4,6,8-tetraen-1-ol; 
[(2E,4E,6E,8E)-3,7-dimethyl-9-(2,6,6-trimethylcyclohexen-1-yl)nona-2,4,6,8-tetraenyl] acetate; 
[(2E,4E,6E,8E)-3,7-dimethyl-9-(2,6,6-trimethylcyclohexen-1-yl)nona-2,4,6,8-tetraenyl] hexadecanoate', 'Body lotion', '0,05 % Retinol Equivalent (RE)', 0.05, 'specific', 'as_is', 'From 1 November 2025 cosmetic products containing that substance and not complying with the conditions shall not be placed on the Union market. From 1 May 2027 cosmetic products containing that substance and not complying with the conditions shall not be made available on the Union market.', 'For any cosmetic product containing Retinol, Retinyl Acetate or Retinyl Palmitate the following, labelling is obligatory: ‘Contains Vitamin A. Consider your daily intake before use''.', false, '(EU) 2024/996', '04/04/2024'),
  ('III', '376', 'b', '(2E,4E,6E,8E)-3,7-dimethyl-9-(2,6,6-trimethylcyclohexen-1-yl)nona-2,4,6,8-tetraen-1-ol; 
[(2E,4E,6E,8E)-3,7-dimethyl-9-(2,6,6-trimethylcyclohexen-1-yl)nona-2,4,6,8-tetraenyl] acetate; 
[(2E,4E,6E,8E)-3,7-dimethyl-9-(2,6,6-trimethylcyclohexen-1-yl)nona-2,4,6,8-tetraenyl] hexadecanoate', 'other leave-on and rinse-off products', '0,3 % RE', 0.3, 'other', 'as_is', 'From 1 November 2025 cosmetic products containing that substance and not complying with the conditions shall not be placed on the Union market. From 1 May 2027 cosmetic products containing that substance and not complying with the conditions shall not be made available on the Union market.', 'For any cosmetic product containing Retinol, Retinyl Acetate or Retinyl Palmitate the following, labelling is obligatory: ‘Contains Vitamin A. Consider your daily intake before use''.', false, '(EU) 2024/996', '04/04/2024'),
  ('III', '377', 'a', '4-Hydroxyphenyl-alpha-D-glucopyranoside', 'Face cream', '2 %', 2.0, 'specific', 'as_is', 'Hydroquinone levels shall remain as low as possible in formulations containing alpha-Arbutin and shall not be higher than the unavoidable trace level.
From 1 February 2025 cosmetic products containing that substance and not complying with the conditions shall not be placed on the Union market. From 1 November 2025 cosmetic products containing that substance and not complying with the conditions shall not be made available on the Union market.', null, false, '(EU) 2024/996', '04/04/2024'),
  ('III', '377', 'b', '4-Hydroxyphenyl-alpha-D-glucopyranoside', 'Body lotion', '0,5 %', 0.5, 'specific', 'as_is', 'Hydroquinone levels shall remain as low as possible in formulations containing alpha-Arbutin and shall not be higher than the unavoidable trace level.
From 1 February 2025 cosmetic products containing that substance and not complying with the conditions shall not be placed on the Union market. From 1 November 2025 cosmetic products containing that substance and not complying with the conditions shall not be made available on the Union market.', null, false, '(EU) 2024/996', '04/04/2024'),
  ('III', '378', '', '4-Hydroxyphenyl-beta-D-glucopyranoside', 'Face cream', '7 %', 7.0, 'specific', 'as_is', 'Hydroquinone levels shall remain as low as possible in formulations containing alpha-Arbutin and shall not be higher than the unavoidable trace level.
From 1 February 2025 cosmetic products containing that substance and not complying with the conditions shall not be placed on the Union market. From 1 November 2025 cosmetic products containing that substance and not complying with the conditions shall not be made available on the Union market.', null, false, '(EU) 2024/996', '04/04/2024'),
  ('III', '379', 'a', 'Silver (powder) [100 nm < particle diameter < 1 mm]', 'Toothpaste', 'and', null, 'specific', null, null, null, false, '(EU) 2026/78', '15/01/2026'),
  ('III', '379', 'b', 'Silver (powder) [100 nm < particle diameter < 1 mm]', 'Mouthwash', ': 0,05 %', 0.05, 'specific', 'as_is', null, null, false, '(EU) 2026/78', '15/01/2026'),
  ('III', '380', 'a', 'Hexyl 2-hydroxybenzoate', 'Hydroalcoholic-based fragrances (except hydroalcoholic-based fragrances intended for children below 3 years of age)', '2 %', 2.0, 'specific', 'as_is', 'Not to be used in preparations for children under 3 years of age, with the exception of (d) “Toothpaste” and (f).', null, false, '(EU) 2026/78', '15/01/2026'),
  ('III', '380', 'b', 'Hexyl 2-hydroxybenzoate', 'All rinse-off products (except shower gel/bath products, hand wash, hair conditioner and shampoo intended for children below 3 years of age)', '0,5 %', 0.5, 'specific', 'as_is', 'Not to be used in preparations for children under 3 years of age, with the exception of (d) “Toothpaste” and (f).', null, false, '(EU) 2026/78', '15/01/2026'),
  ('III', '380', 'c', 'Hexyl 2-hydroxybenzoate', 'All leave-on products (except hair conditioner, body lotion, face cream, hand cream, lipstick/lip balm and fragrance products intended for children below 3 years of age)', '0,3 %', 0.3, 'specific', 'as_is', 'Not to be used in preparations for children under 3 years of age, with the exception of (d) “Toothpaste” and (f).', null, false, '(EU) 2026/78', '15/01/2026'),
  ('III', '380', 'd', 'Hexyl 2-hydroxybenzoate', 'Toothpaste', '0,001 %', 0.001, 'specific', 'as_is', 'Not to be used in preparations for children under 3 years of age, with the exception of (d) “Toothpaste” and (f).', null, false, '(EU) 2026/78', '15/01/2026'),
  ('III', '380', 'e', 'Hexyl 2-hydroxybenzoate', 'Mouthwash', '0,001 %', 0.001, 'specific', 'as_is', 'Not to be used in preparations for children under 3 years of age, with the exception of (d) “Toothpaste” and (f).', null, false, '(EU) 2026/78', '15/01/2026'),
  ('III', '380', 'f', 'Hexyl 2-hydroxybenzoate', 'Shower gel/bath products, hand wash, shampoo, hair conditioner, body, face and hand (skin) care products, lipstick/lip balm and fragrance products intended for children below 3 years of age', '0,1 %', 0.1, 'specific', 'as_is', 'Not to be used in preparations for children under 3 years of age, with the exception of (d) “Toothpaste” and (f).', null, false, '(EU) 2026/78', '15/01/2026'),
  ('III', '381', 'a', 'Aluminium-containing ingredients with the exception of those listed in entries 34, 50, 189, 190 and 192 of Annex III, in entries 117, 118, 119, 121, 131, 150 of Annex IV, in entry 61 in Annex V, and entry 27a of Annex VI.', 'Non-aerosol antiperspirants or deodorants', '7,73 % (as Al)', 7.73, 'specific', 'other', 'For (q): Not to be used in sunscreen products that may lead to exposure of the end user''s lungs by inhalation.', 'For (r): Keep powder away from children''s nose and mouth.', false, '(EU) 2026/909', '06/05/2026'),
  ('III', '381', 'b', 'Aluminium-containing ingredients with the exception of those listed in entries 34, 50, 189, 190 and 192 of Annex III, in entries 117, 118, 119, 121, 131, 150 of Annex IV, in entry 61 in Annex V, and entry 27a of Annex VI.', 'Aerosol antiperspirants or deodorants', '3,24 % (as Al)', 3.24, 'specific', 'other', 'For (q): Not to be used in sunscreen products that may lead to exposure of the end user''s lungs by inhalation.', 'For (r): Keep powder away from children''s nose and mouth.', false, '(EU) 2026/909', '06/05/2026'),
  ('III', '381', 'c', 'Aluminium-containing ingredients with the exception of those listed in entries 34, 50, 189, 190 and 192 of Annex III, in entries 117, 118, 119, 121, 131, 150 of Annex IV, in entry 61 in Annex V, and entry 27a of Annex VI.', 'Toothpaste', '3,18 % (as Al)', 3.18, 'specific', 'other', 'For (q): Not to be used in sunscreen products that may lead to exposure of the end user''s lungs by inhalation.', 'For (r): Keep powder away from children''s nose and mouth.', false, '(EU) 2026/909', '06/05/2026'),
  ('III', '381', 'd', 'Aluminium-containing ingredients with the exception of those listed in entries 34, 50, 189, 190 and 192 of Annex III, in entries 117, 118, 119, 121, 131, 150 of Annex IV, in entry 61 in Annex V, and entry 27a of Annex VI.', 'Lip products', '14,62 % (as Al)', 14.62, 'specific', 'other', 'For (q): Not to be used in sunscreen products that may lead to exposure of the end user''s lungs by inhalation.', 'For (r): Keep powder away from children''s nose and mouth.', false, '(EU) 2026/909', '06/05/2026'),
  ('III', '381', 'e', 'Aluminium-containing ingredients with the exception of those listed in entries 34, 50, 189, 190 and 192 of Annex III, in entries 117, 118, 119, 121, 131, 150 of Annex IV, in entry 61 in Annex V, and entry 27a of Annex VI.', 'Body and face rinse-off products', '0,89 % (as Al)', 0.89, 'rinse_off', 'other', 'For (q): Not to be used in sunscreen products that may lead to exposure of the end user''s lungs by inhalation.', 'For (r): Keep powder away from children''s nose and mouth.', false, '(EU) 2026/909', '06/05/2026'),
  ('III', '381', 'f', 'Aluminium-containing ingredients with the exception of those listed in entries 34, 50, 189, 190 and 192 of Annex III, in entries 117, 118, 119, 121, 131, 150 of Annex IV, in entry 61 in Annex V, and entry 27a of Annex VI.', 'Bar soap', '4 % (As AI)', 4.0, 'specific', 'other', 'For (q): Not to be used in sunscreen products that may lead to exposure of the end user''s lungs by inhalation.', 'For (r): Keep powder away from children''s nose and mouth.', false, '(EU) 2026/909', '06/05/2026'),
  ('III', '381', 'g', 'Aluminium-containing ingredients with the exception of those listed in entries 34, 50, 189, 190 and 192 of Annex III, in entries 117, 118, 119, 121, 131, 150 of Annex IV, in entry 61 in Annex V, and entry 27a of Annex VI.', 'Hair rinse-off products', '7,14 % (as Al)', 7.14, 'specific', 'other', 'For (q): Not to be used in sunscreen products that may lead to exposure of the end user''s lungs by inhalation.', 'For (r): Keep powder away from children''s nose and mouth.', false, '(EU) 2026/909', '06/05/2026'),
  ('III', '381', 'h', 'Aluminium-containing ingredients with the exception of those listed in entries 34, 50, 189, 190 and 192 of Annex III, in entries 117, 118, 119, 121, 131, 150 of Annex IV, in entry 61 in Annex V, and entry 27a of Annex VI.', 'Hair leave-on products that may lead to the exposure of the end user''s lungs by inhalation
(i) All other hair leave-on products
(j) Make-up products (except lip products, eye liner products, eye shadow, nail varnish and mascara)
(k) Eye liner products
(l) Eye shadow
(m) Nail varnish
(n) Mascara
(o) Face leave-on products (except make-up products, eye liner products, eye shadow and mascara)
(p) Hand leave-on products
(q) Other leave-on skin products (except non-aerosol antiperspirants or deodorants, aerosol antiperspirants or deodorants, face leave-on products, hand leave-on products and talcum', '0,15 % (as Al)
(i) 6,7 % (as Al)
(j) 23 % (as Al)
(k) 15,76 % (as Al)
(l) 43,31 % (as Al)
(m) 3,61 % (as Al)
(n) 3,13 % (As Al)
(o) 10,59 % (as Al)
(p) 0,86 % (as Al)
(q) 3,81 % (as Al)
(r) 2,0 % (as Al)', null, 'other', null, 'For (q): Not to be used in sunscreen products that may lead to exposure of the end user''s lungs by inhalation.', 'For (r): Keep powder away from children''s nose and mouth.', false, '(EU) 2026/909', '06/05/2026'),
  ('III', '382', 'a', 'Vetiveria zizanioides, ext., acetylated; Oils, vetiver, acetylated', 'Fragrance products (hydroalcoholic and non-hydroalcoholic, spray and non-spray)', '0,9 %', 0.9, 'specific', 'as_is', 'For (a) – (e): stabilised with 1 % alpha- tocopherol (applies to raw materials).', null, false, '(EU) 2026/909', '06/05/2026'),
  ('III', '382', 'b', 'Vetiveria zizanioides, ext., acetylated; Oils, vetiver, acetylated', 'Deodorant', '0,05 %', 0.05, 'specific', 'as_is', 'For (a) – (e): stabilised with 1 % alpha- tocopherol (applies to raw materials).', null, false, '(EU) 2026/909', '06/05/2026'),
  ('III', '382', 'c', 'Vetiveria zizanioides, ext., acetylated; Oils, vetiver, acetylated', 'Make-up products', '0,05 %', 0.05, 'specific', 'as_is', 'For (a) – (e): stabilised with 1 % alpha- tocopherol (applies to raw materials).', null, false, '(EU) 2026/909', '06/05/2026'),
  ('III', '382', 'd', 'Vetiveria zizanioides, ext., acetylated; Oils, vetiver, acetylated', 'Leave-on products (except', '0,1 %', 0.1, 'leave_on', 'as_is', 'For (a) – (e): stabilised with 1 % alpha- tocopherol (applies to raw materials).', null, false, '(EU) 2026/909', '06/05/2026'),
  ('III', '382', 'e', 'Vetiveria zizanioides, ext., acetylated; Oils, vetiver, acetylated', 'Rinse-off products', '0,2 %', 0.2, 'rinse_off', 'as_is', 'For (a) – (e): stabilised with 1 % alpha- tocopherol (applies to raw materials).', null, false, '(EU) 2026/909', '06/05/2026'),
  ('III', '383', '', '3-[(E)-(3-chloro-4-hydroxyphenyl)diazenyl]-2,l-benzisothiazole-5-sulfonamide', '(a) Hair dye substance in oxidative hair dye products
(b) Hair dye substance in non-oxidative hair dye products', '(b) 0,35 %', 0.35, 'specific', 'as_is', 'For (a): After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 0,35 %.', 'For (a): To be printed on the label: 
The mixing ratio.
“Hair colourants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ‘black henna'' tattoo in the past”.', false, '(EU) 2026/909', '06/05/2026'),
  ('III', '384', '', '3-(2,5-diaminophenyl)propan-1-ol and 3-(2,5-diaminophenyl) propan-1-ol dihydrochloride salt', 'Hair dye substance in oxidative hair dye products', null, null, 'specific', null, 'After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 2 %.', 'To be printed on the label: The mixing ratio.
“Hair colourants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ‘black henna'' tattoo in the past”.', false, '(EU) 2026/909', '06/05/2026'),
  ('III', '385', '', '2-chloro-4-[(1E)-(1-methyl-1H-pyrazol-5-yl)diazenyl]-phenol', '(a) Hair dye substance in oxidative hair dye products
(b) Hair dye substance in non-oxidative hair dye products', '(b) 1,5 %', 1.5, 'specific', 'as_is', 'For (a): After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 1 %.', 'For (a):
To be printed on the label:
The mixing ratio.
“Hair colourants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp, — you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ‘black henna'' tattoo in the past”.', false, '(EU) 2026/909', '06/05/2026'),
  ('III', '386', '', '2-chloro-4-{(E)-[3-(methylthio)-1,2,4-thiadiazol-5-yl]diazenyl}phenol', '(a) Hair dye substance in oxidative hair dye products
(b) Hair dye substance in non-oxidative hair dye products', '(b) 0,5 %', 0.5, 'specific', 'as_is', 'For (a): After mixing under oxidative conditions the maximum concentration applied to hair must not exceed 1,5 %.', 'For (a): To be printed on the label:
The mixing ratio.
“Hair colourants can cause severe allergic reactions. Read and follow instructions. This product is not intended for use on persons under the age of 16. Temporary ‘black henna'' tattoos may increase your risk of allergy. Do not colour your hair if: — you have a rash on your face or sensitive, irritated and damaged scalp,
— you have ever experienced any reaction after colouring your hair, — you have experienced a reaction to a temporary ‘black henna'' tattoo in the past”.', false, '(EU) 2026/909', '06/05/2026'),
  ('IV', '1', '', 'Sodium tris(1,2-naphthoquinone 1-oximato-O,O'')ferrate(1-)', null, 'Rinse-off product', null, 'rinse_off', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '2', '', 'Trisodium tris[5,6-dihydro-5-(hydroxyimino)-6-oxonaphthalene-2-sulphonato(2-)-N5,O6]ferrate(3-)', null, 'Not to be used in products applied on mucous membranes', null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '3', '', 'Disodium 5,7-dinitro-8-oxidonaphthalene-2-sulphonate and its insoluble barium, strontium and zirconium lakes, salts and pigments', null, 'Not to be used in eye products', null, 'all', null, null, null, false, '(EC) 2009/1223', '13/08/2020'),
  ('IV', '4', '', '2-[(4-Methyl-2-nitrophenyl)azo]-3-oxo-N-phenylbutyramide', null, 'Not to be used in products applied on mucous membranes', null, 'all', null, null, null, false, '(EC) 2009/1223', '13/08/2020'),
  ('IV', '5', '', '2-[(4-Chloro-2-nitrophenyl)azo]-N-(2-chlorophenyl)-3-oxobutyramide', null, 'Not to be used in products applied on mucous membranes', null, 'all', null, null, null, false, '(EC) 2009/1223', '13/08/2020'),
  ('IV', '6', '', '2-[(4-Methoxy-2-nitrophenyl)azo]-3-oxo-N-(o-tolyl)butyramide', null, 'Rinse-off products', null, 'rinse_off', null, null, null, false, '(EC) 2009/1223', '13/08/2020'),
  ('IV', '7', '', '4-(Phenylazo)resorcinol', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '13/08/2020'),
  ('IV', '8', '', '4-[(4-Ethoxyphenyl)azo]naphthol', null, 'Not to be used in products applied on mucous membranes', null, 'all', null, null, null, false, '(EC) 2009/1223', '13/08/2020'),
  ('IV', '9', '', '1-[(2-Chloro-4-nitrophenyl)azo]-2-naphthol and its insoluble barium, strontium and zirconium lakes, salts and pigments', null, null, null, 'all', null, '3%', null, false, '(EC) 2009/1223', '13/08/2020'),
  ('IV', '10', '', '1-[(4-Methyl-2-nitrophenyl)azo]-2-naphthol', null, 'Rinse-off products', null, 'rinse_off', null, null, null, false, '(EC) 2009/1223', '13/08/2020'),
  ('IV', '11', '', '3-Hydroxy-N-(o-tolyl)-4-[(2,4,5-trichlorophenyl)azo]naphthalene-2-carboxamide', null, 'Rinse-off products', null, 'rinse_off', null, null, null, false, '(EC) 2009/1223', '13/08/2020'),
  ('IV', '12', '', 'N-(4-Chloro-2-methylphenyl)-4-[(4-chloro-2-methylphenyl)azo]-3-hydroxynaphthalene-2-carboxamide', null, 'Rinse-off products', null, 'rinse_off', null, null, null, false, '(EC) 2009/1223', '13/08/2020'),
  ('IV', '13', '', '4-[(2,5-Dichlorophenyl)azo]-N-(2,5-dimethoxyphenyl)-3-hydroxynaphthalene-2-carboxamide', null, 'Rinse-off products', null, 'rinse_off', null, null, null, false, '(EC) 2009/1223', '13/08/2020'),
  ('IV', '14', '', 'N-(5-Chloro-2,4-dimethoxyphenyl)-4-[[5-[(diethylamino)sulphonyl]-2-methoxyphenyl]azo]-3-hydroxynaphthalene-2-carboxamide', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '13/08/2020'),
  ('IV', '15', '', '2,4-Dihydro-5-methyl-2-phenyl-4-(phenylazo)-3H-pyrazol-3-one', null, 'Rinse-off products', null, 'rinse_off', null, null, null, false, '(EC) 2009/1223', '13/08/2020'),
  ('IV', '16', '', 'Disodium 2-amino-5-[(4-sulphonatophenyl)azo]benzenesulphonate', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '17', '', 'Sodium 4-(2,4-dihydroxyphenylazo)benzenesulphonate', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '13/08/2020'),
  ('IV', '18', '', 'Disodium 3-[(2,4-dimethyl-5- sulphonatophenyl)azo]-4- hydroxynaphthalene-1- sulphonate', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '13/08/2020'),
  ('IV', '19', '', 'Disodium 4-hydroxy-3-[(4-sulphonatonaphthyl)azo]naphthalenesulphonate', null, null, null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E 122)', false, '(EC) 2009/1223', '13/08/2020'),
  ('IV', '20', '', 'Disodium 6-[(2,4-dimethyl-6-sulphonatophenyl)azo]-5-hydroxynaphthalene-1-sulphonate', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '13/08/2020'),
  ('IV', '21', '', 'Sodium 4-[(2-hydroxy-1-naphthyl)azo]benzenesulphonate and its unsoluble barium, strontium and zirconium lakes, salts and pigments', null, 'Not to be used in eye products', null, 'all', null, null, null, false, '(EC) 2009/1223', '13/08/2020'),
  ('IV', '22', '', 'Calcium disodium bis[2-chloro-5-[(2-hydroxy-1-naphthyl)azo]-4-sulphonatobenzoate]', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '23', '', 'Barium bis[4-[(2-hydroxy-1-naphthyl)azo]-2-methylbenzenesulphonate]', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '24', '', 'Sodium 4-[(2-Hydroxy-1-naphthyl)azo]naphthalenesulphonate', null, 'Rinse-off products', null, 'rinse_off', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '25', '', 'Sodium 2-[(2-hydroxynaphthyl)azo]naphthalenesulphonate and its insoluble barium, strontium and zirconium lakes, salts and pigments', null, null, null, 'all', null, '3%', null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '26', '', 'Calcium bis[3-hydroxy-4-(phenylazo)-2-naphthoate]', null, 'Not to be used in products applied on mucous membranes', null, 'all', null, null, null, false, '(EC) 2009/1223', '13/08/2020'),
  ('IV', '27', '', 'Disodium 3-hydroxy-4-[(4-methyl-2-sulphonatophenyl)azo]-2-naphthoate and its insoluble barium, strontium and zirconium lakes, salts and pigments', null, null, null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E 180)', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '28', '', 'Disodium 4-[(5-chloro-4-methyl-2-sulphonatophenyl)azo]-3-hydroxy-2-naphthoate and its insoluble barium, strontium and zirconium lakes, salts and pigments', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '29', '', 'Calcium 3-hydroxy-4-[(1-sulphonato-2-naphthyl)azo]-2-naphthoate', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '13/08/2020'),
  ('IV', '30', '', 'Disodium 6-hydroxy-5-[(3-sulphonatophenyl)azo]naphthalene-2-sulphonate', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '31', '', 'Disodium 6-hydroxy-5-[(4-sulphonatophenyl)azo]naphthalene-2-sulphonate and its insoluble barium, strontium and zirconium lakes, salts and pigments', null, null, null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E 110)', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '32', '', 'Disodium 6-hydroxy-5-[(2-methoxy-4-sulphonato-m-tolyl)azo]naphthalene-2-sulphonate', null, null, null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E 129)', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '33', '', 'Trisodium 3-hydroxy-4-(4''-sulphonatonaphthylazo)naphthalene-2,7-disulphonate', null, null, null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E 123)', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '34', '', 'Disodium 7-hydroxy-8-(phenylazo)naphthalene-1,3-disulphonate', null, 'Not to be used in products applied on mucous membranes', null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '35', '', 'Trisodium 1-(1-naphthylazo)-2-hydroxynaphthalene-4'',6,8-trisulphonate and its insoluble barium, strontium and zirconium lakes, salts and pigments', null, null, null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E 124)', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '36', '', 'Tetrasodium 7-hydroxy-8-[(4-sulphonato-1-naphthyl)azo]naphthalene-1,3,6-trisulphonate', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '37', '', 'Disodium 5-amino-4-hydroxy-3-(phenylazo)naphthalene-2,7-disulphonate and its unsoluble barium, strontium and zirconium lakes, salts and pigments', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '38', '', 'Disodium 5-acetylamino-4-hydroxy-3-(phenylazo)naphthalene-2,7-disulphonate', null, 'Not to be used in products applied on mucous membranes', null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E 128)', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '39', '', '2,7-Naphthalenedisulfonic acid, 3-((4-cyclohexyl-2-methylphenyl)azo)-4-hydroxy-5-(((4-methylphenyl)sulfonyl)amino)-, disodium salt', null, 'Rinse-off products', null, 'rinse_off', null, null, null, false, '(EC) 2009/1223', '13/08/2020'),
  ('IV', '40', '', 'Hydrogen bis[2-[(4,5-dihydro-3-methyl-5-oxo-1-phenyl-1H-pyrazol-4-yl)azo]benzoato(2-)]chromate(1-)', null, 'Rinse-off products', null, 'rinse_off', null, null, null, false, '(EC) 2009/1223', '13/08/2020'),
  ('IV', '41', '', 'Disodium hydrogen bis[5-chloro-3-[(4,5-dihydro-3-methyl-5-oxo-1-phenyl-1H-pyrazol-4-yl)azo]-2-hydroxybenzenesulphonato(3-)]chromate(3-)', null, 'Rinse-off products', null, 'rinse_off', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '42', '', 'Sodium 4-(3-hydroxy-5-methyl-4-phenylazopyrazol-2-yl)benzenesulphonate', null, 'Rinse-off products', null, 'rinse_off', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '43', '', 'Disodium 2,5-dichloro-4-(5-hydroxy-3-methyl-4-((sulphophenyl)azo)pyrazol-1-yl)benzenesulphonate', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '44', '', 'Trisodium 5-hydroxy-1-(4-sulphophenyl)-4-((4-sulphophenyl)azo)pyrazole-3-carboxylate and its insoluble barium, strontium and zirconium lakes, salts and pigments', null, null, null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E 102)', false, '(EC) 2009/1223', '13/08/2020'),
  ('IV', '45', '', 'N,N''-(3,3''-Dimethyl[1,1''-biphenyl]-4,4''-diyl)bis[2-[(2,4-dichlorophenyl)azo]-3-oxobutyramide]', null, 'Rinse-off products', null, 'rinse_off', null, null, 'Maximum 3,3''-dimethylbenzidine concentration in the colouring agent: 5 ppm', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '46', '', 'Sodium 4-amino-5-hydroxy-3-[(4-nitrophenyl)azo]-6-(phenylazo)naphthalene-2,7-disulphonate', null, 'Rinse-off products', null, 'rinse_off', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '47', '', '2,2''-[(3,3''-Dichloro[1,1''-biphenyl]-4,4''-diyl)bis(azo)]bis[N-(2,4-dimethylphenyl)-3-oxobutyramide]', null, 'Rinse-off products', null, 'rinse_off', null, null, 'Maximum 3,3''-dimethylbenzidine concentration in the colouring agent: 5 ppm', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '48', '', '2,2''-[(3,3''-Dichloro[1,1''-biphenyl]-4,4''-diyl)bis(azo)]bis[N-(4-chloro-2,5-dimethoxyphenyl)-3-oxobutyramide]', null, 'Rinse-off products', null, 'rinse_off', null, null, 'Maximum 3,3''-dimethylbenzidine concentration in the colouring agent: 5 ppm', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '49', '', '2,2''-[Cyclohexylidenebis[(2-methyl-4,1-phenylene)azo]]bis[4-cyclohexylphenol]', null, 'Not to be used in products applied on mucous membranes', null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '50', '', 'Disodium 4,6-dihydroxy-3-[[4-[1-[4-[[1-hydroxy-7-[(phenylsulphonyl)oxy]-3-sulphonato-2-naphthyl]azo]phenyl]cyclohexyl]phenyl]azo]naphthalene-2-sulphonate', null, 'Rinse-off products', null, 'rinse_off', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '51', '', '1-(4-(Phenylazo)phenylazo)-2-naphthol', null, 'Not to be used in products applied on mucous membranes', null, 'all', null, null, 'Purity criteria: 
anilin', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '52', '', 'Tetrasodium 6-amino-4-hydroxy-3-[[7-sulphonato-4-[(4-sulphonatophenyl)azo]-1-naphthyl]azo]naphthalene-2,7-disulphonate', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '53', '', 'Tetrasodium 1-acetamido-2-hydroxy-3-(4-((4-sulphonatophenylazo)-7-sulphonato-1-naphthylazo))naphthalene-4,6-disulphonate', null, null, null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E 151)', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '54', '', 'Benzenesulfonic acid, 2,2''-(1,2-ethenediyl)bis-5-nitro-, disodium salt, reaction products with 4-[(4-aminophenyl)azo]benzenesulfonic acid, sodium salts', null, 'Rinse-off products', null, 'rinse_off', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '55', '', 'beta Carotene', null, null, null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E 160a)', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '56', '', '8''-apo-.beta.-Caroten-8''-al', null, null, null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E 160e)', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '57', '', 'Ethyl 8''-apo-.beta.-caroten-8''-oate', null, null, null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E 160f)', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '58', '', 'Canthaxanthin', null, null, null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E 161g)', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '59', '', 'Ammonium, (4-(alpha-(p-(diethylamino)phenyl)-2,4-disulfobenzylidene)-2,5-cyclohexadien-1-ylidene)diethyl-, hydroxide, monosodium salt', null, 'Not to be used in products applied on mucous membranes', null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '60', '', 'Ethanaminium, N-(4-((4-(diethylamino)phenyl)(5-hydroxy-2,4-disulfophenyl)methylene)-2,5-cyclohexadien-1-ylidene)-N-ethylhydroxide, inner salt, calcium salt (2:1) and its insoluble barium, strontium and zirconium lakes, salts and pigments', null, null, null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E 131)', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '61', '', 'Benzene-methanaminium, N-ethyl-N-(4-((4-(ethyl((3-sulfophenyl)methyl)amino)phenyl)(4-hydroxy-2-sulfophenyl)methylene)-2,5-cyclohexadien-1-ylidene)-3-sulfo-, hydroxide, inner salt, disodium salt', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '62', '', 'Hydrogen (benzyl)[4-[[4-[benzylethylamino]phenyl](2,4-disulphonatophenyl)methylene]cyclohexa-2,5-dien-1-ylidene](ethyl)ammonium, sodium salt', null, 'Rinse-off products', null, 'rinse_off', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '63', '', 'Benzenemethanaminium, N-ethyl-N-(4-((4-(ethyl((3-sulfophenyl)methyl)amino)phenyl)(2-sulfophenyl)methylene)-2,5-cyclohexadien-1-ylidene)-3-sulfo-, hydroxide, inner salt, disodium salt', null, null, null, 'all', null, null, 'Purity criteria as sset out in Commission Directive 95/45/EC (E 133)', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '64', '', 'Hydrogen [4-[(2-chlorophenyl)[4-[ethyl(3-sulphonatobenzyl)amino]phenyl]methylene]cyclohexa-2,5-dien-1-ylidene](ethyl)(3-sulphonatobenzyl)ammonium, sodium salt', null, 'Rinse-off products', null, 'rinse_off', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '65', '', 'Hydrogen [4-[(2-chlorophenyl)[4-[ethyl(3-sulphonatobenzyl)amino]-o-tolyl]methylene]-3-methylcyclohexa-2,5-dien-1-ylidene](ethyl)(3-sulphonatobenzyl)ammonium, sodium salt', null, 'Rinse-off products', null, 'rinse_off', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '66', '', '(4-(4-Aminophenyl)(4-iminocyclohexa-2,5-dienylidene)methyl)-2-methylaniline hydrochloride', null, 'Not to be used in products applied on mucous membranes', null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '67', '', '4-[(4-Amino-m-tolyl)(4-imino-3-methylcyclohexa-2,5-dien-1-ylidene)methyl]-o-toluidine monohydrochloride', null, 'Rinse-off products', null, 'rinse_off', null, '5 ppm', null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '68', '', 'Hydrogen [4-[[4-(diethylamino)phenyl][4-[ethyl[(3-sulphonatobenzyl)amino]-o-tolyl]methylene]-3-methylcyclohexa-2,5-dien-1-ylidene](ethyl)(3-sulphonatobenzyl)ammonium, sodium salt', null, 'Not to be used in products applied on mucous membranes', null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '69', '', '[4-[[4-Anilino-1-naphthyl][4-(dimethylamino)phenyl]methylene]cyclohexa-2,5-dien-1-ylidene]dimethylammonium chloride', null, 'Not to be used in products applied on the mucous membranes', null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '70', '', 'Hydrogen [4-[4-(dimethylamino)-.alpha.-(2-hydroxy-3,6-disulphonato-1-naphthyl)benzylidene]cyclohexa-2,5-dien-1-ylidene]dimethylammonium, monosodium salt', null, null, null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E 142)', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '71', '', 'Hydrogen 3,6-bis(diethylamino)-9-(2,4-disulphonatophenyl)xanthylium, sodium salt', null, 'Rinse-off products', null, 'rinse_off', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '72', '', 'Hydrogen 9-(2-carboxylatophenyl)-3-(2-methylanilino)-6-(2-methyl-4-sulphoanilino)xanthylium, monosodium salt', null, 'Rinse-off products', null, 'rinse_off', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '73', '', 'Hydrogen 9-(2,4-disulphonatophenyl)-3,6-bis(ethylamino)-2,7-dimethylxanthylium, monosodium salt', null, 'Rinse-off products', null, 'rinse_off', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '74', '', 'Disodium 2-(3-oxo-6-oxidoxanthen-9-yl)benzoate', null, null, null, 'all', null, '6%', null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '75', '', '4'',5''-Dibromo-3'',6''-dihydroxyspiro[isobenzofuran-1(3H),9''-[9H]xanthene]-3-one and its insoluble barium, strontium and zirconium lakes, salts and pigments', null, null, null, 'all', null, null, 'Not more than 1% 2-(6-hydroxy-3-oxo-3H-xanthen-9-yl)benzoic acid and 2% 2-(bromo-6-hydroxy-3-oxo-3H-xanthen-9-yl)benzoic acid', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '76', '', 'Disodium 2-(2,4,5,7-tetrabromo-6-oxido-3-oxoxanthen-9-yl)benzoate and its insoluble barium, strontium and zirconium lakes, salts and pigments', null, null, null, 'all', null, null, 'Not more than 1% 2-(6-hydroxy-3-oxo-3H-xanthen-9-yl)benzoic acid and 2% 2-(bromo-6-hydroxy-3-oxo-3H-xanthen-9-yl)benzoic acid', false, '(EC) 2009/1223', '12/08/2020'),
  ('IV', '77', '', '3'',6''-Dihydroxy-4'',5''-dinitrospiro[isobenzofuran-1(3H),9''-[9H]xanthene]-3-one', null, null, null, 'all', null, '1%, when used in lip products', 'Only in free acid form, when used in lip products', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '78', '', 'Dipotassium 3,6-dichloro-2-(2,4,5,7-tetrabromo-6-oxido-3-oxoxanthen-9-yl)benzoate', null, 'Not to be used in eye products', null, 'all', null, null, 'Not more than 1% 2-(6-hydroxy-3-oxo-3H-xanthen-9-yl)benzoic acid and 2% 2-(bromo-6-hydroxy-3-oxo-3H-xanthen-9-yl)benzoic acid', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '79', '', '3,4,5,6-Tetrachloro-2-(1,4,5,8-tetrabromo-6-hydroxy-3-oxoxanthen-9-yl)benzoic acid and its insoluble barium, strontium and zirconium lakes, salts and pigments', null, null, null, 'all', null, null, 'Not more than 1% 2-(6-hydroxy-3-oxo-3H-xanthen-9-yl)benzoic acid and 2% 2-(bromo-6-hydroxy-3-oxo-3H-xanthen-9-yl)benzoic acid', false, '(EC) 2009/1223', '22/06/2023'),
  ('IV', '80', '', 'Disodium 2-(2,4,5,7-tetraiodo-6-oxido-3-oxoxanthen-9-yl)benzoate and its insoluble barium, strontium and zirconium lakes, salts and pigments', null, null, null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E 127)', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '81', '', '1,3-Isobenzofurandione, reaction products with methylquinoline and quinoline', null, 'Not to be used in products applied on mucous membranes', null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '82', '', '1H-Indene-1,3(2H)-dione, 2-(2-quinolinyl)-, sulfonated, sodium salts', null, null, null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E 104)', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '83', '', 'Hydrogen 9-[(3-methoxyphenyl)amino]-7-phenyl-5-(phenylamino)-4,10-disulphonatobenzo[a]phenazinium, sodium salt', null, 'Rinse-off products', null, 'rinse_off', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '84', '', 'Sulfonated nigrosine color', null, 'Not to be used in products applied on the mucous membranes', null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '85', '', '8,18-Dichloro-5,15-diethyl-5,15-dihydrodiindolo[3,2-b:3'',2''-m]triphenodioxazine', null, 'Rinse-off products', null, 'rinse_off', null, null, null, false, '(EC) 2009/1223', '12/06/2026'),
  ('IV', '86', '', '1,2-Dihydroxyanthraquinone', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '87', '', 'Trisodium 8-hydroxypyrene-1,3,6-trisulphonate', null, 'Not to be used in products applied on the mucous membranes', null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '88', '', '1-Anilino-4-hydroxyanthraquinone', null, 'Rinse-off products', null, 'rinse_off', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '89', '', '1-Hydroxy-4-(p-toluidino)anthraquinone', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '90', '', 'Sodium 4-[(9,10-dihydro-4-hydroxy-9,10-dioxo-1-anthryl)amino]toluene-3-sulphonate', null, 'Not to be used in products applied on the mucous membranes', null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '91', '', '1,4-bis(p-Tolylamino)anthraquinone', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '92', '', 'Disodium 2,2''-(9,10-dioxoanthracene-1,4-diyldiimino)bis(5-methylsulphonate)', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '93', '', 'Sodium 3,3''-(9,10-dioxoanthracene-1,4-diyldiimino)bis(2,4,6-trimethylbenzenesulphonate)', null, 'Rinse-off products', null, 'rinse_off', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '94', '', 'Sodium 1-amino-4-(cyclohexylamino)-9,10-dihydro-9,10-dioxoanthracene-2-sulphonate', null, 'Rinse-off products', null, 'rinse_off', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '95', '', '6,15-Dihydroanthrazine-5,9,14,18-tetrone', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '96', '', '7,16-Dichloro-6,15-dihydroanthrazine-5,9,14,18-tetrone', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '97', '', 'Bisbenzimidazo[2,1-b:2'',1''-i]benzo[lmn][3,8]phenanthroline-8,17-dione', null, 'Not to be used in products applied on mucous membranes', null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '98', '', '2-(1,3-Dihydro-3-oxo-2H-indazol-2-ylidene)-1,2-dihydro-3H-indol-3-one', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '99', '', 'Disodium 5,5''-(2-(1,3-dihydro-3-oxo-2H-indazol-2-ylidene)-1,2-dihydro-3H-indol-3-one)disulphonate', null, null, null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E 132)', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '100', '', '6-Chloro-2-(6-chloro-4-methyl-3-oxobenzo[b]thien-2(3H)-ylidene)-4-methylbenzo[b]thiophene-3(2H)-one', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '101', '', '5-Chloro-2-(5-chloro-7-methyl-3-oxobenzo[b]thien-2(3H)-ylidene)-7-methylbenzo[b]thiophene-3(2H)-one', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '102', '', '5,12-Dihydroquino[2,3-b]acridine-7,14-dione', null, 'Rinse-off products', null, 'rinse_off', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '103', '', '5,12-Dihydro-2,9-dimethylquino[2,3-b]acridine-7,14-dione', null, 'Rinse-off products', null, 'rinse_off', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '104', '', '29H,31H-Phthalocyanine', null, 'Rinse-off products', null, 'rinse_off', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '105', '', '(29H,31H-Phthalocyaninato(2-)-N29,N30,N31,N32)copper', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '106', '', 'Disodium [29H,31H-phthalocyaninedisulphonato(4-)-N29,N30,N31,N32]cuprate(2-)', null, 'Rinse-off products', null, 'rinse_off', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '107', '', 'Polychloro copper phthalocyanine', null, 'Not to be used in eye products', null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '108', '', '8,8''-diapo-.psi.,.psi.-Carotenedioic acid', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '109', '', 'Annatto', null, null, null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E 160b)', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '110', '', 'Lycopene', null, null, null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E 160d)', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '111', '', 'CI Food Orange 5', null, null, null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E 160a)', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '112', '', '(3R)-beta-4-Caroten-3-ol', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '113', '', '2-Amino-1,7-dihydro-6H-purin-6-one', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '114', '', 'Curcumins', null, null, null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E 100)', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '115', '', 'Carmines', null, null, null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E 120)', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '116', '', 'Trisodium (2S-trans)-[18-carboxy-20-(carboxymethyl)-13-ethyl-2,3-dihydro-3,7,12,17-tetramethyl-8-vinyl-21H,23H-porphine-2-propionato(5-)-N21,N22,N23,N24]cuprate(3-) (Chlorophylls)', null, null, null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E 140, E 141)', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '117', '', 'Aluminium', null, null, null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E 173)', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '118', '', 'Aluminium hydroxide sulphate', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '119', '', 'Natural hydrated aluminium silicate, Al2O3.2SiO2.2H2O, containing calcium, magnesium or iron carbonates, ferric hydroxide, quartz-sand, mica, etc. as impurities', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '120', '', 'Lazurite', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '121', '', 'Aluminum silicate coloured with ferric oxide', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '03/06/2021'),
  ('IV', '122', '', 'Barium sulfate', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '123', '', 'Bismuth chloride oxide', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '124', '', 'Calcium carbonate', null, null, null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E 170)', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '125', '', 'Calcium sulfate', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '16/09/2024'),
  ('IV', '126a', '', 'carbon black (nano)', null, null, null, 'all', null, '10%', 'Not to be used in applications that may lead to exposure of the end user''s lungs by inhalation.
O
nly nanomaterials having the following characteristics are allowed:
— Purity > 97 %, with the following impurity profile: Ash content ≤ 0,15 %, total sulphur ≤ 0,65 %, total PAH ≤ 500 ppb and benzo(a)pyrene ≤ 5 ppb, dibenz(a,h)anthracene ≤ 5 ppb, total As ≤ 3 ppm, total Pb ≤ 10 ppm, and total Hg ≤ 1 ppm; 
— Primary particle size ≥ 20 nm.''', false, '(EC) 2016/1120', '14/08/2020'),
  ('IV', '126', '', 'Carbon black', null, null, null, 'all', null, null, 'Purity > 97 %, with the following impurity profile:
Ash content ≤ 0,15 %, total sulphur ≤ 0,65 %, total PAH ≤ 500 ppb and benzo(a)pyrene ≤ 5 ppb, dibenz(a,h)anthracene ≤ 5 ppb, total As ≤ 3 ppm, total Pb ≤ 10 ppm, total Hg ≤ 1 ppm.', false, '(EC) 2016/1120', '14/08/2020'),
  ('IV', '127', '', 'Charcoal, bone. A fine black powder obtained by burning animal bones in a closed container. It consists primarily of calcium phosphate and carbon', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '128', '', 'Coke black', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '129', '', 'Chromium (III) oxide', null, null, null, 'all', null, null, 'free from chromate ion', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '130', '', 'Chromium (III) hydroxide', null, null, null, 'all', null, null, 'free from chromate ion', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '131', '', 'Cobalt Aluminum Oxide', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '132', '', 'Copper', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '133', '', 'Gold', null, null, null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E175)', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '134', '', 'Iron oxide', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '135', '', 'Iron Oxide red', null, null, null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E172)', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '136', '', 'Iron Oxide Yellow', null, null, null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E172)', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '137', '', 'Iron Oxide Black', null, null, null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E172)', false, '(EC) 2009/1223', '12/06/2026'),
  ('IV', '138', '', 'Ferric Ammonium Ferrocyanide', null, null, null, 'all', null, null, 'free from cyanide ions', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '139', '', 'Magnesium carbonate', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '140', '', 'Ammonium manganese(3+) diphosphate', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '141', '', 'Trimanganese bis(orthophosphate)', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '142', 'a', 'Silver (powder) [100 nm < particle diameter < 1 mm]', 'Lip products', 'and', null, 'specific', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E174)', false, '(EU) 2026/78', '15/01/2026'),
  ('IV', '142', 'b', 'Silver (powder) [100 nm < particle diameter < 1 mm]', 'Eye shadow', ': 0,2 %''', 0.2, 'specific', 'as_is', null, 'Purity criteria as set out in Commission Directive 95/45/EC (E174)', false, '(EU) 2026/78', '15/01/2026'),
  ('IV', '143', '', 'Titanium Dioxide/CI 77891', null, null, null, 'all', null, null, '— Purity criteria as set out in Commission Directive 95/45/E (E 171)
— Titanium dioxide in powder form containing 1 % or more of particles with aerodynamic diameter ≤ 10 μm, to be used in compliance with Annex III, No 321
(For use as a UV filter, see Annex VI, No 27)', false, '(EC) 2009/1223', '21/06/2021'),
  ('IV', '144', '', 'Zinc oxide', null, null, null, 'all', null, null, 'Not to be used in applications that may lead to exposure of the end-user''s lungs by inhalation.', false, '(EU) 2017/1413', '18/10/2021'),
  ('IV', '145', '', 'Riboflavin', null, null, null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E101)', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '146', '', 'Caramel', null, null, null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E150a-d)', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '147', '', 'Paprika extract, Capsanthin, capsorubin', null, null, null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E160c)', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '148', '', 'Beetroot red', null, null, null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E162)', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '149', '', 'Anthocyanins (Cyanidin, Peonidin, Malvidin, Delphinidin, Petunidin, Pelargonidin)', null, null, null, 'all', null, null, 'Purity criteria as set out in Commission Directive 95/45/EC (E163)', false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '150', '', 'Aluminium, zinc, magnesium and calcium stearates', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '18/10/2010'),
  ('IV', '151', '', 'Phenol, 4,4''-(3H-2,1-benzoxathiol-3-ylidene)bis[2-bromo-3-methyl-6-(1-methylethyl)-, S,S-dioxide', null, 'Rinse-off products', null, 'rinse_off', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '152', '', 'Phenol, 4,4''-(3H-2,1-benzoxathiol-3-ylidene)bis[2,6-dibromo-3-methyl-,S,S-dioxide', null, 'Rinse-off products', null, 'rinse_off', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('IV', '153', '', 'Sodium 4-[(4,5-dihydro-3-methyl-5-oxo-1-phenyl-1H-pyrazol-4-yl)azo]-3-hydroxynaphthalene-1-sulphonate', null, 'Not to be used in products applied on mucous membranes', null, 'all', null, null, null, false, '(EC) 2009/1223', '14/08/2020'),
  ('V', '1a', '', 'Salts of benzoic acid other than that listed under reference number 1 and esters of benzoic acid', null, '0.5% (acid)', 0.5, 'all', 'as_acid', null, null, false, '(EC) 2009/1223', '12/06/2026'),
  ('V', '1', 'a', 'Benzoic acid and its sodium salt', 'Rinse-off products, except oral care products', '2.5% (acid)', 2.5, 'rinse_off', 'as_acid', null, null, false, '(EC) 2009/1223', '25/10/2010'),
  ('V', '1', 'b', 'Benzoic acid and its sodium salt', 'Oral care products', '1.7% (acid)', 1.7, 'specific', 'as_acid', null, null, false, '(EC) 2009/1223', '25/10/2010'),
  ('V', '1', 'c', 'Benzoic acid and its sodium salt', 'Leave-on products', '0.5% (acid)', 0.5, 'leave_on', 'as_acid', null, null, false, '(EC) 2009/1223', '25/10/2010'),
  ('V', '2', '', 'Propionic acid and its salts', null, '2% (acid)', 2.0, 'all', 'as_acid', null, null, false, '(EC) 2009/1223', '16/10/2010'),
  ('V', '3', '', 'Salicylic acid and its salts', null, 'Salicylic acid: 0,5 % (acid)
Salicylic acid salts: 0,5 % (acid)', 0.5, 'all', 'as_acid', 'Salicylic acid:
Not to be used in products for children under 3 years of age.
Not to be used in oral products.
Not to be used in applications that may lead to exposure of the end-user''s lungs by inhalation.
Salicylic acid salts:
Not to be used in products for children under 3 years of age, except for shampoos.', 'Salicylic acid:
Not to be used for children under 3 years of age**
**Solely for products which might be used for children under 3 years of age.
Salicylic acid salts:
Not to be used for children under 3 years of age***
***Solely for products which might be used for children under 3 years of age and which remain in prolonged contact with the skin.', false, '(EU) 2019/1966', '27/07/2020'),
  ('V', '4', '', 'Hexa-2,4-dienoic acid and its salts', null, '0.6% (acid)', 0.6, 'all', 'as_acid', null, null, false, '(EC) 2009/1223', '16/10/2010'),
  ('V', '6', '', 'Moved or deleted', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '03/10/2016'),
  ('V', '7', 'a', 'Biphenyl-2-ol; 2-phenylphenol; 2-hydroxybiphenyl, Sodium 2-biphenylate', 'Rinse-off products', '0,2 % (as phenol', 0.2, 'rinse_off', 'other', 'When o-Phenylphenol and Sodium o-Phenylphenate are used together, the combined concentration (as phenol) shall not exceed 0,2 % in rinse-off and 0,15 % in leave-on products.
Not to be used in applications that may lead to exposure of the end-user''s lungs by inhalation. Not to be used in oral products.', 'Avoid contact with eyes.', false, '(EU) 2026/78', '15/01/2026'),
  ('V', '7', 'b', 'Biphenyl-2-ol; 2-phenylphenol; 2-hydroxybiphenyl, Sodium 2-biphenylate', 'Leave-on products', '0,15 % (as phenol)', 0.15, 'leave_on', 'other', 'When o-Phenylphenol and Sodium o-Phenylphenate are used together, the combined concentration (as phenol) shall not exceed 0,2 % in rinse-off and 0,15 % in leave-on products.
Not to be used in applications that may lead to exposure of the end-user''s lungs by inhalation. Not to be used in oral products.', 'Avoid contact with eyes.', false, '(EU) 2026/78', '15/01/2026'),
  ('V', '9', '', 'Inorganic sulphites and hydrogensulphites (5)', null, '0.2% (as free SO2)', 0.2, 'all', 'other', null, null, false, '(EC) 2009/1223', '16/10/2010'),
  ('V', '10', '', 'Moved or deleted', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '03/10/2016'),
  ('V', '11', '', 'Chlorobutanol', null, '0.5%', 0.5, 'all', 'as_is', 'Not to be used in aerosol dispensers (sprays)', 'Contains Chlorobutanol', false, '(EC) 2009/1223', '16/10/2010'),
  ('V', '12 a', '', 'Butyl 4-hydroxy­benzoate and its salts Propyl 4-hydroxy­benzoate and its salts', null, '0,14% (as acid) for the sum of the individual concentrations
- 0,8% (as acid) for mixtures of substances mentioned in entry 12 and 12a, here the sum of the individual concentrations of butyl and propylparaben and their salts does not exceed 0,14%', null, 'all', null, 'Not to be used in leave-on products designed for application on the nappy area of children under three years of age.', 'For leave-on products designed for children under three years of age: "Do not use on the nappy area"', false, '(EC) 2014/1004', '02/08/2021'),
  ('V', '12', '', '4-Hydroxybenzoic acid and its Methyl- and Ethyl-esters, and their salts', null, '0,4% (as acid) for single ester
0,8% (as acid) for mixtures of esters', null, 'all', null, null, null, false, '(EC) 2014/1004', '12/06/2026'),
  ('V', '13', '', '3-Acetyl-6-methylpyran-2,4(3H)-dione and its salts', null, '0.6% (as acid)', 0.6, 'all', 'as_acid', 'Not to be used in aerosol dispensers (sprays)', null, false, '(EC) 2009/1223', '16/10/2010'),
  ('V', '14', '', 'Formic acid and its sodium salt', null, '0.5% (as acid)', 0.5, 'all', 'as_acid', null, null, false, '(EC) 2009/1223', '16/10/2010'),
  ('V', '15', '', '3,3''-Dibromo-4,4''-hexamethylenedioxydibenzamidine and its salts (including isethionate)', null, '0.1%', 0.1, 'all', 'as_is', null, null, false, '(EC) 2009/1223', '16/10/2010'),
  ('V', '16', '', 'Thiomersal', 'Eye products', '0.007% (of Hg)
If mixed with other mercurial compounds authorized by this Regulation, the maximum concentration of Hg remains fixed at 0.007%', 0.007, 'specific', 'as_is', null, 'Contains Thiomersal', false, '(EC) 2009/1223', '16/10/2010'),
  ('V', '17', '', 'Phenylmercuric salts (including borate)', 'Eye products', '0.007% (of Hg) 
If mixed with other mercurial compounds authorized by this Directive, the maximum concentration of Hg remains fixed at 0.007%', 0.007, 'specific', 'as_is', null, 'Contains Phenylmercuric compounds', false, '(EC) 2009/1223', '16/10/2010'),
  ('V', '18', '', 'Undec-10-enoic acid and its salts', null, '0.2% (as acid)', 0.2, 'all', 'as_acid', null, null, false, '(EC) 2009/1223', '16/10/2010'),
  ('V', '19', '', '5-Pyrimidinamine, 1,3-bis(2-ethylhexyl)hexahydro-5-methyl', null, '0.1%', 0.1, 'all', 'as_is', null, null, false, '(EC) 2009/1223', '16/10/2010'),
  ('V', '20', '', '5-Bromo-5-nitro-1,3-dioxane', 'Rinse-off products', '0.1%', 0.1, 'rinse_off', 'as_is', 'Avoid formation of nitrosamines', null, false, '(EC) 2009/1223', '02/08/2021'),
  ('V', '21', '', 'Bronopol', null, '0.1%', 0.1, 'all', 'as_is', 'Avoid formation of nitrosamines', null, false, '(EC) 2009/1223', '02/08/2021'),
  ('V', '22', '', '2,4-Dichlorobenzyl alcohol', null, '0.15%', 0.15, 'all', 'as_is', null, null, false, '(EC) 2009/1223', '16/10/2010'),
  ('V', '23', '', '1-(4-Chlorophenyl)-3-(3,4-dichlorophenyl)urea', 'All cosmetic products, with the exception of mouthwash.', '0,2 %', 0.2, 'specific', 'as_is', 'Purity criteria:
3,3'',4,4''-Tetrachloroazobenzene ≤ 1 ppm
3,3'',4,4''-Tetrachloroazoxybenzene ≤ 1 ppm
Not to be used in toothpaste intended for children under 6 years of age.
Cosmetic products containing that substance that do not comply with the conditions may, provided that they comply with the conditions applicable on 23 April 2024, be placed on the Union market until 31 December 2024 and, if they have already been placed on the market before that date, continue to be made available on the Union market until 31 October 2025.', 'For toothpaste containing Triclocarban the following labelling is obligatory: ‘Not to be used for children under 6 years of age''.', false, '(EU) 2024/996', '04/04/2024'),
  ('V', '24', '', 'Chlorocresol', 'Not to be used in products applied on mucous membranes', '0.2%', 0.2, 'specific', 'as_is', null, null, false, '(EC) 2009/1223', '25/10/2010'),
  ('V', '25', '', '5-Chloro-2-(2,4-dichlorophenoxy)phenol', 'Toothpastes; Hand soaps; Body soaps/Shower gels; Deodorants (non-spray); Face powders and blemish concealers; Nail products for cleaning the fingernails and toenails before the application of artificial nail systems;', '0.3%', 0.3, 'specific', 'as_is', 'Not to be used in toothpaste intended for children under 3 years of age.
Cosmetic products containing that substance that do not comply with the conditions may, provided that they comply with the conditions applicable on 23 April 2024, be placed on the Union market until 31 December 2024 and, if they have already been placed on the market before that date, continue to be made available on the Union market until 31 October 2025.', 'For toothpaste containing Triclosan the following labelling is obligatory: ‘Not to be used for children under 3 years of age''.', false, '(EU) 2024/996', '04/04/2024'),
  ('V', '26', '', 'Chloroxylenol', null, '0.5%', 0.5, 'all', 'as_is', null, null, false, '(EC) 2009/1223', '16/10/2010'),
  ('V', '27', '', 'N,N''''-Methylenebis[N''-[3-(hydroxymethyl)-2,5-dioxoimidazolidin-4-yl]urea]', null, '0.6%', 0.6, 'all', 'as_is', null, null, false, '(EC) 2009/1223', '02/08/2021'),
  ('V', '28', '', 'Polyhexamethylene biguanide hydrochloride', null, '0.1%', 0.1, 'all', 'as_is', 'Not to be used in applications that may lead to exposure of the end-user''s lungs by inhalation', null, false, '(EU) 2019/831', '28/07/2020'),
  ('V', '29', '', '2-Phenoxyethanol', null, '1.0%', 1.0, 'all', 'as_is', null, null, false, '(EC) 2009/1223', '28/07/2020'),
  ('V', '30', '', 'Methenamine', null, '0.15%', 0.15, 'all', 'as_is', null, null, false, '(EC) 2009/1223', '02/08/2021'),
  ('V', '32', 'a', '1-(4-Chlorophenoxy)-1-(imidazol-1-yl)-3,3-dimethylbutan-2-one', 'Hair lotions', '0,2 %', 0.2, 'specific', 'as_is', null, null, false, '(EU) 2019/698', '28/07/2020'),
  ('V', '32', 'b', '1-(4-Chlorophenoxy)-1-(imidazol-1-yl)-3,3-dimethylbutan-2-one', 'Face creams', '0,2 %', 0.2, 'specific', 'as_is', null, null, false, '(EU) 2019/698', '28/07/2020'),
  ('V', '32', 'c', '1-(4-Chlorophenoxy)-1-(imidazol-1-yl)-3,3-dimethylbutan-2-one', 'Foot care products', '0,2 %', 0.2, 'specific', 'as_is', null, null, false, '(EU) 2019/698', '28/07/2020'),
  ('V', '32', 'd', '1-(4-Chlorophenoxy)-1-(imidazol-1-yl)-3,3-dimethylbutan-2-one', 'Rinse-off shampoo', '0,5 %', 0.5, 'specific', 'as_is', null, null, false, '(EU) 2019/698', '28/07/2020'),
  ('V', '33', '', '1,3-Bis(hydroxymethyl)-5,5-dimethylimidazolidine-2,4-dione', null, '0.6%', 0.6, 'all', 'as_is', null, null, false, '(EC) 2009/1223', '02/08/2021'),
  ('V', '34', '', 'Benzyl alcohol (7)', null, '1.0%', 1.0, 'all', 'as_is', null, null, false, '(EC) 2013/344', '26/07/2013'),
  ('V', '35', 'a', '1-Hydroxy-4-methyl-6-(2,4,4-trimethylpentyl)-2 pyridon and its monoethanolamine salt', 'Rinse-off products', '1.0%', 1.0, 'rinse_off', 'as_is', null, null, false, '(EC) 2009/1223', '16/10/2010'),
  ('V', '35', 'b', '1-Hydroxy-4-methyl-6-(2,4,4-trimethylpentyl)-2 pyridon and its monoethanolamine salt', 'Other products', '0.5%', 0.5, 'other', 'as_is', null, null, false, '(EC) 2009/1223', '16/10/2010'),
  ('V', '36', '', 'Moved or deleted', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '16/10/2010'),
  ('V', '37', '', '2,2''-Methylenebis(6-bromo-4-chlorophenol)', null, '0.1%', 0.1, 'all', 'as_is', null, null, false, '(EC) 2009/1223', '25/10/2010'),
  ('V', '38', '', '4-Isopropyl-m-cresol', null, '0.1%', 0.1, 'all', 'as_is', null, null, false, '(EC) 2009/1223', '16/10/2010'),
  ('V', '39', '', 'Mixture of 5-Chloro-2-methyl-isothiazol-3(2H)-one and 2-Methylisothiazol-3(2H)-one with magnesium chloride and magnesium nitrate', 'Rinse-off', '0.0015% (of a mixture in the ratio 3:1 of 5-Chloro-2-methyl-isothiazol-3(2H)-one and 2-Methylisothiazol-3(2H)-one', 0.0015, 'rinse_off', 'as_is', null, null, false, '(EC) 2014/1003', '28/09/2022'),
  ('V', '42', '', 'N,N''-bis(4-chlorophenyl)-3,12-diimino-2,4,11,13-tetraazatetradecanediamidine and its digluconate, diacetate and dihydrochloride', null, '0.3% (as chlorhexidine)', 0.3, 'all', 'other', null, null, false, '(EC) 2009/1223', '16/10/2010'),
  ('V', '43', '', '1-Phenoxypropan-2-ol (8)', 'Only for rinse-off products', '1.0%', 1.0, 'rinse_off', 'as_is', null, null, false, '(EC) 2009/1223', '09/11/2010'),
  ('V', '44', '', 'Alkyl (C12-C22) trimethyl ammonium bromide and chloride', null, '0.1%', 0.1, 'all', 'as_is', null, null, false, '(EU) 2014/866', '15/01/2015'),
  ('V', '45', '', '4,4-Dimethyl-1,3-oxazolidine', null, '0.1%', 0.1, 'all', 'as_is', 'pH > 6', null, false, '(EC) 2009/1223', '16/10/2010'),
  ('V', '46', '', 'N-(Hydroxymethyl)-N-(dihydroxymethyl-1,3-dioxo-2,5-imidazolidinyl-4)-N''-(hydroxymethyl)urea', null, '0.5%', 0.5, 'all', 'as_is', null, null, false, '(EC) 2009/1223', '02/08/2021'),
  ('V', '47', '', 'Benzenecarboximidamide, 4,4''-(1,6-hexanediylbis(oxy))bis-, and its salts (including isothionate and p-hydroxybenzoate)', null, '0.1%', 0.1, 'all', 'as_is', null, null, false, '(EC) 2009/1223', '25/10/2010'),
  ('V', '48', '', 'Glutaraldehyde (Pentane-1,5-dial)', null, '0.1%', 0.1, 'all', 'as_is', 'Not to be used in aerosols (sprays)', 'Contains glutaral (9)', false, '(EC) 2009/1223', '25/10/2010'),
  ('V', '49', '', '5-Ethyl-3,7-dioxa-1-azabicyclo[3.3.0] octane', null, '0.3%', 0.3, 'all', 'as_is', 'Not to be used in oral products and in products applied on mucous membranes', null, false, '(EC) 2009/1223', '02/08/2021'),
  ('V', '50', '', '3-(p-Chlorophenoxy)-propane-1,2-diol', null, '0.3%', 0.3, 'all', 'as_is', null, null, false, '(EC) 2009/1223', '16/10/2010'),
  ('V', '51', '', 'Sodium hydroxymethylamino acetate', null, '0.5%', 0.5, 'all', 'as_is', 'Not to be used if the maximum theoretical concentration of releasable formaldehyde, irrespective of the source, if the mixture as placed on the market is ≥ 0,1 % w/w', null, false, '(EU) 2021/1902', '04/11/2021'),
  ('V', '52', '', 'Silver chloride deposited on titanium dioxide', null, '0.004% (as AgCl)', 0.004, 'all', 'other', '20% AgCl (w/w) on TiO2.
Not to be used in products for children under 3 years of age, in oral products and in eye and lip products', null, false, '(EC) 2009/1223', '16/10/2010'),
  ('V', '53', '', 'Benzenemethanaminium, N,N-dimethyl-N-[2-[2-[4-(1,1,3,3,-tetramethylbutyl)phenoxy]ethoxy]ethyl]-, chloride', 'a) Rinse-off products
b) Leave-on products other than oral products', '0.1%', 0.1, 'specific', 'as_is', null, null, false, '(EC) 2009/1223', '16/10/2010'),
  ('V', '54', '', 'Benzalkonium chloride, bromide and saccharinate (10)', null, '0.1% (as benzalkonium chloride)', 0.1, 'all', 'other', null, 'Avoid contact with eyes', false, '(EC) 2009/1223', '16/10/2010'),
  ('V', '55', '', 'Methanol, (phenylmethoxy)', 'Rinse-off products', '0.15%', 0.15, 'rinse_off', 'as_is', null, null, false, '(EC) 2009/1223', '02/08/2021'),
  ('V', '56', 'a', '3-Iodo-2-propynylbutylcarbamate', 'Rinse-off products', '0.02%', 0.02, 'rinse_off', 'as_is', 'Not to be used in oral and lip products
a) Not to be used in products for children under 3 years of age, except in bath products / shower gels and shampoos
b) Not to be used in body lotion and body cream (13)
b) and c) Not to be used in products for children under 3 years of age', 'a) Not to be used for children under three years of age (11)
b) and c) Not to be used for children under three years of age (12)', false, '(EC) 2009/1223', '16/10/2010'),
  ('V', '56', 'b', '3-Iodo-2-propynylbutylcarbamate', 'Leave-on products', '0.01%', 0.01, 'leave_on', 'as_is', 'Not to be used in oral and lip products
a) Not to be used in products for children under 3 years of age, except in bath products / shower gels and shampoos
b) Not to be used in body lotion and body cream (13)
b) and c) Not to be used in products for children under 3 years of age', 'a) Not to be used for children under three years of age (11)
b) and c) Not to be used for children under three years of age (12)', false, '(EC) 2009/1223', '16/10/2010'),
  ('V', '56', 'c', '3-Iodo-2-propynylbutylcarbamate', 'Deodorants/antiperspirants', '0.0075%', 0.0075, 'specific', 'as_is', 'Not to be used in oral and lip products
a) Not to be used in products for children under 3 years of age, except in bath products / shower gels and shampoos
b) Not to be used in body lotion and body cream (13)
b) and c) Not to be used in products for children under 3 years of age', 'a) Not to be used for children under three years of age (11)
b) and c) Not to be used for children under three years of age (12)', false, '(EC) 2009/1223', '16/10/2010'),
  ('V', '57', '', '2-Methyl-2H-isothiazol-3-one', null, '0,0015 % Rinse-off products', 0.0015, 'rinse_off', 'as_is', null, null, false, '(EU) 2017/1224', '27/07/2020'),
  ('V', '58', 'a', 'Ethyl-N-alpha-dodecanoyl-L-arginate hydrochloride', 'Mouthwashes', '0,15 %', 0.15, 'specific', 'as_is', '(a) Not to be used in preparations for children under 10 years of age
(b) Not to be used in lip products, oral products (other than mouthwashes), and spray products', '(a) Not to be used for children under 10 years of age', false, '(EU) 2016/1121', '27/07/2020'),
  ('V', '58', 'b', 'Ethyl-N-alpha-dodecanoyl-L-arginate hydrochloride', 'Other products', '0,4 %', 0.4, 'other', 'as_is', '(a) Not to be used in preparations for children under 10 years of age
(b) Not to be used in lip products, oral products (other than mouthwashes), and spray products', '(a) Not to be used for children under 10 years of age', false, '(EU) 2016/1121', '27/07/2020'),
  ('V', '59', '', '1,2,3-Propanetricarboxylic acid, 2-hydroxy-, monohydrate and 1,2,3-Propanetricarboxylic acid, 2-hydroxy-silver(1+) salt, monohydrate', null, '0,2% corresponding to 0,0024% of silver', null, 'all', null, 'Not to be used in oral producrs and eye products', null, false, '(EU) 2014/866', '06/08/2020'),
  ('V', '60', '', '4-(3-ethoxy-4-hy­droxyphenyl)bu­tan-2-one', 'Allowed for use as a preservative in rinse off, oral care and leave-on cosmetic products at a maximum concentration of 0,7 % in ready for use preparation.', '0.7 %', 0.7, 'specific', 'as_is', null, null, false, '(EC) 2019/1858', '27/07/2020'),
  ('V', '61', 'a', 'Silver zinc zeolite', 'Deodorant spray', 'and', null, 'specific', null, 'For (a) and (b) the silver content in Ammonium Silver Zinc Aluminium Silicate must not exceed 2,5 %.', null, false, '(EU) 2026/909', '06/05/2026'),
  ('V', '61', 'b', 'Silver zinc zeolite', 'Powder foundation', '1 %', 1.0, 'specific', 'as_is', 'For (a) and (b) the silver content in Ammonium Silver Zinc Aluminium Silicate must not exceed 2,5 %.', null, false, '(EU) 2026/909', '06/05/2026'),
  ('VI', '2', '', 'N,N,N-Trimethyl-4-(2-oxoborn-3-ylidenemethyl) anilinium methyl sulphate', null, '6%', 6.0, 'all', 'as_is', null, null, false, '(EC) 2009/1223', '15/10/2010'),
  ('VI', '3', '', 'Benzoic acid, 2-hydroxy-, 3,3,5-trimethylcyclohexyl ester / Homosalate', 'Face products with the exception of propellent spray products', '7,34 %', 7.34, 'specific', 'as_is', 'From 1 January 2025 cosmetic products containing that substance and not complying with the conditions shall not be placed on the Union market. From 1 July 2025 cosmetic products containing that substance and not complying with the conditions shall not be made available on the Union market.', null, false, '(EC) 2009/1223', '11/11/2022'),
  ('VI', '4', 'a', '2-Hydroxy-4-methoxybenzophenone / Oxybenzone', 'Face products, hand products, and lip products, excluding propellant and pump spray products', '6%', 6.0, 'specific', 'as_is', 'a) If used at 0,5 % to protect product formulation, the levels used as UV filter must not exceed 5,5 %.
b) If used at 0,5 % to protect product formulation, the levels used as UV filter must not exceed 1,7 %.', 'For a) and b): Contains Benzophenone-3 (*) 
Footnote (*): Not required if concentration is 0,5 % or less and when it is used only for product protection purposes.', false, '(EU) 2022/1176', '29/07/2024'),
  ('VI', '4', 'b', '2-Hydroxy-4-methoxybenzophenone / Oxybenzone', 'Body products, including propellant and pump spray products', '2,2%', 2.2, 'specific', 'as_is', 'a) If used at 0,5 % to protect product formulation, the levels used as UV filter must not exceed 5,5 %.
b) If used at 0,5 % to protect product formulation, the levels used as UV filter must not exceed 1,7 %.', 'For a) and b): Contains Benzophenone-3 (*) 
Footnote (*): Not required if concentration is 0,5 % or less and when it is used only for product protection purposes.', false, '(EU) 2022/1176', '29/07/2024'),
  ('VI', '4', 'c', '2-Hydroxy-4-methoxybenzophenone / Oxybenzone', 'Other products', '0,5%
Footnote 1: However, cosmetic products containing ''2-Hydroxy-4-methoxy-benzophenone/Oxybenzone'' and complying with the restrictions set out in Regulation (EC) No 1223/2009 as applicable on 27 July 2022 may be placed on the Union market until 28 January 2023 and be made available on the Union market until 28 July 2023.', 0.5, 'other', 'other', 'a) If used at 0,5 % to protect product formulation, the levels used as UV filter must not exceed 5,5 %.
b) If used at 0,5 % to protect product formulation, the levels used as UV filter must not exceed 1,7 %.', 'For a) and b): Contains Benzophenone-3 (*) 
Footnote (*): Not required if concentration is 0,5 % or less and when it is used only for product protection purposes.', false, '(EU) 2022/1176', '29/07/2024'),
  ('VI', '5', '', 'Moved or deleted', null, null, null, 'all', null, null, null, false, '(EC) 2009/1223', '03/10/2016'),
  ('VI', '6', '', '2-Phenylbenzimidazole-5-sulphonic acid and its potassium, sodium and triethanolamine salts / Ensulizole', null, '8%(as acid)', 8.0, 'all', 'as_acid', null, null, false, '(EC) 2009/1223', '08/03/2011'),
  ('VI', '7', '', '3,3''-(1,4-Phenylenedimethylene) bis (7,7-dimethyl-2-oxobicyclo-[2.2.1] hept-1-ylmethanesulfonic acid) and its salts / Ecamsule', null, '10%(as acid)', 10.0, 'all', 'as_acid', null, null, false, '(EC) 2009/1223', '26/10/2010'),
  ('VI', '8', '', '1-(4-tert-Butylphenyl)-3-(4-methoxyphenyl) propane-1,3-dione / Avobenzone', null, '5%', 5.0, 'all', 'as_is', null, null, false, '(EC) 2009/1223', '15/10/2010'),
  ('VI', '9', '', 'alpha-(2-Oxoborn-3-ylidene)toluene-4-sulphonic acid and its salts', null, '6%(as acid)', 6.0, 'all', 'as_acid', null, null, false, '(EC) 2009/1223', '26/10/2010'),
  ('VI', '10', 'a', '2-Cyano-3,3-diphenyl acrylic acid 2-ethylhexyl ester / Octocrilene', 'Propellant spray products', '9%', 9.0, 'specific', 'as_is', null, null, false, '(EU) 2022/1176', '31/01/2023'),
  ('VI', '10', 'b', '2-Cyano-3,3-diphenyl acrylic acid 2-ethylhexyl ester / Octocrilene', 'Other products', '10%
Footnote (*3): Benzophenone as an impurity and/or degradation product of Octocrylene shall be kept at trace level.', 10.0, 'other', 'other', null, null, false, '(EU) 2022/1176', '31/01/2023'),
  ('VI', '11', '', 'Polymer of N-{(2 and 4)-[(2-oxoborn-3-ylidene)methyl]benzyl}acrylamide', null, '6%', 6.0, 'all', 'as_is', null, null, false, '(EC) 2009/1223', '26/10/2010'),
  ('VI', '12', '', '2-Ethylhexyl 4-methoxycinnamate / Octinoxate', null, '10%', 10.0, 'all', 'as_is', null, null, false, '(EC) 2009/1223', '18/07/2019'),
  ('VI', '13', '', 'Ethoxylated Ethyl-4-Aminobenzoate', null, '10%', 10.0, 'all', 'as_is', null, null, false, '(EC) 2009/1223', '15/10/2010'),
  ('VI', '14', '', 'Isopentyl-4-methoxycinnamate / Amiloxate', null, '10%', 10.0, 'all', 'as_is', null, null, false, '(EC) 2009/1223', '15/10/2010'),
  ('VI', '15', '', '2,4,6-Trianilino-(p-carbo-2''-ethylhexyl-1''-oxy)-1,3,5-triazine', null, '5%', 5.0, 'all', 'as_is', null, null, false, '(EC) 2009/1223', '15/10/2010'),
  ('VI', '16', '', 'Phenol, 2-(2H-Benzotriazol-2-yl)-4-Methyl-6-(2-Methyl-3-(1,3,3,3-Tetramethyl-1-(Trimethylsilyl)Oxy)-Disiloxanyl)Propyl', null, '15%', 15.0, 'all', 'as_is', null, null, false, '(EC) 2009/1223', '08/03/2011'),
  ('VI', '17', '', 'Benzoic acid, 4,4-{[6-[[[(1,1-dimethylethyl)amino]carbonyl]phenyl]amino]-1,3-5-triazine-2,4-diyl]diimino}bis-, bis(2-ethylhexyl)ester / Iscotrizinol', null, '10%', 10.0, 'all', 'as_is', null, null, false, '(EC) 2009/1223', '26/10/2010'),
  ('VI', '20', '', '2-Ethylhexyl salicylate / Octisalate)', null, '5%', 5.0, 'all', 'as_is', null, null, false, '(EC) 2009/1223', '08/03/2011'),
  ('VI', '21', '', '2-Ethylhexyl 4-(dimethylamino)benzoate / Padimate O (USAN:BAN)', null, '8%', 8.0, 'all', 'as_is', null, null, false, '(EC) 2009/1223', '26/10/2010'),
  ('VI', '22', '', '2-Hydroxy-4-methoxybenzophenone-5-sulfonic acid (Benzophenone-5) and its sodium salt / Sulisobenzone', null, '5%(as acid)', 5.0, 'all', 'as_acid', null, null, false, '(EC) 2009/1223', '15/10/2010'),
  ('VI', '23a', '', 'Methylene Bis-Benzotriazolyl Tetramethylbutylphenol (nano)', null, '10 %(*)
(*) In case of combined use of Methylene Bis-Benzotriazolyl Tetramethylbutylphenol and Methylene Bis-Benzotriazolyl Tetramethylbutylphenol (nano), the sum shall not exceed the limit given in column g.''.', 10.0, 'all', 'as_is', 'Not to be used in applications that may lead to exposure of the end user''s lungs by inhalation. 
Only nanomaterials having the following characteristics are allowed: 
— Purity ≥ 98,5 %, with 2,2′-methylene-bis- (6(2H-benzotriazol-2-yl)-4-(isooctyl)phenol) isomer fraction not exceeding 1,5 %;
— Solubility < 5 ng/L in water at 25 °C; — Partition coefficient (Log Pow): 12,7 at 25 °C; 
— Uncoated;
 — Median particle size D50 (50 % of the number below this diameter): ≥ 120 nm of mass distribution and/or ≥ 60 nm of number size distribution.', null, false, '(EU) 2018/885', '06/08/2020'),
  ('VI', '23', '', '2,2''-Methylene bis(6-(2H-benzotriazol-2-yl)-4-(1,1,3,3-tetramethylbutyl)phenol) / Bisoctrizole', null, '10%', 10.0, 'all', 'as_is', null, null, false, '(EU) 2018/885', '27/07/2020'),
  ('VI', '24', '', 'Sodium salt of 2,2''-bis(1,4-phenylene)-1H-benzimidazole-4,6-disulfonic acid / Bisdisulizole disodium (USAN)', null, '10%(as acid)', 10.0, 'all', 'as_acid', null, null, false, '(EC) 2009/1223', '26/10/2010'),
  ('VI', '25', '', '2,2''-(6-(4-Methoxyphenyl)-1,3,5-triazine-2,4-diyl)bis(5-((2-ethylhexyl)oxy)phenol) / Bemotrizinol', null, '10%', 10.0, 'all', 'as_is', null, null, false, '(EC) 2009/1223', '08/03/2011'),
  ('VI', '26', '', 'Dimethicodiethylbenzalmalonate', null, '10%', 10.0, 'all', 'as_is', null, null, false, '(EC) 2009/1223', '15/10/2010'),
  ('VI', '27a', '', 'Titanium dioxide (nano)', null, '25%
- In case of combined use of Titanium Dioxide and Titanium Dioxide (nano), the sum shall not exceed the limit of 25%.', 25.0, 'all', 'as_is', null, 'Not to be used in applications that may lead to exposure of the end-user''s lungs by inhalation 
Only nanomaterials having the following characteristics are allowed: 
— purity ≥ 99 %,
— rutile form, or rutile with up to 5 % anatase, with crystalline structure and physical appearance as clusters of spherical, needle, or lanceolate shapes, 
— median particle size based on number size distribution ≥ 30 nm, 
— aspect ratio from 1 to 4,5, and volume specific surface area ≤ 460 m2/cm3, 
— coated with Silica, Hydrated Silica, Alumina, Aluminium Hydroxide, Aluminium Stearate, Stearic Acid, Trimethoxycaprylylsilane, Glycerin, Dimethicone, Hydrogen Dimethicone, Simethicone;
or coated with one of the follow­ing combinations: 
—Silica at a maximum concen­tration of 16 % and Cetyl Phosphate at a maximum concentration of 6 %,
—Alumina at a maximum con­centration of 7 % and Manga­nese Dioxide at a maximum concentration of 0,7 % (not to be used in lip products), —Alumina at a maximum con­centration of 3 % and Triethoxycaprylylsilane at a maximum concentration of 9 %, 
— photocatalytic activity ≤ 10 % compared to corresponding non-coated or non-doped re­ference, 
— nanoparticles are photostable in the final formulation.
Wording of conditions of use and warnings:
For face products containing Tita­nium Dioxide (nano) coated with the combination Alumina and Manganese Dioxide: Not to be used on the lips.', false, '(EU) 2019/1857', '28/07/2020'),
  ('VI', '27', '', 'Titanium Dioxide', null, '25%*
*: In case of combined use of Titanium Dioxide and Titanium Dioxide (nano), the sum shall not exceed the limit given in column g (Maximum concen­tration in ready for use preparation)', 25.0, 'all', 'as_is', 'Titanium dioxide in powder form containing 1 % or more of particles with aerodynamic diameter ≤ 10 μm, to be used in compliance with Annex III, No 321. For the product types under letter (c) of column (f) in Annex III, No 321, the maximum concentration in ready for use preparation provided in column (g) of this entry applies.
(For use as a colourant, see Annex IV, No 143)', null, false, '(EC) 2009/1223', '21/06/2021'),
  ('VI', '28', '', 'Benzoic acid, 2-[4-(diethylamino)-2-hydroxybenzoyl]-, hexylester', null, '10%', 10.0, 'all', 'as_is', 'Di-n-hexyl phthalate (DnHexP) as an unavoidable trace impurity in DHHB must not exceed 10 ppm.', null, false, '(EU) 2026/909', '06/05/2026'),
  ('VI', '29', '', '1,3,5-Triazine, 2,4,6-tris(1,1''-biphenyl)-4-yl-, including as nanomaterial', null, '10%', 10.0, 'all', 'as_is', 'Not to be used in sprays.
Only nanomaterials having the folloing characteristics are allowed:
- Median primary particle size >80 nm;
- Purity ≥ 98%; 
- Uncoated', null, false, '(EU) 2014/866', '10/10/2016'),
  ('VI', '30a', '', 'Zinc oxide (nano)', null, '25%
- In case of combined use of zinc oxide and zinc oxide (nano), the sum shall not exceed the limit of 25%', 25.0, 'all', 'as_is', null, 'Not to be used in applications that may lead to exposure of the end-user''s lungs by inhalation. 
Only nanomaterials having the following characteristics are allowed: 
— purity ≥ 96 %, with wurtzite crystalline structure and physical appearance as clusters that are rod-like, star-like and/or isometric shapes, with impurities consisting only of carbon dioxide and water, whilst any other impurities are less than 1 % in total, 
— median diameter of the particle number size distribution D50 (50 % of the number below this diameter) > 30 nm and D1 (1 % below this size) > 20 nm, 
— water solubility < 50 mg/L 
—uncoated, or coated with triethoxycaprylylsilane, dimethicone, dimethoxydiphenylsilanetriethoxycaprylylsilane cross- polymer, or octyl triethoxy silane.', false, '(EU) 2016/621', '01/03/2019'),
  ('VI', '30', '', 'Zinc oxide', null, '25%
- In case of combined use of zinc oxide and zinc oxide (nano), the sum shall not exceed the limit of 25%', 25.0, 'all', 'as_is', null, 'Not to be used in applications that may lead to exposure of the end-user''s lungs by inhalation.', false, '(EU) 2016/621', '13/09/2016'),
  ('VI', '31', '', '3,3′-(1,4-Phenylene)bis(5,6-diphenyl-1,2,4-triazine)', null, '5%', 5.0, 'all', 'as_is', 'Not to be used in applications that may lead to exposure of the end user''s lungs by inhalation.', null, false, '(EU) 2019/680', '22/09/2021'),
  ('VI', '32', '', '2-ethoxyethyl (2Z)-2-cyano-2-[3-(3-methoxypropylamino) cyclohex-2-en-1-ylidene]acetate', null, '3%', 3.0, 'all', 'as_is', 'Not to be used in applications that may lead to exposure of the end-user''s lungs by inhalation
- Do not use with nitrosating agents
- Maximum nitrosamine content: 50 μg/kg
- Keep in nitrite-free containers', null, false, '(EU) 2020/1684', '24/11/2020'),
  ('VI', '33', '', '1,1''-(1,4-piperazinediyl)bis[1-[2-[4-(diethylamino)-2-hydroxybenzoyl]phenyl]-methanone', null, '10 %
(In case of combined use of Bis-(Diethylaminohydroxybenzoyl Benzoyl) Piperazine and Bis-(Diethylaminohydroxybenzoyl Benzoyl) Piperazine (nano), the sum shall not exceed 10 %).', 10.0, 'all', 'as_is', null, null, false, '(EU) 2022/2195', '27/11/2022'),
  ('VI', '34', '', '1,1''-(1,4-piperazinediyl)bis[1-[2-[4-(diethylamino)-2-hydroxybenzoyl]phenyl]-methanone', null, '10 %
(In case of combined use of Bis-(Diethylaminohydroxybenzoyl Benzoyl) Piperazine and Bis-(Diethylaminohydroxybenzoyl Benzoyl) Piperazine (nano), the sum shall not exceed 10 %).', 10.0, 'all', 'as_is', 'Only nanomaterials having the following characteristics are allowed:
— Purity ≥ 97 %
—Median particle size D50 (50 % of the number below this diameter): ≥ 50 nm of number size distribution.
Not to be used in applications that may lead to exposure of the end user''s lungs by inhalation.', null, false, '(EU) 2022/2195', '27/11/2022'),
  ('II', '167', '', '4-Aminobenzoic acid and its esters, with the free amino group', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '213', '', 'Iodine', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '260', '', 'Oestrogens', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '296', '', 'Gold salts', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '301', '', 'Datura stramonium L. and its galenical preparations', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '307', '', 'Sulphonamides (sulphanilamide and its derivatives obtained by substitution of one or more H-atoms of the -NH2 groups) and their salts', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '335', '', 'Ergocalciferol (INN) and Cholecalciferol (vitamins D2 and D3)', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '344', '', 'Morpholine and its salts', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '358', '', 'Furocoumarines (e.g. trioxysalen (INN), 8-methoxypsoralen, 5-methoxypsoralen) except for normal content in natural essences used. 
In sun protection and in bronzing products, furocoumarines shall be below 1 mg/kg', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '360', '', 'Safrole, except for normal content in the natural essences used and provided that the concentration does not exceed: 
100 ppm in the finished cosmetic product, 50 ppm in products for dental and oral hygiene, and provided that Safrole is not present in toothpastes intended specifically for children', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '372', '', '6-(Piperidinyl)-2,4-pyrimidinediamine-3-oxide (Minoxidil (INN)) and its salts', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '391', '', 'Zirconium and its compounds, with the exception of the substances listed under reference number 50 in Annex III, and the zirconium lakes, pigments or salts of the colouring agents when listed Annex IV', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '395', '', 'Hydroxy-8-quinoline and its sulphate bis(8-hydroxyquinolinium) sulphate, except for the uses of the sulphate provided for in entry 51 of Annex III', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '411', '', 'Secondary alkyl- and alkanolamines and their salts', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '416', '', 'Cells, tissues or products of human origin', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '419', '', 'Category 1 material and Category 2 material as defined in Articles 4 and 5 respectively of Regulation (EC) No 1774/2002 of the European Parliament and of the Council (3), and ingredients derived therefrom', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '904', '', 'Petrolatum, except if the full refining history is known and it can be shown that the substance from which it is produced is not a carcinogen', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1136', '', 'Peru balsam (INCI name: Myroxylon pereirae), when used as a fragrance ingredient', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1234', '', 'PEG-3,2'',2''-di-p-phenylenediamine', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1329', '', '4-[(4-Aminophenyl)(4-iminocyclohexa-2,5-dien-1-ylidene)methyl]-o-toluidine (CAS 3248-93-9; EINECS 221-832-2) and its hydrochloride salt (Basic Violet 14; CI 42510) (CAS 632-99-5; EINECS 211-189-6) when used as a substance in hair dye products', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1330', '', '4-(2,4-Dihydroxyphenylazo)benzensulphonic acid (CAS 2050-34-2; EINECS 218-087-0) and its sodium salt (Acid Orange 6; CI 14270) (CAS 547-57-9; EINECS 208-924-8) when used as substance in hair dye products', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1331', '', '3-Hydroxy-4-(phenylazo)-2-naphthoic acid and its calcium salt (Pigment Red 64:1; CI 15800) when used as a substance in hair dye products', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1332', '', '2-(6-Hydroxy-3-oxo-(3H)xanthen-9-yl)benzoic acid; Fluorescein and its disodium salt (Acid Yellow 73 sodium salt; CI 45350), when used as a substance in hair dye products', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1333', '', '4'',5''-Dibromo-3'',6''-dihydroxyspiro[isobenzofuran-1(3H),9''-[9H]xanthene]-3-one; 4'',5''-Dibromofluorescein; (Solvent Red 72) and its disodium salt (CI 45370) when used as a substance in hair dye products', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1337', '', '2'',4'',5'',7''-Tetraiodofluorescein, its disodium salt (Acid Red 51; CI 45430) and its aluminium salt (Pigment Red 172 Aluminium lake) when used as a substance in hair dye products', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1339', '', '1,4-Dihydroxybenzene (Hydroquinone), with the exception of entry 14 in Annex III', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1340', '', '[4-[[4-Anilino-1-naphthyl][4-(dimethylamino)phenyl]methylene]cyclohexa-2,5-dien-1-ylidene]dimethylammonium chloride (Basic Blue 26; CI 44045) when used as a substance in hair dye products', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1342', '', 'Trisodium tris[5,6-dihydro-5-(hydroxyimino)-6-oxonaphthalene-2-sulphonate(2-)-N5,O6]ferrate(3-); (Acid Green 1; CI 10020) when used as a substance in hair dye products', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1343', '', '4-(Phenylazo)resorcinol (Solvent Orange 1; CI 11920) and its salts, when used as a substance in hair dye products', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1344', '', '4-[(4-Ethoxyphenyl)azo]naphthol (Solvent Red 3; CI 12010) and its salts, when used as a substance in hair dye products', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1345', '', '1-[(2-Chloro-4-nitrophenyl)azo]-2-naphthol (Pigment Red 4; CI 12085) and its salts when used as a substance in hair dye products', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1346', '', '3-Hydroxy-N-(o-tolyl)-4-[(2,4,5-trichlorophenyl)azo]naphthalene-2-carboxamide (Pigment Red 112; CI 12370) and its salts when used as a substance in hair dye products', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1347', '', 'N-(5-Chloro-2,4-dimethoxyphenyl)-4-[[5-[(diethylamino)sulphonyl]-2-methoxyphenyl]azo]-3-hydroxynaphthalene-2-carboxamide (Pigment Red 5; CI 12490) and its salts when used as a substance in hair dye products', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1348', '', 'Disodium 4-[(5-chloro-4-methyl-2-sulphonatophenyl)azo]-3-hydroxy-2-naphthoate (Pigment Red 48; CI 15865) when used as a substance in hair dye products', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1349', '', 'Calcium 3-hydroxy-4-[(1-sulphonato-2-naphthyl)azo]-2-naphthoate (Pigment Red 63:1; CI 15880) when used as a substance in hair dye products', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1350', '', 'Trisodium 3-hydroxy-4-(4''-sulphonatonaphthylazo)naphthalene-2,7-disulphonate (Acid Red 27; CI 16185) when used as a substance in hair dye products', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1351', '', '2,2''-[(3,3''-Dichloro[1,1''-biphenyl]-4,4''-diyl)bis(azo)]bis[N-(2,4-dimethylphenyl)-3-oxobutyramide] (Pigment Yellow 13; CI 21100) when used as a substance in hair dye products', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1352', '', '2,2''-[Cyclohexylidenebis[(2-methyl-4,1-phenylene)azo]]bis[4-cyclohexylphenol] (Solvent Yellow 29; CI 21230) when used as a substance in hair dye products', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1353', '', '1-((4-Phenylazo)phenylazo)-2-naphthol (Solvent Red 23; CI 26100) when used as a substance in hair dye products', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1354', '', 'Tetrasodium 6-amino-4-hydroxy-3-[[7-sulphonato-4-[(4-sulphonatophenyl)azo]-1-naphthyl]azo]naphthalene-2,7-disulphonate (Food Black 2; CI 27755) when used as a substance in hair dye products', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1355', '', 'Ethanaminium, N-(4-((4-diethylamino)phenyl)(2,4-disulfophenyl)methylene)-2,5-cyclohexadien-1-ylidene)-N-ethyl-, hydroxide, inner salt, sodium salt (Acid Blue 1; CI 42045) when used as a substance in hair dye products', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1357', '', 'Benzenemethanaminium, N-ethyl-N-(4-((4-(ethyl((3-sulfophenyl)methyl)amino)phenyl)(4-hydroxy-2-sulfophenyl)methylene)-2,5-cyclohexadien-1-ylidene)-3-sulfo-, hydroxide, inner salt, disodium salt (Fast Green FCF; CI 42053) when used as a substance in hair dye products', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1359', '', 'Nigrosine (CI 50420) when used as a substance in hair dye products', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1362', '', 'Trisodium 8-hydroxypyrene-1,3,6-trisulphonate (Solvent Green 7; CI 59040) when used as a substance in hair dye products', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1364', '', '1,4-bis(p-Tolylamino)anthraquinone (Solvent Green 3; CI 61565) when used as a substance in hair dye products', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1365', '', '6-Chloro-2-(6-chloro-4-methyl-3-oxobenzo[b]thien-2(3H)-ylidene)-4-methylbenzo[b]thiophene-3(2H)-one (VAT Red 1; CI 73360) when used as a substance in hair dye products', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1366', '', '5,12-Dihydroquino[2,3-b]acridine-7,14-dione (Pigment Violet 19; CI 73900) when used as a substance in hair dye products', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1367', '', '(29H,31H-Phthalocyaninato(2-)-N29,N30,N31,N32)copper (Pigment Blue 15; CI 74160) when used as a substance in hair dye products', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1368', '', 'Disodium [29H,31H-phthalocyaninedisulphonato(4-)-N29,N30,N31,N32]cuprate(2-) (Direct Blue 86; CI 74180) when used as a substance in hair dye products', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1369', '', 'Polychloro copper phthalocyanine (Pigment Green 7; CI 74260) when used as a substance in hair dye products', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1379', '', '3-Benzylidene camphor', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1380', '', '3 and 4-(4-Hydroxy-4-methylpentyl)cyclohex-3-ene-1-carbaldehyde A', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1385', '', 'Cis-1-(3-chloroallyl)-3,5,7- triaza-1-azoniaadamantane chloride (cis-CTAC)', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1387', '', '2-Chloracetamide', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1388', '', 'Octamethylcyclotetrasiloxane; D4', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1391', '', 'Acetaldehyde; ethanal', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1393', '', 'N-Methyl-2-pyrrolidone; 1-methyl-2-pyrrolidone', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1396', '', 'Borates, tetraborates, octaborates and boric acid salts and esters, including:
Disodium octaborate anhydrous [1]
Disodium octaborate tetrahydrate [2]
2-Aminoethanol, monoester with boric acid [3]
2-Hydroxypropyl ammonium dihydrogen orthoborate [4]
Potassium borate, boric acid potassium salt [5]
Trio', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1397', '', 'Perboric acid (H3BO2(O2)), monosodium salt trihydrate [1]
Perboric acid, sodium salt, tetrahydrate [2]
Perboric acid (HBO(O2)), sodium salt, tetrahydrate [3]
Sodium peroxoborate, hexahydrate [4]
Sodium perborate [5]
Sodium peroxometaborate; sodium peroxoborate [6]
Perboric acid, sodium salt [7]
Perb', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1473', '', '2,3-Epoxypropyltrimethylammonium chloride; glycidyl trimethylammonium chloride', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1491', '', '2-Ethylhexyl-2-ethylhexanoate', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1533', '', '4,4''-Methylenediphenyl diisocyanate; diphenylmethane-4,4''-diisocyanate [1];
2,2''-Methylenediphenyl diisocyanate; diphenylmethane-2,2''-diisocyanate [2];
o-(p-Isocyanatobenzyl)phenyl isocyanate; diphenylmethane-2,4''-diisocyanate [3];
Methylenediphenyl diisocyanate [4]', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1549', '', '4-tert-Butylbenzoic acid', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1562', '', 'N-Ethyl-2-pyrrolidone; 1-ethylpyrrolidin-2-one', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1565', '', 'Vinyl acetate', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1575', '', 'Styrene', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1576', '', 'Tetrahydro-2-furylmethanol; tetrahydrofurfuryl alcohol', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1579', '', 'Methanediol; methylene glycol', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1589', '', 'Imidazole', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1592', '', '2-Methyl-1-(4-methylthiophenyl)-2-morpholino-propan 1-one', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1597', '', 'Silver zinc zeolite with the exception of silver zinc zeolite under the conditions set out in entry 61 in Annex V', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1602', '', 'Clorofene; chlorophene; 2-benzyl-4-chlorophenol', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1614', '', '2-Benzyl-2-dimethylamino-4''- morpholinobutyrophenone', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1618', '', 'Tetramethrin;
(1-Cyclohexene-1,2-Dicarboximido)Methyl Chrysanthemate; 
2,2-Dimethyl-3-(2-Methyl-1-Propenyl)Cyclopropanecarboxylic Acid (1,3,4,5,6,7-Hexahydro-1,3-Dioxo-2H-Isoindol-2-yl)Methyl Ester', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1642', '', '1,2,4-Trihydroxybenzene when used as a substance in hair and eyelash dye products', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1643', '', '4-Amino-3-hydroxytoluene when used as a substance in hair and eyelash dye products.', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1644', '', '2-[(4-Amino-2-nitrophenyl)-amino]-benzoic acid when used as a substance in hair and eyelash dye products', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1666', '', '2-(4-tert-butylbenzyl) propionaldehyde', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1668', '', '2-methoxyethyl acrylate', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1669', '', 'Sodium N-(hydroxymethyl)glycinate; [formaldehyde released from sodium N-(hydroxymethyl)glycinate]
if the maximum theoretical concentration of releasable formaldehyde, irrespective of the source, in the mixture as placed on the market is ≥ 0,1 % w/w', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1670', '', 'Pyrithione zinc; (T-4)- bis[1-(hydroxy-.kappa.O)pyridine-2(1H)- thionato-.kappa.S]zinc', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1703', '', 'Benzophenone', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1718', '', '2-ethyl-2-[[(1-oxoallyl)oxy]methyl]-1,3-propanediyl diacrylate; 2,2-bis(acryloyloxymethyl)butyl acrylate; trimethylolpropane triacrylate;', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1721', '', 'Pentasodium (carboxylatomethyl)iminobis(ethylenenitrilo)tetraacetate; Pentasodium Pentetate (INCI)', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1725', '', 'Styrene/Acrylates copolymer (nano) [INCI]
Sodium Styrene/Acrylates copolymer (nano) [INCI]', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1727', '', 'Silver (nano) [1 nm < particle diameter ≤ 100 nm]
Silver (massive) [particle diameter ≥ 1 mm]', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1728', '', 'Gold (nano) [INCI], Colloidal Gold (nano) [INCI] [1]
Gold Thioethylamino Hyaluronic Acid (nano) [INCI] [2]
Acetyl heptapeptide-9 Colloidal gold (nano) [INCI] [3]', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1729', '', 'Platinum (nano) [INCI], Colloidal Platinum (nano) [INCI] [1]
Acetyl tetrapeptide-17 Colloidal Platinum (nano) [INCI] [2]', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1730', '', '3-(4''-methylbenzylidene)-camphor; [INCI: 4-Methylbenzylidene Camphor]', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1731', '', 'diphenyl(2,4,6-trimethylbenzoyl)phosphine oxide; INCI: Trimethylbenzoyl Diphenylphosphine Oxide', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null),
  ('II', '1745', '', 'N,N-dimethyl-p-toluidine', null, null, null, 'prohibited', null, null, null, false, '(EC) No 1223/2009', null)
on conflict (annex, ref, part) do nothing;

insert into public.inci_catalog_eu_links (inci_key, annex, ref) values
  ('124trihydroxybenzene', 'II', '1642'),
  ('13bis24diaminophenoxypropane', 'III', '202'),
  ('13bis24diaminophenoxypropanehcl', 'III', '226'),
  ('15naphthalenediol', 'III', '238'),
  ('1acetoxy2methylnaphthalene', 'III', '212'),
  ('1hexyl45diaminopyrazolesulfate', 'III', '300'),
  ('1hydroxyethyl45diaminopyrazolesulfate', 'III', '273'),
  ('1methyl4methylvinylcyclohexene', 'III', '88'),
  ('1naphthol', 'III', '16'),
  ('22methylenebis4aminophenolhcl', 'III', '284'),
  ('23diaminodihydropyrazolopyrazolonedimethosulfonate', 'III', '279'),
  ('23epoxypropyltrimoniiumchloride', 'II', '1473'),
  ('24diaminophenoxyethanolhcl', 'III', '242'),
  ('256triamino4pyrimidinolsulfate', 'III', '301'),
  ('26diaminopyridine', 'III', '285'),
  ('26dihydroxy34dimethylpyridine', 'III', '218'),
  ('26dihydroxyethylaminotoluene', 'III', '9'),
  ('26dihydroxyethylaminotoluene', 'III', '9b'),
  ('26dimethoxy35pyridinediaminehcl', 'III', '232'),
  ('27naphthalenediol', 'III', '216'),
  ('2amino3hydroxypyridine', 'III', '211'),
  ('2amino4hydroxyethylaminoanisole', 'III', '245'),
  ('2amino4hydroxyethylaminoanisolesulfate', 'III', '245'),
  ('2amino5ethylphenolhcl', 'III', '269'),
  ('2amino6chloro4nitrophenol', 'III', '252'),
  ('2chloro6ethylamino4nitrophenol', 'III', '201'),
  ('2chloro6ethylamino4nitrophenol', 'III', '251'),
  ('2hexylidenecyclopentanone', 'III', '177'),
  ('2hydroxyethylamino5nitroanisole', 'III', '236'),
  ('2hydroxyethylpicramicacid', 'III', '222'),
  ('2methyl1naphthol', 'III', '213'),
  ('2methyl5hydroxyethylaminophenol', 'III', '229'),
  ('2methylresorcinol', 'III', '243'),
  ('2nitro5glycerylmethylaniline', 'III', '281'),
  ('3amino24dichlorophenol', 'III', '227'),
  ('3amino26dimethylphenol', 'III', '303'),
  ('3benzylidenecamphor', 'II', '1379'),
  ('3carene', 'III', '121'),
  ('3methylamino4nitrophenoxyethanol', 'III', '235'),
  ('3methylnon2enenitrile', 'III', '172'),
  ('3nitrophydroxyethylaminophenol', 'III', '248'),
  ('4amino2hydroxytoluene', 'III', '241'),
  ('4amino2nitrodiphenylamine2carboxylicacid', 'II', '1644'),
  ('4amino3nitrophenol', 'III', '215'),
  ('4aminomcresol', 'III', '244'),
  ('4chlororesorcinol', 'III', '199'),
  ('4formyl1methylquinoliniumptoluenesulfonate', 'III', '274'),
  ('4hydroxybenzoicacid', 'V', '12'),
  ('4hydroxypropylamino3nitrophenol', 'III', '205'),
  ('4hydroxypropylamino3nitrophenol', 'III', '219'),
  ('4methylbenzylidenecamphor', 'II', '1730'),
  ('4nitroophenylenediamine', 'III', '240'),
  ('4nitrophenylaminoethylurea', 'III', '249'),
  ('4tbutylbenzoicacid', 'II', '1549'),
  ('4tertbutyldihydrocinnamaldehyde', 'III', '155'),
  ('5amino4chloroocresolhcl', 'III', '208'),
  ('5amino6chloroocresol', 'III', '283'),
  ('5bromo5nitro13dioxane', 'V', '20'),
  ('6aminomcresol', 'II', '1643'),
  ('6hydroxyindole', 'III', '209'),
  ('6methylcoumarin', 'III', '46'),
  ('7ethylbicyclooxazolidine', 'V', '49'),
  ('abiesalbaconeextract', 'III', '103'),
  ('abiesalbaleafcera', 'III', '103'),
  ('abiesalbaleafoil', 'III', '103'),
  ('abiesalbaneedleextract', 'III', '103'),
  ('abiesalbaneedleoil', 'III', '103'),
  ('abiesbalsameabalsamextract', 'III', '107'),
  ('abiesbalsameaextract', 'III', '107'),
  ('abiesbalsameaneedleextract', 'III', '107'),
  ('abiesbalsameaneedleoil', 'III', '107'),
  ('abiesbalsamearesin', 'III', '107'),
  ('abiespectinataleafextract', 'III', '105'),
  ('abiespectinataneedleextract', 'III', '105'),
  ('abiespectinataneedleoil', 'III', '105'),
  ('abiespectinataoil', 'III', '105'),
  ('abiessibiricaneedleextract', 'III', '106'),
  ('abiessibiricaneedleoil', 'III', '106'),
  ('abiessibiricaoil', 'III', '106'),
  ('acetaldehyde', 'II', '1391'),
  ('acetylcedrene', 'III', '327'),
  ('acetylhexamethylindan', 'III', '134'),
  ('acetylhexamethyltetralin', 'III', '182'),
  ('acidblue62', 'III', '195'),
  ('acidblue62', 'IV', '94'),
  ('acidblue74aluminumlake', 'IV', '99'),
  ('acidblue9', 'III', '190'),
  ('acidblue9', 'IV', '63'),
  ('acidblue9aluminumlake', 'III', '190'),
  ('acidblue9aluminumlake', 'IV', '63'),
  ('acidblue9ammoniumsalt', 'III', '190'),
  ('acidblue9ammoniumsalt', 'IV', '63'),
  ('acidorange7', 'III', '318'),
  ('acidorange7', 'IV', '21'),
  ('acidred18', 'III', '192'),
  ('acidred18', 'IV', '35'),
  ('acidred18aluminumlake', 'III', '192'),
  ('acidred18aluminumlake', 'IV', '35'),
  ('acidred195', 'IV', '153'),
  ('acidred27aluminumlake', 'II', '1350'),
  ('acidred27aluminumlake', 'IV', '33'),
  ('acidred33', 'III', '254'),
  ('acidred33', 'IV', '37'),
  ('acidred52', 'III', '193'),
  ('acidred52', 'IV', '71'),
  ('acidred92', 'III', '270'),
  ('acidred92', 'IV', '79'),
  ('acidyellow1', 'III', '214'),
  ('acidyellow1', 'IV', '3'),
  ('acidyellow23aluminumlake', 'III', '189'),
  ('acidyellow23aluminumlake', 'IV', '44'),
  ('acidyellow3', 'III', '326'),
  ('acrylamideammoniumacrylatecopolymer', 'III', '66'),
  ('acrylamideethalkoniumchlorideacrylatecopolymer', 'III', '66'),
  ('acrylamideethyltrimoniumchlorideacrylateethalkoniumchlorideacrylatecopolymer', 'III', '66'),
  ('acrylamidesdmapaacrylatesmethoxypegmethacrylatecopolymer', 'III', '66'),
  ('acrylamidesodiumacrylatecopolymer', 'III', '66'),
  ('acrylamidesodiumacryloyldimethyltaurateacrylicacidcopolymer', 'III', '66'),
  ('acrylamidesodiumacryloyldimethyltauratecopolymer', 'III', '66'),
  ('acrylamidopropyltrimoniumchlorideacrylamidecopolymer', 'III', '66'),
  ('allyl2methylbutoxyacetate', 'III', '148'),
  ('allyl355trimethylhexanoate', 'III', '145'),
  ('allylbutyrate', 'III', '135'),
  ('allylcaproate', 'III', '140'),
  ('allylcinnamate', 'III', '136'),
  ('allylcyclohexylacetate', 'III', '137'),
  ('allylcyclohexyloxyacetate', 'III', '146'),
  ('allylcyclohexylpropionate', 'III', '138'),
  ('allylheptanoate', 'III', '139'),
  ('allylheptinecarbonate', 'III', '152'),
  ('allylisovalerate', 'III', '141'),
  ('allylnonanoate', 'III', '149'),
  ('allyloctanoate', 'III', '142'),
  ('allylphenethylether', 'III', '151a'),
  ('allylphenoxyacetate', 'III', '143'),
  ('allylphenylacetate', 'III', '144'),
  ('allylpropionate', 'III', '150'),
  ('allyltrimethylhexanoate', 'III', '151'),
  ('almondamidedea', 'III', '60'),
  ('alphaarbutin', 'III', '377'),
  ('alphadamascone', 'III', '157'),
  ('alphaisomethylionone', 'III', '90'),
  ('alphaterpinene', 'III', '131'),
  ('aluminumfluoride', 'III', '34'),
  ('aluminumsilicate', 'IV', '119'),
  ('aluminumzirconiumoctachlorohydrate', 'III', '50'),
  ('aluminumzirconiumoctachlorohydrexgly', 'III', '50'),
  ('aluminumzirconiumpentachlorohydrate', 'III', '50'),
  ('aluminumzirconiumpentachlorohydrexgly', 'III', '50'),
  ('aluminumzirconiumtetrachlorohydrate', 'III', '50'),
  ('aluminumzirconiumtetrachlorohydrexgly', 'III', '50'),
  ('aluminumzirconiumtetrachlorohydrexpeg', 'III', '50'),
  ('aluminumzirconiumtetrachlorohydrexpg', 'III', '50'),
  ('aluminumzirconiumtrichlorohydrate', 'III', '50'),
  ('aluminumzirconiumtrichlorohydrexgly', 'III', '50'),
  ('aminoethylpropanediolacrylatesacrylamidecopolymer', 'III', '66'),
  ('aminomethylpropanol', 'III', '61'),
  ('ammonia', 'III', '4'),
  ('ammoniumbenzoate', 'V', '1a'),
  ('ammoniumbisulfite', 'III', '99'),
  ('ammoniumbisulfite', 'V', '9'),
  ('ammoniumfluoride', 'III', '33'),
  ('ammoniumfluorosilicate', 'III', '42'),
  ('ammoniumhydroxide', 'III', '4'),
  ('ammoniummonofluorophosphate', 'III', '26'),
  ('ammoniumpropionate', 'V', '2'),
  ('ammoniumsilverzincaluminumsilicate', 'II', '1597'),
  ('ammoniumsilverzincaluminumsilicate', 'V', '61'),
  ('ammoniumsulfite', 'III', '99'),
  ('ammoniumsulfite', 'V', '9'),
  ('ammoniumthioglycolate', 'III', '2a'),
  ('ampacrylatesallylmethacrylatecopolymer', 'III', '61'),
  ('ampacrylatesc118alkylacrylatec18alkylacrylamidehydroxyethylacrylatecopolymer', 'III', '61'),
  ('ampacrylatescopolymer', 'III', '61'),
  ('ampacrylatesdiacetoneacrylamidecopolymer', 'III', '61'),
  ('ampacrylatesdimethylaminoethylmethacrylatecopolymer', 'III', '61'),
  ('ampacrylatesethylhexylacrylatecopolymer', 'III', '61'),
  ('ampisostearoylgelatinkeratinaminoacidslysinehydroxypropyltrimoniumchloride', 'III', '61'),
  ('ampisostearoylhydrolyzedcollagen', 'III', '61'),
  ('ampisostearoylhydrolyzedelastin', 'III', '61'),
  ('ampisostearoylhydrolyzedkeratin', 'III', '61'),
  ('ampisostearoylhydrolyzedsilk', 'III', '61'),
  ('ampisostearoylhydrolyzedsoyprotein', 'III', '61'),
  ('ampisostearoylhydrolyzedwheatprotein', 'III', '61'),
  ('ampisostearoylwheatcornsoyaminoacids', 'III', '61'),
  ('amylcinnamal', 'III', '67'),
  ('amylcinnamylalcohol', 'III', '74'),
  ('amylcyclopentenone', 'III', '153'),
  ('amylsalicylate', 'III', '328'),
  ('amylvinylcarbinylacetate', 'III', '174'),
  ('anethole', 'III', '329'),
  ('anisealcohol', 'III', '80'),
  ('anthocyanins', 'IV', '149'),
  ('apricotamidedea', 'III', '60'),
  ('arachishypogaeaflour', 'III', '306'),
  ('arachishypogaeafruitextract', 'III', '306'),
  ('arachishypogaeaseedcoatextract', 'III', '306'),
  ('arbutin', 'III', '378'),
  ('ascorbicacidorangecitruslimoncitrusaurantifoliapolypeptides', 'II', '358'),
  ('avocadamidedea', 'III', '60'),
  ('avocadamidedipa', 'III', '60'),
  ('babassuamidedea', 'III', '60'),
  ('babassuamidemea', 'III', '61'),
  ('bariumsulfate', 'IV', '122'),
  ('bariumsulfide', 'III', '23'),
  ('basicblue124', 'III', '305'),
  ('basicbrown17', 'III', '304'),
  ('basicorange31', 'III', '276'),
  ('basicred51', 'III', '269'),
  ('basicred76', 'III', '267'),
  ('basicviolet2', 'III', '278'),
  ('basicviolet2', 'IV', '67'),
  ('basicyellow57', 'III', '262'),
  ('basicyellow87', 'III', '275'),
  ('behenamidedea', 'III', '60'),
  ('behentrimoniumchloride', 'V', '44'),
  ('bentonite', 'IV', '119'),
  ('benzaldehyde', 'III', '330'),
  ('benzalkoniumchloride', 'III', '65'),
  ('benzalkoniumchloride', 'V', '54'),
  ('benzalkoniumsaccharinate', 'III', '65'),
  ('benzalkoniumsaccharinate', 'V', '54'),
  ('benzethoniumchloride', 'V', '53'),
  ('benzoicacid', 'V', '1'),
  ('benzophenone', 'II', '1703'),
  ('benzophenone3', 'VI', '4'),
  ('benzophenone4', 'VI', '22'),
  ('benzophenone5', 'VI', '22'),
  ('benzoylperoxide', 'III', '94'),
  ('benzylalcohol', 'III', '45'),
  ('benzylalcohol', 'V', '34'),
  ('benzylbenzoate', 'III', '85'),
  ('benzylcinnamate', 'III', '81'),
  ('benzyldimethylaminomorpholinophenylbutanone', 'II', '1614'),
  ('benzylhemiformal', 'V', '55'),
  ('benzylidenecamphorsulfonicacid', 'VI', '9'),
  ('benzylsalicylate', 'III', '75'),
  ('betacarotene', 'IV', '111'),
  ('betacarotene', 'IV', '55'),
  ('betacaryophyllene', 'III', '332'),
  ('bht', 'III', '325'),
  ('bisethylhexyloxyphenolmethoxyphenyltriazine', 'VI', '25'),
  ('bisisobutylpeg14amodimethiconecopolymer', 'III', '186'),
  ('bisisobutylpeg15amodimethiconecopolymer', 'III', '186'),
  ('bisisobutylpeg24ppg7dimethiconecopolymer', 'III', '186'),
  ('bisisobutylpegppg107dimethiconecopolymer', 'III', '186'),
  ('bisisobutylpegppg2035amodimethiconecopolymer', 'III', '186'),
  ('brainlipids', 'II', '419'),
  ('bromocresolgreen', 'IV', '152'),
  ('bromothymolblue', 'IV', '151'),
  ('butoxydiglycol', 'III', '187'),
  ('butoxyethanol', 'III', '188'),
  ('butylbenzoate', 'V', '1a'),
  ('butylmethoxydibenzoylmethane', 'VI', '8'),
  ('butylparaben', 'V', '12 a'),
  ('butylphenylmethylpropional', 'II', '1666'),
  ('butylthioglycolate', 'III', '2b'),
  ('calciumbenzoate', 'V', '1a'),
  ('calciumcarbonate', 'IV', '124'),
  ('calciumfluoride', 'III', '30'),
  ('calciumfructoborate', 'II', '1396'),
  ('calciumhydroxide', 'III', '15c'),
  ('calciumparaben', 'V', '12'),
  ('calciumperoxide', 'III', '12'),
  ('calciumpropionate', 'V', '2'),
  ('calciumsalicylate', 'III', '98'),
  ('calciumsalicylate', 'V', '3'),
  ('calciumsorbate', 'V', '4'),
  ('calciumstearate', 'IV', '150'),
  ('calciumsulfate', 'IV', '125'),
  ('calciumsulfide', 'III', '23'),
  ('calciumthioglycolate', 'III', '2a'),
  ('calciumthioglycolatehydroxide', 'III', '2a'),
  ('calciumundecylenate', 'V', '18'),
  ('camphor', 'III', '331'),
  ('camphorbenzalkoniummethosulfate', 'VI', '2'),
  ('canangaodorataflowerextract', 'III', '347'),
  ('canangaodoratafloweroil', 'III', '347'),
  ('capramidedea', 'III', '60'),
  ('caramel', 'IV', '146'),
  ('carvone', 'III', '333'),
  ('cedrusatlanticabarkextract', 'III', '122'),
  ('cedrusatlanticabarkoil', 'III', '122'),
  ('cedrusatlanticabarkwater', 'III', '122'),
  ('cedrusatlanticaleafextract', 'III', '122'),
  ('cedrusatlanticawoodextract', 'III', '122'),
  ('cerebrosides', 'II', '419'),
  ('cetalkoniumchloride', 'III', '65'),
  ('cetalkoniumchloride', 'V', '54'),
  ('cetearalkoniumbromide', 'III', '65'),
  ('cetearalkoniumbromide', 'V', '54'),
  ('ceteartrimoniumchloride', 'V', '44'),
  ('cetrimoniumbromide', 'V', '44'),
  ('cetrimoniumchloride', 'V', '44'),
  ('cetylaminehydrofluoride', 'III', '36'),
  ('cetylpghydroxyethyldecanamide', 'III', '60'),
  ('cetylpghydroxyethylpalmitamide', 'III', '60'),
  ('chloraminet', 'III', '5'),
  ('chlorhexidine', 'V', '42'),
  ('chlorhexidinedigluconate', 'V', '42'),
  ('chlorhexidinedihydrochloride', 'V', '42'),
  ('chloroacetamide', 'II', '1387'),
  ('chlorobutanol', 'V', '11'),
  ('chlorophene', 'II', '1602'),
  ('chloroxylenol', 'V', '26'),
  ('chlorphenesin', 'V', '50'),
  ('ci10006', 'IV', '1'),
  ('ci10020', 'II', '1342'),
  ('ci10020', 'IV', '2'),
  ('ci10316', 'III', '214'),
  ('ci10316', 'IV', '3'),
  ('ci11680', 'IV', '4'),
  ('ci11710', 'IV', '5'),
  ('ci11725', 'IV', '6'),
  ('ci11920', 'II', '1343'),
  ('ci11920', 'IV', '7'),
  ('ci12010', 'II', '1344'),
  ('ci12010', 'IV', '8'),
  ('ci12085', 'II', '1345'),
  ('ci12085', 'II', '1348'),
  ('ci12085', 'IV', '9'),
  ('ci12120', 'IV', '10'),
  ('ci12370', 'II', '1346'),
  ('ci12370', 'IV', '11'),
  ('ci12420', 'IV', '12'),
  ('ci12480', 'IV', '13'),
  ('ci12490', 'II', '1347'),
  ('ci12490', 'IV', '14'),
  ('ci12700', 'IV', '15'),
  ('ci13015', 'IV', '16'),
  ('ci14270', 'II', '1330'),
  ('ci14270', 'IV', '17'),
  ('ci14720', 'IV', '19'),
  ('ci14815', 'IV', '20'),
  ('ci15510', 'IV', '21'),
  ('ci15525', 'IV', '22'),
  ('ci15580', 'IV', '23'),
  ('ci15620', 'IV', '24'),
  ('ci15630', 'IV', '25'),
  ('ci15800', 'II', '1331'),
  ('ci15800', 'IV', '26'),
  ('ci15850', 'IV', '27'),
  ('ci15865', 'II', '1348'),
  ('ci15865', 'IV', '28'),
  ('ci15880', 'II', '1349'),
  ('ci15880', 'IV', '29'),
  ('ci15980', 'IV', '30'),
  ('ci15985', 'IV', '31'),
  ('ci16035', 'III', '191'),
  ('ci16035', 'IV', '32'),
  ('ci16185', 'II', '1350'),
  ('ci16185', 'IV', '33'),
  ('ci16230', 'IV', '34'),
  ('ci16255', 'III', '192'),
  ('ci16255', 'IV', '35'),
  ('ci16290', 'IV', '36'),
  ('ci17200', 'III', '254'),
  ('ci17200', 'IV', '37'),
  ('ci18050', 'IV', '38'),
  ('ci18130', 'IV', '39'),
  ('ci18690', 'IV', '40'),
  ('ci18736', 'IV', '41'),
  ('ci18820', 'IV', '42'),
  ('ci18965', 'IV', '43'),
  ('ci19140', 'III', '189'),
  ('ci19140', 'IV', '44'),
  ('ci20040', 'IV', '45'),
  ('ci20470', 'IV', '46'),
  ('ci21100', 'II', '1351'),
  ('ci21100', 'IV', '47'),
  ('ci21108', 'IV', '48'),
  ('ci21230', 'II', '1352'),
  ('ci21230', 'IV', '49'),
  ('ci24790', 'IV', '50'),
  ('ci26100', 'II', '1353'),
  ('ci26100', 'IV', '51'),
  ('ci27755', 'II', '1354'),
  ('ci27755', 'IV', '52'),
  ('ci28440', 'IV', '53'),
  ('ci40215', 'IV', '54'),
  ('ci40800', 'IV', '55'),
  ('ci40820', 'IV', '56'),
  ('ci40825', 'IV', '57'),
  ('ci40850', 'IV', '58'),
  ('ci42045', 'II', '1355'),
  ('ci42045', 'IV', '59'),
  ('ci42051', 'IV', '60'),
  ('ci42053', 'II', '1357'),
  ('ci42053', 'IV', '61'),
  ('ci42080', 'IV', '62'),
  ('ci42090', 'III', '190'),
  ('ci42090', 'IV', '63'),
  ('ci42100', 'IV', '64'),
  ('ci42170', 'IV', '65'),
  ('ci42510', 'II', '1329'),
  ('ci42510', 'IV', '66'),
  ('ci42520', 'IV', '67'),
  ('ci42735', 'IV', '68'),
  ('ci44045', 'II', '1340'),
  ('ci44045', 'IV', '69'),
  ('ci44090', 'IV', '70'),
  ('ci45100', 'III', '193'),
  ('ci45100', 'IV', '71'),
  ('ci45190', 'IV', '72'),
  ('ci45220', 'IV', '73'),
  ('ci45350', 'II', '1332'),
  ('ci45350', 'IV', '74'),
  ('ci45370', 'II', '1333'),
  ('ci45370', 'IV', '75'),
  ('ci45380', 'IV', '76'),
  ('ci45396', 'IV', '77'),
  ('ci45405', 'IV', '78'),
  ('ci45410', 'III', '270'),
  ('ci45410', 'IV', '79'),
  ('ci45430', 'II', '1337'),
  ('ci45430', 'IV', '80'),
  ('ci47000', 'IV', '81'),
  ('ci47005', 'III', '326'),
  ('ci47005', 'IV', '82'),
  ('ci50325', 'IV', '83'),
  ('ci50420', 'II', '1359'),
  ('ci50420', 'IV', '84'),
  ('ci51319', 'IV', '85'),
  ('ci58000', 'IV', '86'),
  ('ci59040', 'II', '1362'),
  ('ci59040', 'IV', '87'),
  ('ci60724', 'IV', '88'),
  ('ci60725', 'IV', '89'),
  ('ci60730', 'IV', '90'),
  ('ci61565', 'II', '1364'),
  ('ci61565', 'IV', '91'),
  ('ci61570', 'IV', '92'),
  ('ci61585', 'IV', '93'),
  ('ci62045', 'III', '195'),
  ('ci62045', 'IV', '94'),
  ('ci69800', 'IV', '95'),
  ('ci69825', 'IV', '96'),
  ('ci71105', 'IV', '97'),
  ('ci73000', 'IV', '98'),
  ('ci73015', 'IV', '99'),
  ('ci73360', 'II', '1365'),
  ('ci73360', 'IV', '100'),
  ('ci73385', 'IV', '101'),
  ('ci73900', 'II', '1366'),
  ('ci73900', 'IV', '102'),
  ('ci73915', 'IV', '103'),
  ('ci74100', 'IV', '104'),
  ('ci74160', 'II', '1367'),
  ('ci74160', 'IV', '105'),
  ('ci74180', 'II', '1368'),
  ('ci74180', 'IV', '106'),
  ('ci74260', 'II', '1369'),
  ('ci74260', 'IV', '107'),
  ('ci75100', 'IV', '108'),
  ('ci75120', 'IV', '109'),
  ('ci75125', 'IV', '110'),
  ('ci75130', 'IV', '111'),
  ('ci75135', 'IV', '112'),
  ('ci75170', 'IV', '113'),
  ('ci75300', 'IV', '114'),
  ('ci75470', 'IV', '115'),
  ('ci75810', 'IV', '116'),
  ('ci77000', 'IV', '117'),
  ('ci77002', 'IV', '118'),
  ('ci77004', 'IV', '119'),
  ('ci77007', 'IV', '120'),
  ('ci77015', 'IV', '121'),
  ('ci77120', 'IV', '122'),
  ('ci77163', 'IV', '123'),
  ('ci77220', 'IV', '124'),
  ('ci77231', 'IV', '125'),
  ('ci77267', 'IV', '127'),
  ('ci772681', 'IV', '128'),
  ('ci77288', 'IV', '129'),
  ('ci77289', 'IV', '130'),
  ('ci77346', 'IV', '131'),
  ('ci77400', 'IV', '132'),
  ('ci77480', 'IV', '133'),
  ('ci77489', 'IV', '134'),
  ('ci77491', 'IV', '135'),
  ('ci77492', 'IV', '136'),
  ('ci77499', 'IV', '137'),
  ('ci77510', 'IV', '138'),
  ('ci77713', 'IV', '139'),
  ('ci77742', 'IV', '140'),
  ('ci77745', 'IV', '141'),
  ('ci77820', 'IV', '142'),
  ('ciclopiroxolamine', 'III', '61'),
  ('cinnamal', 'III', '76'),
  ('cinnamomumcamphoraformosanaleafoilrectified', 'II', '360'),
  ('cinnamomumcamphoraformosanarootextract', 'II', '360'),
  ('cinnamomumcamphoraformosanarootoil', 'II', '360'),
  ('cinnamomumcamphoralinalooliferumrootextract', 'II', '360'),
  ('cinnamomumcamphoralinalooliferumrootoil', 'II', '360'),
  ('cinnamomumcassialeafoil', 'III', '348'),
  ('cinnamylalcohol', 'III', '69'),
  ('citral', 'III', '70'),
  ('citricacid', 'V', '59'),
  ('citronellol', 'III', '86'),
  ('citrusaurantifoliaflowerextract', 'II', '358'),
  ('citrusaurantifoliaflowergaliumaparineextract', 'II', '358'),
  ('citrusaurantifoliaflowersambucusnigraflowerextract', 'II', '358'),
  ('citrusaurantifoliafruitextract', 'II', '358'),
  ('citrusaurantifoliafruitwater', 'II', '358'),
  ('citrusaurantifoliapeeloildistilled', 'II', '358'),
  ('citrusaurantifoliapeeloilexpressed', 'II', '358'),
  ('citrusaurantifoliapeelpowder', 'II', '358'),
  ('citrusaurantifoliapeelwater', 'II', '358'),
  ('citrusaurantiumamarafloweroil', 'III', '350'),
  ('citrusaurantiumamarapeeloil', 'III', '351'),
  ('citrusaurantiumbergamiapeeloil', 'III', '352'),
  ('citrusaurantiumdulcisfloweroil', 'III', '350'),
  ('citrusaurantiumdulcispeeloil', 'III', '351'),
  ('citrusgrandisfruitwater', 'II', '358'),
  ('citrusgrandisparadisifruitwater', 'II', '358'),
  ('citrusgrandispeelpowder', 'II', '358'),
  ('citruslimonflowerleafstemextract', 'II', '358'),
  ('citruslimonflowerleafstemoil', 'II', '358'),
  ('citruslimonfruitextract', 'II', '358'),
  ('citruslimonfruitoil', 'II', '358'),
  ('citruslimonfruitpowder', 'II', '358'),
  ('citruslimonfruitwater', 'II', '358'),
  ('citruslimonjuiceextract', 'II', '358'),
  ('citruslimonjuicepowder', 'II', '358'),
  ('citruslimonleafcellextract', 'II', '358'),
  ('citruslimonleafextract', 'II', '358'),
  ('citruslimonleafoil', 'II', '358'),
  ('citruslimonleafpeelstemoil', 'II', '358'),
  ('citruslimonpeelcera', 'II', '358'),
  ('citruslimonpeelpowder', 'II', '358'),
  ('citruslimonpeelwater', 'II', '358'),
  ('citrusparadisifruitextract', 'II', '358'),
  ('citrusparadisimpeeloilexpressed', 'II', '358'),
  ('citrusparadisipeelextract', 'II', '358'),
  ('citrusreticulataleafoil', 'II', '358'),
  ('citrusreticulataleafwater', 'II', '358'),
  ('citrusreticulatapeelpowder', 'II', '358'),
  ('citrusunshiucitrusreticulatacitrusiyofruitwater', 'II', '358'),
  ('climbazole', 'III', '310'),
  ('climbazole', 'V', '32'),
  ('cocamidedea', 'III', '60'),
  ('cocamidedipa', 'III', '60'),
  ('cochineal', 'IV', '115'),
  ('cocoalkoniumchloride', 'III', '65'),
  ('cocoalkoniumchloride', 'V', '54'),
  ('cocotrimoniumchloride', 'V', '44'),
  ('colloidalgold', 'II', '1728'),
  ('colloidalsilver', 'II', '1727'),
  ('commiphoraerythreaglabrescensgumextract', 'III', '183'),
  ('commiphoraerythreaglabrescensgumoil', 'III', '183'),
  ('cornamidecocamidedea', 'III', '60'),
  ('cornamidedea', 'III', '60'),
  ('cornstarchacrylamidesodiumacrylatecopolymer', 'III', '66'),
  ('coumarin', 'III', '77'),
  ('cuminumcyminumfruitextract', 'II', '358'),
  ('cuminumcyminumfruitextract', 'III', '156'),
  ('cuminumcyminumseedpowder', 'III', '156'),
  ('cupressussempervirensbarkextract', 'III', '123'),
  ('cupressussempervirensfruitextract', 'III', '123'),
  ('cupressussempervirensleafextract', 'III', '123'),
  ('cupressussempervirensleafnutstemoil', 'III', '123'),
  ('cupressussempervirensleafoil', 'III', '123'),
  ('cupressussempervirensleafstemextract', 'III', '123'),
  ('cupressussempervirensleafwater', 'III', '123'),
  ('cupressussempervirensseedextract', 'III', '123'),
  ('curcumin', 'IV', '114'),
  ('curryred', 'III', '191'),
  ('curryred', 'IV', '32'),
  ('cyclomethicone', 'II', '1388'),
  ('daidzein', 'III', '374'),
  ('daturastramoniumleafextract', 'II', '301'),
  ('dehydroaceticacid', 'V', '13'),
  ('diaminopyrimidineoxide', 'III', '93'),
  ('diazolidinylurea', 'V', '46'),
  ('dibehenylmethylamine', 'III', '62'),
  ('dibromohexamidineisethionate', 'V', '15'),
  ('dibutyloxalate', 'III', '3'),
  ('dichlorobenzylalcohol', 'V', '22'),
  ('dichlorophene', 'III', '11'),
  ('dicocodimethylaminedilinoleate', 'III', '62'),
  ('diethylaminohydroxybenzoylhexylbenzoate', 'VI', '28'),
  ('diethylcaprylamide', 'III', '60'),
  ('diethyleneglycoldimerdilinoleicacidcopolymer', 'III', '186'),
  ('diethyleneglycoldmapacrylamidepeg180hdicopolymer', 'III', '186'),
  ('diethylhexylbutamidotriazone', 'VI', '17'),
  ('diethyloxalate', 'III', '3'),
  ('dihematrimethylhexyldicarbamate', 'III', '314'),
  ('dihydrogenatedtallowmethylamine', 'III', '62'),
  ('dihydroxyacetone', 'III', '322'),
  ('dihydroxyindole', 'III', '207'),
  ('dihydroxyindolinehbr', 'III', '204'),
  ('diisobutyloxalate', 'III', '3'),
  ('diisopropyloxalate', 'III', '3'),
  ('dilithiumoxalate', 'III', '3'),
  ('dimethylbehenamine', 'III', '62'),
  ('dimethylcapramide', 'III', '60'),
  ('dimethylcocamine', 'III', '62'),
  ('dimethylhydrogenatedtallowamine', 'III', '62'),
  ('dimethyllauramine', 'III', '62'),
  ('dimethyllauraminedimerdilinoleate', 'III', '62'),
  ('dimethyllauramineisostearate', 'III', '62'),
  ('dimethyllauramineoleate', 'III', '62'),
  ('dimethylmyristamine', 'III', '62'),
  ('dimethylolethylenethiourea', 'III', '44'),
  ('dimethyloxalate', 'III', '3'),
  ('dimethylpalmitamine', 'III', '62'),
  ('dimethylpiperaziniumaminopyrazolopyridinehcl', 'III', '315'),
  ('dimethylsoyamine', 'III', '62'),
  ('dimethylstearamine', 'III', '62'),
  ('dimethyltallowamine', 'III', '62'),
  ('dimethyltolylamine', 'II', '1745'),
  ('dipeptide20hexapeptide40oligopeptide93rhpolypeptide68tetrapeptide35', 'II', '416'),
  ('dipotassiumoxalate', 'III', '3'),
  ('dipropyloxalate', 'III', '3'),
  ('disodiumetidronate', 'III', '53'),
  ('disodiumphenyldibenzimidazoletetrasulfonate', 'VI', '24'),
  ('disperseblack9', 'III', '263'),
  ('dispersered17', 'III', '294'),
  ('disperseviolet1', 'III', '265'),
  ('distearyldimethylaminedilinoleate', 'III', '62'),
  ('diteacocamidediacetate', 'III', '62'),
  ('diteaoleamidopeg2sulfosuccinate', 'III', '62'),
  ('diteapalmitoylaspartate', 'III', '62'),
  ('dmdmhydantoin', 'V', '33'),
  ('drometrizoletrisiloxane', 'VI', '16'),
  ('epsiloncaprolactonepegppg2334copolymer', 'III', '186'),
  ('ergocalciferol', 'II', '335'),
  ('estratetraenol', 'II', '260'),
  ('ethanolamine', 'III', '61'),
  ('ethanolaminedithiodiglycolate', 'III', '61'),
  ('ethanolamineglycerophosphate', 'III', '61'),
  ('ethanolaminethioglycolate', 'III', '2a'),
  ('ethanolaminethioglycolate', 'III', '61'),
  ('ethoxydiglycol', 'III', '297'),
  ('ethylbenzoate', 'V', '1a'),
  ('ethylcarbazidohyaluronaterhpolypeptide3', 'II', '416'),
  ('ethylcarbazidohyaluronaterhpolypeptide7', 'II', '416'),
  ('ethylhexylethylhexanoate', 'II', '1491'),
  ('ethylhexylmethoxycinnamate', 'VI', '12'),
  ('ethylhexylsalicylate', 'VI', '20'),
  ('ethylhexyltriazone', 'VI', '15'),
  ('ethyllauroylarginatehcl', 'III', '197'),
  ('ethylparaben', 'V', '12'),
  ('ethylpyrrolidone', 'II', '1562'),
  ('ethylthioglycolate', 'III', '2b'),
  ('etidronicacid', 'III', '53'),
  ('eucalyptusglobulusleaftwigoil', 'III', '355'),
  ('eugeniacaryophyllusfloweroil', 'III', '356'),
  ('eugeniacaryophyllusleafoil', 'III', '356'),
  ('eugeniacaryophyllusstemoil', 'III', '356'),
  ('eugenol', 'III', '71'),
  ('everniafurfuracealichenextract', 'III', '92'),
  ('everniaprunastriextract', 'III', '91'),
  ('everniaprunastrilichenextract', 'III', '91'),
  ('farnesol', 'III', '82'),
  ('formicacid', 'V', '14'),
  ('furfural', 'III', '312'),
  ('gammaterpinene', 'III', '132'),
  ('gelatinlysinepolyacrylamidehydroxypropyltrimoniumchloride', 'III', '66'),
  ('genistein', 'III', '373'),
  ('geranial', 'III', '70'),
  ('geraniol', 'III', '78'),
  ('geranylacetate', 'III', '369'),
  ('glutaral', 'V', '48'),
  ('glycerylthioglycolate', 'III', '2b'),
  ('glyoxal', 'III', '194'),
  ('gold', 'IV', '133'),
  ('goldthioethylaminohyaluronicacid', 'II', '1728'),
  ('guanine', 'IV', '113'),
  ('hcblueno11', 'III', '196'),
  ('hcblueno11', 'III', '220'),
  ('hcblueno12', 'III', '225'),
  ('hcblueno14', 'III', '264'),
  ('hcblueno15', 'III', '289'),
  ('hcblueno17', 'III', '288'),
  ('hcblueno18', 'III', '383'),
  ('hcblueno2', 'III', '247'),
  ('hcorangeno1', 'III', '256'),
  ('hcorangeno2', 'III', '208'),
  ('hcorangeno6', 'III', '317'),
  ('hcredno1', 'III', '258'),
  ('hcredno10', 'III', '250'),
  ('hcredno11', 'III', '250'),
  ('hcredno13', 'III', '237'),
  ('hcredno17', 'III', '298'),
  ('hcredno18', 'III', '386'),
  ('hcredno3', 'III', '266'),
  ('hcredno7', 'III', '251'),
  ('hcvioletno1', 'III', '234'),
  ('hcvioletno2', 'III', '200'),
  ('hcvioletno2', 'III', '224'),
  ('hcyellowno10', 'III', '231'),
  ('hcyellowno13', 'III', '261'),
  ('hcyellowno16', 'III', '385'),
  ('hcyellowno17', 'III', '299'),
  ('hcyellowno2', 'III', '255'),
  ('hcyellowno4', 'III', '253'),
  ('hcyellowno7', 'III', '260'),
  ('hcyellowno9', 'III', '259'),
  ('hema', 'III', '313'),
  ('hexadecanolactone', 'III', '335'),
  ('hexamethylindanopyran', 'III', '336'),
  ('hexamidine', 'V', '47'),
  ('hexamidinediisethionate', 'V', '47'),
  ('hexamidinediparaben', 'V', '47'),
  ('hexamidineparaben', 'V', '47'),
  ('hexetidine', 'V', '19'),
  ('hexylcinnamal', 'III', '87'),
  ('hexylsalicylate', 'III', '380'),
  ('homosalate', 'VI', '3'),
  ('hydrogenatedpalmtrimoniumchloride', 'V', '44'),
  ('hydrogenatedtallowalkoniumchloride', 'III', '65'),
  ('hydrogenatedtallowalkoniumchloride', 'V', '54'),
  ('hydrogenatedtallowamidedea', 'III', '60'),
  ('hydrogenatedtallowamine', 'III', '61'),
  ('hydrogenatedtallowtrimoniumchloride', 'V', '44'),
  ('hydrogenperoxide', 'III', '12'),
  ('hydroquinone', 'II', '1339'),
  ('hydroquinone', 'III', '14'),
  ('hydroxyanthraquinoneaminopropylmethylmorpholiniummethosulfate', 'II', '344'),
  ('hydroxyanthraquinoneaminopropylmethylmorpholiniummethosulfate', 'III', '293'),
  ('hydroxyapatite', 'III', '372'),
  ('hydroxybenzomorpholine', 'III', '230'),
  ('hydroxycitronellal', 'III', '72'),
  ('hydroxyethoxyaminopyrazolopyridinehcl', 'III', '302'),
  ('hydroxyethyl2nitroptoluidine', 'III', '221'),
  ('hydroxyethyl34methylenedioxyanilinehcl', 'III', '246'),
  ('hydroxyethylisostearyloxyisopropanolamine', 'III', '62'),
  ('hydroxyethylpphenylenediaminesulfate', 'III', '206'),
  ('hydroxyisohexyl3cyclohexenecarboxaldehyde', 'II', '1380'),
  ('imidazole', 'II', '1589'),
  ('imidazolidinylurea', 'V', '27'),
  ('indigoferatinctorialeafpowder', 'III', '320'),
  ('iodinetrichloride', 'II', '213'),
  ('iodopropynylbutylcarbamate', 'V', '56'),
  ('isatin', 'III', '210'),
  ('isoamylallylglycolate', 'III', '147'),
  ('isobergamate', 'III', '170'),
  ('isobutylbenzoate', 'V', '1a'),
  ('isocyclogeraniol', 'III', '176'),
  ('isoeugenol', 'III', '73'),
  ('isoeugenylacetate', 'III', '370'),
  ('isooctylthioglycolate', 'III', '2b'),
  ('isopropanolamine', 'III', '61'),
  ('isopropanolaminelanolate', 'III', '61'),
  ('isopropylamine', 'III', '61'),
  ('isopropylaminedodecylbenzenesulfonate', 'III', '61'),
  ('isopropylbenzoate', 'V', '1a'),
  ('isopropylthioglycolate', 'III', '2b'),
  ('isostearamidedea', 'III', '60'),
  ('jasminumofficinaleflowerextract', 'III', '357'),
  ('juniperusvirginianawoodoil', 'III', '358'),
  ('kaolin', 'IV', '119'),
  ('kojicacid', 'III', '375'),
  ('lactamidedea', 'III', '60'),
  ('lactobacilluslaccalciumphosphorousmagnesiumzincferment', 'III', '24'),
  ('lactobacillusmilkmanganesezincfermentlysate', 'III', '24'),
  ('lactoflavin', 'IV', '145'),
  ('lanolinamidedea', 'III', '60'),
  ('lauralkoniumbromide', 'V', '54'),
  ('lauralkoniumchloride', 'V', '54'),
  ('lauramidedea', 'III', '60'),
  ('lauramidedipa', 'III', '60'),
  ('lauramidemyristamidedea', 'III', '60'),
  ('laureth9', 'III', '257'),
  ('laurtrimoniumbromide', 'V', '44'),
  ('laurtrimoniumchloride', 'V', '44'),
  ('lauryldimethiconepeg10phosphate', 'III', '186'),
  ('lauryldimethiconepeg15crosspolymer', 'III', '186'),
  ('lauryldimethylaminecyclocarboxypropyloleate', 'III', '62'),
  ('lavandulaangustifoliaflowerleafstemextract', 'III', '360'),
  ('lavandulahybridaextract', 'III', '360'),
  ('lavandulahybridaflowerextract', 'III', '360'),
  ('lavandulaintermediaextract', 'III', '360'),
  ('lavandulaintermediaflowerleafstemextract', 'III', '360'),
  ('lavandulaintermediaflowerleafstemoil', 'III', '360'),
  ('lecithinamidedea', 'III', '60'),
  ('limonene', 'III', '88'),
  ('linalool', 'III', '84'),
  ('linalylacetate', 'III', '337'),
  ('linoleamidedea', 'III', '60'),
  ('liquidambarorientalisbalsamoil', 'III', '180'),
  ('liquidambarorientalisresinextract', 'III', '180'),
  ('liquidambarstyracifluabalsamextract', 'III', '181'),
  ('liquidambarstyracifluaoil', 'III', '181'),
  ('lithiumhydroxide', 'III', '15b'),
  ('lithiumsulfide', 'III', '23'),
  ('lycopene', 'IV', '110'),
  ('lysophosphatidylethanolamine', 'III', '61'),
  ('magnesiumascorbylborate', 'II', '1396'),
  ('magnesiumbenzoate', 'V', '1a'),
  ('magnesiumcarbonate', 'IV', '139'),
  ('magnesiumfluoride', 'III', '56'),
  ('magnesiumperoxide', 'III', '12'),
  ('magnesiumpropionate', 'V', '2'),
  ('magnesiumsalicylate', 'III', '98'),
  ('magnesiumsalicylate', 'V', '3'),
  ('magnesiumstearate', 'IV', '150'),
  ('magnesiumsulfide', 'III', '23'),
  ('magnesiumteacocosulfate', 'III', '62'),
  ('magnesiumthioglycolate', 'III', '2a'),
  ('maminophenol', 'III', '217'),
  ('maminophenolhcl', 'III', '217'),
  ('maminophenolsulfate', 'III', '217'),
  ('meabenzoate', 'III', '61'),
  ('meabenzoate', 'V', '1a'),
  ('meabiotinate', 'III', '61'),
  ('meaborate', 'II', '1396'),
  ('meaborate', 'III', '61'),
  ('meacocoate', 'III', '61'),
  ('meadicetearylphosphate', 'III', '61'),
  ('meahydrolyzedcollagen', 'III', '61'),
  ('meahydrolyzedsilk', 'III', '61'),
  ('mealaureth6carboxylate', 'III', '61'),
  ('mealaurethsulfate', 'III', '61'),
  ('mealaurylsulfate', 'III', '61'),
  ('meaophenylphenate', 'III', '61'),
  ('meaophenylphenate', 'V', '7'),
  ('meappg6laureth7carboxylate', 'III', '61'),
  ('meappg8steareth7carboxylate', 'III', '61'),
  ('measulfite', 'III', '61'),
  ('meathiolactate', 'III', '61'),
  ('meaundecylenate', 'III', '61'),
  ('meaundecylenate', 'V', '18'),
  ('menthaviridisleafoil', 'III', '362'),
  ('menthol', 'III', '338'),
  ('mesyloxybenzylisobutylbenzenesulfonamide', 'II', '307'),
  ('methenamine', 'V', '30'),
  ('methoxyethylacrylate', 'II', '1668'),
  ('methoxypeg100polyepsiloncaprolactone', 'III', '186'),
  ('methoxypeg114polyepsiloncaprolactone', 'III', '186'),
  ('methoxypropylaminocyclohexenylideneethoxyethylcyanoacetate', 'VI', '32'),
  ('methyl2octynoate', 'III', '89'),
  ('methylalcohol', 'III', '52'),
  ('methylbenzoate', 'V', '1a'),
  ('methylchloroisothiazolinone', 'V', '39'),
  ('methyldicocamine', 'III', '62'),
  ('methyldiethanolamine', 'II', '411'),
  ('methylenediphenyldiisocyanate', 'II', '1533'),
  ('methyleneglycol', 'II', '1579'),
  ('methylheptadienone', 'III', '178'),
  ('methylimidazoliumpropylpphenylenediaminehcl', 'III', '316'),
  ('methylisothiazolinone', 'V', '39'),
  ('methylisothiazolinone', 'V', '57'),
  ('methylparaben', 'V', '12'),
  ('methylpyrrolidone', 'II', '1393'),
  ('methylsalicylate', 'III', '324'),
  ('methylthioglycolate', 'III', '2b'),
  ('methylthiophenylmorpholinoisobutanone', 'II', '1592'),
  ('minkamidedea', 'III', '60'),
  ('minoxidilhyaluronamide', 'II', '372'),
  ('minoxidiloxothiazolidinecarboxylate', 'II', '372'),
  ('minoxidilsuccinoyldecapeptide18', 'II', '372'),
  ('minoxidilsuccinoyloligopeptide143', 'II', '372'),
  ('mipaborate', 'II', '1396'),
  ('mipaborate', 'III', '61'),
  ('mipac1215parethsulfate', 'III', '61'),
  ('mipadodecylbenzenesulfonate', 'III', '61'),
  ('mipalaurethsulfate', 'III', '61'),
  ('mipalaurylsulfate', 'III', '61'),
  ('mipamyristate', 'III', '61'),
  ('muskketone', 'III', '97'),
  ('muskxylene', 'III', '96'),
  ('myristalkoniumchloride', 'V', '54'),
  ('myristalkoniumsaccharinate', 'V', '54'),
  ('myristamidedea', 'III', '60'),
  ('myristamidedipa', 'III', '60'),
  ('myroxylonbalsamumpereiraebalsamextract', 'III', '154'),
  ('myroxylonbalsamumpereiraebalsamoil', 'II', '1136'),
  ('myroxylonbalsamumpereiraebalsamoil', 'III', '154'),
  ('myroxylonpereiraeoil', 'II', '1136'),
  ('myroxylonpereiraeoil', 'III', '154'),
  ('myrtrimoniumbromide', 'V', '44'),
  ('narcissusjonquillaextract', 'III', '363'),
  ('narcissuspoeticusextract', 'III', '363'),
  ('narcissuspseudonarcissusflowerextract', 'III', '363'),
  ('nematoderhpolypeptide47', 'II', '416'),
  ('neral', 'III', '70'),
  ('nitromethane', 'III', '18'),
  ('nnbis2hydroxyethyl2nitropphenylenediamine', 'III', '8c'),
  ('nnbis2hydroxyethylpphenylenediaminesulfate', 'III', '198'),
  ('octadecenylammoniumfluoride', 'III', '39'),
  ('octocrylene', 'VI', '10'),
  ('ocymen5ol', 'V', '38'),
  ('oleamidedea', 'III', '60'),
  ('oleamidedipa', 'III', '60'),
  ('oleamine', 'III', '61'),
  ('oligopeptide107rhpolypeptide1', 'II', '416'),
  ('oligopeptide123rhpolypeptide1', 'II', '416'),
  ('oligopeptide123rhpolypeptide7', 'II', '416'),
  ('oligopeptide127rhpolypeptide7', 'II', '416'),
  ('olivamidedea', 'III', '60'),
  ('ophenylphenol', 'V', '7'),
  ('opopanaxchironiumresinextract', 'III', '184'),
  ('opopanaxchironiumresinsteamdistilledoil', 'III', '184'),
  ('oxalicacid', 'III', '3'),
  ('oxyquinoline', 'II', '395'),
  ('oxyquinolinesulfate', 'II', '395'),
  ('oxyquinolinesulfate', 'III', '51'),
  ('paba', 'II', '167'),
  ('palmamidedea', 'III', '60'),
  ('palmamine', 'III', '61'),
  ('palmitamidedea', 'III', '60'),
  ('palmkernelamidedea', 'III', '60'),
  ('paminophenol', 'III', '272'),
  ('peanutamidemea', 'III', '306'),
  ('peanutamidemipa', 'III', '306'),
  ('peanutglycerides', 'III', '306'),
  ('peanutoilpeg6esters', 'III', '306'),
  ('peg10lauryldimethiconecrosspolymer', 'III', '186'),
  ('peg15lauryldimethiconecrosspolymer', 'III', '186'),
  ('peg25paba', 'VI', '13'),
  ('peg322dipphenylenediamine', 'II', '1234'),
  ('peg90polyepsiloncaprolactone', 'III', '186'),
  ('pegppg186dimethicone', 'III', '186'),
  ('pelargoniumgraveolensfloweroil', 'III', '364'),
  ('pentasodiumpentetate', 'II', '1721'),
  ('perillaldehyde', 'III', '169'),
  ('petrolatum', 'II', '904'),
  ('phenoxyethanol', 'V', '29'),
  ('phenoxyisopropanol', 'III', '54'),
  ('phenoxyisopropanol', 'V', '43'),
  ('phenylbenzimidazolesulfonicacid', 'VI', '6'),
  ('phenylbenzoate', 'V', '1a'),
  ('phenylenebisdiphenyltriazine', 'VI', '31'),
  ('phenylmercuricacetate', 'V', '17'),
  ('phenylmercuricbenzoate', 'V', '17'),
  ('phenylmercuricbromide', 'V', '17'),
  ('phenylmethylpyrazolone', 'III', '228'),
  ('phydroxyanisole', 'III', '95'),
  ('piceamarianaleafextract', 'III', '118'),
  ('piceamarianaleafoil', 'III', '118'),
  ('pigmentred57', 'III', '296'),
  ('pigmentred57', 'IV', '27'),
  ('pigmentred571', 'IV', '27'),
  ('pinene', 'III', '371'),
  ('pinuscembratwigleafextract', 'III', '116'),
  ('pinuscembratwigleafextractacetylated', 'III', '117'),
  ('pinuscembratwigleafoil', 'III', '116'),
  ('pinusmugoleafoil', 'III', '109'),
  ('pinusmugopumiliotwigleafextract', 'III', '108'),
  ('pinusmugopumiliotwigleafoil', 'III', '108'),
  ('pinusmugotwigleafextract', 'III', '109'),
  ('pinusmugotwigoil', 'III', '109'),
  ('pinusnigrabudneedleextract', 'III', '111'),
  ('pinusnigratwigleafextract', 'III', '111'),
  ('pinusnigratwigleafoil', 'III', '111'),
  ('pinuspalustrisleafextract', 'III', '112'),
  ('pinuspalustrisoil', 'III', '112'),
  ('pinuspalustristwigleafextract', 'III', '112'),
  ('pinuspalustristwigleafoil', 'III', '112'),
  ('pinuspinastertwigleafextract', 'III', '113'),
  ('pinuspinastertwigleafoil', 'III', '113'),
  ('pinuspumilatwigleafextract', 'III', '114'),
  ('pinuspumilatwigleafoil', 'III', '114'),
  ('pinusspeciestwigleafextract', 'III', '115'),
  ('pinusspeciestwigleafoil', 'III', '115'),
  ('pinusstrobusbarkextract', 'III', '115'),
  ('pinusstrobusconeextract', 'III', '115'),
  ('pinusstrobustwigoil', 'III', '115'),
  ('pinussylvestrisbudextract', 'III', '110'),
  ('pinussylvestrisconeextract', 'III', '110'),
  ('pinussylvestrisleafextract', 'III', '110'),
  ('pinussylvestrisleafoil', 'III', '110'),
  ('pinussylvestrisleafwater', 'III', '110'),
  ('pinussylvestristwigleafextract', 'III', '110'),
  ('pinussylvestristwigleafoil', 'III', '110'),
  ('piroctoneolamine', 'III', '61'),
  ('platinum', 'II', '1729'),
  ('pmethylaminophenol', 'III', '223'),
  ('pmethylhydrocinnamicaldehyde', 'III', '179'),
  ('polyacrylamide', 'III', '66'),
  ('polyacrylamidomethylbenzylidenecamphor', 'VI', '11'),
  ('polyaminopropylbiguanide', 'V', '28'),
  ('polyoxymethylenemelamineacrylatesacrylamide', 'III', '66'),
  ('polyquaternium32', 'III', '66'),
  ('polyquaternium33', 'III', '66'),
  ('polyquaternium43', 'III', '66'),
  ('polyquaternium5', 'III', '66'),
  ('polyquaternium53', 'III', '66'),
  ('polyquaternium63', 'III', '66'),
  ('polyquaternium7', 'III', '66'),
  ('polyquaternium94', 'III', '66'),
  ('polysilicone15', 'VI', '26'),
  ('polyurethane46', 'III', '62'),
  ('porphyridiumzincferment', 'III', '24'),
  ('potassiumascorbylborate', 'II', '1396'),
  ('potassiumbenzoate', 'V', '1a'),
  ('potassiumborate', 'II', '1396'),
  ('potassiumbutylparaben', 'V', '12 a'),
  ('potassiumchlorate', 'III', '6'),
  ('potassiumethylparaben', 'V', '12'),
  ('potassiumfluoride', 'III', '32'),
  ('potassiumfluorosilicate', 'III', '41'),
  ('potassiumfructoborate', 'II', '1396'),
  ('potassiumhydroxide', 'III', '15a'),
  ('potassiummetabisulfite', 'III', '99'),
  ('potassiummetabisulfite', 'V', '9'),
  ('potassiummethylparaben', 'V', '12'),
  ('potassiumophenylphenate', 'V', '7'),
  ('potassiumparaben', 'V', '12'),
  ('potassiumpeanutate', 'III', '306'),
  ('potassiumphenylbenzimidazolesulfonate', 'VI', '6'),
  ('potassiumpropionate', 'V', '2'),
  ('potassiumpropylparaben', 'V', '12 a'),
  ('potassiumsalicylate', 'III', '98'),
  ('potassiumsalicylate', 'V', '3'),
  ('potassiumsorbate', 'V', '4'),
  ('potassiumsulfide', 'III', '23'),
  ('potassiumsulfite', 'III', '99'),
  ('potassiumsulfite', 'V', '9'),
  ('potassiumthioglycolate', 'III', '2a'),
  ('potassiumundecylenate', 'V', '18'),
  ('pphenylenediamine', 'III', '8b'),
  ('propionicacid', 'V', '2'),
  ('propylbenzoate', 'V', '1a'),
  ('propylparaben', 'V', '12 a'),
  ('pvphydrogenperoxide', 'III', '12'),
  ('quaternium15', 'II', '1385'),
  ('quinine', 'III', '21'),
  ('redpetrolatum', 'II', '904'),
  ('resorcinol', 'III', '22'),
  ('retinol', 'III', '376'),
  ('retinylacetate', 'III', '376'),
  ('retinylpalmitate', 'III', '376'),
  ('rhpolypeptide104', 'II', '416'),
  ('rhpolypeptide111', 'II', '416'),
  ('rhpolypeptide11dipeptide19oligopeptide91hexapeptide40', 'II', '416'),
  ('rhpolypeptide20', 'II', '416'),
  ('rhpolypeptide33', 'II', '416'),
  ('rhpolypeptide45', 'II', '416'),
  ('rhpolypeptide47', 'II', '416'),
  ('rhpolypeptide51', 'II', '416'),
  ('rhpolypeptide52', 'II', '416'),
  ('rhpolypeptide58', 'II', '416'),
  ('rhpolypeptide59', 'II', '416'),
  ('rhpolypeptide60', 'II', '416'),
  ('rhpolypeptide61', 'II', '416'),
  ('rhpolypeptide62', 'II', '416'),
  ('rhpolypeptide63', 'II', '416'),
  ('rhpolypeptide64', 'II', '416'),
  ('rhpolypeptide65', 'II', '416'),
  ('rhpolypeptide66', 'II', '416'),
  ('rhpolypeptide67', 'II', '416'),
  ('rhpolypeptide68', 'II', '416'),
  ('rhpolypeptide69', 'II', '416'),
  ('rhpolypeptide79', 'II', '416'),
  ('rhpolypeptide82', 'II', '416'),
  ('rhpolypeptide83', 'II', '416'),
  ('rhpolypeptide84', 'II', '416'),
  ('rhpolypeptide87', 'II', '416'),
  ('rhpolypeptide88', 'II', '416'),
  ('rhpolypeptide94', 'II', '416'),
  ('rhpolypeptide95', 'II', '416'),
  ('rhpolypeptide96', 'II', '416'),
  ('riboflavin', 'IV', '145'),
  ('ricebranamidedea', 'III', '60'),
  ('ricerhpolypeptide45', 'II', '416'),
  ('ricinoleamidedea', 'III', '60'),
  ('rosaalbaflowerextract', 'III', '366'),
  ('rosacaninafloweroil', 'III', '366'),
  ('rosacentifoliafloweroil', 'III', '366'),
  ('rosagallicafloweroil', 'III', '366'),
  ('rosamoschataoil', 'III', '366'),
  ('rosarugosafloweroil', 'III', '366'),
  ('roseketone5', 'III', '164'),
  ('rutagraveolensherboil', 'II', '358'),
  ('rutagraveolensleafrootstemextract', 'II', '358'),
  ('saccharomycesgoldferment', 'II', '296'),
  ('saccharomycesgoldfermentlysatefiltrate', 'II', '296'),
  ('saccharomyceszincirongermaniumcoppermagnesiumsiliconferment', 'III', '24'),
  ('salicylaldehyde', 'III', '340'),
  ('salicylicacid', 'III', '98'),
  ('salicylicacid', 'V', '3'),
  ('santalol', 'III', '341'),
  ('sassafrasofficinalebarkextract', 'II', '360'),
  ('sassafrasofficinalebarkrootextract', 'II', '360'),
  ('sassafrasofficinalerootoil', 'II', '360'),
  ('scentenal', 'III', '171'),
  ('sclareol', 'III', '342'),
  ('seleniumsulfide', 'III', '49'),
  ('sesamidedea', 'III', '60'),
  ('sesamidedipa', 'III', '60'),
  ('silkwormrhpolypeptide47', 'II', '416'),
  ('silkwormrhpolypeptide69', 'II', '416'),
  ('silver', 'III', '379'),
  ('silverchloride', 'V', '52'),
  ('silvercitrate', 'V', '59'),
  ('silvernitrate', 'III', '48'),
  ('sodiumacrylatesodiumacryloyldimethyltaurateacrylamidecopolymer', 'III', '66'),
  ('sodiumacryloyldimethyltaurateacrylamidevpcopolymer', 'III', '66'),
  ('sodiumbenzoate', 'V', '1'),
  ('sodiumbisulfite', 'III', '99'),
  ('sodiumbisulfite', 'V', '9'),
  ('sodiumborate', 'II', '1396'),
  ('sodiumbutylparaben', 'V', '12 a'),
  ('sodiumchlorate', 'III', '6'),
  ('sodiumdehydroacetate', 'V', '13'),
  ('sodiumethylparaben', 'V', '12'),
  ('sodiumfluoride', 'III', '31'),
  ('sodiumfluorosilicate', 'III', '40'),
  ('sodiumformate', 'V', '14'),
  ('sodiumfructoborate', 'II', '1396'),
  ('sodiumhydroxide', 'III', '15a'),
  ('sodiumhydroxymethylglycinate', 'II', '1669'),
  ('sodiumhydroxymethylglycinate', 'V', '51'),
  ('sodiummealaureth2sulfosuccinate', 'III', '61'),
  ('sodiummetabisulfite', 'III', '99'),
  ('sodiummetabisulfite', 'V', '9'),
  ('sodiummethylparaben', 'V', '12'),
  ('sodiummonofluorophosphate', 'III', '27'),
  ('sodiumnitrite', 'III', '17'),
  ('sodiumoxalate', 'III', '3'),
  ('sodiumparaben', 'V', '12'),
  ('sodiumpeanutamphoacetate', 'III', '306'),
  ('sodiumpeanutate', 'III', '306'),
  ('sodiumperborate', 'II', '1396'),
  ('sodiumperborate', 'II', '1397'),
  ('sodiumperborate', 'III', '12'),
  ('sodiumphenylbenzimidazolesulfonate', 'VI', '6'),
  ('sodiumpropionate', 'V', '2'),
  ('sodiumpropylparaben', 'V', '12 a'),
  ('sodiumsalicylate', 'III', '98'),
  ('sodiumsalicylate', 'V', '3'),
  ('sodiumsorbate', 'V', '4'),
  ('sodiumstyreneacrylatescopolymer', 'II', '1725'),
  ('sodiumsulfide', 'III', '23'),
  ('sodiumsulfite', 'III', '99'),
  ('sodiumsulfite', 'V', '9'),
  ('sodiumteac1213pareth3sulfate', 'III', '62'),
  ('sodiumtealauroylcollagenaminoacids', 'III', '62'),
  ('sodiumtealauroylhydrolyzedcollagen', 'III', '62'),
  ('sodiumtealauroylhydrolyzedkeratin', 'III', '62'),
  ('sodiumtealauroylkeratinaminoacids', 'III', '62'),
  ('sodiumteaundecylenoylalginate', 'III', '62'),
  ('sodiumteaundecylenoylcarrageenan', 'III', '62'),
  ('sodiumteaundecylenoylcollagenaminoacids', 'III', '62'),
  ('sodiumteaundecylenoylhydrolyzedcollagen', 'III', '62'),
  ('sodiumteaundecylenoylhydrolyzedcornprotein', 'III', '62'),
  ('sodiumteaundecylenoylhydrolyzedsoyprotein', 'III', '62'),
  ('sodiumteaundecylenoylhydrolyzedwheatprotein', 'III', '62'),
  ('sodiumthioglycolate', 'III', '2a'),
  ('sodiumundecylenate', 'V', '18'),
  ('sodiumzinccetylphosphate', 'III', '24'),
  ('sorbicacid', 'V', '4'),
  ('soyamidedea', 'III', '60'),
  ('soyamine', 'III', '61'),
  ('soytrimoniumchloride', 'V', '44'),
  ('stannousfluoride', 'III', '35'),
  ('starchacrylatesacrylamidecopolymer', 'III', '66'),
  ('stearalkoniumchloride', 'III', '65'),
  ('stearalkoniumchloride', 'V', '54'),
  ('stearamidedea', 'III', '60'),
  ('stearamine', 'III', '61'),
  ('steartrimoniumbromide', 'V', '44'),
  ('steartrimoniumchloride', 'V', '44'),
  ('strontiumacetate', 'III', '58'),
  ('strontiumchloride', 'III', '57'),
  ('strontiumchloridehexahydrate', 'III', '57'),
  ('strontiumhydroxide', 'III', '63'),
  ('strontiumperoxide', 'III', '12'),
  ('strontiumperoxide', 'III', '64'),
  ('strontiumsulfide', 'III', '23'),
  ('strontiumthioglycolate', 'III', '2a'),
  ('styrene', 'II', '1575'),
  ('sulfatedpeanutoil', 'III', '306'),
  ('sulfurizedtearicinoleate', 'III', '62'),
  ('sunfloweramidemea', 'III', '61'),
  ('talc', 'III', '59'),
  ('tallamidedea', 'III', '60'),
  ('tallowalkoniumchloride', 'III', '65'),
  ('tallowalkoniumchloride', 'V', '54'),
  ('tallowamidedea', 'III', '60'),
  ('tallowtrimoniumchloride', 'V', '44'),
  ('teaabietoylhydrolyzedcollagen', 'III', '62'),
  ('teaacrylatesacrylonitrogenscopolymer', 'III', '62'),
  ('teaacrylatesethylhexylacrylatecopolymer', 'III', '62'),
  ('teac1015alkylsulfate', 'III', '62'),
  ('teac1115alkylsulfate', 'III', '62'),
  ('teac1115parethsulfate', 'III', '62'),
  ('teac1213alkylphosphate', 'III', '62'),
  ('teac1213alkylsulfate', 'III', '62'),
  ('teac1213pareth3sulfate', 'III', '62'),
  ('teac1214alkylphosphate', 'III', '62'),
  ('teac1214alkylsulfate', 'III', '62'),
  ('teac1215alkylsulfate', 'III', '62'),
  ('teac1417alkylsecsulfonate', 'III', '62'),
  ('teac818perfluoroalkylethylphosphate', 'III', '62'),
  ('teacanolate', 'III', '62'),
  ('teacarbomer', 'III', '62'),
  ('teacocamidediacetate', 'III', '62'),
  ('teacocoate', 'III', '62'),
  ('teacocosulfate', 'III', '62'),
  ('teacocoylalaninate', 'III', '62'),
  ('teacocoylglutamate', 'III', '62'),
  ('teacocoylglutaminate', 'III', '62'),
  ('teacocoylglycinate', 'III', '62'),
  ('teacocoylhydrolyzedcollagen', 'III', '62'),
  ('teacocoylhydrolyzedsoyprotein', 'III', '62'),
  ('teacocoylsarcosinate', 'III', '62'),
  ('teadextrinoctenylsuccinate', 'III', '62'),
  ('teadiethanolaminoethylpolyisobutenylsuccinate', 'III', '62'),
  ('teadimethiconepeg7phosphate', 'III', '62'),
  ('teadodecylbenzenesulfonate', 'III', '62'),
  ('teaglyceryldimaleate', 'III', '62'),
  ('teahydrochloride', 'III', '62'),
  ('teahydrogenatedcocoate', 'III', '62'),
  ('teahydrogenatedtallowoylglutamate', 'III', '62'),
  ('teahydroiodide', 'III', '62'),
  ('teaisostearate', 'III', '62'),
  ('teaisostearoylhydrolyzedcollagen', 'III', '62'),
  ('tealaneth5sulfate', 'III', '62'),
  ('tealauraminopropionate', 'III', '62'),
  ('tealaurate', 'III', '62'),
  ('tealauratemyristate', 'III', '62'),
  ('tealaureth4phosphate', 'III', '62'),
  ('tealaurethsulfate', 'III', '62'),
  ('tealauroylcollagenaminoacids', 'III', '62'),
  ('tealauroylglutamate', 'III', '62'),
  ('tealauroylhydrolyzedcollagen', 'III', '62'),
  ('tealauroylkeratinaminoacids', 'III', '62'),
  ('tealauroyllactylate', 'III', '62'),
  ('tealauroylmethylaminopropionate', 'III', '62'),
  ('tealauroylmyristoylaspartate', 'III', '62'),
  ('tealauroylsarcosinate', 'III', '62'),
  ('tealaurylphosphate', 'III', '62'),
  ('tealaurylsulfate', 'III', '62'),
  ('teamyristaminopropionate', 'III', '62'),
  ('teamyristate', 'III', '62'),
  ('teamyristoylhydrolyzedcollagen', 'III', '62'),
  ('teaoleate', 'III', '62'),
  ('teaoleoylhydrolyzedcollagen', 'III', '62'),
  ('teaoleoylsarcosinate', 'III', '62'),
  ('teaoleylsulfate', 'III', '62'),
  ('teapalmitate', 'III', '62'),
  ('teapalmkernelsarcosinate', 'III', '62'),
  ('teapeg3cocamidesulfate', 'III', '62'),
  ('teapeg50hydrogenatedcastoroilsuccinate', 'III', '62'),
  ('teaphenylbenzimidazolesulfonate', 'III', '62'),
  ('teaphenylbenzimidazolesulfonate', 'VI', '6'),
  ('tearosinate', 'III', '62'),
  ('teasorbate', 'III', '62'),
  ('teasorbate', 'V', '4'),
  ('teastearate', 'III', '62'),
  ('teatallate', 'III', '62'),
  ('teatridecylbenzenesulfonate', 'III', '62'),
  ('teaundecylenate', 'III', '62'),
  ('teaundecylenate', 'V', '18'),
  ('teaundecylenoylhydrolyzedcollagen', 'III', '62'),
  ('terephthalylidenedicamphorsulfonicacid', 'VI', '7'),
  ('terpenealcoholsacetates', 'III', '127'),
  ('terpenesandterpenoidssinpine', 'III', '130'),
  ('terpineol', 'III', '343'),
  ('terpinolene', 'III', '133'),
  ('tetraaminopyrimidinesulfate', 'III', '200'),
  ('tetrabromophenolblue', 'III', '319'),
  ('tetrahydrofurfurylalcohol', 'II', '1576'),
  ('tetramethrin', 'II', '1618'),
  ('tetramethylacetyloctahydronaphthalenes', 'III', '344'),
  ('tetrapotassiumetidronate', 'III', '53'),
  ('tetrasodiumetidronate', 'III', '53'),
  ('thimerosal', 'V', '16'),
  ('thioglycolicacid', 'III', '2a'),
  ('thujaoccidentalisbarkextract', 'III', '119'),
  ('thujaoccidentalisleafoil', 'III', '119'),
  ('thujaoccidentalisrootextract', 'III', '119'),
  ('thujaoccidentalisstemoil', 'III', '119'),
  ('tipaacrylatesethylhexylacrylatecopolymer', 'III', '62'),
  ('tipalaurethsulfate', 'III', '62'),
  ('tipalaurylsulfate', 'III', '62'),
  ('tipamyristate', 'III', '62'),
  ('tipastearate', 'III', '62'),
  ('titaniumdioxide', 'III', '321'),
  ('titaniumdioxide', 'VI', '27'),
  ('toluene', 'III', '185'),
  ('toluene25diamine', 'III', '9a'),
  ('tosylamide', 'II', '307'),
  ('transgenicnematoderhpolypeptide47', 'II', '416'),
  ('transgenicricerhpolypeptide45', 'II', '416'),
  ('transgenicsilkwormrhpolypeptide47', 'II', '416'),
  ('transgenicsilkwormrhpolypeptide69', 'II', '416'),
  ('transroseketone5', 'III', '159'),
  ('triclocarban', 'III', '100'),
  ('triclocarban', 'V', '23'),
  ('triclosan', 'V', '25'),
  ('triethanolamine', 'III', '62'),
  ('triisopropanolamine', 'III', '62'),
  ('trilaurylamine', 'III', '62'),
  ('trimethylbenzenepropanol', 'III', '345'),
  ('trimethylbenzoyldiphenylphosphineoxide', 'II', '1731'),
  ('trimethylolpropanetriacrylate', 'II', '1718'),
  ('trioctyldodecylborate', 'II', '1396'),
  ('tripeptide46hexapeptide40oligopeptide96oligopeptide91tetrapeptide38rhpolypeptide9', 'II', '416'),
  ('trisbiphenyltriazine', 'VI', '29'),
  ('tromethamine', 'III', '61'),
  ('turpentine', 'III', '124'),
  ('ultramarines', 'IV', '120'),
  ('undecylenamidedea', 'III', '60'),
  ('undecylenicacid', 'V', '18'),
  ('ureaperoxide', 'III', '12'),
  ('vanillin', 'III', '346'),
  ('vinylacetate', 'II', '1565'),
  ('wheatgermamidedea', 'III', '60'),
  ('zincacetate', 'III', '24'),
  ('zincascorbate', 'III', '24'),
  ('zincaspartate', 'III', '24'),
  ('zincborate', 'II', '1396'),
  ('zincborate', 'III', '24'),
  ('zincchloride', 'III', '24'),
  ('zinccitrate', 'III', '24'),
  ('zinccocethsulfate', 'III', '24'),
  ('zinccocosulfate', 'III', '24'),
  ('zinccysteinate', 'III', '24'),
  ('zincdibutyldithiocarbamate', 'III', '24'),
  ('zincformaldehydesulfoxylate', 'III', '24'),
  ('zincgluconate', 'III', '24'),
  ('zincglutamate', 'III', '24'),
  ('zincglycinate', 'III', '24'),
  ('zinchydrolyzedcollagen', 'III', '24'),
  ('zinchydrolyzedhyaluronate', 'III', '24'),
  ('zinclactate', 'III', '24'),
  ('zincmagnesiumaspartate', 'III', '24'),
  ('zincoxide', 'IV', '144'),
  ('zincoxide', 'VI', '30'),
  ('zincpentadecenetricarboxylate', 'III', '24'),
  ('zincperoxide', 'III', '12'),
  ('zincphenolsulfonate', 'III', '25'),
  ('zincpyrithione', 'II', '1670'),
  ('zincsalicylate', 'III', '24'),
  ('zincstearate', 'IV', '150'),
  ('zincsulfate', 'III', '24'),
  ('zincthiosalicylate', 'III', '24'),
  ('zincundecylenoylhydrolyzedwheatprotein', 'III', '24'),
  ('zirconiumdioxide', 'II', '391')
on conflict do nothing;

notify pgrst, 'reload schema';
