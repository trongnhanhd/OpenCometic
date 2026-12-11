-- OpenCosmetic – khoảng tối ưu và cách dùng cho chất trong danh mục INCI.
--
--  * inci_catalog_guides: hướng dẫn biên tập cho 121 chất phổ biến nhất trong danh mục chưa có trong thư viện
--    (vai trò, khoảng dùng phổ biến, pH, pha / cách thêm, cần tránh). Khoảng dùng là mức thường gặp trong công thức và
--    tài liệu nhà cung cấp, đã đối chiếu mức tối đa Phụ lục EU; cần kiểm tra TDS của nguyên liệu cụ thể.
--    Chất còn lại dùng hướng dẫn chung theo nhóm chức năng CosIng (lib/analyze.ts, FUNCTION_GUIDES).
--  * Chỉ thành viên premium đọc được (như hướng dẫn trong thư viện); quản trị viên sửa.
--  * Sửa dữ liệu phụ lục: mục III/60, III/61 ghi «Maximum secondary amine content: 0.5%» là giới hạn tạp chất,
--    không phải nồng độ tối đa của chất.
--  * Bổ sung liên kết bị sót do chú thích «(1)» trong tên: cetrimonium chloride → III/286, behentrimonium chloride → III/287.

create table if not exists public.inci_catalog_guides (
  inci_key      text primary key references public.inci_catalog (inci_key) on delete cascade,
  role_vi       text not null,
  use_min       numeric not null check (use_min >= 0),
  use_max       numeric not null check (use_max >= use_min and use_max <= 100),
  use_note_vi   text,
  ph_min        numeric check (ph_min between 0 and 14),
  ph_max        numeric check (ph_max between 0 and 14),
  add_phase_vi  text,
  avoid_vi      text,
  notes_vi      text
);

alter table public.inci_catalog_guides enable row level security;
drop policy if exists inci_catalog_guides_read on public.inci_catalog_guides;
create policy inci_catalog_guides_read on public.inci_catalog_guides for select using (public.is_premium());
drop policy if exists inci_catalog_guides_admin on public.inci_catalog_guides;
create policy inci_catalog_guides_admin on public.inci_catalog_guides for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant select on public.inci_catalog_guides to anon, authenticated;
grant insert, update, delete on public.inci_catalog_guides to authenticated;

update public.inci_eu_annex_entries set max_pct = null, basis = null
 where annex = 'III' and ref in ('60', '61') and max_text ilike '%secondary amine%';

insert into public.inci_catalog_eu_links (inci_key, annex, ref)
select k, a, r from (values ('cetrimoniumchloride', 'III', '286'), ('behentrimoniumchloride', 'III', '287')) v(k, a, r)
 where exists (select 1 from public.inci_catalog c where c.inci_key = v.k)
on conflict do nothing;

