-- OpenCosmetic – "Pháp lý và chức năng": dữ liệu tối ưu của nguyên liệu cho công cụ phân tích công thức theo INCI.
--
--  * ingredient_guides: mỗi nguyên liệu một dòng – khoảng pH hiệu quả, nên kết hợp với chất nào, cần tránh gì,
--    thời hạn bảo vệ (chất bảo quản), pha thêm vào.
--  * ingredient_effect_ranges: khoảng nồng độ tối ưu theo từng tác dụng (hoạt chất, chất giữ ẩm, chất bảo quản…).
--  * Chỉ thành viên premium đọc được (công cụ dành cho premium); quản trị viên sửa trực tiếp.
--  * Không ràng buộc khoá ngoại tới ingredients để migration chạy được trước seed; id vẫn theo mẫu ing_….

create table public.ingredient_guides (
  ingredient_id  text primary key check (ingredient_id ~ '^ing_[a-z0-9_]+$'),
  role_vi        text not null,
  ph_min         numeric check (ph_min between 0 and 14),
  ph_max         numeric check (ph_max between 0 and 14),
  ph_note_vi     text,
  add_phase_vi   text,
  pairs_with     text[] not null default '{}',
  pairs_note_vi  text,
  avoid_vi       text,
  protection_vi  text,
  notes_vi       text,
  source_urls    text[] not null default '{}'
);

create table public.ingredient_effect_ranges (
  id            text primary key,
  ingredient_id text not null check (ingredient_id ~ '^ing_[a-z0-9_]+$'),
  effect_vi     text not null,
  min_pct       numeric not null check (min_pct >= 0),
  max_pct       numeric not null check (max_pct >= min_pct and max_pct <= 100),
  note_vi       text,
  source_url    text,
  position      integer not null default 0
);
create index ingredient_effect_ranges_ing_idx on public.ingredient_effect_ranges (ingredient_id, position);

alter table public.ingredient_guides enable row level security;
alter table public.ingredient_effect_ranges enable row level security;
create policy ingredient_guides_read on public.ingredient_guides for select using (public.is_premium());
create policy ingredient_guides_admin on public.ingredient_guides for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy ingredient_effect_ranges_read on public.ingredient_effect_ranges for select using (public.is_premium());
create policy ingredient_effect_ranges_admin on public.ingredient_effect_ranges for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant select on public.ingredient_guides, public.ingredient_effect_ranges to anon, authenticated;
grant insert, update, delete on public.ingredient_guides, public.ingredient_effect_ranges to authenticated;

-- ---------------------------------------------------------------------------
-- Dữ liệu ban đầu (nguồn ghi trong source_urls; "biên tập" = hướng dẫn thực hành của ban biên tập OpenCosmetic)
-- ---------------------------------------------------------------------------
insert into public.ingredient_guides (ingredient_id, role_vi, ph_min, ph_max, ph_note_vi, add_phase_vi, pairs_with, pairs_note_vi, avoid_vi, protection_vi, notes_vi, source_urls) values
('ing_phenoxyethanol', 'Chất bảo quản phổ rộng', 3, 12,
 'Hiệu quả trong khoảng pH rộng nên hợp với hầu hết sản phẩm chứa nước.',
 'Pha nguội, khi hỗn hợp dưới khoảng 60 °C, để hạn chế thất thoát.',
 '{ing_ehg}', 'Kết hợp ethylhexylglycerin (khoảng 0,1–0,3%) để tăng hiệu lực, nhất là với nấm men / nấm mốc; thêm chất tạo phức (chelator) cũng giúp tăng hiệu quả.',
 'Không dùng làm chất bảo quản duy nhất ở mức thấp hơn 0,5%. Tránh sản phẩm cho trẻ dưới 3 tuổi vùng quấn tã (khuyến cáo của EU).',
 'Hệ phenoxyethanol + ethylhexylglycerin thường đủ cho sản phẩm chứa nước dùng trong vài tháng sau khi mở, nhưng thời hạn thực tế phải xác nhận bằng thử thách vi sinh (ISO 11930). Đồ tự làm chưa thử nghiệm: dùng trong 1–3 tháng, bảo quản mát.',
 'Giới hạn pháp lý 1% (EU, ASEAN, Hàn Quốc).',
 '{https://ulprospector.ul.com/2532/pcc-phenoxyethanol-globally-approved-preservative/,https://www.legislation.gov.uk/eur/2009/1223/annex/V/data.pdf}'),
('ing_ehg', 'Chất tăng hiệu lực bảo quản, làm mềm da', 3, 12,
 'Ổn định trong khoảng pH rộng, đi cùng phenoxyethanol.',
 'Pha nguội cùng chất bảo quản.',
 '{ing_phenoxyethanol}', 'Dùng cùng phenoxyethanol theo tỷ lệ khoảng 1 : 9 (ví dụ 0,1% EHG + 0,9% phenoxyethanol).',
 'Không có tác dụng bảo quản đủ khi dùng một mình.',
 'Không tự quyết định thời hạn bảo vệ; phụ thuộc chất bảo quản chính.',
 null,
 '{https://ulprospector.ul.com/2532/pcc-phenoxyethanol-globally-approved-preservative/}'),
