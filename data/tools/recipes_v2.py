"""29 công thức mở bổ sung (v2.75.0): nâng thư viện lên 37 công thức, đủ nhóm môi, mặt, da, tóc, cơ thể và khác.

Khung phổ thông do nhóm biên tập soạn từ cấu trúc công thức phổ biến, chưa qua kiểm nghiệm vi sinh hay độ ổn định.
Dòng nước có phần trăm None là q.s.: tự tính phần còn lại cho đủ 100%.
"""

BASE_EQ = ["eq_scale", "eq_beaker", "eq_spatula", "eq_gloves", "eq_ethanol70", "eq_jars"]
HOT = ["eq_water_bath", "eq_thermometer"]
EMUL = HOT + ["eq_stick_blender", "eq_ph_meter", "eq_pipette"]
COLD_WATER = ["eq_ph_meter", "eq_pipette"]

WATER_PRES = "Có nước: bắt buộc giữ đúng hệ bảo quản và đo pH sau khi pha. Hủy nếu đổi màu, đổi mùi, tách lớp hoặc có đốm mốc."
ACID_PRES = "Có nước: hệ bảo quản benzoat/sorbat chỉ có tác dụng khi pH ≤ 5,5, bắt buộc đo pH. Không pha thêm nước sau khi đóng chai."


