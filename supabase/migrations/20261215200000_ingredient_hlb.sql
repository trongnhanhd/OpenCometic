-- OpenCosmetic – G3 "Pha": dữ liệu HLB và hệ số phân bố dầu/nước cho Phòng thí nghiệm công thức.
--
--  * ingredient_hlb: mỗi nguyên liệu một dòng.
--      - hlb: chỉ số HLB của chất nhũ hoá (null với dầu hoặc chất nhũ hoá không tính theo HLB).
--      - required_hlb: HLB yêu cầu của nguyên liệu pha dầu.
--      - kind: oil | nonionic | anionic | lc (nhũ hoá tinh thể lỏng) | cationic | preservative.
--      - partition_k: hệ số phân bố dầu/nước của chất bảo quản (ước lượng từ log P octanol/nước,
--        là trường hợp xấu nhất vì dầu mỹ phẩm thường giữ chất bảo quản ít hơn octanol).
--  * Bảng riêng thay vì cột ingredients.partition_k vì migration chạy trước seed.
--  * Ai cũng đọc được (con số tham khảo công khai); chỉ quản trị viên sửa.
--  * Không ràng buộc khoá ngoại tới ingredients để migration chạy được trước seed; id vẫn theo mẫu ing_….

create table public.ingredient_hlb (
  ingredient_id text primary key check (ingredient_id ~ '^ing_[a-z0-9_]+$'),
  hlb           numeric check (hlb between 0 and 40),
  required_hlb  numeric check (required_hlb between 0 and 20),
  kind          text not null check (kind in ('oil', 'nonionic', 'anionic', 'lc', 'cationic', 'preservative')),
  partition_k   numeric check (partition_k > 0),
  source_url    text,
  note_vi       text,
  check (kind <> 'oil' or hlb is null),
  check (kind not in ('nonionic', 'anionic') or hlb is not null)
);

alter table public.ingredient_hlb enable row level security;
create policy ingredient_hlb_read on public.ingredient_hlb for select using (true);
create policy ingredient_hlb_admin on public.ingredient_hlb for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant select on public.ingredient_hlb to anon, authenticated;
grant insert, update, delete on public.ingredient_hlb to authenticated;

insert into public.ingredient_hlb (ingredient_id, hlb, required_hlb, kind, partition_k, source_url, note_vi) values
-- Pha dầu: HLB yêu cầu
('ing_shea',              null, 8,    'oil', null, 'https://hlbcalc.com/materials', null),
('ing_jojoba',            null, 6,    'oil', null, 'https://hlbcalc.com/materials', null),
('ing_almond',            null, 7,    'oil', null, 'https://hlbcalc.com/materials', null),
('ing_coconut',           null, 8,    'oil', null, 'https://hlbcalc.com/materials', null),
('ing_sunflower',         null, 7,    'oil', null, 'https://hlbcalc.com/materials', null),
('ing_argan',             null, 11,   'oil', null, 'https://hlbcalc.com/materials', null),
('ing_rosehip',           null, 7,    'oil', null, 'https://hlbcalc.com/materials', null),
('ing_beeswax',           null, 12,   'oil', null, 'https://hlbcalc.com/materials', null),
('ing_squalane',          null, 11,   'oil', null, 'https://hlbcalc.com/materials', null),
('ing_cct',               null, 10,   'oil', null, 'https://hlbcalc.com/materials', null),
('ing_ipm',               null, 11.5, 'oil', null, 'https://hlbcalc.com/materials', null),
('ing_coco_caprylate',    null, 9.3,  'oil', null, 'https://hlbcalc.com/materials', null),
('ing_dimethicone',       null, 9,    'oil', null, 'https://hlbcalc.com/materials', null),
('ing_cetyl_alcohol',     null, 15.5, 'oil', null, 'https://hlbcalc.com/materials', 'Rượu béo làm đặc; tính vào pha dầu.'),
('ing_cetearyl_alcohol',  null, 15.5, 'oil', null, 'https://hlbcalc.com/materials', 'Rượu béo làm đặc; tính vào pha dầu.'),
('ing_stearic_acid',      null, 15,   'oil', null, 'https://hlbcalc.com/materials', null),
('ing_tocopherol',        null, 6,    'oil', null, 'https://hlbcalc.com/materials', null),
-- Chất nhũ hoá
('ing_polysorbate20',            16.7, null, 'nonionic', null, 'https://hlbcalc.com/materials', null),
('ing_glyceryl_stearate',        3.8,  null, 'nonionic', null, 'https://hlbcalc.com/materials', null),
('ing_glyceryl_stearate_citrate',12,   null, 'anionic',  null, 'https://hlbcalc.com/materials', null),
('ing_lecithin',                 4,    null, 'nonionic', null, 'https://hlbcalc.com/materials', 'HLB thay đổi theo loại lecithin; chỉ tham khảo.'),
('ing_olivate_blend',            9,    null, 'lc',       null, 'https://hlbcalc.com/materials', 'Nhũ hoá tinh thể lỏng: dùng theo liều nhà sản xuất, không tính theo HLB.'),
('ing_montanov68_blend',         9.5,  null, 'lc',       null, 'https://hlbcalc.com/materials', 'Nhũ hoá tinh thể lỏng: dùng theo liều nhà sản xuất, không tính theo HLB.'),
('ing_btms50_blend',             null, null, 'cationic', null, 'https://hlbcalc.com/materials', 'Nhũ hoá cation (dầu xả): không tính theo HLB.'),
-- Chất bảo quản: K ≈ 10^logP (octanol/nước)
('ing_phenoxyethanol', null, null, 'preservative', 14.5, 'https://pubchem.ncbi.nlm.nih.gov/compound/31236',
 'log Kow 1,16 (Hansch & Leo 1987, HSDB). Ước lượng xấu nhất: phần lớn tan vào pha dầu.'),
('ing_benzyl_alcohol', null, null, 'preservative', 12.6, 'https://en.wikipedia.org/wiki/Benzyl_alcohol',
 'log P 1,10. Ước lượng xấu nhất: phần lớn tan vào pha dầu.');
