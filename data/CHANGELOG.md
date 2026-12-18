# Nhật ký thay đổi

## 1.1.0 – 2026-12-11
- Đối chiếu ASEAN Annex VI rev.12 (Việt Nam áp dụng qua TT 06/2011/TT-BYT). Thêm 4 giới hạn ASEAN, giá trị trùng với EU. Toàn bộ công thức đều đạt.
- Nguyên liệu: thêm `origin` và `is_vegan`.
- Công thức: thêm `skin_types`, `active_time_min`, `cost_tier` và `storage_vi`. Thêm các trường tự sinh: `inci_label`, `allergen_flags`, `is_vegan`, `requires_heating`, `preservative_system`, `requires_allergen_labelling`, `search_text` và `publish_blockers`.
- Thêm bảng `tags` (15 tag theo nhóm) cho bộ lọc. Các tag vegan, nut_free và fragrance_free được gắn tự động.
- Thêm 3 cảnh báo `danger` về bảo quản cho toner, sữa tắm và dầu xả, để mọi công thức có nước đều phải qua duyệt trước khi xuất bản. Tổng số cảnh báo là 23, tất cả ở trạng thái `pending_review`.
- Thêm JSON Schema (`schema/`). Script kiểm tra có thêm 6 quy tắc mới (xem SCHEMA.md §2.4).

## 1.0.0 – 2026-12-11
- Bản đầu: 8 công thức, 26 nguyên liệu, 20 cảnh báo.

## v1.2.0 – 2026-12-11
- Thêm 48 nguyên liệu hay dùng (tổng 74): chất giữ ẩm, dầu và este, chất nhũ hoá, chất làm đặc, chất hoạt động bề mặt, chất chỉnh pH, chất tạo phức, chất bảo quản và hoạt chất.
- Thêm giới hạn EU / ASEAN: benzyl alcohol 1%, axit dehydroacetic 0,6%, chlorphenesin 0,3%, axit salicylic 2% (Annex III); EU: retinol 0,3%, alpha-arbutin 2% (Reg. 2024/996).
- Nguồn mới: src_eu_annex_iii, src_eu_2024_996.

## v1.3.0 – 2026-12-11
- Thêm danh mục INCI tham chiếu `catalog/inci_catalog.csv`: 1000 chất phổ biến nhất, xếp theo số sản phẩm trên Open Beauty Facts, chức năng và phụ lục theo CosIng, đánh dấu 23 chất dị ứng hương liệu phải ghi nhãn ở EU. Giấy phép ODbL.

## v1.4.0 – 2026-12-11
- Thêm `catalog/eu_annex_entries.csv`: 810 mục Phụ lục II–VI của EU (CosIng, cập nhật 13/10/2026) với mức tối đa, dạng sản phẩm, điều kiện và cảnh báo.
- Danh mục INCI thêm 1016 chất bị quản lý ở EU ngoài top 1000 (tổng 2016) và cột `origin`.
- Chất gây dị ứng hương liệu phải ghi nhãn mở rộng theo Phụ lục III / Quy định (EU) 2023/1545.

## v1.5.0 – 2026-12-11
- Thêm `catalog/catalog_guides.csv`: khoảng dùng và cách dùng cho 121 chất phổ biến trong danh mục.
- Sửa `eu_annex_entries.csv`: III/60, III/61 bỏ `max_pct` (0,5% là giới hạn amin bậc hai); bổ sung liên kết cetrimonium chloride → III/286, behentrimonium chloride → III/287.

## v1.6.0 – 2026-12-11
- `catalog/catalog_guides.csv`: thêm 170 chất (tổng 291), không trùng thư viện và đợt 1.

## v1.7.0 – 2026-12-11
- `catalog/catalog_guides.csv`: thêm 222 chất (tổng 513), không trùng thư viện và đợt 1–2. Đã đối chiếu mức tối đa EU cho paraben, sulfit, benzalkonium chloride, imidazolidinyl urea, o-cymen-5-ol, axit formic, benzophenone-3, drometrizole trisiloxane, ethoxydiglycol, fluor thiếc, kẽm clorua, nhôm zirconi.

## v1.8.0 – 2026-12-11
- `catalog/catalog_guides.csv`: thêm 220 chất (tổng 733), không trùng thư viện và đợt 1–3. Đã đối chiếu mức tối đa EU cho climbazole, chlorhexidine, cetrimonium bromide, sodium methylparaben, calcium hydroxide, zinc lactate.

## v1.9.0 – 2026-12-11
- `catalog/inci_catalog.csv`: thêm 207 chất phổ biến kế tiếp ngoài top 1000 (Open Beauty Facts, ảnh chụp 11/12/2026), `origin = popular`, thứ hạng 2017–2223; tổng 2223.
- `catalog/catalog_guides.csv`: thêm 247 chất (tổng 980): 207 chất mới ở trên và 40 chất bảo quản, lọc UV thuộc Phụ lục V–VI (muối paraben, benzoat, propionat, sorbat, undecylenat, salicylat, chất bảo quản cation, lọc UV tan nước). Bỏ qua chất giải phóng formaldehyd và hợp chất thuỷ ngân.

## v2.0.0 – 2026-12-12
- `catalog/inci_catalog.csv`: thêm 303 chất phổ biến tiếp theo ngoài top 1000 (Open Beauty Facts), thứ hạng 2224–2526; tổng 2526 (1510 popular).
- `catalog/catalog_guides.csv`: thêm 303 hướng dẫn cho các chất mới này (tổng 1283): chiết xuất, peptide, retinoid ester, enzyme, polymer dưỡng tóc, chất hoạt động bề mặt dịu, ester làm mềm, đất sét.

## v2.1.0 – 2026-12-12
- `catalog/inci_catalog.csv`: thêm 188 chất phổ biến tiếp theo (Open Beauty Facts), thứ hạng 2527–2714; tổng 2714 (1698 popular).
- `catalog/catalog_guides.csv`: thêm 290 hướng dẫn (tổng 1573): 188 chất mới ở trên và 102 chất đã có trong danh mục, gồm chất hạn chế Phụ lục III (amit DEA, amin bậc ba, muối MEA/MIPA, polyacrylamide, thioglycolat, hợp chất flo, nhôm zirconi chống mồ hôi), chất bảo quản Phụ lục V, lọc UV Phụ lục VI, khí đẩy, menthol. Bỏ qua hương liệu, chất màu, thuốc nhuộm tóc, chất cấm, chất giải phóng formaldehyd.

## v2.2.0 – 2026-12-12
- `catalog/inci_catalog.csv`: thêm 43 chất phổ biến tiếp theo (Open Beauty Facts), thứ hạng 2715–2757; tổng 2757 (1741 popular).
- `catalog/catalog_guides.csv`: thêm 354 hướng dẫn (tổng 1927): 43 chất mới ở trên và 311 chất đã có trong danh mục, chủ yếu chất hạn chế Phụ lục III (muối TEA/TIPA và amin bậc ba với giới hạn 2,5% cho sản phẩm lưu trên da, amit DEA/DIPA, muối MEA/MIPA/AMP, polyacrylamide, silicone PEG, hợp chất flo và stronti cho răng miệng, sulfit, oxalat, thioglycolat, sulfua tẩy lông), chất bảo quản Phụ lục V (nhóm benzalkonium, alkyl trimethyl ammonium, benzoat, o-phenylphenol, hexamidine, triclosan), retinyl acetate theo Phụ lục III/376. Bỏ qua hương liệu, chất màu, thuốc nhuộm tóc, chất cấm, chất giải phóng formaldehyd, hợp chất thuỷ ngân, borat.

## v2.3.0 – 2026-12-12
- `catalog/inci_catalog.csv`: thêm 15 chất phổ biến tiếp theo (Open Beauty Facts), thứ hạng 2758–2772; tổng 2772 (1756 popular).
- `catalog/catalog_guides.csv`: thêm 71 hướng dẫn (tổng 1998): muối kẽm tan theo Phụ lục III/24 (sửa đổi (EU) 2026/909, tối đa 1% tính theo Zn), kẽm phenolsulfonat (III/25), nhôm zirconi chống mồ hôi (III/50), flo amin cho răng miệng, amoniac (III/4), amit DEA/DIPA, chiết xuất và nước cất thông/bách/linh sam (chỉ số peroxide dưới 10 mmol/L), cùng chiết xuất, nước cất thực vật và chất phổ biến còn lại. Bỏ qua chất có tên trong Phụ lục II (borat, zirconi dioxit, copolymer styrene/acrylat natri), hương liệu, chất màu, thuốc nhuộm tóc.

## v2.74.0 – 2026-12-17
- Thư viện nguyên liệu: thêm 53 nguyên liệu, tổng 4391.
- Peptide và hoạt chất: decapeptide-4, heptapeptide-15 palmitat, polypeptide arginin/lysin, beta-glucan từ men. Riêng sh-polypeptide-9 được thêm với mức 0% và cảnh báo pháp lý, vì EU xếp nhóm peptide tái tổ hợp sh-/rh- vào Phụ lục II.
- Chất bảo quản và chất hỗ trợ bảo quản: octenidin HCl, axit anisic, pentylene glycol caprylat, propanediol caprylat, glyceryl caprylat/caprat. Hai chất đầu kèm cảnh báo về giới hạn nồng độ và điều kiện pH.
- Dịch lên men và tảo: dịch lọc ly giải lactobacillus, gạo lên men lactobacillus, đại mạch lên men men bia, pichia, zymomonas; rong mơ, rong hijiki, rong câu chỉ vàng, rong sụn, tảo xoắn, tảo nostoc và chiết xuất artemia (cảnh báo dị ứng giáp xác).
- Trái cây và rau thơm Việt Nam: na, hạt mít, dâu da đất, trám trắng, lá hồng, sầu riêng, sapôchê, vỏ chôm chôm, sấu đỏ, cóc, mận, táo ta, chòi mòi, rau om, lá đinh lăng, lá vọng cách, lá gắm, lá điên điển, rau sam đất, lá lốt, lá bả dột, lá thành ngạnh, lá dong, rễ kim cang. Lá đại bi kèm cảnh báo borneol không dùng cho trẻ nhỏ, củ bình vôi kèm cảnh báo rotundin là hoạt chất thuốc.
- Chăm sóc tóc: natri C4-12 olefin/axit maleic copolymer, dinatri ethylene dicarboxymethyl cysteinat (phục hồi liên kết disulfide), brassicyl isoleucinat và valinat esylat (chất dưỡng cation gốc cải dầu), keratin thuỷ phân gắn silanediol kèm cảnh báo nguồn gốc động vật.
- Tổng 7 cảnh báo mới, quản trị viên đã duyệt trong migration. Migration `20261227000000_ingredient_library_v94.sql`.

## v2.73.0 – 2026-12-17
- Thư viện nguyên liệu: thêm 66 nguyên liệu, tổng 4338, gồm dược liệu Ayurveda, khoáng vật cổ truyền và những vị thuốc có độc.
- Ayurveda và thuốc nam: shatavari, bala, katuki, kutaja, trivrit, hadjod, dây thìa canh, salacia, coleus, arjuna, ashoka, lodhra, hoàng liên gai, móng bò sọc, vỏ đa, vỏ bồ đề, dhataki, gorakhmundi, vasaka, ngũ trảo, tulsi, lá quế Ấn Độ, tiêu thất, tiêu lốt, isabgol, lá so đũa, quả cần thăng, bạch đậu khấu, trầm hương, nagarmotha, củ gấu dầu, cam tùng, nữ lang Himalaya, rễ cỏ hương bài, thiến thảo châu Âu, gôm và cao keo cao, cây trinh nữ, horopito.
- Dầu và bơ: dầu hạt chùm ngây Konkan, jyotishmati, mahua, kusum, dầu hạt cọc rào (kèm cảnh báo phorbol ester) và nhựa cây sal.
- Khoáng vật: halloysite, bột vỏ hàu (mẫu lệ), hematit, magnetit và bột san hô (cảnh báo CITES, nên thay bằng bột vỏ hàu).
- Theo hướng cảnh báo thay vì bỏ qua, 11 vị độc được thêm với mức dùng 0% kèm cảnh báo `danger`: hùng hoàng, chu sa, mật đà tăng (ba khoáng vật đông y chứa asen, thuỷ ngân và chì), hạt cam thảo dây, bhallataka, mã tiền, cà độc dược, ngót nghẻo, trúc đào, cùng bạch hoa xà, bồng bồng và xương rồng ba cạnh để mức rất thấp cho sản phẩm rửa trôi.
- Chiết xuất lá cần sa được thêm với mức 0% và cảnh báo pháp lý: Việt Nam cấm cần sa, trong khi dầu hạt gai dầu vẫn dùng được. Rễ costus kèm cảnh báo dị ứng và CITES phụ lục I.
- Tổng 18 cảnh báo mới, quản trị viên đã duyệt trong migration. Migration `20261226900000_ingredient_library_v93.sql`.