('ing_sodium_benzoate', 'Chất bảo quản (mạnh với nấm men / nấm mốc)', 3, 5.5,
 'Chỉ hiệu quả ở dạng axit benzoic tự do: cần pH ≤ 5,5, tốt nhất 4–5. Trên pH 5,5 hiệu lực giảm mạnh.',
 'Hoà vào pha nước; chỉnh pH xuống ≤ 5,5 sau cùng (axit citric).',
 '{ing_potassium_sorbate}', 'Kết hợp kali sorbat để phủ rộng nấm men, nấm mốc và vi khuẩn; có thể thêm chất tạo phức.',
 'Không dùng cho công thức pH trung tính hoặc kiềm. Cẩn thận với nhiều chất hoạt động bề mặt không ion có thể làm giảm hiệu lực.',
 'Hệ natri benzoat + kali sorbat ở pH 4,5–5,5 phù hợp cho sản phẩm rửa trôi và toner. Thời hạn thực tế cần thử thách vi sinh; đồ tự làm chưa thử nghiệm: dùng trong 1–3 tháng.',
 'Giới hạn tính theo axit benzoic: EU / ASEAN 2,5% rửa trôi, 0,5% lưu trên da; hệ số quy đổi 0,847.',
 '{https://asean.org/wp-content/uploads/2026/07/Annex-VI_Release_22nd-June-2026-clean.pdf}'),
('ing_potassium_sorbate', 'Chất bảo quản (chống nấm men / nấm mốc)', 3, 6,
 'Hiệu quả ở dạng axit sorbic tự do: cần pH thấp, tốt nhất ≤ 5,5.',
 'Hoà vào pha nước; chỉnh pH sau cùng.',
 '{ing_sodium_benzoate,ing_phenoxyethanol}', 'Không đủ với vi khuẩn khi dùng một mình: kết hợp natri benzoat (pH thấp) hoặc phenoxyethanol.',
 'Không dùng ở pH trên 6. Có thể chuyển màu vàng nhẹ theo thời gian.',
 'Phụ thuộc chất bảo quản đi kèm; cần thử thách vi sinh để xác định thời hạn.',
 'Giới hạn 0,6% tính theo axit sorbic (EU, ASEAN, Hàn Quốc); hệ số quy đổi 0,746.',
 '{https://asean.org/wp-content/uploads/2026/07/Annex-VI_Release_22nd-June-2026-clean.pdf}'),
('ing_niacinamide', 'Hoạt chất (vitamin B3)', 4.5, 7,
 'Ổn định nhất ở pH khoảng 5–7; tránh pH rất thấp và đun nóng lâu vì có thể thuỷ phân.',
 'Pha nước (tan trong nước); không cần đun lâu.',
 '{ing_panthenol,ing_glycerin}', 'Kết hợp tốt với panthenol, glycerin và các chất giữ ẩm; hợp với nền gel / serum nước.',
 'Tránh kết hợp trong cùng công thức với axit mạnh pH thấp (AHA/BHA nồng độ cao).',
 null,
 'Thử nghiệm lâm sàng: không gây châm chích tới 10%, không kích ứng tới 5%.',
 '{https://pmc.ncbi.nlm.nih.gov/articles/PMC11047333}'),
('ing_panthenol', 'Hoạt chất giữ ẩm, phục hồi (pro-vitamin B5)', 4, 7,
 'Ổn định trong khoảng pH 4–7; dễ phân huỷ ở môi trường quá axit hoặc kiềm.',
 'Pha nước hoặc pha nguội (dưới 70 °C).',
 '{ing_niacinamide,ing_glycerin}', 'Kết hợp tốt với niacinamide, glycerin, lô hội.',
 null, null, null,
 '{https://library.scconline.org/is-cacheable/1708709471711/Skin-Moisturizing-Pathenol-Based-Formulations.pdf}'),
('ing_glycerin', 'Chất giữ ẩm', 3, 10,
 'Ổn định trong khoảng pH rộng.',
 'Pha nước; có thể dùng để phân tán gum (xanthan) trước khi cho nước.',
 '{ing_xanthan,ing_panthenol}', 'Trộn trước với xanthan gum để không vón cục.',
 'Trên khoảng 10% dễ gây bết dính.', null, null,
 '{https://pubmed.ncbi.nlm.nih.gov/31840548/}'),