insert into public.inci_catalog_guides (inci_key, role_vi, use_min, use_max, use_note_vi, ph_min, ph_max, add_phase_vi, avoid_vi, notes_vi) values
  ('propyleneglycol', 'Chất giữ ẩm, dung môi', 1, 10, 'Thường 2–5% trong kem, serum; đến 10% khi dùng làm dung môi chiết xuất.', 3, 10, 'Pha nước; hoà tan trước chiết xuất hoặc paraben rồi cho vào.', 'Trên khoảng 10% dễ châm chích với da nhạy cảm.', 'Có thể thay bằng propanediol hoặc butylene glycol nếu cần nhãn dịu hơn.'),
  ('sodiumlaurethsulfate', 'Chất hoạt động bề mặt anion (làm sạch, tạo bọt)', 5, 15, 'Tính theo chất hoạt động: 6–12% trong dầu gội, sữa tắm; nguyên liệu thương mại thường 25–70%.', 5, 7, 'Pha nước, khuấy chậm để tránh bọt; làm đặc bằng muối sau khi phối với betaine.', 'Không dùng một mình cho da nhạy cảm; tránh khuấy mạnh gây bọt khí.', 'Phối cocamidopropyl betaine (tỉ lệ khoảng 3:1) để dịu hơn và dễ làm đặc.'),
  ('tocopherylacetate', 'Vitamin E dạng ester (dưỡng da, chống oxy hoá công thức)', 0.1, 2, '0,1–0,5% để chống oxy hoá dầu; 1–2% khi muốn ghi công dụng dưỡng.', 3, 8, 'Pha dầu, thêm khi dưới 60 °C.', 'Kém hiệu quả chống oxy hoá công thức hơn tocopherol tự do.', 'Ổn định hơn tocopherol, chuyển thành vitamin E trên da chậm.'),
  ('edta', 'Chất tạo phức (chelat)', 0.05, 0.2, '0,05–0,1% thường đủ.', 3, 10, 'Pha nước, đầu quy trình.', 'Khó phân huỷ sinh học; có thể thay bằng sodium phytate hoặc GLDA.', 'Tăng hiệu lực chất bảo quản và giữ màu, mùi.'),
  ('alcoholdenat', 'Dung môi, se khít, kháng khuẩn', 5, 70, '5–15% trong toner; 60–70% trong gel rửa tay hoặc nước hoa dạng xịt.', 4, 8, 'Thêm cuối ở nhiệt độ phòng, bình kín.', 'Làm khô da khi dùng nhiều cho da khô; dễ cháy.', 'Từ khoảng 15–20% trở lên có thể góp phần tự bảo quản.'),
  ('silica', 'Hấp thụ dầu, làm mờ, tạo cảm giác mịn', 0.5, 10, '1–5% trong kem, kem lót; đến 10% trong phấn.', null, null, 'Phân tán vào pha dầu hoặc thêm cuối với khuấy đều.', 'Bột mịn: tránh hít khi cân, đeo khẩu trang.', 'Silica cầu xốp cho hiệu ứng mờ mịn tốt hơn.'),
  ('sorbitol', 'Chất giữ ẩm', 1, 10, '2–5% trong kem; 10–20% trong kem đánh răng.', 3, 10, 'Pha nước.', 'Trên 10% trong sản phẩm bôi da dễ dính.', 'Dịu, ít mùi, dùng thay một phần glycerin.'),
  ('glycoldistearate', 'Chất làm đục, tạo ánh ngọc trai', 0.5, 3, '1–2% cho hiệu ứng ngọc trai trong dầu gội, sữa tắm.', 5, 8, 'Đun cùng chất hoạt động bề mặt tới 70–75 °C cho tan, để nguội chậm có khuấy để kết tinh.', 'Làm nguội quá nhanh sẽ đục mờ, không lấp lánh.', 'Có sẵn dạng pha trộn nguội (pearl concentrate).'),
  ('guarhydroxypropyltrimoniumchloride', 'Polymer cation dưỡng tóc, da', 0.1, 0.5, '0,1–0,3% trong dầu gội 2 trong 1, sữa tắm.', 4, 7, 'Phân tán vào nước rồi hạ pH khoảng 4–5 để hydrat hoá, sau đó cho chất hoạt động bề mặt.', 'Quá liều gây bết tóc, tích tụ.', 'Tạo phức với chất hoạt động bề mặt anion khi pha loãng, giúp lắng đọng dưỡng chất.'),
  ('sodiumcitrate', 'Đệm pH, tạo phức', 0.1, 1, 'Dùng cùng axit citric để giữ pH ổn định.', 3, 8, 'Pha nước.', null, 'Cặp axit citric / natri citrat tạo hệ đệm pH 3–6.'),
  ('hydratedsilica', 'Chất mài mòn nhẹ, làm đặc', 1, 25, '10–25% trong kem đánh răng; 1–3% làm đặc gel.', null, null, 'Phân tán vào pha nước hoặc glycerin.', 'Hạt thô có thể làm xước men răng; chọn loại có RDA thấp.', null),
  ('methylisothiazolinone', 'Chất bảo quản (isothiazolinone)', 0.0005, 0.0015, 'Chỉ sản phẩm rửa trôi, tối đa 0,0015% (EU).', 2, 9, 'Pha nguội, dưới 40 °C.', 'Cấm trong sản phẩm lưu trên da tại EU; chất gây dị ứng tiếp xúc mạnh.', 'Nên thay bằng hệ phenoxyethanol + ethylhexylglycerin hoặc axit hữu cơ.'),
  ('mica', 'Bột khoáng tạo ánh, làm đục', 1, 30, '1–5% trong kem; 10–30% trong phấn mắt, phấn má.', null, null, 'Thêm cuối, khuấy đều; với bột, trộn khô.', 'Hít bụi mica gây hại phổi; chọn nguồn khai thác có trách nhiệm.', 'Thường phủ titanium dioxide hoặc oxit sắt để có màu ánh kim.'),
  ('cellulosegum', 'Chất làm đặc (CMC)', 0.3, 2, '0,5–1,5% cho gel, kem đánh răng.', 4, 10, 'Rắc vào nước có khuấy mạnh hoặc phân tán trước trong glycerin.', 'Không tương hợp tốt với muối và cation mạnh.', 'Gel trong, không cần trung hoà.'),
  ('benzoicacid', 'Chất bảo quản (axit hữu cơ)', 0.1, 0.5, 'Lưu trên da tối đa 0,5% (axit), rửa trôi 2,5% (EU).', 3, 5, 'Hoà trong glycerin hoặc glycol trước, thêm vào pha nước nguội.', 'Mất hiệu lực khi pH trên khoảng 5,5.', 'Kết hợp kali sorbat để phủ cả nấm.'),
  ('titaniumdioxide', 'Chất lọc UV vật lý, làm trắng đục', 2, 25, '5–25% làm chất lọc UV (EU tối đa 25%); 0,1–1% để làm đục.', null, null, 'Phân tán vào pha dầu hoặc pha nước tuỳ loại phủ bề mặt; nghiền hoặc khuấy cắt cao.', 'Dạng bột có thể hít: không dùng trong sản phẩm xịt có thể hít (EU).', 'Chọn loại phủ bề mặt phù hợp pha; gây vệt trắng ở nồng độ cao.'),
  ('sodiumsaccharin', 'Chất tạo vị ngọt (kem đánh răng, son)', 0.05, 0.3, '0,1–0,3% trong kem đánh răng.', null, null, 'Pha nước.', null, 'Chỉ dùng cho sản phẩm vùng miệng.'),
  ('glyceryloleate', 'Chất nhũ hoá W/O phụ, làm mềm', 0.5, 5, '1–3% phối với chất nhũ hoá chính.', 4, 8, 'Pha dầu.', 'Dễ oxy hoá: thêm tocopherol.', null),
  ('methylchloroisothiazolinone', 'Chất bảo quản (hỗn hợp MCI/MI)', 0.0005, 0.0015, 'Chỉ dùng hỗn hợp 3:1 với MI, sản phẩm rửa trôi, tối đa 0,0015% (EU).', 2, 8, 'Pha nguội.', 'Không dùng cho sản phẩm lưu trên da; dị ứng mạnh.', null),
  ('triethanolamine', 'Chất trung hoà (carbomer, axit béo)', 0.1, 2.5, 'Đủ để trung hoà carbomer (khoảng 1:1 theo khối lượng); EU tối đa 2,5% sản phẩm lưu trên da.', 6, 8, 'Thêm cuối để chỉnh pH.', 'Không phối với chất tạo nitrosamin; hàm lượng amin bậc hai tối đa 0,5%.', 'Có thể thay bằng natri hydroxide hoặc arginine.'),
  ('paraffinumliquidum', 'Dầu khoáng (làm mềm, khoá ẩm)', 1, 30, '2–10% trong kem; đến 100% trong dầu em bé.', null, null, 'Pha dầu.', 'Chỉ dùng loại tinh chế đạt chuẩn dược / mỹ phẩm.', 'Rất ổn định, không ôi, giá thấp.'),
  ('stearylalcohol', 'Rượu béo làm đặc, đồng nhũ hoá', 0.5, 5, '1–4% trong kem, dầu xả.', 3, 9, 'Pha dầu, đun tới tan (khoảng 60 °C).', 'Nhiều quá cho cảm giác nặng, sáp.', null),
  ('octyldodecanol', 'Dầu làm mềm', 1, 15, '2–10%.', null, null, 'Pha dầu.', null, 'Ổn định, ít ôi, cảm giác trung bình.'),
  ('c1215alkylbenzoate', 'Ester làm mềm, hoà tan chất lọc UV', 2, 15, '5–15% trong kem chống nắng.', null, null, 'Pha dầu.', null, 'Hoà tan tốt avobenzone, octocrylene; cảm giác nhẹ.'),
  ('polyquaternium7', 'Polymer cation dưỡng tóc', 0.2, 2, '0,5–2% (dung dịch thương mại khoảng 9%).', 4, 8, 'Pha nước, thêm sau chất hoạt động bề mặt.', null, null),
  ('pentyleneglycol', 'Chất giữ ẩm, tăng hiệu lực bảo quản', 1, 5, '2–5%.', 3, 9, 'Pha nước hoặc pha nguội.', 'Trên khoảng 5% có thể châm chích.', 'Hỗ trợ bảo quản, không phải chất bảo quản theo Phụ lục V.'),
  ('cocamidemea', 'Chất tăng bọt, làm đặc', 1, 4, '1–3% trong dầu gội, sữa tắm.', 5, 8, 'Đun chảy (khoảng 70 °C) rồi cho vào chất hoạt động bề mặt ấm.', 'Chứa amin: hàm lượng amin bậc hai tối đa 0,5% (EU).', null),
  ('isopropylalcohol', 'Dung môi', 1, 70, 'Thường 5–20%; đến 70% trong chất sát khuẩn.', null, null, 'Thêm cuối, bình kín.', 'Làm khô da; dễ cháy; mùi mạnh.', null),
  ('isopropylpalmitate', 'Ester làm mềm, thấm nhanh', 1, 15, '2–10%.', null, null, 'Pha dầu.', 'Có thể gây mụn với da dễ nổi mụn.', null),
  ('cetrimoniumchloride', 'Chất hoạt động bề mặt cation (dưỡng tóc)', 0.2, 2.5, 'EU: dầu xả rửa trôi tối đa 2,5%; lưu trên tóc 1%; mặt 0,5%.', 3, 6, 'Pha nước hoặc cho vào pha nước nóng cùng rượu béo.', 'Không phối với chất hoạt động bề mặt anion nồng độ cao.', null),
  ('alcohol', 'Dung môi, se khít', 5, 70, 'Như cồn biến tính: 5–15% toner, 60–70% sát khuẩn tay.', 4, 8, 'Thêm cuối, bình kín.', 'Làm khô da; dễ cháy.', null),
  ('butylmethoxydibenzoylmethane', 'Chất lọc UVA (avobenzone)', 2, 5, 'EU tối đa 5%.', null, null, 'Hoà tan hoàn toàn trong ester (C12-15 alkyl benzoate) ở pha dầu nóng.', 'Kém bền ánh sáng: cần octocrylene hoặc bemotrizinol; tránh ion sắt, kẽm oxit không phủ.', null),
  ('peg100stearate', 'Chất nhũ hoá O/W (thường kèm glyceryl stearate)', 1, 5, '2–5% tổng hệ nhũ hoá.', 4, 9, 'Pha dầu.', null, null),
  ('palmiticacid', 'Axit béo (đồng nhũ hoá, xà phòng hoá)', 1, 10, '2–5% trong kem; nhiều hơn trong sữa rửa mặt dạng xà phòng.', null, null, 'Pha dầu; trung hoà bằng kiềm nếu làm xà phòng.', null, null),
  ('sodiumlaurylsulfate', 'Chất hoạt động bề mặt anion mạnh', 1, 12, 'Tính theo chất hoạt động: 1–2% kem đánh răng; 5–12% sản phẩm rửa.', 5, 8, 'Pha nước.', 'Gây kích ứng da hơn SLES; không dùng cho sản phẩm lưu trên da.', null),
  ('bht', 'Chất chống oxy hoá cho dầu', 0.01, 0.1, '0,01–0,1%; EU giới hạn 0,8% (nước súc miệng 0,001%).', null, null, 'Pha dầu.', null, null),
  ('disteardimoniumhectorite', 'Chất làm đặc pha dầu (đất sét hữu cơ)', 0.5, 3, '1–3% trong son, kem W/O.', null, null, 'Phân tán trong dầu, cần chất hoạt hoá phân cực (propylene carbonate hoặc cồn) và khuấy cắt cao.', null, null),
  ('tetrasodiumglutamatediacetate', 'Chất tạo phức (GLDA)', 0.05, 0.2, '0,1% thường đủ.', 3, 11, 'Pha nước.', null, 'Phân huỷ sinh học, thay thế EDTA.'),
  ('peg7glycerylcocoate', 'Chất bổ sung lipid, tan trong nước', 1, 5, '1–5% trong sữa tắm, dầu gội, nước tẩy trang.', 4, 8, 'Pha nước hoặc thêm cuối.', null, null),
  ('ethylhexylsalicylate', 'Chất lọc UVB (octisalate)', 2, 5, 'EU tối đa 5%.', null, null, 'Pha dầu.', null, 'Hoà tan tốt avobenzone.'),
  ('behentrimoniumchloride', 'Chất dưỡng tóc cation', 0.5, 5, '1–4% trong dầu xả (EU: rửa trôi tối đa 5% tổng với cetrimonium).', 3, 6, 'Pha dầu hoặc pha nước nóng cùng rượu béo (cetearyl alcohol).', 'Không cho da mặt lưu lại nồng độ cao.', null),
  ('dipropyleneglycol', 'Dung môi (nước hoa, chiết xuất)', 1, 10, null, null, null, 'Pha nước hoặc trộn với hương liệu.', null, null),
  ('hydroxyacetophenone', 'Chất chống oxy hoá, tăng hiệu lực bảo quản', 0.3, 1, '0,5% phổ biến, phối với 1,2-hexanediol.', 3, 8, 'Hoà trong glycol hoặc nước ấm.', null, 'Không phải chất bảo quản theo Phụ lục V.'),
  ('ceteareth20', 'Chất nhũ hoá O/W (HLB cao)', 1, 4, 'Phối cetearyl alcohol để tạo kem.', 4, 9, 'Pha dầu.', 'Có thể chứa vết 1,4-dioxane, chọn nguồn tinh chế.', null),
  ('pentaerythrityltetraditbutylhydroxyhydrocinnamate', 'Chất chống oxy hoá pha dầu', 0.02, 0.2, '0,05–0,1%.', null, null, 'Pha dầu.', null, null),
  ('propylenecarbonate', 'Dung môi, hoạt hoá đất sét hữu cơ', 0.3, 2, 'Khoảng 30% khối lượng đất sét hữu cơ.', null, null, 'Thêm vào dầu đã phân tán đất sét.', null, null),
  ('sodiumstearoylglutamate', 'Chất nhũ hoá anion nguồn axit amin', 0.3, 2, '0,5–1,5%.', 5, 7, 'Pha nước hoặc pha dầu nóng.', null, null),
  ('bisabolol', 'Hoạt chất làm dịu', 0.1, 1, '0,1–0,5%.', 3, 8, 'Pha dầu hoặc pha nguội.', null, null),
  ('methylparaben', 'Chất bảo quản (paraben)', 0.1, 0.4, 'EU tối đa 0,4% (một paraben), 0,8% tổng paraben dạng este.', 3, 8, 'Hoà trong glycol nóng hoặc pha nước 70 °C.', null, 'Phối propylparaben hoặc phenoxyethanol để phủ nấm.'),
  ('maltodextrin', 'Chất tạo màng, độn', 1, 10, null, null, null, 'Pha nước hoặc trộn bột.', null, null),
  ('potassiumhydroxide', 'Kiềm chỉnh pH, xà phòng hoá', 0.05, 1, 'Lượng vừa đủ chỉnh pH; xà phòng lỏng tính theo chỉ số xà phòng hoá.', null, null, 'Pha loãng trước, thêm từng ít, đo pH.', 'Ăn da ở dạng đặc; EU giới hạn pH sản phẩm (ví dụ ≤ 11 cho chất duỗi tóc).', null),
  ('hexyleneglycol', 'Dung môi, giữ ẩm', 0.5, 5, null, null, null, 'Pha nước.', 'Có thể kích ứng ở nồng độ cao.', null),
  ('aloebarbadensisleafjuicepowder', 'Chiết xuất nha đam dạng bột (dưỡng ẩm, làm dịu)', 0.1, 1, 'Bột cô đặc 200:1, 0,1–0,5% tương đương 20–100% dịch.', 3, 7, 'Hoà trong nước nguội.', null, null),
  ('laureth4', 'Chất nhũ hoá, hoà tan', 0.5, 5, null, null, null, 'Pha dầu hoặc pha nước.', null, null),
  ('cococaprylate', 'Ester làm mềm nhẹ (thay silicone)', 2, 15, null, null, null, 'Pha dầu.', null, 'Cảm giác khô thoáng, nguồn thực vật.'),
  ('hydrogenatedpalmglyceridescitrate', 'Chất chống oxy hoá hỗ trợ, làm mềm', 0.05, 0.5, null, null, null, 'Pha dầu.', null, null),
  ('arginine', 'Axit amin (chỉnh pH, dưỡng ẩm)', 0.1, 2, 'Vừa đủ trung hoà carbomer; 0,5–2% để dưỡng.', 5, 8, 'Pha nước.', null, null),
  ('perseagratissimaoil', 'Dầu bơ (làm mềm, bổ sung lipid)', 1, 20, '2–10% trong kem; cao hơn trong dầu dưỡng.', null, null, 'Pha dầu, dưới 70 °C.', 'Dễ ôi: thêm tocopherol.', null),
  ('glycerylstearatese', 'Chất nhũ hoá tự nhũ (chứa xà phòng)', 2, 6, '3–5%.', 5, 8, 'Pha dầu.', 'Không bền ở pH thấp (dưới 5).', null),
  ('sorbicacid', 'Chất bảo quản (chống nấm)', 0.1, 0.6, 'EU tối đa 0,6% (axit).', 3, 5.5, 'Hoà trong glycol ấm.', 'Mất hiệu lực khi pH trên 6.', null),
  ('amodimethicone', 'Silicone amin dưỡng tóc', 0.5, 3, 'Tính theo silicone hoạt tính; nhũ tương thương mại khoảng 20–35%.', 4, 7, 'Thêm nhũ tương silicone ở pha nguội.', null, null),
  ('ethylhexylmethoxycinnamate', 'Chất lọc UVB (octinoxate)', 2, 10, 'EU tối đa 10%.', null, null, 'Pha dầu.', 'Làm avobenzone kém bền hơn; một số nơi hạn chế vì môi trường biển.', null),
  ('sodiumsalicylate', 'Chất bảo quản', 0.1, 0.5, 'EU tối đa 0,5% (axit) khi làm chất bảo quản.', 3, 6, 'Pha nước.', null, null),
  ('ethylhexyltriazone', 'Chất lọc UVB hiệu quả cao', 1, 5, 'EU tối đa 5%.', null, null, 'Hoà trong ester nóng ở pha dầu.', 'Dễ kết tinh nếu dung môi không đủ.', null),
  ('petrolatum', 'Vaseline (khoá ẩm)', 1, 30, '5–30% trong kem nứt nẻ; đến 100% trong sáp dưỡng.', null, null, 'Pha dầu.', 'Chỉ dùng loại tinh chế đạt chuẩn (EU Phụ lục II cấm nếu không rõ quy trình tinh chế).', null),
  ('sodiumbicarbonate', 'Đệm, mài mòn nhẹ, khử mùi', 0.5, 10, null, null, null, 'Pha nước hoặc trộn bột.', 'pH kiềm khoảng 8: có thể kích ứng nách khi dùng nhiều.', null),
  ('bisethylhexyloxyphenolmethoxyphenyltriazine', 'Chất lọc UV phổ rộng (bemotrizinol)', 1, 10, 'EU tối đa 10%.', null, null, 'Hoà trong ester nóng ở pha dầu.', null, 'Làm bền avobenzone.'),
  ('cocobetaine', 'Chất hoạt động bề mặt lưỡng tính', 2, 10, null, 4, 8, 'Pha nước.', null, 'Dịu, tăng bọt và làm đặc hệ anion.'),
  ('aluminumchlorohydrate', 'Chất giảm tiết mồ hôi', 10, 25, '10–20% (tính khan) trong lăn khử mùi.', 3.5, 4.5, 'Pha nước, thêm cuối.', 'Gây vết ố áo; kích ứng da vừa cạo.', null),
  ('isododecane', 'Dầu bay hơi', 2, 30, null, null, null, 'Pha dầu, thêm khi dưới 40 °C.', 'Dễ cháy, bay hơi khi đun.', null),
  ('dicaprylylcarbonate', 'Ester làm mềm rất nhẹ', 2, 15, null, null, null, 'Pha dầu.', null, 'Hoà tan tốt chất lọc UV, cảm giác khô.'),
  ('ascorbylpalmitate', 'Chất chống oxy hoá pha dầu', 0.01, 0.2, '0,02–0,1% để bảo vệ dầu.', null, null, 'Pha dầu, dưới 60 °C.', null, null),
  ('stearamidopropyldimethylamine', 'Chất dưỡng tóc (amidoamine)', 0.5, 3, 'Trung hoà bằng axit lactic hoặc citric để tạo cation.', 3.5, 5, 'Pha dầu nóng; thêm axit vào pha nước trước.', null, null),
  ('glycinesojaoil', 'Dầu đậu nành (làm mềm)', 1, 20, null, null, null, 'Pha dầu.', 'Dễ ôi; dị ứng đậu nành hiếm qua da.', null),
  ('ethylhexylpalmitate', 'Ester làm mềm', 1, 15, null, null, null, 'Pha dầu.', null, null),
  ('talc', 'Bột thấm hút, độn', 5, 90, 'Nền phấn phủ đến khoảng 90%; kem: 1–5%.', null, null, 'Trộn khô.', 'Chỉ dùng loại không chứa amiăng; tránh hít (EU yêu cầu cảnh báo với phấn trẻ em).', null),
  ('dicaprylylether', 'Dầu làm mềm nhẹ', 2, 15, null, null, null, 'Pha dầu.', null, null),
  ('sodiumcocoylglutamate', 'Chất hoạt động bề mặt anion dịu (axit amin)', 3, 15, null, 5, 7, 'Pha nước.', null, null),
  ('sodiumlactate', 'Chất giữ ẩm, đệm pH', 0.5, 5, null, 3, 7, 'Pha nước.', null, null),
  ('sodiumxylenesulfonate', 'Chất tăng tan, giảm độ nhớt', 0.5, 3, null, null, null, 'Pha nước.', null, null),
  ('potassiumcetylphosphate', 'Chất nhũ hoá anion (kem chống nắng)', 0.5, 3, null, 5, 8, 'Pha nước hoặc pha dầu nóng.', null, null),
  ('octocrylene', 'Chất lọc UVB, làm bền avobenzone', 2, 10, 'EU tối đa 10% (9% trong xịt).', null, null, 'Pha dầu.', 'Có thể phân huỷ tạo benzophenone theo thời gian.', null),
  ('carrageenan', 'Chất làm đặc, tạo gel', 0.2, 1.5, null, 4, 9, 'Rắc vào nước nóng có khuấy.', null, null),
  ('behenylalcohol', 'Rượu béo làm đặc', 0.5, 5, null, null, null, 'Pha dầu.', null, null),
  ('sodiumlevulinate', 'Chất tăng hiệu lực bảo quản', 0.3, 1, 'Thường phối natri anisat.', 4, 5.5, 'Pha nước.', null, null),
  ('dmdmhydantoin', 'Chất bảo quản giải phóng formaldehyde', 0.1, 0.6, 'EU tối đa 0,6%.', 3, 9, 'Pha nguội.', 'Phải ghi cảnh báo khi formaldehyde giải phóng vượt 0,001%; nên tránh.', null),
  ('sodiumgluconate', 'Chất tạo phức', 0.1, 0.5, null, 3, 9, 'Pha nước.', null, null),
  ('calciumcarbonate', 'Chất mài mòn, độn', 5, 50, '20–50% kem đánh răng; 5–20% bột.', null, null, 'Trộn bột hoặc phân tán vào pha nước.', null, null),
  ('trisodiumethylenediaminedisuccinate', 'Chất tạo phức (EDDS)', 0.05, 0.3, null, 3, 11, 'Pha nước.', null, null),
  ('sodiumc1416olefinsulfonate', 'Chất hoạt động bề mặt anion', 5, 15, null, 5, 8, 'Pha nước.', null, null),
  ('ceramicrocristallina', 'Sáp vi tinh thể (tạo cấu trúc son, sáp)', 1, 15, null, null, null, 'Đun chảy trong pha dầu (70–90 °C).', null, null),
  ('paraffin', 'Sáp paraffin', 1, 20, null, null, null, 'Đun chảy trong pha dầu.', null, null),
  ('ethylhexylstearate', 'Ester làm mềm', 1, 15, null, null, null, 'Pha dầu.', null, null),
  ('sodiumpolyacrylate', 'Chất làm đặc, ổn định', 0.2, 2, null, 5, 9, 'Phân tán vào pha nước hoặc dầu tuỳ dạng.', 'Nhạy với muối.', null),
  ('sodiumcocosulfate', 'Chất hoạt động bề mặt anion (dầu dừa)', 5, 15, null, 5, 8, 'Pha nước.', 'Mạnh tương tự SLS.', null),
  ('piroctoneolamine', 'Chất trị gàu, bảo quản', 0.1, 1, 'EU: dầu gội rửa trôi tối đa 1%; sản phẩm khác 0,5%.', 4, 9, 'Hoà trong nước ấm hoặc glycol.', null, null),
  ('xylitol', 'Chất giữ ẩm', 1, 5, null, null, null, 'Pha nước.', null, null),
  ('magnesiumsulfate', 'Ổn định nhũ tương W/O', 0.5, 1, '0,5–1% trong pha nước của kem W/O.', null, null, 'Pha nước.', null, null),
  ('zincoxide', 'Chất lọc UV vật lý phổ rộng', 5, 25, 'EU tối đa 25%.', null, null, 'Phân tán trong dầu hoặc nước tuỳ loại phủ, khuấy cắt cao.', 'Không dùng dạng có thể hít trong xịt (EU); vệt trắng.', null),
  ('ceramidenp', 'Ceramide phục hồi hàng rào da', 0.05, 1, 'Phối cholesterol và axit béo theo tỉ lệ sinh lý.', 4, 7, 'Hoà tan trong pha dầu nóng (khoảng 80–90 °C).', 'Dễ kết tinh lại nếu không hoà tan đủ.', null),
  ('diethylaminohydroxybenzoylhexylbenzoate', 'Chất lọc UVA (DHHB)', 1, 10, 'EU tối đa 10%.', null, null, 'Pha dầu.', null, null),
  ('glucose', 'Chất giữ ẩm', 0.5, 5, null, null, null, 'Pha nước.', null, null),
  ('propylparaben', 'Chất bảo quản (paraben)', 0.05, 0.14, 'EU tối đa 0,14% (tổng propyl và butylparaben).', 3, 8, 'Hoà trong glycol nóng.', 'Không dùng cho sản phẩm lưu trên vùng quấn tã trẻ dưới 3 tuổi (EU).', null),
  ('steareth2', 'Chất nhũ hoá (HLB thấp, phối steareth-21)', 1, 4, null, null, null, 'Pha dầu.', null, null),
  ('biotin', 'Vitamin B7 (dưỡng tóc, da)', 0.01, 0.6, null, 4, 8, 'Hoà trong nước ấm.', 'Tan kém trong nước.', null),
  ('caffeine', 'Hoạt chất (giảm bọng mắt, kích thích da đầu)', 0.5, 3, null, 4, 7, 'Hoà trong nước ấm (tan khoảng 2% ở 25 °C).', 'Kết tinh lại nếu vượt độ tan.', null),
  ('disodiumcocoamphodiacetate', 'Chất hoạt động bề mặt lưỡng tính dịu', 2, 10, null, 5, 8, 'Pha nước.', null, null),
  ('phenylbenzimidazolesulfonicacid', 'Chất lọc UVB tan trong nước (ensulizole)', 1, 8, 'EU tối đa 8% (tính theo axit).', 7, 8, 'Trung hoà bằng kiềm (triethanolamine, NaOH) trong pha nước.', 'Kết tủa khi pH dưới 7.', null),
  ('aminomethylpropanol', 'Chất trung hoà', 0.05, 1, null, null, null, 'Thêm cuối để chỉnh pH.', null, null),
  ('cetylpalmitate', 'Sáp ester tạo cấu trúc', 0.5, 5, null, null, null, 'Pha dầu.', null, null),
  ('lauricacid', 'Axit béo (xà phòng, đồng nhũ hoá)', 1, 10, null, null, null, 'Pha dầu.', null, null),
  ('peg8', 'Chất giữ ẩm, dung môi', 1, 10, null, null, null, 'Pha nước.', null, null),
  ('polyethylene', 'Hạt mài, tạo cấu trúc', 1, 15, null, null, null, 'Trộn hoặc đun trong dầu.', 'EU hạn chế vi nhựa cố ý thêm (Quy định 2023/2055): tránh hạt rắn trong sản phẩm rửa trôi.', null),
  ('glycine', 'Axit amin dưỡng ẩm', 0.1, 2, null, null, null, 'Pha nước.', null, null),
  ('benzophenone4', 'Chất lọc UV tan trong nước', 1, 5, 'EU tối đa 5% (tính theo axit).', null, null, 'Pha nước.', null, null),
  ('cetearylglucoside', 'Chất nhũ hoá O/W nguồn đường', 1, 5, null, 4, 8, 'Pha dầu (thường kèm cetearyl alcohol).', null, null),
  ('myristylmyristate', 'Ester sáp làm đặc, mềm', 1, 5, null, null, null, 'Pha dầu.', null, null),
  ('retinylpalmitate', 'Retinoid dạng ester (chống lão hoá)', 0.05, 0.5, 'EU: tối đa 0,3% tương đương retinol (khoảng 0,55% retinyl palmitate), 0,05% cho sữa dưỡng thể.', 5, 7, 'Pha dầu hoặc pha nguội, dưới 40 °C, hạn chế không khí.', 'Không dùng cho phụ nữ mang thai; kém bền ánh sáng.', null),
  ('sodiummethylcocoyltaurate', 'Chất hoạt động bề mặt anion dịu', 3, 15, null, 5, 8, 'Pha nước.', null, null),
  ('sorbitanisostearate', 'Chất nhũ hoá W/O', 1, 5, null, null, null, 'Pha dầu.', null, null),
  ('triethoxycaprylylsilane', 'Phủ bề mặt bột (kỵ nước)', 0.1, 2, 'Thường có sẵn trên bột màu, TiO2.', null, null, 'Dùng bột đã xử lý.', null, null)
on conflict (inci_key) do nothing;

notify pgrst, 'reload schema';