def build(recipe, item):
    """Trả về (recipes, meta, warnings_spec). recipe và item là hàm dựng của build_seed.py."""
    out, meta, warns = [], {}, []

    def R(id, slug, vi, en, cat, pt, water, diff, batch, ph, shelf, desc, phases, steps, equip, tags, m, ws):
        # Điền q.s. nước (percentage None) để tổng đúng 100%
        rest = round(100 - sum(it["percentage"] or 0 for p in phases for it in p["items"] if it["percentage"] is not None), 3)
        for p in phases:
            for it in p["items"]:
                if it["percentage"] is None:
                    it["percentage"] = rest
        out.append(recipe(id, slug, vi, en, cat, pt, water, diff, batch, ph, shelf, desc, phases, steps, equip, tags))
        meta[id] = m
        for n, (sev, wcat, text) in enumerate(ws, 1):
            warns.append((f"wrn_r2_{id[4:]}_{n}", id, sev, wcat, text))

    def P(code, name, items, tmin=None, tmax=None):
        t = None if tmin is None and tmax is None else {k: v for k, v in (("min", tmin), ("max", tmax)) if v is not None}
        return {"code": code, "name_vi": name, "temperature_c": t, "items": items}

    qs_water = lambda: item("ing_aqua", None, qs=True)
    citric = lambda lo, hi: item("ing_citric_acid", 0, qs=True, note=f"q.s. đến pH {lo}–{hi}")
    phenoxy = lambda: [item("ing_phenoxyethanol", 0.9), item("ing_ehg", 0.1)]
    acid_pres = lambda: [item("ing_sodium_benzoate", 0.5), item("ing_potassium_sorbate", 0.3)]

    # ------------------------------------------------------------------ chăm sóc môi
    R("rcp_lip_scrub", "tay-te-bao-chet-moi-duong", "Tẩy tế bào chết môi bằng đường", "Sugar lip scrub", "lip_care", "rinse_off", False, "beginner", 30,
      None, 6, "Scrub môi khan: đường mịn trong bơ hạt mỡ và dầu jojoba, làm mềm môi khô bong tróc.",
      [P("A", "Pha dầu (làm mềm)", [item("ing_shea", 15), item("ing_coconut", 10), item("ing_jojoba", 14.5), item("ing_tocopherol", 0.5)], 40, 50),
       P("B", "Hạt tẩy (trộn khi đã nguội)", [item("ing_sucrose", 60)])],
      ["Sát khuẩn dụng cụ, để khô tự nhiên.", "Làm mềm bơ hạt mỡ và dầu dừa cách thủy ở 40–50 °C, thêm dầu jojoba và vitamin E.",
       "Để nguội đến khi hơi sệt rồi trộn đều với đường mịn.", "Cho vào hũ nhỏ khô, đậy kín.",
       "Dùng: chà nhẹ lên môi ẩm 30 giây, lau sạch rồi thoa son dưỡng."],
      BASE_EQ + HOT, ["anhydrous", "beginner", "no_preservative_needed"],
      (["all"], 15, "low", "Giữ khô, đậy kín"),
      [("info", "usage", "Không chà khi môi nứt chảy máu hoặc đang bị nhiệt miệng; chỉ dùng 1–2 lần mỗi tuần."),
       ("info", "storage", "Sản phẩm khan: dùng tay khô hoặc thìa khô để lấy, không để nước lọt vào hũ.")])

    R("rcp_vegan_lip_balm", "son-duong-moi-thuan-chay", "Son dưỡng môi thuần chay sáp candelilla", "Vegan candelilla lip balm", "lip_care", "leave_on", False, "beginner", 50,
      None, 12, "Son dưỡng không sáp ong: sáp candelilla cứng hơn nên chỉ cần khoảng một nửa lượng sáp so với công thức sáp ong.",
      [P("A", "Pha dầu (đun chảy)", [item("ing_candelilla_wax", 15), item("ing_cocoa_butter", 20), item("ing_ricinus_communis_seed_oil", 25),
                                    item("ing_sunflower", 39.5)], 75, 85),
       P("B", "Pha nguội", [item("ing_tocopherol", 0.5)], None, 65)],
      ["Sát khuẩn dụng cụ.", "Đun chảy pha A cách thủy đến khi sáp candelilla tan hết (khoảng 80 °C).",
       "Nhấc khỏi bếp, để hạ còn khoảng 65 °C rồi thêm vitamin E, khuấy đều.",
       "Rót nhanh vào tuýp son, để đông ở nhiệt độ phòng rồi mới đậy nắp."],
      BASE_EQ + HOT, ["anhydrous", "beginner", "no_preservative_needed"],
      (["all"], 20, "low", "Nơi khô mát, tránh nắng"),
      [("warning", "handling", "Sáp nóng chảy ở khoảng 80 °C có thể gây bỏng: không để trẻ em thao tác, không đun trực tiếp trên lửa.")])

    R("rcp_tinted_lip_balm", "son-duong-co-mau", "Son dưỡng có màu oxit sắt", "Tinted lip balm", "lip_care", "leave_on", False, "intermediate", 50,
      None, 12, "Son dưỡng có màu đỏ nhẹ từ oxit sắt đạt chuẩn mỹ phẩm, nền sáp ong, bơ hạt mỡ và dầu thầu dầu cho độ bóng.",
      [P("A", "Nghiền màu", [item("ing_ricinus_communis_seed_oil", 30), item("ing_ci_77491", 2)]),
       P("B", "Pha dầu (đun chảy)", [item("ing_beeswax", 22), item("ing_shea", 20), item("ing_jojoba", 25.5)], 65, 75),
       P("C", "Pha nguội", [item("ing_tocopherol", 0.5)], None, 60)],
      ["Sát khuẩn dụng cụ.", "Nghiền bột oxit sắt với dầu thầu dầu (pha A) bằng thìa trên mặt kính đến khi mịn, không còn hạt.",
       "Đun chảy pha B cách thủy ở khoảng 70 °C, thêm pha A, khuấy đều.",
       "Để hạ còn khoảng 60 °C, thêm vitamin E, khuấy kỹ để màu không lắng.",
       "Rót vào tuýp son, để đông rồi đậy nắp. Thử màu trên mu bàn tay trước khi rót hết mẻ."],
      BASE_EQ + HOT, ["anhydrous", "no_preservative_needed"],
      (["all"], 30, "medium", "Nơi khô mát, tránh nắng"),
      [("warning", "legal", "Chỉ dùng oxit sắt đạt chuẩn mỹ phẩm (cosmetic grade), không dùng bột màu thủ công hay màu thực phẩm chưa được phép dùng cho môi."),
       ("warning", "handling", "Sáp nóng chảy có thể gây bỏng; đeo khẩu trang khi cân bột màu mịn.")])

    R("rcp_lip_oil", "dau-duong-moi", "Dầu dưỡng môi bóng", "Glossy lip oil", "lip_care", "leave_on", False, "beginner", 30,
      None, 12, "Dầu dưỡng môi không cần đun: dầu thầu dầu cho độ bóng, squalane và jojoba cho cảm giác nhẹ.",
      [P("A", "Trộn dầu", [item("ing_ricinus_communis_seed_oil", 40), item("ing_squalane", 20), item("ing_jojoba", 34.5),
                          item("ing_rosehip", 5), item("ing_tocopherol", 0.5)])],
      ["Sát khuẩn dụng cụ, chai có đầu cọ; để khô tự nhiên.", "Cân lần lượt các loại dầu vào cốc, khuấy đều.",
       "Rót vào chai có đầu cọ, đậy kín."],
      BASE_EQ, ["anhydrous", "beginner", "no_preservative_needed", "cold_process"],
      (["all"], 10, "low", "Nơi mát, tránh nắng"),
      [("info", "storage", "Dầu tầm xuân dễ ôi: giữ chai kín, tránh nắng và dùng trong 12 tháng.")])

    # ------------------------------------------------------------------ chăm sóc da mặt
    R("rcp_gel_cleanser", "sua-rua-mat-dang-gel", "Sữa rửa mặt dạng gel dịu nhẹ", "Gentle gel face cleanser", "face_care", "rinse_off", True, "intermediate", 150,
      {"min": 5.0, "max": 5.5}, 6, "Gel rửa mặt ít bọt, dùng chất làm sạch gốc đường và axit amin, thêm nha đam.",
      [P("A", "Pha nước", [qs_water(), item("ing_aloe", 10)] + acid_pres()),
       P("B", "Chất làm sạch", [item("ing_coco_glucoside", 12), item("ing_sodium_cocoyl_glutamate", 8), item("ing_capb", 6)]),
       P("C", "Làm đặc", [item("ing_glycerin", 3), item("ing_xanthan", 0.8)]),
       P("D", "Chỉnh pH", [citric(5.0, 5.5)])],
      ["Sát khuẩn dụng cụ.", "Hòa tan natri benzoat và kali sorbat trong nước, thêm nước nha đam (pha A).",
       "Thêm lần lượt các chất làm sạch (pha B), khuấy chậm để tránh tạo bọt.",
       "Phân tán xanthan trong glycerin (pha C) rồi đổ vào, khuấy đến khi gel đều.",
       "Đo pH, nhỏ dung dịch axit citric từng giọt đến pH 5,0–5,5.", "Để yên cho tan bọt rồi đóng chai bơm."],
      BASE_EQ + COLD_WATER + ["eq_goggles"], ["surfactant", "contains_water", "preserved", "cold_process"],
      (["all", "sensitive", "combination"], 25, "medium", "Nhiệt độ phòng, chai bơm kín"),
      [("danger", "preservation", ACID_PRES),
       ("warning", "usage", "Tránh vùng mắt; nếu dính mắt, rửa ngay bằng nhiều nước. Coco-glucoside nguyên chất có tính kiềm: đeo kính và găng khi pha.")])

    R("rcp_cleansing_oil", "dau-tay-trang", "Dầu tẩy trang nhũ hóa", "Emulsifying cleansing oil", "face_care", "rinse_off", False, "beginner", 100,
      None, 12, "Dầu tẩy trang khan, có chất nhũ hóa nên gặp nước thì chuyển thành sữa và rửa sạch không để lại váng dầu.",
      [P("A", "Trộn dầu", [item("ing_olea_europaea_fruit_oil", 30), item("ing_sunflower", 29.5), item("ing_cct", 20), item("ing_jojoba", 10),
                          item("ing_polysorbate80", 10), item("ing_tocopherol", 0.5)])],
      ["Sát khuẩn dụng cụ, chai bơm; để khô tự nhiên hoàn toàn.", "Cân các loại dầu vào cốc, thêm polysorbate 80 và vitamin E, khuấy đều.",
       "Thử: nhỏ vài giọt vào nước, hỗn hợp phải chuyển màu sữa.", "Rót vào chai bơm khô, đậy kín.",
       "Dùng: massage lên mặt khô, thêm chút nước cho nhũ hóa rồi rửa sạch."],
      BASE_EQ, ["anhydrous", "beginner", "no_preservative_needed", "cold_process"],
      (["all", "dry", "normal"], 10, "low", "Nơi mát, tránh nắng, giữ chai khô"),
      [("info", "storage", "Sản phẩm khan: không để nước lọt vào chai; nếu bị lẫn nước thì phải dùng hết trong vài ngày."),
       ("warning", "usage", "Tránh để dầu vào mắt; nếu cay mắt, rửa bằng nhiều nước sạch.")])

    R("rcp_clay_mask", "mat-na-dat-set-kaolin", "Mặt nạ bột đất sét kaolin", "Kaolin clay powder mask", "face_care", "rinse_off", False, "beginner", 50,
      None, 12, "Bột mặt nạ khô, chỉ trộn với nước khi dùng nên không cần chất bảo quản. Hút dầu nhẹ, hợp da dầu và hỗn hợp.",
      [P("A", "Trộn bột", [item("ing_kaolin", 60), item("ing_bentonite", 10), item("ing_rice_powder", 20), item("ing_tapioca_starch", 10)])],
      ["Sát khuẩn dụng cụ, để khô tự nhiên.", "Đeo khẩu trang, cân các loại bột vào hũ khô, đậy nắp lắc đều.",
       "Dùng: trộn khoảng 1 thìa bột với nước sạch hoặc nước hoa hồng thành hỗn hợp sệt, đắp 10 phút rồi rửa sạch trước khi khô hẳn.",
       "Bỏ phần đã trộn nước còn thừa, không cất lại."],
      BASE_EQ + ["eq_mask"], ["anhydrous", "beginner", "no_preservative_needed", "cold_process"],
      (["oily", "combination", "normal"], 10, "low", "Giữ khô, đậy kín"),
      [("warning", "handling", "Đeo khẩu trang khi cân và trộn bột mịn để tránh hít bụi."),
       ("info", "usage", "Chỉ trộn với nước ngay trước khi dùng và bỏ phần thừa: bột đã ướt không có chất bảo quản.")])

    R("rcp_ha_serum", "serum-cap-am-hyaluronic", "Serum cấp ẩm natri hyaluronat", "Hydrating hyaluronic serum", "face_care", "leave_on", True, "beginner", 50,
      {"min": 5.0, "max": 6.0}, 6, "Serum nước cấp ẩm nhiều lớp: natri hyaluronat, glycerin, betaine, natri PCA và panthenol.",
      [P("A", "Pha nước", [qs_water(), item("ing_glycerin", 3), item("ing_sodium_hyaluronate", 0.8), item("ing_panthenol", 2),
                          item("ing_betaine", 2), item("ing_sodium_pca", 1), item("ing_allantoin", 0.2)]),
       P("B", "Bảo quản và chỉnh pH", phenoxy() + [citric(5.0, 6.0)])],
      ["Sát khuẩn dụng cụ.", "Rắc từ từ natri hyaluronat vào glycerin, khuấy cho thấm đều.",
       "Thêm nước, panthenol, betaine, natri PCA, allantoin; khuấy rồi để yên 1–2 giờ cho natri hyaluronat nở hết.",
       "Thêm phenoxyethanol và ethylhexylglycerin, khuấy kỹ.", "Đo pH, chỉnh về 5,0–6,0.", "Đóng chai nhỏ giọt đã sát khuẩn."],
      BASE_EQ + COLD_WATER, ["gel", "contains_water", "preserved", "beginner", "cold_process"],
      (["all", "dry", "sensitive"], 20, "medium", "Nơi mát, tránh nắng"),
      [("danger", "preservation", WATER_PRES)])

    R("rcp_gel_cream", "kem-duong-am-da-dau", "Kem dưỡng ẩm mỏng nhẹ cho da dầu", "Light gel-cream for oily skin", "face_care", "leave_on", True, "intermediate", 100,
      {"min": 5.0, "max": 6.0}, 6, "Kem nhũ tương ít dầu với niacinamide 4% và chiết xuất trà xanh, thấm nhanh, không bóng nhờn.",
      [P("A", "Pha nước", [qs_water(), item("ing_glycerin", 3), item("ing_xanthan", 0.3)], 70, 75),
       P("B", "Pha dầu", [item("ing_squalane", 5), item("ing_cct", 3), item("ing_montanov68_blend", 3), item("ing_cetyl_alcohol", 1)], 70, 75),
       P("C", "Pha nguội", [item("ing_niacinamide", 4), item("ing_panthenol", 1), item("ing_green_tea", 1)] + phenoxy() + [citric(5.0, 6.0)], None, 40)],
      ["Sát khuẩn dụng cụ.", "Phân tán xanthan trong glycerin rồi cho vào nước (pha A).",
       "Đun riêng pha A và pha B cách thủy đến 70–75 °C, giữ 20 phút.", "Đổ pha B vào pha A, xay bằng máy xay cầm tay 1–2 phút.",
       "Khuấy nhẹ trong lúc nguội; dưới 40 °C thêm pha C (trừ axit citric).",
       "Đo pH, chỉnh về 5,0–6,0; cân lại và bù nước bay hơi, đóng chai bơm."],
      BASE_EQ + EMUL, ["emulsion", "contains_water", "preserved"],
      (["oily", "combination"], 60, "medium", "Nơi mát, chai bơm kín"),
      [("danger", "preservation", WATER_PRES),
       ("info", "usage", "Niacinamide có thể gây ửng đỏ tạm thời ở da nhạy cảm; thử trên vùng nhỏ trước.")])

    R("rcp_face_oil", "dau-duong-da-mat", "Dầu dưỡng da mặt tầm xuân", "Rosehip face oil", "face_care", "leave_on", False, "beginner", 30,
      None, 9, "Dầu dưỡng ban đêm: dầu tầm xuân, dầu hoa trà, jojoba và squalane.",
      [P("A", "Trộn dầu", [item("ing_rosehip", 30), item("ing_jojoba", 29.5), item("ing_camellia_oil", 20), item("ing_squalane", 20),
                          item("ing_tocopherol", 0.5)])],
      ["Sát khuẩn dụng cụ, chai thủy tinh tối màu có ống nhỏ giọt; để khô tự nhiên.", "Cân lần lượt các loại dầu, thêm vitamin E, khuấy nhẹ.",
       "Rót vào chai tối màu, đậy kín.", "Dùng: 2–3 giọt sau bước dưỡng ẩm buổi tối."],
      BASE_EQ, ["anhydrous", "beginner", "no_preservative_needed", "cold_process"],
      (["dry", "normal", "combination"], 10, "medium", "Ngăn mát tủ lạnh hoặc nơi mát, chai tối màu"),
      [("info", "storage", "Dầu tầm xuân dễ ôi: dùng chai tối màu, để nơi mát và bỏ đi nếu có mùi dầu cũ.")])

    R("rcp_rose_toner", "nuoc-hoa-hong-can-bang", "Nước hoa hồng cân bằng dịu da", "Soothing rose toner", "face_care", "leave_on", True, "beginner", 100,
      {"min": 5.0, "max": 6.0}, 6, "Nước cân bằng từ nước cất hoa hồng, thêm glycerin, betaine, panthenol và allantoin làm dịu.",
      [P("A", "Pha nước", [item("ing_rose_water", 60), qs_water(), item("ing_glycerin", 3), item("ing_betaine", 2), item("ing_panthenol", 1),
                          item("ing_allantoin", 0.2)]),
       P("B", "Bảo quản và chỉnh pH", phenoxy() + [citric(5.0, 6.0)])],
      ["Sát khuẩn dụng cụ.", "Hòa tan glycerin, betaine, panthenol và allantoin vào nước, thêm nước cất hoa hồng.",
       "Thêm phenoxyethanol và ethylhexylglycerin, khuấy kỹ đến khi tan hết.", "Đo pH, chỉnh về 5,0–6,0.",
       "Đóng chai xịt hoặc chai nắp nhỏ đã sát khuẩn."],
      BASE_EQ + COLD_WATER, ["toner", "contains_water", "preserved", "beginner", "cold_process"],
      (["all", "sensitive"], 15, "low", "Nơi mát, tránh nắng"),
      [("danger", "preservation", WATER_PRES)])

    R("rcp_eye_serum", "serum-caffeine-vung-mat", "Serum caffeine cho vùng mắt", "Caffeine eye serum", "face_care", "leave_on", True, "intermediate", 30,
      {"min": 5.0, "max": 6.0}, 6, "Serum gel nhẹ cho vùng da quanh mắt với caffeine 1,5%, natri hyaluronat và panthenol.",
      [P("A", "Pha nước (làm ấm)", [qs_water(), item("ing_caffeine", 1.5)], 40, 50),
       P("B", "Pha gel", [item("ing_glycerin", 3), item("ing_xanthan", 0.3), item("ing_sodium_hyaluronate", 0.3), item("ing_panthenol", 1)]),
       P("C", "Pha nguội: bảo quản và chỉnh pH", phenoxy() + [citric(5.0, 6.0)], None, 35)],
      ["Sát khuẩn dụng cụ.", "Làm ấm nước đến 40–50 °C, hòa tan hết caffeine (pha A).",
       "Phân tán xanthan và natri hyaluronat trong glycerin, đổ vào pha A cùng panthenol, khuấy đến khi thành gel.",
       "Để nguội dưới 35 °C, thêm chất bảo quản.", "Đo pH, chỉnh về 5,0–6,0; đóng chai có đầu lăn hoặc ống nhỏ giọt."],
      BASE_EQ + HOT + COLD_WATER, ["gel", "contains_water", "preserved"],
      (["all"], 25, "medium", "Ngăn mát tủ lạnh"),
      [("danger", "preservation", WATER_PRES),
       ("warning", "usage", "Chỉ thoa dọc xương hốc mắt, không thoa sát mi hay vào mắt; ngưng dùng nếu cay hoặc đỏ.")])

    # ------------------------------------------------------------------ chăm sóc da
    R("rcp_centella_gel", "gel-rau-ma-lam-diu", "Gel rau má làm dịu da", "Soothing centella gel", "skin_care", "leave_on", True, "beginner", 100,
      {"min": 5.0, "max": 6.0}, 6, "Gel nước làm dịu với chiết xuất rau má, nha đam, panthenol và allantoin.",
      [P("A", "Pha gel", [qs_water(), item("ing_aloe", 20), item("ing_centella", 3), item("ing_glycerin", 3), item("ing_xanthan", 0.8),
                         item("ing_panthenol", 1), item("ing_allantoin", 0.2)]),
       P("B", "Bảo quản và chỉnh pH", phenoxy() + [citric(5.0, 6.0)])],
      ["Sát khuẩn dụng cụ.", "Hòa tan allantoin và panthenol trong nước, thêm nước nha đam và chiết xuất rau má.",
       "Phân tán xanthan trong glycerin, đổ vào, khuấy đến khi thành gel trong.", "Thêm chất bảo quản, khuấy kỹ.",
       "Đo pH, chỉnh về 5,0–6,0; đóng tuýp hoặc chai bơm."],
      BASE_EQ + COLD_WATER, ["gel", "contains_water", "preserved", "beginner", "cold_process"],
      (["all", "sensitive"], 20, "low", "Ngăn mát tủ lạnh"),
      [("danger", "preservation", WATER_PRES)])

    R("rcp_hand_cream", "kem-duong-tay", "Kem dưỡng tay bơ hạt mỡ", "Shea hand cream", "skin_care", "leave_on", True, "intermediate", 100,
      {"min": 5.0, "max": 6.0}, 6, "Kem tay đậm vừa: bơ hạt mỡ, dầu hướng dương, glycerin 5% và panthenol, thấm nhanh không nhờn.",
      [P("A", "Pha nước", [qs_water(), item("ing_glycerin", 5), item("ing_xanthan", 0.2), item("ing_allantoin", 0.2)], 70, 75),
       P("B", "Pha dầu", [item("ing_shea", 8), item("ing_sunflower", 7), item("ing_olivate_blend", 5), item("ing_cetyl_alcohol", 2)], 70, 75),
       P("C", "Pha nguội", [item("ing_panthenol", 1), item("ing_tocopherol", 0.5)] + phenoxy() + [citric(5.0, 6.0)], None, 40)],
      ["Sát khuẩn dụng cụ.", "Phân tán xanthan trong glycerin, cho vào nước cùng allantoin (pha A).",
       "Đun riêng pha A và pha B đến 70–75 °C, giữ 20 phút.", "Đổ pha B vào pha A, xay 1–2 phút.",
       "Khuấy trong lúc nguội; dưới 40 °C thêm pha C (trừ axit citric).", "Đo và chỉnh pH 5,0–6,0, bù nước bay hơi, đóng tuýp."],
      BASE_EQ + EMUL, ["emulsion", "contains_water", "preserved"],
      (["dry", "normal"], 60, "medium", "Nơi mát, tuýp kín"),
      [("danger", "preservation", WATER_PRES)])

    R("rcp_calendula_balm", "sap-duong-cuc-van-tho", "Sáp dưỡng đa năng cúc vạn thọ", "Calendula multi-purpose balm", "skin_care", "leave_on", False, "beginner", 50,
      None, 12, "Sáp khan cho vùng da khô ráp như khuỷu tay, gót chân, môi: dầu cúc vạn thọ, ô liu, bơ hạt mỡ và sáp ong.",
      [P("A", "Pha dầu (đun chảy)", [item("ing_beeswax", 20), item("ing_shea", 25), item("ing_olea_europaea_fruit_oil", 44.5),
                                    item("ing_calendula_oil", 10)], 65, 75),
       P("B", "Pha nguội", [item("ing_tocopherol", 0.5)], None, 60)],
      ["Sát khuẩn dụng cụ.", "Đun chảy pha A cách thủy ở khoảng 70 °C.", "Nhấc ra, để hạ còn khoảng 60 °C, thêm vitamin E.",
       "Rót vào hũ thiếc hoặc hũ thủy tinh, để đông rồi đậy nắp."],
      BASE_EQ + HOT, ["anhydrous", "beginner", "no_preservative_needed"],
      (["dry", "normal", "sensitive"], 20, "low", "Nơi khô mát, dưới 25 °C"),
      [("info", "usage", "Không bôi lên vết thương hở, vết bỏng hay da nhiễm trùng; người dị ứng họ cúc nên thử trước."),
       ("warning", "handling", "Sáp nóng chảy có thể gây bỏng: không đun trực tiếp trên lửa.")])

    R("rcp_hydrating_mist", "xit-khoang-duong-am", "Xịt dưỡng ẩm nha đam", "Aloe hydrating mist", "skin_care", "leave_on", True, "beginner", 100,
      {"min": 5.0, "max": 6.0}, 6, "Xịt dưỡng ẩm nhẹ dùng trong ngày hoặc trước khi trang điểm: nha đam, glycerin, natri PCA.",
      [P("A", "Pha nước", [qs_water(), item("ing_aloe", 10), item("ing_glycerin", 2), item("ing_sodium_pca", 1), item("ing_panthenol", 0.5)]),
       P("B", "Bảo quản và chỉnh pH", phenoxy() + [citric(5.0, 6.0)])],
      ["Sát khuẩn dụng cụ và chai xịt phun sương.", "Hòa tan glycerin, natri PCA, panthenol trong nước, thêm nước nha đam.",
       "Thêm chất bảo quản, khuấy kỹ.", "Đo pH, chỉnh về 5,0–6,0; đóng chai xịt."],
      BASE_EQ + COLD_WATER, ["toner", "contains_water", "preserved", "beginner", "cold_process"],
      (["all", "dry", "sensitive"], 15, "low", "Nơi mát, tránh nắng"),
      [("danger", "preservation", WATER_PRES),
       ("info", "usage", "Nhắm mắt khi xịt lên mặt; không xịt vào mắt hay mũi.")])

    # ------------------------------------------------------------------ chăm sóc tóc
    R("rcp_gentle_shampoo", "dau-goi-diu-nhe", "Dầu gội dịu nhẹ gốc glucoside", "Gentle glucoside shampoo", "hair_care", "rinse_off", True, "intermediate", 300,
      {"min": 5.0, "max": 5.5}, 6, "Dầu gội không sulfat: coco-glucoside, betaine và natri cocoyl glutamat, thêm guar cation giúp tóc dễ chải.",
      [P("A", "Pha nước", [qs_water()] + acid_pres()),
       P("B", "Chất làm sạch", [item("ing_coco_glucoside", 15), item("ing_capb", 10), item("ing_sodium_cocoyl_glutamate", 5)]),
       P("C", "Làm đặc và dưỡng", [item("ing_glycerin", 2), item("ing_guar_hpc", 0.3), item("ing_xanthan", 0.5), item("ing_panthenol", 1)]),
       P("D", "Chỉnh pH", [citric(5.0, 5.5)])],
      ["Sát khuẩn dụng cụ.", "Hòa tan chất bảo quản trong nước (pha A).", "Thêm chất làm sạch (pha B), khuấy chậm tránh tạo bọt.",
       "Phân tán guar và xanthan trong glycerin, đổ vào cùng panthenol, khuấy đến khi đặc đều.",
       "Đo pH, nhỏ axit citric đến 5,0–5,5.", "Để yên cho tan bọt rồi đóng chai."],
      BASE_EQ + COLD_WATER + ["eq_goggles"], ["hair", "surfactant", "contains_water", "preserved", "cold_process"],
      (["hair_all"], 25, "medium", "Nhiệt độ phòng, đậy kín"),
      [("danger", "preservation", ACID_PRES),
       ("warning", "usage", "Chất làm sạch gây cay mắt; nếu dính mắt, rửa ngay bằng nhiều nước.")])

    R("rcp_hair_oil", "dau-duong-toc", "Dầu dưỡng tóc argan và hoa trà", "Argan and camellia hair oil", "hair_care", "leave_on", False, "beginner", 50,
      None, 12, "Dầu dưỡng ngọn tóc khô xơ, dùng sau khi gội lúc tóc còn ẩm hoặc trên tóc khô.",
      [P("A", "Trộn dầu", [item("ing_argan", 30), item("ing_camellia_oil", 20), item("ing_jojoba", 20), item("ing_cct", 20),
                          item("ing_squalane", 9.5), item("ing_tocopherol", 0.5)])],
      ["Sát khuẩn dụng cụ, để khô tự nhiên.", "Cân lần lượt các loại dầu, thêm vitamin E, khuấy nhẹ.", "Rót vào chai có vòi nhỏ giọt hoặc vòi bơm.",
       "Dùng: 2–4 giọt xoa đều lòng bàn tay rồi vuốt lên ngọn tóc."],
      BASE_EQ, ["hair", "anhydrous", "beginner", "no_preservative_needed", "cold_process"],
      (["hair_all"], 10, "medium", "Nơi mát, tránh nắng"),
      [("info", "usage", "Dùng ít ở ngọn tóc; tránh chân tóc nếu da đầu dầu.")])

    R("rcp_leave_in_spray", "xit-duong-toc-khong-xa", "Xịt dưỡng tóc không xả", "Leave-in conditioning spray", "hair_care", "leave_on", True, "intermediate", 100,
      {"min": 4.5, "max": 5.5}, 6, "Nhũ tương loãng giúp gỡ rối và giảm xơ, xịt lên tóc ẩm sau khi gội.",
      [P("A", "Pha nước", [qs_water(), item("ing_glycerin", 2)], 70, 75),
       P("B", "Pha dầu", [item("ing_btms50_blend", 2), item("ing_argan", 1)], 70, 75),
       P("C", "Pha nguội", [item("ing_panthenol", 1)] + phenoxy() + [citric(4.5, 5.5)], None, 40)],
      ["Sát khuẩn dụng cụ.", "Đun riêng pha A và pha B đến 70–75 °C (đeo khẩu trang khi cân BTMS).", "Đổ pha B vào pha A, xay 1 phút.",
       "Khuấy trong lúc nguội; dưới 40 °C thêm pha C (trừ axit citric).", "Đo và chỉnh pH 4,5–5,5, bù nước bay hơi, đóng chai xịt."],
      BASE_EQ + EMUL + ["eq_mask", "eq_goggles"], ["hair", "emulsion", "contains_water", "preserved"],
      (["hair_all"], 45, "low", "Nhiệt độ phòng, đậy kín"),
      [("danger", "preservation", WATER_PRES),
       ("warning", "usage", "Tránh xịt vào mắt; nhắm mắt hoặc che mặt khi xịt.")])

    R("rcp_hair_mask", "kem-u-toc-bo-hat-mo", "Kem ủ tóc bơ hạt mỡ và bơ", "Shea and avocado hair mask", "hair_care", "rinse_off", True, "intermediate", 200,
      {"min": 4.0, "max": 5.0}, 6, "Kem ủ đặc cho tóc khô hư tổn: BTMS-50, bơ hạt mỡ, dầu bơ và panthenol.",
      [P("A", "Pha nước", [qs_water(), item("ing_glycerin", 3)], 70, 75),
       P("B", "Pha dầu", [item("ing_btms50_blend", 6), item("ing_cetearyl_alcohol", 4), item("ing_shea", 4), item("ing_avocado_oil", 3)], 70, 75),
       P("C", "Pha nguội", [item("ing_panthenol", 1)] + phenoxy() + [citric(4.0, 5.0)], None, 40)],
      ["Sát khuẩn dụng cụ.", "Đun riêng pha A và pha B đến 70–75 °C, giữ 20 phút.", "Đổ pha B vào pha A, xay 1–2 phút.",
       "Khuấy trong lúc nguội; dưới 40 °C thêm pha C (trừ axit citric).", "Đo và chỉnh pH 4,0–5,0, bù nước bay hơi, đóng hũ.",
       "Dùng: thoa lên tóc sau khi gội, ủ 5–10 phút rồi xả sạch."],
      BASE_EQ + EMUL + ["eq_mask", "eq_goggles"], ["hair", "emulsion", "contains_water", "preserved"],
      (["hair_all"], 50, "medium", "Nhiệt độ phòng, đậy kín"),
      [("danger", "preservation", WATER_PRES),
       ("warning", "usage", "Tránh dây vào mắt; xả sạch sau khi ủ.")])

    R("rcp_dry_shampoo", "dau-goi-kho-dang-bot", "Dầu gội khô dạng bột", "Powder dry shampoo", "hair_care", "leave_on", False, "beginner", 50,
      None, 12, "Bột hút dầu chân tóc giữa hai lần gội: kaolin, bột dong, bột gạo và tinh bột sắn.",
      [P("A", "Trộn bột", [item("ing_kaolin", 50), item("ing_arrowroot_powder", 20), item("ing_rice_powder", 20), item("ing_tapioca_starch", 10)])],
      ["Sát khuẩn dụng cụ, để khô tự nhiên.", "Đeo khẩu trang, cân các loại bột vào hũ khô, đậy nắp lắc đều.",
       "Cho vào lọ có nắp rắc hoặc dùng cọ phấn.", "Dùng: rắc ít bột lên chân tóc, để 2–3 phút rồi chải và vỗ bỏ phần thừa."],
      BASE_EQ + ["eq_mask"], ["hair", "anhydrous", "beginner", "no_preservative_needed", "cold_process"],
      (["hair_all"], 10, "low", "Giữ khô, đậy kín"),
      [("warning", "handling", "Đeo khẩu trang khi trộn; khi dùng, rắc gần chân tóc để tránh hít bụi bột.")])

    # ------------------------------------------------------------------ chăm sóc cơ thể
    R("rcp_lotion_bar", "sap-duong-the-dang-thoi", "Sáp dưỡng thể dạng thỏi", "Solid lotion bar", "body_care", "leave_on", False, "beginner", 150,
      None, 12, "Thỏi dưỡng khan tan khi chạm da ấm, không cần chai lọ: sáp ong, bơ ca cao, bơ hạt mỡ.",
      [P("A", "Pha dầu (đun chảy)", [item("ing_beeswax", 30), item("ing_cocoa_butter", 30), item("ing_shea", 25), item("ing_sunflower", 14.5)], 65, 75),
       P("B", "Pha nguội", [item("ing_tocopherol", 0.5)], None, 60)],
      ["Sát khuẩn dụng cụ và khuôn silicone.", "Đun chảy pha A cách thủy ở khoảng 70 °C.", "Để hạ còn khoảng 60 °C, thêm vitamin E.",
       "Rót vào khuôn, để đông vài giờ rồi lấy ra, bọc giấy sáp.", "Dùng: xoa thỏi lên da, hơi ấm cơ thể sẽ làm tan một lớp mỏng."],
      BASE_EQ + HOT, ["anhydrous", "beginner", "no_preservative_needed", "body_only"],
      (["dry", "normal"], 30, "medium", "Dưới 25 °C, tránh nắng"),
      [("warning", "handling", "Sáp nóng chảy có thể gây bỏng: không để trẻ em thao tác.")])

    R("rcp_massage_oil", "dau-massage-co-the", "Dầu massage cơ thể oải hương", "Lavender body massage oil", "body_care", "leave_on", False, "beginner", 100,
      None, 12, "Dầu massage trơn vừa phải, thấm dần: hướng dương, hạnh nhân mơ, CCT, jojoba và 0,5% tinh dầu oải hương.",
      [P("A", "Trộn dầu", [item("ing_sunflower", 49.5), item("ing_apricot_kernel_oil", 20), item("ing_cct", 20), item("ing_jojoba", 9.5),
                          item("ing_tocopherol", 0.5), item("ing_lavender_oil", 0.5)])],
      ["Sát khuẩn dụng cụ, để khô tự nhiên.", "Cân các loại dầu nền và vitamin E, khuấy đều.", "Thêm tinh dầu oải hương sau cùng, khuấy nhẹ.",
       "Rót vào chai tối màu có vòi bơm."],
      BASE_EQ, ["anhydrous", "beginner", "no_preservative_needed", "cold_process", "body_only"],
      (["all", "dry", "normal"], 10, "low", "Nơi mát, chai tối màu"),
      [("warning", "usage", "Không dùng cho mặt, cho trẻ dưới 3 tuổi hay phụ nữ mang thai khi chưa hỏi bác sĩ; dầu làm sàn trơn, cẩn thận khi đứng.")])

    R("rcp_coffee_scrub", "tay-te-bao-chet-ca-phe", "Tẩy tế bào chết toàn thân cà phê", "Coffee body scrub", "body_care", "rinse_off", False, "beginner", 200,
      None, 6, "Scrub khan từ bột cà phê xay mịn và đường, trong dầu dừa và hướng dương.",
      [P("A", "Pha dầu", [item("ing_coconut", 20), item("ing_sunflower", 19.5), item("ing_tocopherol", 0.5)], None, 30),
       P("B", "Hạt tẩy", [item("ing_coffee_powder", 30), item("ing_sucrose", 30)])],
      ["Sát khuẩn dụng cụ, để khô tự nhiên.", "Làm mềm dầu dừa (nếu đông) rồi trộn với dầu hướng dương và vitamin E.",
       "Trộn đều bột cà phê khô và đường, đổ dầu vào trộn đến khi ẩm đều.", "Cho vào hũ khô, đậy kín; lấy bằng thìa khô."],
      BASE_EQ, ["anhydrous", "beginner", "body_only"],
      (["normal", "dry"], 10, "low", "Giữ khô, đậy kín"),
      [("warning", "usage", "Không dùng cho mặt hoặc da trầy xước; dầu làm sàn nhà tắm trơn trượt. Bột cà phê có thể làm tắc cống: dùng lưới lọc."),
       ("info", "storage", "Chỉ dùng bột cà phê khô, chưa pha; bã cà phê ướt sẽ mốc.")])

    R("rcp_cocoa_body_cream", "kem-duong-the-bo-ca-cao", "Kem dưỡng thể bơ ca cao", "Cocoa butter body cream", "body_care", "leave_on", True, "intermediate", 200,
      {"min": 5.0, "max": 6.0}, 6, "Kem dưỡng thể đậm cho da khô: bơ ca cao, bơ xoài và dầu hướng dương.",
      [P("A", "Pha nước", [qs_water(), item("ing_glycerin", 4), item("ing_xanthan", 0.2)], 70, 75),
       P("B", "Pha dầu", [item("ing_cocoa_butter", 6), item("ing_mango_butter", 4), item("ing_sunflower", 6), item("ing_montanov68_blend", 4),
                         item("ing_cetyl_alcohol", 1.5)], 70, 75),
       P("C", "Pha nguội", [item("ing_panthenol", 1), item("ing_tocopherol", 0.5)] + phenoxy() + [citric(5.0, 6.0)], None, 40)],
      ["Sát khuẩn dụng cụ.", "Phân tán xanthan trong glycerin, cho vào nước (pha A).", "Đun riêng pha A và pha B đến 70–75 °C, giữ 20 phút.",
       "Đổ pha B vào pha A, xay 1–2 phút.", "Khuấy trong lúc nguội; dưới 40 °C thêm pha C (trừ axit citric).",
       "Đo và chỉnh pH 5,0–6,0, bù nước bay hơi, đóng hũ hoặc chai bơm."],
      BASE_EQ + EMUL, ["emulsion", "contains_water", "preserved", "body_only"],
      (["dry", "normal"], 60, "medium", "Nơi mát, đậy kín"),
      [("danger", "preservation", WATER_PRES)])

    R("rcp_hand_wash", "nuoc-rua-tay-sa-chanh", "Nước rửa tay hương sả chanh", "Lemongrass liquid hand wash", "body_care", "rinse_off", True, "beginner", 300,
      {"min": 5.0, "max": 5.5}, 6, "Nước rửa tay dịu nhẹ gốc decyl glucoside và betaine, hương tinh dầu sả chanh.",
      [P("A", "Pha nước", [qs_water()] + acid_pres()),
       P("B", "Chất làm sạch", [item("ing_decyl_glucoside", 12), item("ing_capb", 8)]),
       P("C", "Làm đặc", [item("ing_glycerin", 3), item("ing_xanthan", 0.6)]),
       P("D", "Hương và chỉnh pH", [item("ing_cymbopogon_citratus_leaf_oil", 0.3, optional=True, note="Tùy chọn; bỏ đi thì bù bằng nước."),
                                   citric(5.0, 5.5)])],
      ["Sát khuẩn dụng cụ.", "Hòa tan chất bảo quản trong nước (pha A).", "Thêm chất làm sạch, khuấy chậm.",
       "Phân tán xanthan trong glycerin, đổ vào, khuấy đến khi đặc đều.", "Đo pH, nhỏ axit citric đến 5,0–5,5.",
       "Thêm tinh dầu sả chanh nếu dùng, khuấy nhẹ, để tan bọt rồi đóng chai bơm."],
      BASE_EQ + COLD_WATER + ["eq_goggles"], ["surfactant", "contains_water", "preserved", "beginner", "cold_process"],
      (["all"], 20, "low", "Nhiệt độ phòng, chai bơm kín"),
      [("danger", "preservation", ACID_PRES),
       ("warning", "usage", "Tránh dây vào mắt. Tinh dầu sả chanh chứa citral, có thể gây kích ứng da nhạy cảm.")])

    # ------------------------------------------------------------------ khác
    R("rcp_bath_salt", "muoi-ngam-chan-oai-huong", "Muối ngâm chân oải hương", "Lavender foot soak salts", "other", "rinse_off", False, "beginner", 300,
      None, 12, "Muối ngâm chân thư giãn: muối Epsom, muối ăn và baking soda, thơm tinh dầu oải hương.",
      [P("A", "Muối", [item("ing_magnesium_sulfate", 60), item("ing_sodium_chloride", 29), item("ing_sodium_bicarbonate", 10)]),
       P("B", "Hương", [item("ing_sunflower", 0.5), item("ing_lavender_oil", 0.5)])],
      ["Sát khuẩn dụng cụ, để khô tự nhiên.", "Trộn tinh dầu oải hương với dầu hướng dương (pha B).",
       "Trộn đều các loại muối, rưới pha B lên và đảo kỹ.", "Cho vào hũ thủy tinh khô, đậy kín.",
       "Dùng: hòa 2–3 thìa vào chậu nước ấm, ngâm chân 15 phút."],
      BASE_EQ, ["anhydrous", "beginner", "no_preservative_needed", "cold_process", "body_only"],
      (["all"], 10, "low", "Giữ khô, đậy kín"),
      [("info", "usage", "Không ngâm khi bàn chân có vết thương hở; người tiểu đường hoặc rối loạn tuần hoàn nên hỏi bác sĩ trước.")])

    R("rcp_deodorant_balm", "sap-khu-mui-khong-baking-soda", "Sáp khử mùi không baking soda", "Baking-soda-free deodorant balm", "other", "leave_on", False, "intermediate", 50,
      None, 12, "Sáp khử mùi khan dịu cho da nhạy cảm: kẽm ricinoleat và magie hydroxit thay cho baking soda, bột dong hút ẩm.",
      [P("A", "Pha dầu (đun chảy)", [item("ing_candelilla_wax", 10), item("ing_shea", 20), item("ing_coconut", 20), item("ing_cct", 13.5),
                                    item("ing_zinc_ricinoleate", 3)], 75, 85),
       P("B", "Pha bột (khi nguội)", [item("ing_arrowroot_powder", 20), item("ing_tapioca_starch", 10), item("ing_magnesium_hydroxide", 3),
                                     item("ing_tocopherol", 0.5)], None, 50)],
      ["Sát khuẩn dụng cụ.", "Đun chảy pha A cách thủy ở khoảng 80 °C đến khi sáp và kẽm ricinoleat tan hết.",
       "Để hạ còn khoảng 50 °C, rây pha B vào, khuấy đều đến khi không còn vón.",
       "Rót vào hũ hoặc ống lăn dạng thỏi, khuấy nhẹ trong lúc đông để bột không lắng.", "Dùng: lấy một lượng bằng hạt đậu, xoa đều lên vùng da khô."],
      BASE_EQ + HOT + ["eq_mask"], ["anhydrous", "no_preservative_needed"],
      (["all", "sensitive"], 30, "medium", "Dưới 25 °C, đậy kín"),
      [("warning", "usage", "Không dùng ngay sau khi cạo hoặc trên da trầy xước; ngưng dùng nếu ngứa đỏ. Đây là sản phẩm khử mùi, không phải chống mồ hôi."),
       ("warning", "handling", "Đeo khẩu trang khi rây bột mịn; sáp nóng chảy có thể gây bỏng.")])

    R("rcp_bath_bomb", "vien-sui-bon-tam", "Viên sủi bồn tắm cam ngọt", "Sweet orange bath bomb", "other", "rinse_off", False, "intermediate", 200,
      None, 6, "Viên sủi tan trong bồn tắm: baking soda phản ứng với axit citric tạo bọt khí, thêm muối Epsom và dầu dừa dưỡng da.",
      [P("A", "Bột khô", [item("ing_sodium_bicarbonate", 50), item("ing_citric_acid", 25), item("ing_tapioca_starch", 10),
                         item("ing_magnesium_sulfate", 9)]),
       P("B", "Pha dầu", [item("ing_coconut", 5.5), item("ing_sweet_orange_oil", 0.5)], None, 35)],
      ["Sát khuẩn dụng cụ, để khô tự nhiên hoàn toàn; làm ở nơi khô ráo.", "Đeo găng, kính và khẩu trang; rây và trộn đều pha A.",
       "Làm chảy dầu dừa (dưới 35 °C), thêm tinh dầu cam rồi rưới từ từ vào pha A, bóp đều đến khi nắm lại được như cát ẩm.",
       "Nếu quá khô, xịt rất ít cồn 70% (không dùng nước) rồi trộn tiếp.", "Nén chặt vào khuôn, để khô 24 giờ rồi lấy ra, bọc kín."],
      BASE_EQ + ["eq_mask", "eq_goggles"], ["anhydrous", "no_preservative_needed", "cold_process", "body_only"],
      (["normal", "dry"], 40, "low", "Bọc kín, nơi khô ráo"),
      [("warning", "handling", "Axit citric và baking soda dạng bột gây kích ứng mắt và đường thở: đeo kính và khẩu trang khi rây."),
       ("warning", "usage", "Dầu làm bồn tắm trơn: cẩn thận khi đứng dậy; rửa sạch bồn sau khi dùng. Không dùng cho trẻ nhỏ khi không có người lớn.")])

    return out, meta, warns