('ing_tocopherol', 'Chất chống oxy hoá (bảo vệ dầu)', null, null,
 'Dùng trong pha dầu, pH không áp dụng.',
 'Pha dầu, tốt nhất thêm khi đã hạ nhiệt.',
 '{ing_sunflower,ing_almond,ing_jojoba}', 'Bảo vệ dầu nhiều axit béo không no (hướng dương, hạnh nhân) khỏi ôi.',
 'Không phải chất bảo quản: không ngăn vi sinh vật.', null, null, '{}')
on conflict (ingredient_id) do update set
  role_vi = excluded.role_vi, ph_min = excluded.ph_min, ph_max = excluded.ph_max, ph_note_vi = excluded.ph_note_vi,
  add_phase_vi = excluded.add_phase_vi, pairs_with = excluded.pairs_with, pairs_note_vi = excluded.pairs_note_vi,
  avoid_vi = excluded.avoid_vi, protection_vi = excluded.protection_vi, notes_vi = excluded.notes_vi, source_urls = excluded.source_urls;

insert into public.ingredient_effect_ranges (id, ingredient_id, effect_vi, min_pct, max_pct, note_vi, source_url, position) values
('eff_phenoxy_pres', 'ing_phenoxyethanol', 'Bảo quản (kèm chất tăng hiệu lực)', 0.5, 1.0, 'Mức dùng phổ biến 0,5–0,8%; không vượt 1%.', 'https://ulprospector.ul.com/2532/pcc-phenoxyethanol-globally-approved-preservative/', 1),
('eff_ehg_boost', 'ing_ehg', 'Tăng hiệu lực bảo quản', 0.1, 0.3, 'Khoảng 1/9 lượng phenoxyethanol.', 'https://ulprospector.ul.com/2532/pcc-phenoxyethanol-globally-approved-preservative/', 1),
('eff_benzoate_pres', 'ing_sodium_benzoate', 'Bảo quản ở pH ≤ 5,5 (sản phẩm lưu trên da)', 0.2, 0.5, 'Không vượt 0,59% muối (0,5% tính theo axit) với sản phẩm lưu trên da.', 'https://asean.org/wp-content/uploads/2026/07/Annex-VI_Release_22nd-June-2026-clean.pdf', 1),
('eff_sorbate_pres', 'ing_potassium_sorbate', 'Chống nấm men / nấm mốc ở pH thấp', 0.1, 0.3, 'Thường 0,1–0,3% kèm natri benzoat; giới hạn 0,8% muối (0,6% axit).', 'https://asean.org/wp-content/uploads/2026/07/Annex-VI_Release_22nd-June-2026-clean.pdf', 1),
('eff_nia_sebum', 'ing_niacinamide', 'Giảm tiết dầu', 2, 5, 'Nhiều nghiên cứu lâm sàng ở mức 2–5%.', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11047333', 1),
('eff_nia_acne', 'ing_niacinamide', 'Hỗ trợ da mụn', 2, 4, 'Rõ hơn ở da dầu.', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11047333', 2),
('eff_nia_tone', 'ing_niacinamide', 'Làm đều màu da, mờ thâm', 4, 5, 'Nghiên cứu 4% giảm tăng sắc tố.', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11047333', 3),
('eff_nia_aging', 'ing_niacinamide', 'Chống oxy hoá, chống lão hoá', 4, 5, 'Mức thường dùng trong sản phẩm chống lão hoá.', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11047333', 4),
('eff_nia_calm', 'ing_niacinamide', 'Giảm dấu hiệu viêm, làm dịu', 5, 5, 'Nghiên cứu 2 tuần ở mức 5%.', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11047333', 5),
('eff_panth_hydra', 'ing_panthenol', 'Tăng độ ẩm lớp sừng', 0.5, 5, 'Mọi mức thử nghiệm (0,5–5%) đều tăng độ ẩm.', 'https://library.scconline.org/is-cacheable/1708709471711/Skin-Moisturizing-Pathenol-Based-Formulations.pdf', 1),
('eff_panth_barrier', 'ing_panthenol', 'Phục hồi hàng rào da (giảm mất nước qua da)', 1, 5, 'Từ 1% đã giảm TEWL có ý nghĩa.', 'https://library.scconline.org/is-cacheable/1708709471711/Skin-Moisturizing-Pathenol-Based-Formulations.pdf', 2),
('eff_gly_hum', 'ing_glycerin', 'Giữ ẩm', 1, 5, 'Trên 10% dễ bết dính.', 'https://pubmed.ncbi.nlm.nih.gov/31840548/', 1),
('eff_toco_oil', 'ing_tocopherol', 'Chống ôi dầu', 0.1, 0.5, 'Theo hướng dẫn biên tập: tính trên tổng công thức có dầu.', null, 1)
on conflict (id) do update set
  ingredient_id = excluded.ingredient_id, effect_vi = excluded.effect_vi, min_pct = excluded.min_pct, max_pct = excluded.max_pct,
  note_vi = excluded.note_vi, source_url = excluded.source_url, position = excluded.position;

notify pgrst, 'reload schema';