## v2.72.0 – 2026-12-17
- Thư viện nguyên liệu: mở rộng sang dược liệu đông y và thuốc nam, thêm 75 vị, tổng 4272. Gồm nhóm trừ phong thấp (độc hoạt, khương hoạt, phòng phong, ngũ gia bì, hy thiêm, uy linh tiên, tần giao), nhóm thanh nhiệt giải độc (bạch hoa xà thiệt thảo, bán chi liên, sài đất, cúc tần, cúc chỉ thiên, đơn buốt, bạch đồng nữ, bạch hạc, diệp hạ châu đắng, hoàng đằng, vàng đắng), nhóm bổ âm dưỡng ẩm (thiên môn đông, địa hoàng, bắc và nam sa sâm, tang thầm, liên tu), nhóm bổ khí bổ dương (đỗ trọng, cốt toái bổ, sâm cau, ích trí nhân, kê huyết đằng), nhóm hành khí hoạt huyết (mộc hương, ô dược, tô mộc, giáng hương, nghệ trắng, ngô thù du, thạch xương bồ, sa nhân, thảo quả) và hai vị nguồn gốc động vật là bạch cương tàm, thuyền thoái.
- Theo hướng cảnh báo thay vì bỏ qua, 8 vị có độc được thêm vào với mức dùng 0% kèm cảnh báo `danger`: quảng phòng kỷ, tế tân, phấn phòng kỷ và mộc thông (nhóm axit aristolochic gây suy thận không hồi phục, trong đó phấn phòng kỷ và mộc thông bị cảnh báo vì hay bị lẫn hoặc thay bằng cây Aristolochia), lôi công đằng, ba đậu, thiên nam tinh và sơn hồ la bặc.
- Thêm 9 cảnh báo mức `warning` cho những vị cần dè chừng: độc hoạt (coumarin gây nhạy nắng), uy linh tiên và thiên quỳ tử (họ Mao lương, protoanemonin gây rộp da), khoản đông hoa (alkaloid pyrrolizidine độc gan), bách bộ (alkaloid độc nếu nuốt), thương nhĩ tử (carboxyatractyloside độc gan), sâm cau, cùng bạch cương tàm và thuyền thoái (nguồn gốc côn trùng, không thuần chay).
- Tổng 17 cảnh báo mới, quản trị viên đã duyệt trong migration. Migration `20261226800000_ingredient_library_v92.sql`.

## v2.71.0 – 2026-12-17
- Thư viện nguyên liệu: thêm 129 chất bị cấm hoặc bị hạn chế còn lại của phụ lục EU, tổng 4197. Gồm 11 borat và muối axit boric (Phụ lục II/1396), 24 chất cấm đơn lẻ (D4, MDI, tetramethrin, iot triclorua, estratetraenol, muối vàng, sulfonamid, zirconi dioxit, oxyquinolin, methyl diethanolamin, lipid não, cerebrosid, vaseline đỏ, dầu balsam Peru…), 4 dẫn xuất minoxidil, 47 polypeptide tái tổ hợp mang tên rh- (Phụ lục II/416), 2 muối phenyl thuỷ ngân còn lại của Phụ lục V/17 và bạc dạng bột của Phụ lục III/379.
- Nhóm nhạy nắng: 32 nguyên liệu từ vỏ cam chanh và cửu lý hương thuộc Phụ lục II/358. Đây là chất bị hạn chế chứ không phải cấm hẳn, nên nước cất, chiết xuất, bột vỏ và tinh dầu đã cất vẫn để mức dùng bình thường kèm cảnh báo tránh nắng 12–24 giờ; riêng tinh dầu vỏ ép lạnh hạ trần xuống 0,3% và cửu lý hương để 0%.
- Nhóm chứa safrol (Phụ lục II/360): tinh dầu và chiết xuất rễ long não Đài Loan cùng toàn bộ nguyên liệu xá xị để mức 0%; bản tinh chế và dòng linalooliferum (gỗ hồ) vẫn dùng được kèm yêu cầu kiểm safrol.
- Thêm 4 giới hạn (Phụ lục III/379, III/154 và V/17) cùng 129 cảnh báo. Quản trị viên đã duyệt trong migration. Migration `20261226700000_ingredient_library_v91.sql`.

## v2.70.0 – 2026-12-17
- Thư viện nguyên liệu: thêm 106 chất Phụ lục III còn lại, tổng 4068. Chủ yếu là nhóm thuốc nhuộm tóc: gốc màu và chất ghép cho thuốc nhuộm oxy hoá (1-naphthol, m-aminophenol HCl và sulfat, 2-methyl-1-naphthol, 2-amino-3-hydroxypyridin, các pyrazol và pyrazolopyridin…), chất nhuộm trực tiếp HC Blue/Red/Yellow/Violet/Orange, dòng Basic, Acid, Disperse và Pigment Red 57, cùng ba muối kẽm dùng trong sản phẩm răng miệng, MEA-sulfit, TEA-C8-18 perfluoroalkylethyl phosphat và hai copolymer diethylene glycol (giới hạn cho vết tạp chất).
- Tiếp tục hướng “cảnh báo thay vì bỏ qua”: mỗi chất nhuộm tóc đều có cảnh báo `danger` nhắc thử mẫn cảm 48 giờ trước mỗi lần nhuộm, không tự nhuộm lông mi hay chân mày và không dùng để xăm “henna đen” trên da. Chất chỉ cho phép trong thuốc nhuộm oxy hoá (trần phụ thuộc tỉ lệ pha) để mức dùng 0%–0%.
- Thêm 74 giới hạn EU theo Phụ lục III (các mục 16, 186, 189–266, 290–314 và nhóm muối kẽm), lấy số mục và trần trực tiếp từ bản xuất CosIng trong `catalog/eu_annex_entries.csv`, cùng 106 cảnh báo. Quản trị viên đã duyệt trong migration. Migration `20261226600000_ingredient_library_v90.sql`.
- Sửa trùng mã cảnh báo: cảnh báo của chlorhexidine gốc đổi thành `wrn_i_chlorhexidine_base` (trước đây trùng mã với chlorhexidine digluconat nên bị bỏ qua khi chèn).

## v2.69.0 – 2026-12-17
- Thư viện nguyên liệu: thêm 42 chất theo phụ lục EU, tổng 3962. Gồm 5 chất màu Phụ lục IV còn thiếu (CI 75130, cochineal, Pigment Red 57:1, Acid Blue 74 và Acid Red 27 dạng lake), 10 chất bị hạn chế theo Phụ lục III ngoài nhóm nhuộm tóc (trans-rose keton-5, furfural, 6-methyl coumarin, chiết xuất rêu sồi, chồi thông đen, terpen sinpine, dl-limonene, bột lạc, dầu lạc sulfat hoá, bạc nitrat), 2 chất bảo quản thuỷ ngân (thimerosal, phenyl thuỷ ngân acetat) và 25 chất nhuộm tóc hay gặp trên nhãn (PPD, toluene-2,5-diamin, p- và m-aminophenol, resorcinol, 2-methylresorcinol, 4-clororesorcinol, 4-amino-m-cresol, HC Red No. 3, HC Blue No. 2, HC Yellow No. 2, Basic Red 76, Basic Brown 17, Basic Yellow 57, bột lá chàm, bột lá móng…).
- Tiếp tục hướng “cảnh báo thay vì bỏ qua”: chất nhuộm tóc để mức dùng tối thiểu 0% kèm trần theo phụ lục, cảnh báo phải thử mẫn cảm 48 giờ và không dùng để xăm henna đen trên da; bạc nitrat và hai chất thuỷ ngân để mức 0%.
- Thêm 18 giới hạn EU (Phụ lục III/8, 9, 22, 46, 159, 200, 243, 247, 255, 262, 266, 267, 304, 312, 320, 48 và Phụ lục V/16, 17) cùng 42 cảnh báo. Quản trị viên đã duyệt trong migration. Migration `20261226500000_ingredient_library_v89.sql`.

## v2.68.0 – 2026-12-17
- Thư viện nguyên liệu: thêm 53 dược liệu và tinh dầu có độc tính, gây nhạy cảm ánh sáng hoặc kích ứng mạnh, tổng 3920. Tiếp tục hướng “cảnh báo thay vì bỏ qua”: 25 mục nguy hiểm nhất để mức dùng 0% kèm cảnh báo mức nguy hiểm, số còn lại có khoảng dùng thận trọng kèm cảnh báo.
  - Nhạy cảm ánh sáng: 4 tinh dầu vỏ cam chanh ép lạnh (bergamot, chanh vàng, bưởi chùm, chanh ta), tinh dầu rễ bạch chỉ, tinh dầu cumin, xà sàng tử, cỏ thánh John; và các nguồn furocoumarin không nên dùng (Ammi majus, bổ cốt chỉ, cửu lý hương, parsnip, hogweed, khellin).
  - Alkaloid pyrrolizidin gây độc gan: rễ liên mộc, khoản đông, bơ gai, lưu ly, echium; groundsel và vòi voi châu Âu để 0%.
  - Độc gan, độc thận khác: chaparral, germander, Aristolochia, bạch khuất thái, huyết căn, bạch tiên bì, thăng ma đen.
  - Kích ứng, gây bỏng: cây sơn ta, cỏ sữa, thương lục, bryonia, ráy dại, thuốc lá, cải ngựa, mù tạt trắng.
  - Tinh dầu cần giới hạn chặt: húng mùa hè, vỏ bạch dương ngọt (methyl salicylat), sassafras (safrol), bách xù savin, cúc ngải, ngải đắng, trắc bá Mỹ.
  - Vị thuốc cần chế biến hoặc có vấn đề nguồn gốc: thạch xương bồ, xương bồ, thương nhĩ tử, khiên ngưu tử, bán hạ, bách bộ, goldenseal, nhục thung dung, tuyết liên, thất diệp nhất chi hoa (4 loài sau thuộc Phụ lục II CITES).
- Thêm 2 giới hạn EU (tinh dầu cumin theo Phụ lục III/156, tinh dầu vỏ bạch dương ngọt theo Phụ lục III/324) và 54 cảnh báo, gồm một cảnh báo alkaloid pyrrolizidin cho lá liên mộc đã có sẵn trong thư viện. Quản trị viên đã duyệt trong migration. Migration `20261226400000_ingredient_library_v88.sql`.

## v2.67.0 – 2026-12-17
- Thư viện nguyên liệu: thêm 34 chất bị cấm, tổng 3867. Đây là các chất **không được dùng** nhưng vẫn gặp trên nhãn hoặc trong công thức cũ, nên được đưa vào thư viện với mức dùng 0% và cảnh báo mức nguy hiểm, thay vì bỏ trống. Gồm 30 chất thuộc Phụ lục II của EU (4-MBC, 3-benzyliden camphor, kẽm pyrithion, quaternium-15, cloroacetamid, clorofen, Lilial, Lyral, benzophenon, PABA, hydroquinon, TPO và 3 chất khơi mào quang trùng hợp khác, methoxyethyl acrylat, dimethyltolylamin, NMP, NEP, styren, vinyl acetat, acetaldehyd, tetrahydrofurfuryl alcohol, methylen glycol, imidazol, natri borat, vitamin D2, D3, bạc keo, bạch kim, lá cà độc dược) và 4 nguyên liệu thực vật bị cấm (tinh dầu pennyroyal, lá sung, hạt cau, tinh dầu cỏ roi ngựa chanh).
- Thêm 39 cảnh báo mức nguy hiểm: một cảnh báo cho mỗi chất mới, kèm 5 cảnh báo cho nguyên liệu đã có trong thư viện nhưng nay thuộc Phụ lục II (natri hydroxymethylglycinat, pentanatri pentetat, vàng keo, ethylhexyl ethylhexanoat, trimethylolpropan triacrylat). Quản trị viên đã duyệt trong migration. Migration `20261226300000_ingredient_library_v87.sql`.

## v2.66.0 – 2026-12-17
- Thư viện nguyên liệu: thêm 57 chiết xuất thực vật, tổng 3833. Gồm 20 chiết xuất hoa (hoa mẫu đơn Trung Hoa, hồng nguyệt quý, hồng Damask, mộc lan Kobus, hoa mơ, violet, tử đinh hương, dành dành, ngọc lan trắng, cúc mắt bò, anh túc California, sen cạn, lưu ly, loa kèn hổ, hoa hiên, oải hương Tây Ban Nha và lá rộng, hoa hương thảo…), 10 cây họ Hoa môi (húng núi, bạc hà mèo, bee balm, horehound, ích mẫu châu Âu, betony, hạ khô thảo, liên tiền thảo, trà núi Hy Lạp, bugle), 19 cây họ Hoa hồng và cây rừng châu Âu (woodruff, lady's mantle, tormentil, lá dâu rừng, lá mâm xôi đen, lá lý chua đen, lá phỉ, lá hạt dẻ, vỏ tần bì, chồi đoạn bạc, chồi dương đen, thanh lương trà, mận gai, medlar, mộc qua châu Âu, lá đào…) và 8 rau đậu (củ cải, cà chua, đậu Hà Lan, đậu cô ve, đậu đỏ, đậu gà, đậu lăng, mía).
- Thêm 3 cảnh báo (chồi dương đen dị ứng chéo với keo ong, coumarin trong woodruff, benzyl isothiocyanat trong sen cạn), quản trị viên đã duyệt trong migration. Migration `20261226200000_ingredient_library_v86.sql`.

## v2.65.0 – 2026-12-17
- Thư viện nguyên liệu: thêm 43 nguyên liệu, tổng 3776. Gồm 17 nước cất thảo mộc (sim châu Âu, húng quế, hoa cơm cháy, cỏ thi, cúc xu xi, hoa nhài, hạt ngò, tiểu hồi, sả, màng tang, nguyệt quế, atiso đỏ, hoa sen, diếp cá, táo, chanh vàng, nhựa cây phong) và 26 dầu hạt quả (việt quất đen, lingonberry, cloudberry, mâm xôi đen, lý chua đỏ, hạt táo, mướp đắng, đu đủ, sung, lạc tiên, kiwi, kỷ tử, aronia, cơm cháy, hạt bưởi chùm, chanh, cam, yuzu, chôm chôm, trăng bạc, cúc gai, cà phê robusta, pecan, hạt thông Hàn, hạt thông Siberia, hạt dẻ).
- Thêm 3 cảnh báo (nhựa cây phong dễ lên men, nguyệt quế gây mẫn cảm, axit erucic trong dầu trăng bạc), quản trị viên đã duyệt trong migration. Migration `20261226100000_ingredient_library_v85.sql`.

## v2.64.0 – 2026-12-17
- Thư viện nguyên liệu: thêm 45 dược liệu Đông y, tổng 3733. Gồm rễ và thân rễ (thương truật, bạch liễm, hoàng tinh, hoàng liên, khổ sâm, bản lam căn, đảng sâm, sâm Mỹ, củ mài Nhật, hồng cảnh thiên, tử thảo Tân Cương, sài hồ, ngưu tất, tục đoạn, ba kích, viễn chí, thổ phục linh, rễ sậy), quả và hạt (tật lê, câu kỷ tử, liên kiều, nữ trinh tử, hạt sen, khiếm thực, trần bì, sơn tra, hắc mai biển, hoa tiêu Tứ Xuyên, sa nhân, thỏ ty tử, địa phu tử), hoa (hồng hoa, tân di) và lá, toàn cây (bồ công anh Mông Cổ, tử hoa địa đinh, dâm dương hoắc, lá đỗ trọng, hoắc hương, bạc hà Á, hoắc hương núi, ngải diệp, mã đề, câu đằng, bách hợp).
- Thêm 4 cảnh báo (hồng cảnh thiên thuộc CITES Phụ lục II, alkaloid pyrrolizidin trong tử thảo, berberin nhuộm màu, sanshool gây tê), quản trị viên đã duyệt trong migration. Migration `20261226000000_ingredient_library_v84.sql`.

## v2.63.0 – 2026-12-17
- Thư viện nguyên liệu: thêm 50 nguyên liệu, tổng 3688. Gồm 7 este, rượu béo và hydrocarbon làm mềm (isocetyl ethylhexanoat, isodecyl isononanoat, ethylhexyl hydroxystearat, cetyl myristat, butyl stearat, decyltetradecanol, isoeicosan), 7 chất nhũ hoá (polyglyceryl-10 diisostearat, pentastearat, sucrose tristearat, dilaurat, isosteareth-20, PEG-8 stearat, PEG-8 caprylic/capric glycerid), 6 silicone, 10 polyme và bột trang điểm (nhựa son, quaternium-18 bentonit, polyurethane-11, polypropylen, đồng trùng hợp ethylen, 2 loại nhũ nhựa, canxi titan borosilicat, silicat khoáng), chất tạo phức DTPMP, 17 hoạt chất thực vật tinh khiết (myricetin, fisetin, silymarin, taxifolin, dihydromyricetin, baicalin, baicalein, phlorizin, oxyresveratrol, mangiferin, magnolol, honokiol, piperin, matrin, axit p-coumaric, axit sinapic, stigmasterol) và 2 gallat.
- Thêm 6 cảnh báo (vi nhựa bị REACH 2023/2055 hạn chế cho 2 loại nhũ nhựa và polypropylen, octyl và dodecyl gallat gây mẫn cảm, vết 1,4-dioxan trong chất nhũ hoá ethoxyl hoá), quản trị viên đã duyệt trong migration. Migration `20261225900000_ingredient_library_v83.sql`.

## v2.62.0 – 2026-12-17
- Thư viện nguyên liệu: thêm 39 nguyên liệu bản địa, tổng 3638. Gồm 11 nguyên liệu Úc (tinh dầu kunzea, sim hồi, đàn hương Úc, bách xanh, tràm trà hương chanh, gỗ buddha; chiết xuất mận Davidson, riberry, tiêu Tasmania, chanh ngón tay, Buddleja), 10 nguyên liệu Nam Mỹ (boldo, maqui, murta, matico, nance, lucuma, mesquite, tiêu hồng, dầu andiroba, dầu hạt phỉ Chile), 13 nguyên liệu châu Phi (tinh dầu cúc Cape, cúc bất tử Nam Phi, long não hoang, cỏ chanh châu Phi, ngải châu Phi; rễ phong lữ Nam Phi, khoai tây châu Phi, tiêu Guinea, hạt cola, kinkeliba; dầu chà là sa mạc, bơ kpangnan, bơ allanblackia) và 5 nguyên liệu khác (rễ cúc dầu lá hẹp, dầu cọ lùn, thân yucca, lá jojoba, hoa xương rồng lê gai).
- Thêm 6 cảnh báo (thujon trong ngải châu Phi, anethole, citral, santalol, long não với trẻ nhỏ, nguồn phong lữ Nam Phi bị khai thác quá mức), quản trị viên đã duyệt trong migration. Migration `20261225800000_ingredient_library_v82.sql`.

## v2.61.0 – 2026-12-17
- Thư viện nguyên liệu: thêm 58 chất thơm, tổng 3599. Gồm 7 lacton (gamma-nonalacton, undecalacton, octalacton, hexalacton, dodecalacton, delta-dodecalacton) và raspberry keton, 21 este hoa và trái cây (hexenyl acetat, hexenyl salicylat, isoamyl salicylat, phenethyl acetat, styrallyl acetat, benzyl propionat, terpinyl, bornyl, isobornyl acetat, geranyl và citronellyl format, propionat…), cis-jasmon, methyl jasmonat, 10 terpen (myrcen, ocimen, camphen, sabinen, p-cymen, bisabolen, humulen, valencen, caryophyllen oxid, nootkaton), chất thơm gỗ (cedrol, methyl cedryl keton, guaiyl acetat, patchoulol), citronellal, phenylacetaldehyd, carvacrol, guaiacol, skatol, estragol và methyl eugenol.
- Thêm 7 cảnh báo (methyl eugenol theo Phụ lục III/102, estragol gây độc gen, phenylacetaldehyd và citronellal gây mẫn cảm, terpen bị oxy hoá, carvacrol gây kích ứng, skatol chỉ dùng vết), quản trị viên đã duyệt trong migration. Migration `20261225700000_ingredient_library_v81.sql`.

## v2.60.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 57 nguyên liệu, tổng 3541. Gồm 7 ceramide và phospholipid (ceramide NDS, ADS, caprooyl sphingosin, lysolecithin hydro hoá, lecithin hydroxyl hoá, phosphatidylcholin hydro hoá, phosphatidylserin), 8 hoạt chất (methyl gentisat, paeonol, acetyl glutamin, cetyl tranexamat mesylat, methylsilanol mannuronat, acetyl cystein, axit sebacic, glucose glutamat), 7 peptide và protein nền (decapeptide-12, tetrapeptide-30, trifluoroacetyl tripeptide-2, pentapeptide-3, oligopeptide-2, collagen hoà tan, fibronectin thuỷ phân), 10 protein thuỷ phân (gai dầu, cám gạo, lúa mạch, mè, dền, bơ, gluten lúa mì, sữa chua, casein, trứng), tryptophan, asparagin, lipase, 6 đường (arabinose, galactose, ribose, tagatose, lactitol, raffinose) và 15 polysaccharid, gôm (chitin, curdlan, schizophyllan, axit alginic, canxi alginat, chondroitin, polylysin, gôm welan, diutan, succinoglycan, xanthan crosspolymer, karaya, ghatti, tragacanth, pectin thuỷ phân) cùng tinh bột đậu Hà Lan.
- Thêm 7 cảnh báo (gluten lúa mì thuỷ phân và vụ dị ứng tại Nhật 2010, protein mè, trứng, casein, sữa chua, bột enzym lipase gây mẫn cảm hô hấp, polylysin không đủ phổ bảo quản), quản trị viên đã duyệt trong migration. Migration `20261225600000_ingredient_library_v80.sql`.

## v2.59.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 41 nguyên liệu, tổng 3484. Gồm 7 polyquaternium (24, 28, 46, 59, 69, 72, 74), 5 chất dưỡng tóc cation khác (cassia cation, esterquat dicocoylethyl, babassuamidopropalkonium, quaternium-18, amodimethicone dạng nhũ), 12 polyme tạo kiểu tóc (VP/DMAPA, vinyl caprolactam, PVM/MA và các ester, polyimid-1, polyurethane-14, -34, -48…), 5 chất làm đặc acrylat, 3 silicone (cetearyl dimethicone crosspolymer, lauryl dimethicone, D4), 6 chất hoạt động bề mặt và nhũ hoá dịu (sarcosinat, protein dền, amphopropionat, threoninat, sucrose palmitat, raffinose myristat) và 3 nhựa, chất hoá dẻo sơn móng.
- Thêm 2 cảnh báo (D4 bị REACH hạn chế 0,1%, polyme keo xịt cần trung hoà), quản trị viên đã duyệt trong migration. Migration `20261225500000_ingredient_library_v79.sql`.

## v2.58.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 54 nguyên liệu, tổng 3443. Gồm 13 nấm dược liệu (nấm hương, maitake, hầu thủ, chaga, đông trùng hạ thảo nhộng, nấm sò, nấm mỡ, mộc nhĩ, nấm lông xẻ, truffle đen, thượng hoàng, nấm súp lơ, kim châm), 6 dịch lên men (Vitreoscilla, koji, bí ngô lên men, kombucha, men bia, protein men), 5 prebiotic và polysaccharid (FOS, GOS, levan, biosaccharide gum-2, carboxymethyl chitosan), 10 lan và cây mọng nước (Vanda xanh, hồ điệp, Dendrobium, địa lan, thiên ma, lô hội Cape, lá thùa, cảnh thiên, sống đời, hoa quỳnh), 2 chiết xuất tế bào thực vật, 5 hoa nhiệt đới (hoa phấn, sứ đỏ, hoa giấy, hoa đơn đỏ, hướng dương) và 13 nguyên liệu Địa Trung Hải (myrtle, nguyệt quế, mastic, carob, bạch hoa, cistus hồng, dâu tây cây, chà là và dầu hạt chà là, vỏ và hoa lựu, marjoram, tinh dầu xô thơm Tây Ban Nha).
- Thêm 4 cảnh báo (lan Vanda thuộc CITES, aloin trong lô hội Cape, lá nguyệt quế gây mẫn cảm, tế bào gốc thực vật bị quảng cáo quá mức), quản trị viên đã duyệt trong migration. Migration `20261225400000_ingredient_library_v78.sql`.

## v2.57.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 47 nguyên liệu, tổng 3389. Gồm 10 tinh dầu gỗ và lá kim (linh sam, vân sam, tuyết tùng Himalaya, bách Trung Quốc, hinoki, pơ mu, palo santo, hồng mộc, trầm hương…), 6 tinh dầu họ Sim (myrtle, rosalina, kanuka, 3 loại khuynh diệp), 6 tinh dầu họ Cúc và lá (tagetes, davana, ngải giấm, inula, cúc La Mã Maroc, buchu), champaca, phong lữ hồng, 4 nhựa thơm (galbanum, elemi, cánh kiến trắng, nhũ hương Oman), 9 tinh dầu gia vị (lovage, thì là, cumin, caraway, tiểu hồi, nhục đậu khấu, bay rum, tiêu thất, tiêu hồng), 6 tinh dầu thảo mộc (xạ hương đỏ, húng núi, bạc hà cam, oải hương Tây Ban Nha, melissa, bài hương), clementine, ravintsara và 2 dầu ngâm (arnica, vani).
- Thêm 1 giới hạn EU: tinh dầu cumin 0,4% lưu trên da (Phụ lục III/156).
- Thêm 8 cảnh báo (tagetes giới hạn EU và nhạy cảm ánh sáng, ngải giấm nhiều estragole, bài hương gây co giật, hồng mộc và trầm hương thuộc CITES, cumin, húng núi gây kích ứng, arnica), quản trị viên đã duyệt trong migration. Migration `20261225300000_ingredient_library_v77.sql`.

## v2.56.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 46 nguyên liệu, tổng 3342. Gồm 5 sáp hoa thơm (hoa hồng, nhài, oải hương, huệ, vỏ cam) và triglycerid C18-36, 3 dầu nền (hạt cải, hạt bông, hạt bông hydro hoá), 5 khoáng sét (sepiolit, attapulgit, đất tẩy, bùn biển, sericit), 9 bột và keo kim loại quý, đá quý, fulleren, 3 polyme và bột trang điểm, 8 hoạt chất mọc tóc và da đầu (cỏ ba lá đỏ, pygeum, hạt bí ngô, canh-ki-na, biochanin A, procyanidin B-2, Triaminodil, benzyl nicotinat), 2 enzyme sửa chữa DNA, 2 chất lọc UV (amiloxat, padimate O), bronopol và 7 nguyên liệu động vật (nọc ong, dầu chồn, mỡ lợn, sericin, casein, bột sữa bơ) cùng protein khoai tây.
- Thêm 3 giới hạn EU: amiloxat 10% (Phụ lục VI/27), padimate O 8% (VI/8), bronopol 0,1% (V/21).
- Thêm 6 cảnh báo (bronopol tạo nitrosamin, nọc ong gây sốc phản vệ, quinin trong canh-ki-na, kim loại quý và đá quý mang tính quảng cáo, pygeum thuộc CITES, padimate O gây dị ứng), quản trị viên đã duyệt trong migration. Migration `20261225200000_ingredient_library_v76.sql`.

## v2.55.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 51 nguyên liệu, tổng 3296. Gồm 18 polyphenol và flavonoid tinh khiết (hesperidin, diosmin, luteolin, equol, pterostilben, piceatannol, phloretin, axit chlorogenic, axit rosmarinic, axit carnosic, hydroxytyrosol, EGCG…), 9 carotenoid, triterpen và hoạt chất khác (lutein, zeaxanthin, fucoxanthin, PQQ, spermidin, axit ursolic, betulin, capsaicin…), 5 dẫn xuất vitamin (tocopheryl phosphat, aminopropyl ascorbyl phosphat, vitamin B6, NMN), 13 peptide, chất làm sáng, chất giảm ngứa và lipid hàng rào da (UP302, acetyl zingeron, PEA, ceramide AS, ceramide giả, sphinganin…), 6 este và chất nhũ hoá (hemisqualan, oleyl oleat, polyglyceryl-5 oleat…).
- Thêm 4 cảnh báo (capsaicin gây bỏng, EGCG dễ oxy hoá, NMN thiếu bằng chứng khi bôi, equol là phytoestrogen), quản trị viên đã duyệt trong migration. Migration `20261225100000_ingredient_library_v75.sql`.

## v2.54.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 57 nguyên liệu, tổng 3245. Gồm 21 chiết xuất rau củ, ngũ cốc, hạt và trái cây (rau chân vịt, bắp cải, bông cải xanh, khoai lang, khoai tây, bí ngô, đậu xanh, râu ngô, kiều mạch, kê, hạt lanh, vừng, hạt dẻ, dầu hạt điều, nhựa mastic, anh đào chua, lê, hạt mộc qua, quả ô liu…), 4 quả mọng (lý chua đỏ, lá mâm xôi, lingonberry, aronia), vỏ chanh và cam, 30 thảo mộc và gia vị châu Âu (dầu cỏ ban, rễ diếp xoăn, atiso, táo gai, vỏ cây phỉ, nữ lang, vỏ sồi, long đởm, bạch chỉ châu Âu, tiểu hồi, nhục đậu khấu, nhuỵ nghệ tây, quả cà phê, hoa tulip, dầu hạt anh túc…).
- Thêm 4 cảnh báo (dầu cỏ ban và bạch chỉ châu Âu gây nhạy cảm ánh sáng, dầu hạt điều dị ứng hạt cây, saffron hay bị làm giả), quản trị viên đã duyệt trong migration. Migration `20261225000000_ingredient_library_v74.sql`.

## v2.53.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 63 nguyên liệu, tổng 3188. Gồm 27 thảo dược và trái cây Việt Nam, Đông Nam Á (đông trùng hạ thảo, sim, mua, mật nhân, lược vàng, diệp hạ châu, ích mẫu, đinh lăng, kinh giới, húng chanh, rau răm, mần trầu, gừng gió, địa liền, riềng, nghệ đen, dành dành, hương nhu, me, mãng cầu xiêm, mít, khế, bứa, chôm chôm, nhãn, bòn bon…), 18 thảo dược Ayurveda (ashwagandha, kha tử, củ gấu, đàn hương đỏ, cỏ cà ri, lá cà ri, guggul, manjistha…), 7 từ châu Phi (móng quỷ, honeybush, bao báp, sidr…), 11 từ Nam Mỹ (móng mèo, guarana, máu rồng, maca, camu camu, pau d'arco, thanh long đỏ, dầu pataua…).
- Thêm 4 cảnh báo (đàn hương đỏ thuộc CITES, mật nhân và đông trùng hạ thảo bị quảng cáo quá mức, pau d'arco gây kích ứng), quản trị viên đã duyệt trong migration. Migration `20261224900000_ingredient_library_v73.sql`.

## v2.52.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 54 nguyên liệu, tổng 3125. Gồm 23 thảo dược Hàn, Nhật, Trung (mộc qua, vỏ quýt Jeju, hoa hoè, đương quy Nhật, bạch chỉ, bạch truật, phục linh, sinh địa, xuyên khung, ngũ vị tử, sơn thù, ô mai, tre Jeju, bạch cập, hoàng bá, tử thảo, đại hoàng, địa du, wild yam…), 8 chiết xuất hoa (cúc hoa vàng, cúc trà, mugunghwa, hoa trà, hoa đào…), 9 chiết xuất K-beauty khác (nhân trần, lá thông đỏ, quả nhân sâm, xương rồng Jeju, thạch hộc, tầm bóp, lupin, gạo, nước tre), 11 tảo và vi tảo (euglena, dunaliella, kombu, Ecklonia, hijiki, rong nho…), PDRN (natri DNA), guaiazulen và spicule.
- Thêm 5 cảnh báo (bạch chỉ gây nhạy cảm ánh sáng, spicule gây vi tổn thương, PDRN từ cá hồi, wild yam không chứa progesterone, lupin dị ứng chéo), quản trị viên đã duyệt trong migration. Migration `20261224800000_ingredient_library_v72.sql`.

## v2.51.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 68 nguyên liệu, tổng 3071. Gồm 13 thảo dược Đông y và châu Á (trắc bách diệp, hoàng liên, hoàng kỳ, đan sâm, bạch thược, cam thảo bắc, nấm vân chi, nhàu, hinoki, cỏ tai hùm, mộc lan tím, hoa chuối, hạt bưởi), 17 chiết xuất thực vật khác (bergamot, chanh xanh, mận, sơ ri, tiêu hồng, melilot, eyebright, kế sữa, cải xoong, chrysanthellum, thường xuân, nhung tuyết, mate, dền, địa y Iceland, thông Thụy Sĩ, polysaccharid hạt phan tả diệp), 4 chiết xuất tảo, 5 dầu (kukui, hạt bông cải xanh, hạt trà xanh, hạt xoài, CLA), tinh dầu sả Java và chanh sim, cùng 27 chất tổng hợp (chất dưỡng tóc cation và silicone amin, chất làm mềm, polyme tạo màng, MGDA thay EDTA, methyl glucamid, SOD, đồng PCA, glucosamin, natri hydrosulfit…).
- Thêm 4 cảnh báo (chanh sim nhiều citral, natri hydrosulfit tự bốc cháy, chiết xuất hạt bưởi không thay được chất bảo quản, melilot chứa coumarin), quản trị viên đã duyệt trong migration. Migration `20261224700000_ingredient_library_v71.sql`.

## v2.50.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 49 nguyên liệu, tổng 3003. Gồm 41 hợp chất hương liệu tổng hợp phổ biến cho người tự pha nước hoa (Hedione, dihydromyrcenol, Javanol, DMBCA, Habanolide, Exaltolide, Helional, Calone, cyclamen aldehyde, ionon, benzyl acetat, heliotropin, ethyl maltol, các este trái cây, lacton đào và kem, aldehyde C-8, C-9, C-10, indol…), dung môi pha hương diethyl phthalat, tinh dầu lộc đề, chất lọc UV bisoctrizol (Tinosorb M), polyme tạo màng chịu nước (VP/hexadecene, VP/eicosene), nhựa polyester sơn móng, mangan PCA và peptide dưỡng mi.
- Thêm 1 giới hạn EU: bisoctrizol 10% (Phụ lục VI/23). Tinh dầu lộc đề giữ khoảng 0,06% theo giới hạn methyl salicylat (III/324).
- Thêm 7 cảnh báo (DMBCA và Javanol thuộc danh sách chất gây dị ứng hương liệu bổ sung của EU, methyl anthranilat tạo nitrosamin, tinh dầu lộc đề độc với trẻ em, DEP, este dễ cháy, Tinosorb M), quản trị viên đã duyệt trong migration. Migration `20261224600000_ingredient_library_v70.sql`.

## v2.49.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 59 nguyên liệu, tổng 2954. Gồm 22 tinh dầu (chanh xanh, vỏ quýt, vỏ bưởi, yuzu, petitgrain, bạch đàn chanh, khuynh diệp lá hẹp, manuka, ravensara, long não, kinh giới ngọt, xô thơm, oải hương gai, cúc ngải xanh, cỏ thi, bạch đậu khấu, hạt ngò, lá quế, nghệ, cistus, amyris, hạt vông vang), nhựa dầu copaiba, 7 absolute hoa (nhài sambac, nhài grandiflorum, huệ, hoa mộc, mimosa, lá violet, hoa sứ), 4 chiết xuất (vỏ hậu phác, tepezcohuite, kigelia, brahmi), 14 dầu hạt đặc biệt (camelina, echium, ahiflower, hạt dâu tây, hạt dưa leo, hạt dưa lưới, hạt dưa hấu, pequi, açaí, hạt điều nhuộm, karanja, mongongo, ximenia, mafura) và 11 loại bơ (bacuri, tucuma, mowrah, 8 dầu và bơ hydro hoá: ô liu, hạt mơ, mắc ca, hạnh nhân, quả bơ, hạt mỡ, cacao, xoài).
- Thêm 9 cảnh báo (chanh xanh ép lạnh gây nhạy cảm ánh sáng, vỏ bưởi oxy hoá, xô thơm chứa thujone, long não, lá quế nhiều eugenol, cúc ngải xanh họ Cúc, bạch đàn chanh, absolute hoa nhài nhiều chất gây dị ứng, dầu điều nhuộm nhuộm màu), quản trị viên đã duyệt trong migration. Migration `20261224500000_ingredient_library_v69.sql`.

## v2.48.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 69 nguyên liệu, tổng 2895. Gồm 16 nước cất hoa, thảo mộc (hydrosol: oải hương, hương thảo, bạc hà, tràm trà, phong lữ, xô thơm, cúc bất tử, hoa đoan, bách xù, cistus, khuynh diệp, hoa cam…), 7 tảo và chiết xuất biển (nori, xà lách biển, thì là biển, salicornia, phù du, Alteromonas, bột tảo đỏ vôi), 26 chiết xuất thảo mộc và trái cây phương Tây (hạt nho OPC, vỏ thông biển, lá nho đỏ, lý chua đen, chanh dây, cà chua, củ dền, hành, tỏi, tầm ma, cúc tím, mã đề, hoa cơm cháy, meadowsweet, păng-xê dại…), dầu hạt lý chua đen, 18 bột thảo mộc và hạt tẩy da chết (hương thảo, oải hương, hoa hồng, cúc kim tiền, atiso đỏ, chùm ngây, neem, amla, bồ hòn, shikakai, manjistha, đàn hương, hạnh nhân, hạt ô liu, hạt nho, mâm xôi, gáo dừa, cacao), Laponite và bột tourmalin.
- Thêm 4 cảnh báo (hydrosol dễ nhiễm khuẩn, tỏi gây viêm da, đàn hương nguồn hợp pháp, màu củ dền kém bền), quản trị viên đã duyệt trong migration. Migration `20261224400000_ingredient_library_v68.sql`.

## v2.47.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 65 nguyên liệu, tổng 2826. Gồm 9 hoá chất sơn gel và đắp móng (PEG-4 TMPTA, hexanediol dimethacrylat, TMPTMA, pentaerythrityl tetra- và triacrylat, chất liên kết thiol, isobornyl methacrylat, ethyl methacrylat, chất khơi mào quang hoá), este và polyme làm mềm (triisostearyl citrat, diethylhexyl succinat, polyme tạo gel dầu…), 11 silicone (disiloxan, caprylyl trimethicone, silicone nhũ hoá W/Si, bột silicone, silicone amin dưỡng tóc), chất nhũ hoá và hoà tan không PEG (polyglyceryl), 12 chất hoạt động bề mặt (carboxylat, isethionat, betain, sarcosinat) và chất khác (polyacrylate-13, tinh bột lúa mì thuỷ phân, glutathion oxy hoá…).
- Thêm 8 cảnh báo (7 monome acrylat gây dị ứng khi chưa đóng rắn, disiloxan dễ cháy), quản trị viên đã duyệt trong migration. Migration `20261224300000_ingredient_library_v67.sql`.

## v2.46.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 50 nguyên liệu, tổng 2761. Gồm 14 peptid (acetyl tetrapeptid-9, pentapeptid-18, nonapeptid-1, tripeptid-1, EGF và bFGF tái tổ hợp, peptid dưỡng mi…), 7 dịch lên men (đậu nành, lựu, gạo sake, Streptococcus thermophilus, Aspergillus, Bacillus, Vibrio), dẫn xuất vitamin C, E, retinyl linoleat, vitamin K1, chất chống oxy hoá (dimethylmethoxy chromanol, ethylhexyl ferulat, chiết xuất tảo Haematococcus, axit ellagic, rutin), hoạt chất làm sáng (glabridin, butylresorcinol, kojic dipalmitat, cetyl tranexamat, diacetyl boldin), làm dịu (licochalcon A, axit glycyrrhizic, hydroxyectoin), axit pyruvic, chiết xuất cúc áo và dương xỉ Polypodium.
- Không thêm vitamin D2, D3 vì bị cấm trong mỹ phẩm EU (Phụ lục II/335).
- Thêm 4 cảnh báo (axit pyruvic chỉ dùng chuyên nghiệp, butylresorcinol, retinoid, EGF nhạy nhiệt), quản trị viên đã duyệt trong migration. Migration `20261224200000_ingredient_library_v66.sql`.

## v2.45.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 62 nguyên liệu, tổng 2711. Gồm thảo mộc Việt Nam và Á Đông: dầu gấc, hạt gấc, mướp đắng, lá dứa, đậu biếc (màu xanh đổi theo pH), dâm bụt, lá sen, tâm sen, tía tô (lá, dầu hạt), dâu tằm (vỏ, lá, rễ), sắn dây, sâm tố nữ, vỏ măng cụt, lá ổi, lá xoài, nước dừa, lá và tinh dầu chanh Thái, quả tắc, tinh dầu tràm, quế Việt Nam, hoa hồi, ngọc lan, trầm hương, cốt khí củ, mẫu đơn bì, đương quy, linh chi, kỷ tử, táo tàu, cát cánh, ngải cứu, thanh hao, lúa mạch, đậu nành, đậu xanh, cám gạo, mầm gạo, ý dĩ, hoài sơn, tam thất, giảo cổ lam, xuyên tâm liên, lá trầu không, hương nhu tía, lá chùm ngây, bồ hòn, bồ kết.
- Thêm nguyên liệu làm xà phòng, bom tắm, sáp: xà phòng dầu hạnh nhân, cám gạo, kali castorat, cream of tartar, natri sesquicarbonat, sáp hướng dương, sáp bayberry, cánh kiến, xơ mướp.
- Thêm 8 cảnh báo (sâm tố nữ chứa phytoestrogen mạnh, quế Việt Nam trên 80% cinnamal, hoa hồi, tràm với trẻ nhỏ, dầu gấc nhuộm màu, trầm hương CITES, nước dừa dễ hỏng, chanh Thái), quản trị viên đã duyệt trong migration. Migration `20261224100000_ingredient_library_v65.sql`.

## v2.44.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 61 nguyên liệu, tổng 2649. Gồm 38 chiết xuất thực vật phổ biến (lựu, lá ô liu, rau sam, diếp cá, dẻ ngựa, nấm tuyết, bạch dương, cỏ mực, hà thủ ô, ngưu bàng, bồ công anh, cơm cháy, nam việt quất, tầm xuân, cà phê, cải xoăn, hoa hồng trăm cánh, tảo bẹ, wakame, amla, cỏ thi, tía tô đất, oải hương, cúc La Mã, vỏ quế, monoi…), tinh dầu sả chanh Đông Ấn và 22 hoạt chất, phụ gia (tetranatri EDTA, retinyl retinoat, idebenon, LHA, tocotrienol, chất tạo mát, chiết xuất ớt, natri lauroyl glutamat, lecithin hydro hoá, gôm tara, acrylates copolymer, PEG-14M, nhựa tosylamide/formaldehyde cho sơn móng…).
- Thêm 8 cảnh báo (nhựa sơn móng gây dị ứng, chiết xuất ớt, quế, sả chanh, usnea, retinoid, LHA với trẻ nhỏ, EDTA khó phân huỷ), quản trị viên đã duyệt trong migration. Migration `20261224000000_ingredient_library_v64.sql`.

## v2.43.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 80 nguyên liệu cơ bản còn thiếu, tổng 2588. Gồm 24 dầu nền và bơ (ô liu, thầu dầu, hạt nho, rum, cám gạo, cọ, nhân cọ, mầm ngô, hạt trà, lưu ly, chùm ngây, hạt lựu, chia, cà phê, thì là đen, hạt phỉ, đậu phộng, dẻ cười, bí ngô, xương rồng lê gai, hạt Brazil, sacha inchi, bơ kokum, bơ dika), 18 tinh dầu và nhựa thơm (hoa hồng Damask, nhũ hương, một dược, vetiver, hoa nhài, oregano, cỏ xạ hương, bách xù, gừng, tiêu đen, tiểu hồi, cúc Đức, cúc bất tử, sả Java, tràm gió, húng quế, nguyệt quế, an tức hương), chiết xuất (lô hội, cúc kim tiền, hương thảo chống oxy hoá, witch hazel, ban Âu, keo ong), bột (tinh bột ngô, gạo, khoai tây, tảo spirulina, chlorella, matcha, nghệ), gôm (alginat, carob, arabic) và 20 chất tổng hợp (polyquaternium-4, 16, natri carbomer, silica silylat, GHK-Cu, tripeptid-29, ethylene brassylat…).
- Thêm 12 cảnh báo: dầu đậu phộng (Phụ lục III/306, protein tối đa 0,5 ppm), keo ong gây dị ứng, oregano và cỏ xạ hương gây kích ứng, tiểu hồi và húng quế (estragole), nguyệt quế (ghi nhãn chất gây dị ứng), tràm gió với trẻ nhỏ, ban Âu nhạy cảm ánh sáng. Quản trị viên đã duyệt trong migration. Migration `20261223900000_ingredient_library_v63.sql`.

## v2.42.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 101 nguyên liệu phổ biến trên nhãn mà thư viện còn thiếu, tổng 2508. Danh sách lọc từ thành phần khoảng 7100 sản phẩm trên Open Beauty Facts (các tên chưa được danh mục chuẩn hoá nhận diện).
- Gồm silicone (dimethiconol, D5, D6, methicone, PEG-10 dimethicone, gel crosspolymer), hydrocarbon (isohexadecane, polyisobuten), polyme làm đặc (acrylates/C10-30 alkyl acrylate crosspolymer, Simulgel, Aristoflex AVC, tinh bột biến tính, magie nhôm silicat), polyquaternium-10, 6, 22, 39, protein và axit amin thuỷ phân (lúa mì, keratin, gạo, đậu nành, ngô, sữa), chất nhũ hoá và hoà tan (PEG-40 dầu thầu dầu hydro hoá, sorbitan oleat, stearat, PEG-30 dipolyhydroxystearat, poloxamer 184, rượu lanolin, phospholipid), sáp và dầu (sáp castor, sáp ong tổng hợp, marula, mè, hạt lanh, gai dầu, hắc mai biển), 17 chiết xuất thực vật, 11 tinh dầu (bạc hà, khuynh diệp, chanh, bưởi, quýt, sả chanh, quế, hoắc hương, xô thơm, lavandin) và chất khác (kẽm PCA, argireline, HA thuỷ phân, than hoạt tính, muối biển, mica tổng hợp, HPMA).
- Thêm 16 cảnh báo: D5, D6 bị EU hạn chế dưới 0,1% từ 6/6/2026 (REACH), dị ứng (HPMA, lanolin, arnica, lúa mì, sữa, quế, sả chanh), tinh dầu bạc hà và khuynh diệp với trẻ nhỏ, chanh ép lạnh gây bỏng nắng, dịch lên men củ cải không thay được chất bảo quản. Quản trị viên đã duyệt trong migration. Migration `20261223800000_ingredient_library_v62.sql`.

## v2.41.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 60 nguyên liệu, tổng 2407. Gồm 56 chất màu Phụ lục IV còn lại: bột màu azo và naphthol (Pigment Red 3, 5, 7, 112, Pigment Yellow 1, 3, 13, 16, 83…), quinacridon (Pigment Violet 19, Pigment Red 122), dioxazin, indanthron, màu tan nước nhóm acid (Acid Blue, Acid Green, Acid Red…), màu thực phẩm Green S, Food Black 2. Trong đó 29 chất chỉ dùng cho sản phẩm rửa trôi và 15 chất không dùng cho sản phẩm bôi lên niêm mạc; 3 bột màu diazo phải có tạp chất 3,3'-dimethylbenzidin dưới 5 ppm.
- Thêm rubixanthin (CI 75135), phức đồng chlorophyll (CI 75810), bột bạc CI 77820 (Phụ lục IV/142 sửa đổi 2026/78: chỉ cho sản phẩm môi và phấn mắt, tối đa 0,2%) và canxi stearat.
- Thêm 1 giới hạn EU và 45 cảnh báo, quản trị viên đã duyệt trong migration. Migration `20261223700000_ingredient_library_v61.sql`.

## v2.40.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 69 nguyên liệu, tổng 2347. Gồm 29 chiết xuất và tinh dầu lá kim còn lại (linh sam, vân sam, thông, thuja; Phụ lục III, cần chỉ số peroxide dưới 10 mmol/L), 12 este allyl (allyl alcohol tự do dưới 0,1%), 15 thảo mộc thơm (tuyết tùng Atlas, thì là Ai Cập 0,4% sản phẩm lưu lại, đinh hương thân, oải hương lai, thuỷ tiên, tô hợp, opoponax, opopanax).
- Thêm 13 chất khác: hóa chất móng HEMA và di-HEMA trimethylhexyl dicarbamat (III/313, 314, chỉ dùng chuyên nghiệp), methyl methacrylat, TMPTA; ba chất lọc UV mới (tris-biphenyl triazin 10%, phenylen bis-diphenyltriazin 5%, methoxypropylamino cyclohexenyliden ethoxyethylcyanoacetat 3%); bạc citrat (V/59, 0,2%), amoni bạc kẽm nhôm silicat (V/61, 1%); natri metasilicat, maltol, bơ và kem sữa (dị ứng sữa).
- Không thêm 4-MBC, benzophenon, bạc keo, imidazol, dimethyltolylamin, oxyquinolin, borat và TPO vì đã bị cấm (Phụ lục II).
- Thêm 10 giới hạn EU và 25 cảnh báo, quản trị viên đã duyệt trong migration. Migration `20261223600000_ingredient_library_v60.sql`.

## v2.39.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 38 nguyên liệu, tổng 2278. Gồm 25 chất thơm: 6 este allyl (allyl alcohol tự do dưới 0,1%), 17 chất có mức tối đa ở Phụ lục III (allyl heptine carbonat 0,002%, methylheptadienon 0,002%, rose ketone-5 0,02%, bourgeonal 0,6%, xạ hương xylen và keton, xạ hương phantolide và tonalide…), gamma-terpinene và acetat terpen (chỉ số peroxide). Thêm 13 chất khác: triclocarban (V/23), natri hydroxymethylglycinat (V/51), glyoxal (III/194), toluen cho sơn móng (III/185), ure peroxid, PVP-hydro peroxid, kẽm và stronti peroxid (III/12, 64), kẽm salicylat và thiosalicylat (III/24), ciclopirox olamine, diethyl caprylamide, copolymer muối TEA.
- Không thêm các borat (natri, kali, kẽm borat, natri perborat, MEA-borat…) vì đã bị cấm (Phụ lục II/1396), và chất PFAS.
- Thêm 28 giới hạn EU và 34 cảnh báo, quản trị viên đã duyệt trong migration. Migration `20261223500000_ingredient_library_v59.sql`.

## v2.38.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 43 tinh dầu và chiết xuất thơm, tổng 2240. Gồm 20 tinh dầu, chiết xuất lá kim và terpen (linh sam, thông, vân sam, thuja, bách, tuyết tùng, turpentine, 3-carene; Phụ lục III/103–126, nguyên liệu cần chỉ số peroxide dưới 10 mmol/L), 6 nhựa thơm có mức tối đa (tô hợp, opoponax, opopanax 0,6%; nhựa Peru tinh chế 0,4%) và 17 tinh dầu, chiết xuất gây dị ứng phải ghi nhãn (ngọc lan tây, quế cassia, cam đắng, hoa cam, bergamot, đinh hương, nhài, oải hương, thuỷ tiên, hoa hồng, đàn hương).
- Mỗi chất gắn tag dị ứng của tinh dầu và các thành phần chính (limonene, linalool, eugenol…). Thêm 6 giới hạn EU và 13 cảnh báo (bergamot gây nhạy cảm ánh sáng, thujone, cassia và đinh hương gây mẫn cảm, nhựa Peru thô bị cấm), quản trị viên đã duyệt trong migration. Migration `20261223400000_ingredient_library_v58.sql`.

## v2.37.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 51 chất thơm, tổng 2197. Gồm 48 chất gây dị ứng hương liệu phải ghi nhãn ở EU (Phụ lục III, Quy định 2023/1545) như limonene, linalool, citronellol, geraniol, hexyl cinnamal, coumarin, eugenol, citral, vanillin, rêu sồi; cùng hexyl salicylat, parfum và aroma. Mỗi chất gắn tag dị ứng của chính nó (geranial, neral ghi nhãn là citral; alpha-damascone là rose_ketones) để trình phân tích báo yêu cầu ghi nhãn.
- Không thêm butylphenyl methylpropional (lilial) và HICC vì đã bị cấm (Phụ lục II).
- Thêm 16 giới hạn EU (benzyl salicylat, citral cùng geranial và neral, hydroxycitronellal 1%, isoeugenol 0,02%, methyl 2-octynoat 0,01%, alpha-damascone 0,02%, methyl salicylat 0,06%, hexyl salicylat) và 16 cảnh báo, quản trị viên đã duyệt trong migration. Migration `20261223300000_ingredient_library_v57.sql`.

## v2.36.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 42 chất màu Phụ lục IV, tổng 2146. Gồm CI 77891 (tên chất màu của titan dioxit), 8 màu khoáng (oxit sắt nâu, đất màu, than xương, than cốc, xanh coban, mangan phosphat, nền lake), 7 màu tự nhiên và carotenoid (apocarotenal, crocetin, indigo, alizarin…), 8 màu thực phẩm tan nước (ponceau, azorubin, amaranth, erythrosin, xanh patent…), 6 lake cho son và 12 màu có điều kiện dùng: 3 không dùng vùng mắt, 4 không dùng cho niêm mạc, 5 chỉ dùng cho sản phẩm rửa trôi (gồm 2 chất chỉ thị pH).
- Thêm 2 giới hạn EU (CI 45396 tối đa 1% trong son, CI 42520 tối đa 5 ppm chỉ rửa trôi) và 16 cảnh báo về điều kiện dùng, quản trị viên đã duyệt trong migration. Migration `20261223200000_ingredient_library_v56.sql`.

## v2.35.0 – 2026-12-16
- Thêm chức năng nguyên liệu `colorant` (Tạo màu) và nguồn `src_eu_annex_iv` (Phụ lục IV, danh sách chất màu được phép).
- Thư viện nguyên liệu: thêm 40 chất màu, tổng 2104. Gồm 13 chất màu khoáng và ánh kim (oxit sắt đỏ, vàng, đen; ultramarine; oxit và hydroxit crom; xanh Phổ; tím mangan; muội than; bismuth oxychlorid; bột vàng, đồng, nhôm), 8 màu tự nhiên (carmin, curcumin, annatto, canthaxanthin, anthocyanin, caramel, riboflavin, màu ớt paprika) và 19 màu tổng hợp, lake dùng cho son, phấn, xà phòng.
- Thêm 3 giới hạn EU (CI 12085 và CI 15630 tối đa 3%, CI 45350 tối đa 6%) và 12 cảnh báo (carmin gây dị ứng, oxit crom không chứa cromat, xanh Phổ không chứa cyanid, muội than dạng nano, CI 74260 không dùng vùng mắt, CI 74100 chỉ rửa trôi), quản trị viên đã duyệt trong migration. Chưa đối chiếu ASEAN Annex IV. Migration `20261223100000_ingredient_library_v55.sql`.

## v2.34.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 26 nguyên liệu, tổng 2064. Gồm talc (Phụ lục III/59), vaseline tinh chế (Phụ lục II/904 cấm loại chưa rõ quy trình tinh chế), đất sét argilla, trứng, sáp gạo, axit hypochlorơ, MCI (V/39, chỉ hỗn hợp MCI/MI rửa trôi), chiết xuất lá và cành bách (III/123), natri và magie nitrat, 4 polymer acrylamide (III/66). Thêm 4 chất bảo quản giải phóng formaldehyde (methenamine V/30, bronidox V/20, 7-ethylbicyclooxazolidine V/49, benzylhemiformal V/55), canxi thioglycolat hydroxit (III/2a), bari sulfua (III/23), 3 oxalat (III/3), canxi và magie peroxid (III/12, tính theo H2O2), nhựa tô hợp (III/180).
- Thêm 26 giới hạn pháp lý và 23 cảnh báo, quản trị viên đã duyệt trong migration. Danh mục còn 34 hướng dẫn biên tập riêng, phần lớn là tên đồng nghĩa của chất đã có trong thư viện hoặc chất bị cấm. Migration `20261223000000_ingredient_library_v54.sql`.

## v2.33.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 47 nguyên liệu, tổng 2038. Nhóm uốn, duỗi tóc và tẩy lông: 8 thioglycolat và axit thioglycolic (Phụ lục III/2a), 6 este thioglycolat (III/2b), ethanolamine dithiodiglycolat, MEA-thiolactat, 6 sulfua kiềm và kiềm thổ (III/23), stronti hydroxit (III/63), liti hydroxit (III/15b). Thêm 7 oxalat (III/3, chỉ dùng chuyên nghiệp), amoniac (III/4), butoxydiglycol (III/187), butoxyethanol (III/188), oxyquinoline sulfat (III/51), natri nitrit (III/17), nitromethan (III/18), methanol (III/52), 4 phức nhôm zirconi còn lại (III/50) và 5 khí đẩy (propan, butan, isobutan, dimethyl ether, isopentan).
- Thêm 82 giới hạn pháp lý (quy đổi theo axit thioglycolic, lưu huỳnh, stronti, base) và 47 cảnh báo, quản trị viên đã duyệt trong migration. Danh mục còn 48 hướng dẫn biên tập riêng. Migration `20261222900000_ingredient_library_v53.sql`.

## v2.32.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 59 nguyên liệu, tổng 1991. Nhóm răng miệng: 14 hợp chất flo (Phụ lục III, chỉ sản phẩm răng miệng, tổng 0,15% F), 3 muối stronti, hydroxyapatit, kẽm citrat, kẽm clorua, hexetidine, triclosan, kali và natri clorat, hydro peroxid, CPC, kali nitrat, thiếc clorua, 6 chất tạo ngọt, 6 phosphat tạo phức, canxi glycerophosphat, 2 chất mài, kẽm phosphat, natri stannat. Nhóm sơn móng: 5 dung môi, 3 chất tạo màng, 3 chất hoá dẻo, benzoyl peroxid và p-hydroxyanisole cho móng giả, dimethylol ethylene thiourea.
- Thêm 53 giới hạn pháp lý (quy đổi theo F, stronti, kẽm) và 34 cảnh báo, quản trị viên đã duyệt trong migration. Danh mục còn 95 hướng dẫn biên tập riêng. Migration `20261222800000_ingredient_library_v52.sql`.

## v2.31.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 79 nguyên liệu, tổng 1932. Gồm 12 silicone và polymer PEG, 17 polyacrylamide và polyquaternium (ghi chú dư lượng acrylamide theo Phụ lục III/66), poly C10-30 alkyl acrylat, 6 chất nhóm benzalkonium và 5 chất nhóm trimonium còn lại, hexamidine và 2 muối paraben, bạc clorua, MEA o-phenylphenat, dichlorophen, 8 muối và dịch lên men chứa kẽm, 2 chất lọc UV (TEA-phenylbenzimidazole sulfonat, polyacrylamidomethyl benzylidene camphor), 2 chất hấp thụ UV bảo vệ sản phẩm, hệ enzyme bảo quản (lactoperoxidase, kali thiocyanat, amyloglucosidase), nước cất hoa phỉ, 2 chiết xuất, eucalyptol, 2 chất hoạt động bề mặt anion, 2 nguyên liệu từ lạc, canxi sulfat, nylon-6, nylon-611.
- Thêm 39 giới hạn pháp lý và 19 cảnh báo, quản trị viên đã duyệt trong migration. Danh mục còn 154 hướng dẫn biên tập riêng. Migration `20261222700000_ingredient_library_v51.sql`.

## v2.30.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 158 nguyên liệu, tổng 1853 — toàn bộ phần còn lại của nhóm có amin trong danh mục: muối TEA/TIPA (sulfat, acyl amino axit, acyl protein, xà phòng, phosphat, polymer), amin bậc ba và muối amin dưỡng tóc, 30 amit DEA/DIPA, chất có nhóm MEA/MIPA/AMP (amit, sulfat, carboxylat, protein acyl hoá, polymer giữ nếp), ceramide tổng hợp cetyl-PG hydroxyethyl decanamide.
- Thêm 174 giới hạn pháp lý (Phụ lục III/62, sản phẩm lưu trên da 2,5%, EU và ASEAN) cho 87 chất và 30 cảnh báo nitrosamin cho amit DEA/DIPA, quản trị viên đã duyệt trong migration. Danh mục còn 233 hướng dẫn biên tập riêng. Migration `20261222600000_ingredient_library_v50.sql`.

## v2.29.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 47 nguyên liệu có nhóm amin hoặc silicone PEG, tổng 1695. Gồm 20 muối TEA/TIPA (sulfat, acyl amino axit, sarcosinat, xà phòng, stearat, TEA-carbomer, triisopropanolamine), TEA-sorbat, TEA-undecylenat, 8 amit DEA/DIPA, 2 amit MEA, 5 muối MEA/MIPA, MEA-benzoat, MEA-undecylenat, isopropanolamine, 2 amin bậc ba dưỡng tóc, ceramide tổng hợp cetyl-PG hydroxyethyl palmitamide và 4 silicone PEG.
- Thêm 54 giới hạn pháp lý (Phụ lục III/62 sản phẩm lưu trên da 2,5%; Phụ lục V cho muối bảo quản) và 19 cảnh báo về nitrosamin và giới hạn, quản trị viên đã duyệt trong migration. Danh mục còn 391 hướng dẫn biên tập riêng. Migration `20261222500000_ingredient_library_v49.sql`.

## v2.28.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 39 nguyên liệu, tổng 1648. Gồm 6 hoạt chất chống mồ hôi nhôm-zirconi (Phụ lục III/50), 4 chất nhóm benzalkonium, 6 chất nhóm alkyl trimethyl ammonium, 7 este benzoat, PHMB, chlorhexidine và dihydroclorua, kẽm sulfat, quinin, diaminopyrimidine oxide, benzophenone-5, camphor benzalkonium methosulfat, canxi hydroxit, phức đồng chlorophyllin, thiếc oxit, lysine, chiết xuất bột yến mạch, natri silicat, denatonium benzoat, bis-aminopropyl diglycol dimaleat.
- Thêm 69 giới hạn pháp lý và 27 cảnh báo, quản trị viên đã duyệt trong migration. Danh mục còn 438 hướng dẫn biên tập riêng. Migration `20261222400000_ingredient_library_v48.sql`.
- Sửa: chlorophene đã ở Phụ lục II (cấm) nên bỏ khỏi đợt v2.27.0 và sửa hướng dẫn danh mục; tham chiếu natri format là Phụ lục V/14, chloroxylenol là V/26 (trước ghi nhầm V/5, V/39); lauralkonium và myristalkonium clorua chỉ được dùng làm chất bảo quản 0,1% (không thuộc Phụ lục III/65).

## v2.27.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 36 nguyên liệu, tổng 1609. Gồm 5 muối kẽm (ascorbat, aspartat, glycinat, cysteinat, hyaluronat), stearalkonium clorua, 10 chiết xuất và nước cất thông, bách, linh sam, 5 nguyên liệu từ lạc (kèm dị ứng `peanut`), BHA, dầu thực vật, vinyl dimethicone, chất làm sáng quang học, hạt nhũ PET, sợi rayon.
- Chất có giới hạn: 4 sulfit, tetrakali etidronat, kali o-phenylphenat, dibromohexamidine isethionat, glutaral, chloramine T.
- Thêm 32 giới hạn pháp lý và 21 cảnh báo, quản trị viên đã duyệt trong migration. Danh mục còn 477 hướng dẫn biên tập riêng. Migration `20261222300000_ingredient_library_v47.sql`.

## v2.26.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 56 nguyên liệu, tổng 1573. Gồm 22 chiết xuất và nước ép (bơ hạt mỡ, tre gai, yến mạch, rễ rau má, chồi thông, mật ong...), lycopene, beta-caroten, TBHQ, palmitoyl tripeptide-1, C15-19 alkane, bột (nylon-12, PMMA, borosilicat, bari sulfat, magie carbonat), polyethylene, este và sáp cho son.
- Chất có giới hạn: ethoxydiglycol, axit etidronic và 2 muối, kẽm lactat, kẽm acetat, amoni hydroxit, steartrimonium clorua, selen sulfua (Phụ lục III); DMDM hydantoin, imidazolidinyl urea, diazolidinyl urea, chlorobutanol, dichlorobenzyl alcohol, o-phenylphenol, axit 4-hydroxybenzoic (Phụ lục V); betaine salicylat.
- Thêm 35 giới hạn pháp lý và 21 cảnh báo (gồm cảnh báo vi nhựa theo Quy định (EU) 2023/2055 và dị ứng nhựa thông), quản trị viên đã duyệt trong migration. Danh mục còn 513 hướng dẫn biên tập riêng. Migration `20261222200000_ingredient_library_v46.sql`.

## v2.25.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 40 nguyên liệu có giới hạn, tổng 1517. Gồm 10 muối paraben, axit propionic và 4 muối propionat, natri sorbat, axit undecylenic và 3 muối, natri format, 3 muối salicylat, 3 muối benzoat, chloroxylenol, hexamidine diisethionat, phenoxyisopropanol, natri sulfit, kali metabisulfit (Phụ lục V, EU và ASEAN cùng mức), 6 chất lọc UV dạng muối hoặc polymer (Phụ lục VI, chỉ EU), erythrulose và guanine.
- Thêm 76 giới hạn pháp lý (quy về axit khi là muối) và 39 cảnh báo, quản trị viên đã duyệt trong migration. Danh mục còn 569 hướng dẫn biên tập riêng. Migration `20261222100000_ingredient_library_v45.sql`.

## v2.24.0 – 2026-12-16
- Thư viện nguyên liệu: thêm long não (camphor), tổng 1477. Kèm cảnh báo nguy hiểm khi nuốt và khi dùng cho trẻ nhỏ, quản trị viên đã duyệt trong migration. Migration `20261222000000_ingredient_library_v44.sql`.

## v2.23.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 218 nguyên liệu (tổng 1476), gồm phần lớn các chất còn lại trong danh mục có hướng dẫn dùng:
  - Polymer và silicone dưỡng tóc; nhũ hoá ethoxylat và polyglyceryl.
  - Chất làm sạch anion, lưỡng tính, xà phòng.
  - Ester, sáp; bột khoáng (bo nitrua, thạch anh); chất chống mồ hôi nhôm.
  - Enzyme, chất tạo phức, nước cất và chiết xuất thực vật.
- Sửa tên INCI PEG-160M và PEG-180M (viết hoa chữ M) trong v39 và v41.
- Hướng dẫn dùng chuyển từ `catalog/catalog_guides.csv` (còn 609 sau cả hai đợt, chủ yếu là chất màu, hương liệu, chất cho sản phẩm răng miệng, móng, tóc chuyên dụng và chất bị hạn chế). Migration `20261221900000_ingredient_library_v43.sql`.

## v2.22.0 – 2026-12-16
- Thư viện nguyên liệu: thêm hexyl nicotinat (tạo ấm) và nhôm clorua (chống mồ hôi), tổng 1258. Kèm 2 cảnh báo cách dùng do dự án viết, quản trị viên đã duyệt trong migration. Migration `20261221800000_ingredient_library_v42.sql`.

## v2.21.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 146 nguyên liệu (tổng 1256):
  - Ester, triglycerid và sáp ester; mỡ động vật cho xà phòng, dầu emu.
  - Nhũ hoá PEG và polyglyceryl; chất làm sạch dịu (axit amin, carboxylat, lưỡng tính).
  - Chất dưỡng tóc cation, keratin cation.
  - Ceramide 2 (NS) và AG, peptide, EGCG glucosid, canxi ascorbat, amoni lactat, calamine, zeolit.
  - Chiết xuất thực vật và tảo.
- Hướng dẫn dùng chuyển từ `catalog/catalog_guides.csv` (còn 828 sau cả hai đợt). Migration `20261221700000_ingredient_library_v41.sql`.

## v2.20.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 6 chất kèm cảnh báo cách dùng (tổng 1110):
  - Retinal, retinyl propionat, HPR: retinoid, kèm cảnh báo cho phụ nữ mang thai.
  - Lưu huỳnh trị mụn.
  - Methyl nicotinat và chiết xuất ớt: tạo ấm, gây nóng đỏ.
- Các chất này không có giới hạn theo Phụ lục EU. 6 cảnh báo do dự án viết, quản trị viên đã duyệt trong migration. Migration `20261221600000_ingredient_library_v40.sql`.

## v2.19.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 123 nguyên liệu (tổng 1104):
  - Chiết xuất thực vật và tảo.
  - Silicone và polymer cation dưỡng tóc, esterquat.
  - Nhũ hoá polyglyceryl và ethoxylat; ester, sáp ester và chất tạo gel dầu.
  - Enzyme tẩy da (protease, amylase), peptide, axit amin, phytosterol.
  - Chất làm sạch gốc đường.
- Hướng dẫn dùng chuyển từ `catalog/catalog_guides.csv` (còn 976 sau cả hai đợt). Migration `20261221500000_ingredient_library_v39.sql`.

## v2.18.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 4 chất có giới hạn theo Quy định (EU) 2024/996 (tổng 981):
  - Retinyl acetat: 0,3% retinol tương đương.
  - Axit kojic: 1%, chỉ cho sản phẩm bôi mặt, tay.
  - Genistein: 0,007%.
  - Daidzein: 0,02%.
- 4 giới hạn EU và 4 cảnh báo, quản trị viên đã duyệt trong migration. Migration `20261221400000_ingredient_library_v38.sql`.

## v2.17.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 78 nguyên liệu (tổng 977):
  - Nhũ hoá polyglyceryl không PEG; chất làm sạch dịu (sarcosinat, laureth-5 axit carboxylic, magie laureth sulfat).
  - Đường và axit amin giữ ẩm; ester và dầu bay hơi nhẹ (dodecane, C9-12 alkane).
  - Chất tạo mát không mùi (WS-3, Frescolat MGA); ceramide 1, melatonin, lactoferrin.
  - Chiết xuất liền mộc, việt quất dại, tara.
- Hướng dẫn dùng chuyển từ `catalog/catalog_guides.csv` (còn 1105 sau cả hai đợt). Migration `20261221300000_ingredient_library_v37.sql`.

## v2.16.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 5 chất có giới hạn hoặc cảnh báo (tổng 899):
  - DHA tự nhuộm da, kèm cảnh báo rằng màu rám không chống nắng.
  - Ecamsule (Phụ lục VI/7: 10% tính theo axit).
  - Benzethonium clorua (V/53: 0,1%).
  - Canxi sorbat (V/4: 0,6% tính theo axit sorbic).
  - Canxi propionat (V/2: 2% tính theo axit propionic).
- 7 giới hạn mới và 5 cảnh báo, quản trị viên đã duyệt trong migration. Migration `20261221200000_ingredient_library_v36.sql`.

## v2.15.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 41 nguyên liệu (tổng 894):
  - Hoạt chất: asiaticoside, axit oleanolic, undecylenoyl glycine, niacin.
  - Sáp tổng hợp và sáp ester; nhũ hoá polyglyceryl không PEG.
  - Đường giữ ẩm (mannose, nước ép yacon), sphingolipid, glycolipid.
  - Chiết xuất hoa tầm xuân, chanh dây, tảo bẹ Laminaria.
  - Chất xử lý bề mặt bột màu, silicone bay hơi nhẹ.
- Hướng dẫn dùng chuyển từ `catalog/catalog_guides.csv` (còn 1187 sau cả hai đợt). Migration `20261221100000_ingredient_library_v35.sql`.

## v2.14.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 6 chất có giới hạn (tổng 853):
  - Natri metabisulfit (Phụ lục V/9, tối đa 0,2% tính theo SO2).
  - Benzalkonium clorua (V/54: 0,1%; III/65: dầu gội, dầu xả rửa trôi 3%).
  - Axit formic (V/14: 0,5%).
  - Natri methylparaben (V/12: 0,4% tính theo axit).
  - Oxybenzone (Phụ lục VI/4: mặt, tay, môi 6%; cơ thể 2,2%).
  - Drometrizole trisiloxane (VI/16: 15%).
- 12 giới hạn mới và 6 cảnh báo, quản trị viên đã duyệt trong migration. Migration `20261221000000_ingredient_library_v34.sql`.

## v2.13.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 68 nguyên liệu (tổng 847):
  - Nhũ hoá không PEG (arachidyl glucosid, C12-20 alkyl glucosid, polyglyceryl-6/-10, dicetyl phosphat).
  - Đường và axit amin giữ ẩm (rhamnose, maltose, lactose, phenylalanine).
  - Axit béo (caprylic, capric, isostearic, linolenic), ester làm mềm.
  - Phospholipid tổng hợp làm dịu, chất hoạt động bề mặt sulfolaurat, protein lúa mì cation.
  - Kẽm ricinoleat và magie hydroxit cho khử mùi.
- Hướng dẫn dùng chuyển từ `catalog/catalog_guides.csv` (còn 1233 sau cả hai đợt). Migration `20261220900000_ingredient_library_v33.sql`.

## v2.12.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 25 nguyên liệu có giới hạn pháp lý (tổng 779):
  - Chất trung hoà: triethanolamine (Phụ lục III/62, lưu trên da tối đa 2,5%), aminomethyl propanol, ethanolamine, tromethamine (III/61).
  - Cocamide DEA (III/60), polyquaternium-7 và polyacrylamide (III/66, giới hạn acrylamide tồn dư).
  - Chất bảo quản Phụ lục V: butylparaben, IPBC, methylisothiazolinone (chỉ rửa trôi), chlorhexidine digluconat.
  - Retinyl palmitat theo Quy định (EU) 2024/996.
  - 13 chất lọc UV Phụ lục VI: avobenzone, octocrylene, octisalate, homosalate, octinoxate, ethylhexyl triazone, bemotrizinol, DHHB, iscotrizinol, ensulizole, benzophenone-4, titan dioxit, kẽm oxit.
- 26 giới hạn mới (Phụ lục III và V có cả mức ASEAN; chất lọc UV chỉ có mức EU) và 25 cảnh báo, quản trị viên đã duyệt trong migration. Mỗi chất lọc UV có cảnh báo rằng kem chống nắng tự làm không thể biết SPF nếu không đo ở phòng thí nghiệm.
- Thêm nguồn `src_eu_annex_vi`. Migration `20261220800000_ingredient_library_v32.sql`.

## v2.11.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 63 nguyên liệu (tổng 754):
  - Nhũ hoá: cetearyl glucosid, sorbitan/cetearyl olivat, steareth-20, ceteareth-25.
  - Làm đặc pha dầu: đất sét hữu cơ, tribehenin, silica silylat.
  - Dung môi, bột khoáng: mica, alumina, perlit, canxi carbonat, magie stearat.
  - Xà phòng cọ, chất hoạt động bề mặt dịu, polymer dưỡng tóc.
  - Chất chống oxy hoá và hỗ trợ bảo quản; menthol, ceramide giả, chiết xuất vani.
- Hướng dẫn dùng chuyển từ `catalog/catalog_guides.csv` sang thư viện; danh mục còn 1307 sau cả hai đợt. Migration `20261220700000_ingredient_library_v31.sql`.

## v2.10.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 55 nguyên liệu (tổng 691). Gồm chất hoà tan tinh dầu (PEG-60 dầu thầu dầu hydro hoá, polysorbate 85, polyglyceryl-4 laurat), chất nhũ hoá họ PEG và ceteareth/steareth, chất làm đặc cho hệ tạo bọt (PEG-150 distearat, PEG-120 methyl glucose dioleat, cocamide MEA), polymer dưỡng và giữ nếp tóc (polyquaternium-37, polyquaternium-11, PVP), PVA cho mặt nạ lột, cồn ethanol và cồn biến tính, dầu bay hơi (isododecane, C13-14 isoparaffin), bột độn và thấm hút (silica ngậm nước, cellulose, dextrin, đất tảo cát, bột tơ tằm), chất hoạt động bề mặt dịu và một số hoạt chất (beta-sitosterol, canxi pantothenat, GABA).
- Chỉ chọn chất không có tên trong Phụ lục II–VI của EU. Hướng dẫn dùng chuyển từ `catalog/catalog_guides.csv` (còn 1395) sang thư viện. Migration `20261220600000_ingredient_library_v30.sql`.

## v2.9.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 16 nguyên liệu có giới hạn pháp lý hoặc cảnh báo dị ứng (tổng 636): cetrimonium clorua và behentrimonium clorua (Phụ lục III/286–287), natri salicylat, propylparaben, o-cymen-5-ol, ethyl lauroyl arginat HCl (Phụ lục V), piroctone olamine và climbazole chống gàu, tinh dầu bạc hà lục, bách, linh sam Siberia, thông Scotland (Phụ lục III, chỉ số peroxide), tuyết tùng Virginia, hoa hồng trăm cánh, hạt cà rốt, dầu ngâm calendula.
- 24 giới hạn mới (EU + ASEAN) và 15 cảnh báo (quản trị viên đã duyệt trong migration). Migration `20261220500000_ingredient_library_v29.sql`.

## v2.8.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 6 chất bảo quản được phép (axit benzoic, axit sorbic, kali benzoat, natri dehydroacetat, methylparaben, ethylparaben) và 12 tinh dầu (hương thảo, phong lữ, cúc La Mã, ngọc lan tây, palmarosa, bạc hà Á, khuynh diệp, lavandin, vỏ cam ngọt, màng tang, neroli, tuyết tùng Atlas). Tổng 620.
- Giới hạn pháp lý EU (Phụ lục V) và ASEAN (Phụ lục VI) cho 6 chất bảo quản, quy về axit (`acid_factor`): benzoic 0,5% lưu trên da, 2,5% rửa trôi; sorbic 0,6%; kali benzoat 0,5% theo axit; dehydroacetat 0,6% theo axit, cấm dạng xịt; methyl/ethylparaben 0,4% mỗi chất, tổng paraben 0,8%.
- 18 cảnh báo mới (quản trị viên đã duyệt trong migration; seed.sql vẫn để chờ duyệt): liều tối đa cho chất bảo quản; ghi nhãn chất gây dị ứng hương liệu theo (EU) 2023/1545 cho tinh dầu (0,001% lưu trên da, 0,01% rửa trôi); tinh dầu tuyết tùng theo Phụ lục III/122.
- Không thêm tinh dầu họ cam chanh có furocoumarin (chanh, bergamot) và tinh dầu có giới hạn chất cấm. Migration `20261220400000_ingredient_library_v28.sql`.

## v2.7.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 132 nguyên liệu (tổng 602). Gồm dầu và phần không xà phòng hoá, este và alkane thay silicone, sáp khoáng và dầu khoáng, chất làm đặc pha dầu (ethylcellulose, dextrin palmitat, trihydroxystearin), đường và axit amin giữ ẩm, PGA, gelatin, chitosan, phèn chua, chất nhũ hoá và chất phân tán, chất tẩy rửa glutamat và saponin, protein sữa và thực vật, chất đệm pH, enzyme bromelain và papain, peptide, vitamin B, sữa chua, sữa lừa, nước cất hoa hồng trăm cánh, chiết xuất hoa anh đào, yuzu, cà phê, quả mọng.
- Cùng tiêu chí với v2.5.0. Hướng dẫn danh mục còn 1470. Migration `20261220300000_ingredient_library_v27.sql`.

## v2.6.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 137 nguyên liệu (tổng 470). Gồm este làm mềm thay silicone, HA cation và HA liên kết chéo, axit amin giữ ẩm, chất làm đặc (polyacrylate crosspolymer-6, cellulose biến tính, gôm hạt me, pullulan), đất sét và bùn biển, chất nhũ hoá nước trong dầu và nhũ hoá lạnh, chất tẩy rửa amino axit và xà phòng, chất dưỡng tóc cation gốc thực vật, protein thuỷ phân, chất tạo phức phân huỷ sinh học, chất chống oxy hoá (astaxanthin, ergothioneine, oryzanol), hoạt chất làm sáng (phenylethyl resorcinol, hexylresorcinol, thiamidol), peptide, ceramide NG, vitamin nhóm B, dịch lên men, nước cất, chiết xuất trái cây, thảo mộc và tảo.
- Cùng tiêu chí với v2.5.0: không thuộc Phụ lục II–VI của EU, không có chất màu, lọc UV, hương liệu, tinh dầu, retinoid. Hướng dẫn danh mục còn 1602. Migration `20261220200000_ingredient_library_v26.sql`.

## v2.5.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 186 nguyên liệu (tổng 333). Gồm 22 dầu và bơ thực vật (tầm xuân Rubiginosa, hồng xạ, kukui, óc chó, mâm xôi, chanh dây, buriti, illipe, sal…), 5 loại sáp (candelilla, hướng dương, sáp quả sơn, mimosa, lanolin), 21 este và alkane làm mềm thay silicone, chất giữ ẩm (HA các dạng, xylitol, saccharide isomerate, beta-glucan, nấm tuyết), chất làm đặc (carrageenan, HPMC, alginat, pectin, konjac), đất sét, bột và hạt tẩy da chết, chất nhũ hoá và chất hoà tan không PEG, 19 chất hoạt động bề mặt (sulfat, isethionat, sulfosuccinat, amino axit, xà phòng, saponin thực vật), protein dưỡng tóc, chất tạo phức và chỉnh pH, chất hỗ trợ bảo quản, chất chống oxy hoá, hoạt chất (axit tranexamic, azelaic, glycolic, lactobionic, peptide, ceramide AP/EOP, dịch lên men), nước cất hoa và chiết xuất.
- Chỉ chọn chất không có tên trong Phụ lục II–VI của EU; bỏ qua chất màu, lọc UV, hương liệu, tinh dầu. Khoảng dùng và hướng dẫn chuyển từ `catalog/catalog_guides.csv` (còn 1739) sang thư viện; tên tiếng Việt, ghi chú và đặc tính với da do dự án viết. Migration `20261220100000_ingredient_library_v25.sql`.

## v2.4.0 – 2026-12-16
- Thư viện nguyên liệu: thêm 73 nguyên liệu hay dùng khi tự làm (tổng 147). Gồm dầu, bơ và sáp thực vật; este làm mềm; chất giữ ẩm; chất làm đặc và tạo gel; chất nhũ hoá và hoà tan không PEG; chất hoạt động bề mặt dịu; chất tạo phức, hỗ trợ bảo quản và chỉnh pH; dẫn xuất vitamin C và các hoạt chất; chiết xuất và nước cất hoa.
- Mọi chất đều có trong danh mục INCI (`catalog/inci_catalog.csv`, nguồn CosIng). Khoảng dùng lấy theo `catalog/catalog_guides.csv`; tên tiếng Việt và ghi chú do dự án viết. Không lấy dữ liệu từ trang tra cứu thương mại nào.
- Hướng dẫn dùng của 73 chất này chuyển từ `catalog/catalog_guides.csv` (còn 1925) sang thư viện (`ingredient_guides`); thêm đặc tính với da (`ingredient_skin_traits`). Migration `20261220000000_ingredient_library_v24.sql`.
- Không thêm chất bảo quản nằm trong Phụ lục V, chất lọc UV hay tinh dầu, vì các nhóm này cần thêm giới hạn pháp lý và cảnh báo trước khi đưa vào thư viện.

## v2.75.0 – 2026-12-18
- Thêm 29 công thức mở (tổng 37) trong `tools/recipes_v2.py`: môi 4 (tẩy da chết môi, son thuần chay candelilla, son có màu oxit sắt, dầu dưỡng môi), da mặt 8 (gel rửa mặt, dầu tẩy trang, mặt nạ kaolin, serum hyaluronic, kem dưỡng da dầu, dầu dưỡng mặt, nước hoa hồng, serum caffeine vùng mắt), da 4 (gel rau má, kem tay, sáp cúc vạn thọ, xịt dưỡng ẩm), tóc 5 (dầu gội, dầu dưỡng tóc, xịt dưỡng không xả, kem ủ, dầu gội khô), cơ thể 5 (sáp dưỡng dạng thỏi, dầu massage, scrub cà phê, kem bơ ca cao, nước rửa tay) và khác 3 (muối ngâm chân, sáp khử mùi, viên sủi bồn tắm).
- Chỉ dùng nguyên liệu đã có trong thư viện. Mọi công thức đạt kiểm tra tổng 100%, bảo quản, pH, giới hạn EU/ASEAN và `validate_recipe`. Công thức có nước dùng phenoxyethanol + ethylhexylglycerin (pH 4,5–6,5) hoặc natri benzoat + kali sorbat (pH ≤ 5,5).
- Thêm 45 cảnh báo mức công thức (13 cảnh báo bảo quản mức nguy hiểm cho công thức có nước), tất cả ở trạng thái `pending_review`. Migration `20261227300000_open_recipes_v2.sql`.
