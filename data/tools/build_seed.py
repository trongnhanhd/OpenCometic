#!/usr/bin/env python3
"""Generate OpenCosmetic v1 seed data (JSON + CSV) and validate it."""
import csv, json, os, sys

OUT = sys.argv[1]
NOW = "2026-12-11T00:00:00Z"

# ---------------------------------------------------------------- sources
sources = [
    {"id": "src_eu_annex_v", "title": "Regulation (EC) No 1223/2009, Annex V – List of preservatives allowed in cosmetic products",
     "publisher": "EU (bản lưu trên legislation.gov.uk)", "url": "https://www.legislation.gov.uk/eur/2009/1223/annex/V/data.pdf",
     "type": "regulation", "accessed": "2026-12-11",
     "note": "Bản UK lưu giữ; đối chiếu bản hợp nhất mới nhất trên EUR-Lex trước khi duyệt."},
    {"id": "src_asean_annex_vi", "title": "ASEAN Cosmetic Directive – Annex VI (Preservatives), rev. 12",
     "publisher": "ASEAN / NPRA Malaysia", "url": "https://www.npra.gov.my/images/Guidelines_Central/Guidelines_on_Cosmetic/ACD%20ANNEX%20VI%20rev12.pdf",
     "type": "regulation", "accessed": "2026-12-11", "note": "Việt Nam áp dụng các Phụ lục ACD qua Thông tư 06/2011/TT-BYT."},
    {"id": "src_vn_tt06", "title": "Thông tư 06/2011/TT-BYT quy định về quản lý mỹ phẩm",
     "publisher": "Bộ Y tế Việt Nam", "url": "https://thuvienphapluat.vn/van-ban/Thuong-mai/Thong-tu-06-2011-TT-BYT-quan-ly-my-pham-118432.aspx",
     "type": "regulation", "accessed": "2026-12-11"},
    {"id": "src_eu_allergens", "title": "Commission Regulation (EU) 2023/1545 – labelling of fragrance allergens",
     "publisher": "EUR-Lex", "url": "https://eur-lex.europa.eu/eli/reg/2023/1545/oj", "type": "regulation", "accessed": "2026-12-11",
     "note": "Ghi nhãn chất gây dị ứng hương liệu khi >0,001% (lưu trên da) hoặc >0,01% (rửa trôi)."},
    {"id": "src_cosing", "title": "CosIng – Cosmetic ingredient database (glossary of INCI names)",
     "publisher": "European Commission", "url": "https://single-market-economy.ec.europa.eu/sectors/cosmetics/cosmetic-ingredient-database/cosing-glossary-ingredients_en",
     "type": "database", "accessed": "2026-12-11", "note": "Nguồn chuẩn để đối chiếu tên INCI."},
    {"id": "src_cir_glycerin", "title": "Safety Assessment of Glycerin as Used in Cosmetics (CIR)",
     "publisher": "Cosmetic Ingredient Review / Int J Toxicol", "url": "https://pubmed.ncbi.nlm.nih.gov/31840548/",
     "type": "safety_assessment", "accessed": "2026-12-11"},
    {"id": "src_opencosmetic_editorial", "title": "Công thức khung do nhóm biên tập OpenCosmetic soạn từ cấu trúc công thức phổ biến",
     "publisher": "OpenCosmetic", "url": None, "type": "editorial", "accessed": "2026-12-11",
     "note": "Không sao chép công thức của tác giả nào; tỷ lệ là khung phổ thông, cần quản trị viên/chuyên gia rà soát."},
]

# ---------------------------------------------------------------- ingredients
# function codes: solvent, humectant, thickener, emollient, butter, wax, antioxidant,
# emulsifier, co_emulsifier, conditioning, preservative, preservative_booster, ph_adjuster,
# active, surfactant, exfoliant, fragrance, botanical_extract
def ing(id, name_vi, name_en, inci, functions, phase_hint, typical=None, components=None, notes=None, src=None, allergens=None):
    return {"id": id, "name_vi": name_vi, "name_en": name_en, "inci_name": inci,
            "is_blend": components is not None, "inci_components": components or [inci],
            "functions": functions, "phase_hint": phase_hint,
            "typical_use_pct": typical, "allergens": allergens or [], "notes": notes,
            "source_ids": src or ["src_cosing"], "status": "approved"}

ingredients = [
    ing("ing_aqua", "Nước cất / nước khử ion", "Distilled water", "Aqua", ["solvent"], "water"),
    ing("ing_glycerin", "Glycerin", "Glycerin", "Glycerin", ["humectant"], "water", {"min": 1, "max": 5},
        src=["src_cosing", "src_cir_glycerin"]),
    ing("ing_xanthan", "Gôm xanthan", "Xanthan gum", "Xanthan Gum", ["thickener"], "water", {"min": 0.1, "max": 1.5},
        notes="Phân tán trong glycerin trước khi cho vào nước để tránh vón cục."),
    ing("ing_shea", "Bơ hạt mỡ (shea)", "Shea butter", "Butyrospermum Parkii Butter", ["butter", "emollient"], "oil", {"min": 2, "max": 100}),
    ing("ing_beeswax", "Sáp ong", "Beeswax", "Cera Alba", ["wax", "thickener"], "oil", {"min": 2, "max": 30},
        notes="Không phù hợp công thức thuần chay."),
    ing("ing_coconut", "Dầu dừa", "Coconut oil", "Cocos Nucifera Oil", ["emollient"], "oil", {"min": 1, "max": 100}),
    ing("ing_jojoba", "Dầu jojoba", "Jojoba oil", "Simmondsia Chinensis Seed Oil", ["emollient"], "oil", {"min": 1, "max": 100}),
    ing("ing_almond", "Dầu hạnh nhân ngọt", "Sweet almond oil", "Prunus Amygdalus Dulcis Oil", ["emollient"], "oil", {"min": 1, "max": 100},
        allergens=["tree_nut"], notes="Nguồn gốc hạt cây: cảnh báo người dị ứng hạt."),
    ing("ing_sunflower", "Dầu hướng dương", "Sunflower seed oil", "Helianthus Annuus Seed Oil", ["emollient"], "oil", {"min": 1, "max": 100}),
    ing("ing_tocopherol", "Vitamin E (tocopherol)", "Tocopherol", "Tocopherol", ["antioxidant"], "oil", {"min": 0.1, "max": 1},
        notes="Chống ôi dầu; KHÔNG phải chất bảo quản chống vi sinh."),
    ing("ing_cetearyl_alcohol", "Cồn béo cetearyl", "Cetearyl alcohol", "Cetearyl Alcohol", ["co_emulsifier", "thickener"], "oil", {"min": 1, "max": 5},
        notes="Cồn béo dạng sáp, không gây khô da như cồn ethanol."),
    ing("ing_olivate_blend", "Chất nhũ hóa gốc ô liu", "Olive-derived emulsifier blend", "Cetearyl Olivate (and) Sorbitan Olivate",
        ["emulsifier"], "oil", {"min": 2, "max": 8}, components=["Cetearyl Olivate", "Sorbitan Olivate"]),
    ing("ing_btms50_blend", "Chất dưỡng tóc BTMS-50", "Conditioning emulsifier (BTMS-50 type)",
        "Behentrimonium Methosulfate (and) Cetyl Alcohol (and) Butylene Glycol", ["emulsifier", "conditioning"], "oil", {"min": 2, "max": 8},
        components=["Behentrimonium Methosulfate", "Cetyl Alcohol", "Butylene Glycol"],
        notes="Chất cation; tránh hít bụi hạt, tránh dây vào mắt."),
    ing("ing_phenoxyethanol", "Phenoxyethanol", "Phenoxyethanol", "Phenoxyethanol", ["preservative"], "cool_down", {"min": 0.5, "max": 1.0},
        src=["src_cosing", "src_eu_annex_v", "src_asean_annex_vi"]),
    ing("ing_ehg", "Ethylhexylglycerin", "Ethylhexylglycerin", "Ethylhexylglycerin", ["preservative_booster"], "cool_down", {"min": 0.05, "max": 0.5}),
    ing("ing_sodium_benzoate", "Natri benzoat", "Sodium benzoate", "Sodium Benzoate", ["preservative"], "water", {"min": 0.2, "max": 0.5},
        notes="Chỉ hiệu quả ở pH ≤ 5,5.", src=["src_cosing", "src_eu_annex_v", "src_asean_annex_vi"]),
    ing("ing_potassium_sorbate", "Kali sorbat", "Potassium sorbate", "Potassium Sorbate", ["preservative"], "water", {"min": 0.1, "max": 0.6},
        notes="Chỉ hiệu quả ở pH ≤ 5,5.", src=["src_cosing", "src_eu_annex_v", "src_asean_annex_vi"]),
    ing("ing_citric_acid", "Axit citric", "Citric acid", "Citric Acid", ["ph_adjuster"], "cool_down", None,
        notes="Pha dung dịch 10–20% để chỉnh pH từng giọt."),
    ing("ing_aloe", "Nước ép lá lô hội", "Aloe vera leaf juice", "Aloe Barbadensis Leaf Juice", ["botanical_extract", "humectant"], "water", {"min": 5, "max": 99},
        notes="Hàng thương mại thường đã có chất bảo quản; ghi rõ khi nhập."),
    ing("ing_panthenol", "Panthenol (pro-vitamin B5)", "Panthenol", "Panthenol", ["active", "humectant"], "water", {"min": 0.5, "max": 5}),
    ing("ing_niacinamide", "Niacinamide (vitamin B3)", "Niacinamide", "Niacinamide", ["active"], "water", {"min": 2, "max": 5}),
    ing("ing_decyl_glucoside", "Decyl glucoside", "Decyl glucoside", "Decyl Glucoside", ["surfactant"], "water", {"min": 5, "max": 30},
        notes="Dạng cung cấp ~50% hoạt chất, pH kiềm (~11–12); cần hạ pH."),
    ing("ing_capb", "Cocamidopropyl betaine", "Cocamidopropyl betaine", "Cocamidopropyl Betaine", ["surfactant"], "water", {"min": 3, "max": 20},
        notes="Dạng cung cấp ~30% hoạt chất."),
    ing("ing_sucrose", "Đường mía", "Sugar", "Sucrose", ["exfoliant"], "solid", {"min": 20, "max": 70}),
    ing("ing_witch_hazel", "Nước cây phỉ (witch hazel)", "Witch hazel water", "Hamamelis Virginiana Water", ["botanical_extract"], "water", {"min": 5, "max": 50},
        notes="Một số sản phẩm thương mại chứa cồn ethanol; kiểm tra nhãn."),
    ing("ing_lavender_oil", "Tinh dầu oải hương", "Lavender oil", "Lavandula Angustifolia Oil", ["fragrance"], "cool_down", {"min": 0.1, "max": 0.5},
        allergens=["linalool", "limonene", "fragrance"], src=["src_cosing", "src_eu_allergens"],
        notes="Chứa linalool/limonene: phải ghi nhãn chất gây dị ứng theo ngưỡng."),
]
ING = {i["id"]: i for i in ingredients}

# ---------------------------------------------------------------- regulatory limits
# max_pct is expressed on the 'basis' (acid form where noted). factor converts salt -> acid.
regulatory_limits = [
    {"id": "lim_phenoxyethanol", "ingredient_id": "ing_phenoxyethanol", "jurisdiction": "EU", "ref": "Annex V/29",
     "product_type": "all", "max_pct": 1.0, "basis": "as_is", "acid_factor": 1.0, "conditions": None, "source_id": "src_eu_annex_v"},
    {"id": "lim_benzoate_rinse", "ingredient_id": "ing_sodium_benzoate", "jurisdiction": "EU", "ref": "Annex V/1",
     "product_type": "rinse_off", "max_pct": 2.5, "basis": "as_acid", "acid_factor": round(122.12 / 144.10, 3),
     "conditions": "Trừ sản phẩm răng miệng (1,7%).", "source_id": "src_eu_annex_v"},
    {"id": "lim_benzoate_leave", "ingredient_id": "ing_sodium_benzoate", "jurisdiction": "EU", "ref": "Annex V/1",
     "product_type": "leave_on", "max_pct": 0.5, "basis": "as_acid", "acid_factor": round(122.12 / 144.10, 3),
     "conditions": None, "source_id": "src_eu_annex_v"},
    {"id": "lim_sorbate", "ingredient_id": "ing_potassium_sorbate", "jurisdiction": "EU", "ref": "Annex V/4",
     "product_type": "all", "max_pct": 0.6, "basis": "as_acid", "acid_factor": round(112.13 / 150.22, 3),
     "conditions": None, "source_id": "src_eu_annex_v"},
]
for l in regulatory_limits:
    l["note"] = "Việt Nam/ASEAN: đối chiếu ACD Annex VI (src_asean_annex_vi) trước khi duyệt."

# ---------------------------------------------------------------- equipment
def eq(id, vi, en, cat, req=True, note=None):
    return {"id": id, "name_vi": vi, "name_en": en, "category": cat, "note": note}
equipment = [
    eq("eq_scale", "Cân điện tử (độ chính xác 0,01 g)", "Digital scale 0.01 g", "measuring",
       note="Luôn cân theo khối lượng (g), không đong theo thể tích."),
    eq("eq_beaker", "Cốc thủy tinh chịu nhiệt", "Heat-resistant glass beaker", "container"),
    eq("eq_water_bath", "Nồi cách thủy", "Water bath / double boiler", "heating"),
    eq("eq_thermometer", "Nhiệt kế (0–100 °C)", "Thermometer", "measuring"),
    eq("eq_stick_blender", "Máy xay cầm tay", "Stick blender", "mixing"),
    eq("eq_hand_mixer", "Máy đánh trứng cầm tay", "Hand mixer", "mixing"),
    eq("eq_spatula", "Đũa khuấy / spatula silicone", "Spatula", "mixing"),
    eq("eq_ph_meter", "Bút đo pH (hoặc giấy pH dải hẹp)", "pH meter or narrow-range strips", "measuring",
       note="Bắt buộc với công thức có nước; đo trên mẫu pha loãng 10% nếu sản phẩm đặc."),
    eq("eq_pipette", "Pipet nhỏ giọt", "Dropper pipette", "measuring"),
    eq("eq_gloves", "Găng tay nitrile", "Nitrile gloves", "safety"),
    eq("eq_goggles", "Kính bảo hộ", "Safety goggles", "safety"),
    eq("eq_mask", "Khẩu trang", "Dust mask", "safety", note="Khi cân bột mịn (xanthan, BTMS)."),
    eq("eq_ethanol70", "Cồn 70% để sát khuẩn dụng cụ", "70% ethanol for sanitising", "hygiene"),
    eq("eq_jars", "Hũ/chai đựng đã sát khuẩn", "Sanitised jars/bottles", "packaging",
       note="Ưu tiên chai bơm/tuýp cho sản phẩm có nước để giảm nhiễm khuẩn."),
]

# ---------------------------------------------------------------- recipes
def item(ing_id, pct, qs=False, optional=False, note=None):
    return {"ingredient_id": ing_id, "percentage": pct, "is_qs": qs, "is_optional": optional, "note": note}

def recipe(id, slug, title_vi, title_en, category, product_type, contains_water, difficulty, batch_g, ph,
           shelf_life_months, desc, phases, steps, equip, tags):
    return {"id": id, "slug": slug, "title_vi": title_vi, "title_en": title_en, "category": category,
            "product_type": product_type, "contains_water": contains_water, "difficulty": difficulty,
            "default_batch_g": batch_g, "target_ph": ph, "estimated_shelf_life_months": shelf_life_months,
            "description_vi": desc, "phases": phases, "steps": steps, "equipment_ids": equip, "tags": tags,
            "license": "CC-BY-SA-4.0", "author_id": "usr_editorial", "version": 1,
            "status": "pending_review", "reviewed_by": None, "reviewed_at": None,
            "source_ids": ["src_opencosmetic_editorial"], "created_at": NOW, "updated_at": NOW}

BASE_EQ = ["eq_scale", "eq_beaker", "eq_spatula", "eq_gloves", "eq_ethanol70", "eq_jars"]

recipes = [
    recipe("rcp_lip_balm", "son-duong-moi-sap-ong", "Son dưỡng môi sáp ong", "Beeswax lip balm", "lip_care", "leave_on", False, "beginner", 50,
           None, 12, "Son dưỡng khan (không nước) theo tỷ lệ kinh điển sáp : bơ : dầu ≈ 1 : 1 : 1.",
           [{"code": "A", "name_vi": "Pha dầu (đun chảy)", "temperature_c": {"min": 65, "max": 75},
             "items": [item("ing_beeswax", 25), item("ing_shea", 25), item("ing_coconut", 20), item("ing_almond", 29.5)]},
            {"code": "B", "name_vi": "Pha nguội", "temperature_c": {"max": 60},
             "items": [item("ing_tocopherol", 0.5)]}],
           ["Sát khuẩn dụng cụ bằng cồn 70% và để khô hoàn toàn.",
            "Cân pha A vào cốc thủy tinh, đun cách thủy đến khi tan hết (~70 °C).",
            "Nhấc khỏi bếp, để hạ còn ~60 °C rồi thêm pha B, khuấy đều.",
            "Rót nhanh vào tuýp/hũ, để đông ở nhiệt độ phòng rồi mới đậy nắp."],
           BASE_EQ + ["eq_water_bath", "eq_thermometer"], ["anhydrous", "beginner", "no_preservative_needed"]),

    recipe("rcp_whipped_body_butter", "bo-duong-the-danh-bong", "Bơ dưỡng thể đánh bông", "Whipped body butter", "body_care", "leave_on", False, "beginner", 200,
           None, 12, "Bơ dưỡng khan, đánh bông cho kết cấu nhẹ.",
           [{"code": "A", "name_vi": "Pha dầu", "temperature_c": {"min": 60, "max": 70},
             "items": [item("ing_shea", 60), item("ing_coconut", 20), item("ing_jojoba", 19.5)]},
            {"code": "B", "name_vi": "Pha nguội", "temperature_c": {"max": 40},
             "items": [item("ing_tocopherol", 0.5)]}],
           ["Sát khuẩn dụng cụ.", "Đun chảy pha A cách thủy, giữ ~70 °C khoảng 15 phút để giảm hiện tượng lợn cợn của bơ shea.",
            "Làm nguội nhanh trong tủ lạnh đến khi hỗn hợp đặc lại nhưng chưa cứng hẳn.",
            "Thêm pha B, đánh bông bằng máy đánh trứng 5–10 phút.", "Cho vào hũ khô, đậy kín."],
           BASE_EQ + ["eq_water_bath", "eq_thermometer", "eq_hand_mixer"], ["anhydrous", "beginner", "no_preservative_needed"]),

    recipe("rcp_body_lotion", "sua-duong-the-co-ban", "Sữa dưỡng thể cơ bản (nhũ tương dầu trong nước)", "Basic O/W body lotion", "body_care", "leave_on", True, "intermediate", 200,
           {"min": 5.0, "max": 6.0}, 6, "Lotion nhẹ, nền nhũ hóa gốc ô liu, hệ bảo quản phenoxyethanol + ethylhexylglycerin.",
           [{"code": "A", "name_vi": "Pha nước", "temperature_c": {"min": 70, "max": 75},
             "items": [item("ing_aqua", 72.3, qs=True), item("ing_glycerin", 3), item("ing_xanthan", 0.2), item("ing_panthenol", 1)]},
            {"code": "B", "name_vi": "Pha dầu", "temperature_c": {"min": 70, "max": 75},
             "items": [item("ing_sunflower", 10), item("ing_jojoba", 5), item("ing_olivate_blend", 5), item("ing_cetearyl_alcohol", 2)]},
            {"code": "C", "name_vi": "Pha nguội", "temperature_c": {"max": 40},
             "items": [item("ing_phenoxyethanol", 0.9), item("ing_ehg", 0.1), item("ing_tocopherol", 0.5),
                       item("ing_citric_acid", 0, qs=True, note="q.s. đến pH 5,0–6,0")]}],
           ["Sát khuẩn toàn bộ dụng cụ.", "Phân tán xanthan trong glycerin, rồi cho vào nước cùng panthenol (pha A).",
            "Đun riêng pha A và pha B cách thủy đến 70–75 °C, giữ 20 phút.",
            "Đổ pha B vào pha A, xay bằng máy xay cầm tay 1–2 phút.",
            "Khuấy nhẹ trong lúc nguội; dưới 40 °C thêm pha C (trừ axit citric).",
            "Đo pH; nhỏ dung dịch axit citric từng giọt đến pH 5,0–6,0.",
            "Cân lại, bù nước bay hơi đến đủ khối lượng, khuấy đều rồi đóng chai bơm."],
           BASE_EQ + ["eq_water_bath", "eq_thermometer", "eq_stick_blender", "eq_ph_meter", "eq_pipette"],
           ["emulsion", "contains_water", "preserved"]),

    recipe("rcp_aloe_gel", "gel-lo-hoi", "Gel lô hội dịu da", "Soothing aloe gel", "skin_care", "leave_on", True, "beginner", 100,
           {"min": 4.5, "max": 5.0}, 3, "Gel nước làm dịu, bảo quản bằng natri benzoat + kali sorbat (cần pH thấp).",
           [{"code": "A", "name_vi": "Pha gel", "temperature_c": None,
             "items": [item("ing_aqua", 44.4, qs=True), item("ing_aloe", 50), item("ing_glycerin", 3), item("ing_xanthan", 1.0),
                       item("ing_panthenol", 1), item("ing_sodium_benzoate", 0.4), item("ing_potassium_sorbate", 0.2)]},
            {"code": "B", "name_vi": "Chỉnh pH", "temperature_c": None,
             "items": [item("ing_citric_acid", 0, qs=True, note="q.s. đến pH 4,5–5,0")]}],
           ["Sát khuẩn dụng cụ.", "Hòa tan natri benzoat, kali sorbat và panthenol trong nước.",
            "Thêm nước lô hội.", "Phân tán xanthan trong glycerin, đổ vào và khuấy đến khi thành gel trong.",
            "Đo pH, chỉnh bằng axit citric đến 4,5–5,0 (bắt buộc để chất bảo quản có hiệu lực).",
            "Đóng vào chai bơm hoặc tuýp; ghi ngày sản xuất."],
           BASE_EQ + ["eq_ph_meter", "eq_pipette", "eq_mask"], ["gel", "contains_water", "preserved", "cold_process"]),

    recipe("rcp_niacinamide_toner", "toner-niacinamide-4", "Toner niacinamide 4%", "4% niacinamide toner", "skin_care", "leave_on", True, "beginner", 100,
           {"min": 5.5, "max": 6.5}, 6, "Nước cân bằng dưỡng ẩm, niacinamide ở mức phổ biến 2–5%.",
           [{"code": "A", "name_vi": "Pha nước", "temperature_c": None,
             "items": [item("ing_aqua", 81, qs=True), item("ing_niacinamide", 4), item("ing_glycerin", 3), item("ing_panthenol", 1),
                       item("ing_witch_hazel", 10)]},
            {"code": "B", "name_vi": "Bảo quản & chỉnh pH", "temperature_c": None,
             "items": [item("ing_phenoxyethanol", 0.9), item("ing_ehg", 0.1),
                       item("ing_citric_acid", 0, qs=True, note="q.s. đến pH 5,5–6,5")]}],
           ["Sát khuẩn dụng cụ.", "Hòa tan niacinamide, glycerin, panthenol trong nước, thêm nước cây phỉ.",
            "Thêm phenoxyethanol và ethylhexylglycerin, khuấy kỹ đến khi tan hoàn toàn.",
            "Đo và chỉnh pH về 5,5–6,5.", "Đóng chai xịt/chai nắp nhỏ giọt đã sát khuẩn."],
           BASE_EQ + ["eq_ph_meter", "eq_pipette"], ["toner", "contains_water", "preserved", "cold_process"]),

    recipe("rcp_gentle_body_wash", "sua-tam-diu-nhe", "Sữa tắm dịu nhẹ gốc glucoside", "Gentle glucoside body wash", "body_care", "rinse_off", True, "intermediate", 300,
           {"min": 5.0, "max": 5.5}, 6, "Sữa tắm dùng chất hoạt động bề mặt dịu (decyl glucoside + betaine).",
           [{"code": "A", "name_vi": "Pha nước", "temperature_c": None,
             "items": [item("ing_aqua", 64.9, qs=True), item("ing_sodium_benzoate", 0.5), item("ing_potassium_sorbate", 0.3)]},
            {"code": "B", "name_vi": "Chất làm sạch", "temperature_c": None,
             "items": [item("ing_decyl_glucoside", 20), item("ing_capb", 10)]},
            {"code": "C", "name_vi": "Làm đặc", "temperature_c": None,
             "items": [item("ing_glycerin", 3), item("ing_xanthan", 0.8)]},
            {"code": "D", "name_vi": "Hương & chỉnh pH", "temperature_c": None,
             "items": [item("ing_lavender_oil", 0.5, optional=True, note="Tùy chọn; bỏ đi thì bù bằng nước."),
                       item("ing_citric_acid", 0, qs=True, note="q.s. đến pH 5,0–5,5")]}],
           ["Sát khuẩn dụng cụ.", "Hòa tan chất bảo quản (pha A) trong nước.",
            "Thêm pha B, khuấy chậm để tránh tạo bọt.",
            "Phân tán xanthan trong glycerin (pha C) rồi đổ vào, khuấy đến khi đặc đều.",
            "Đo pH (decyl glucoside có tính kiềm), nhỏ axit citric đến pH 5,0–5,5.",
            "Thêm tinh dầu nếu dùng, khuấy nhẹ, để yên cho tan bọt rồi đóng chai."],
           BASE_EQ + ["eq_ph_meter", "eq_pipette", "eq_goggles", "eq_mask"], ["surfactant", "contains_water", "preserved", "cold_process"]),

    recipe("rcp_hair_conditioner", "dau-xa-co-ban", "Dầu xả tóc cơ bản", "Basic hair conditioner", "hair_care", "rinse_off", True, "intermediate", 200,
           {"min": 4.0, "max": 5.0}, 6, "Dầu xả nền BTMS-50, dễ gỡ rối.",
           [{"code": "A", "name_vi": "Pha nước", "temperature_c": {"min": 70, "max": 75},
             "items": [item("ing_aqua", 88, qs=True), item("ing_glycerin", 2), item("ing_panthenol", 1)]},
            {"code": "B", "name_vi": "Pha dầu", "temperature_c": {"min": 70, "max": 75},
             "items": [item("ing_btms50_blend", 4), item("ing_cetearyl_alcohol", 3), item("ing_jojoba", 1)]},
            {"code": "C", "name_vi": "Pha nguội", "temperature_c": {"max": 40},
             "items": [item("ing_phenoxyethanol", 0.9), item("ing_ehg", 0.1),
                       item("ing_citric_acid", 0, qs=True, note="q.s. đến pH 4,0–5,0")]}],
           ["Sát khuẩn dụng cụ.", "Đun riêng pha A và pha B đến 70–75 °C (đeo khẩu trang khi cân BTMS dạng hạt).",
            "Đổ pha B vào pha A, xay 1–2 phút.", "Khuấy trong lúc nguội; dưới 40 °C thêm pha C.",
            "Đo và chỉnh pH 4,0–5,0, bù nước bay hơi, đóng chai."],
           BASE_EQ + ["eq_water_bath", "eq_thermometer", "eq_stick_blender", "eq_ph_meter", "eq_pipette", "eq_mask", "eq_goggles"],
           ["hair", "emulsion", "contains_water", "preserved"]),

    recipe("rcp_sugar_scrub", "tay-te-bao-chet-duong", "Tẩy tế bào chết toàn thân bằng đường", "Sugar body scrub", "body_care", "rinse_off", False, "beginner", 200,
           None, 6, "Scrub khan cho cơ thể, không dùng cho mặt.",
           [{"code": "A", "name_vi": "Pha dầu", "temperature_c": {"max": 30},
             "items": [item("ing_sunflower", 25), item("ing_coconut", 14.5), item("ing_tocopherol", 0.5)]},
            {"code": "B", "name_vi": "Hạt tẩy", "temperature_c": None,
             "items": [item("ing_sucrose", 60)]}],
           ["Sát khuẩn và lau khô dụng cụ.", "Làm mềm dầu dừa (nếu đông) rồi trộn với dầu hướng dương và vitamin E.",
            "Trộn đều với đường.", "Cho vào hũ khô, đậy kín; dùng thìa khô để lấy sản phẩm."],
           BASE_EQ, ["anhydrous", "beginner", "body_only"]),
]

# ---------------------------------------------------------------- safety warnings (ALL pending review)
def w(id, scope, target, severity, cat, text_vi, src=None):
    return {"id": id, "scope": scope, "target_id": target, "severity": severity, "category": cat,
            "text_vi": text_vi, "source_ids": src or ["src_opencosmetic_editorial"],
            "status": "pending_review", "created_by": "usr_editorial", "created_at": NOW,
            "reviewed_by": None, "reviewed_at": None, "review_note": None}

warnings = [
    # global
    w("wrn_g_patch_test", "global", None, "warning", "allergy",
      "Thử trên vùng da nhỏ (khuỷu tay trong) 24–48 giờ trước khi dùng. Ngưng dùng nếu đỏ, ngứa, rát."),
    w("wrn_g_hygiene", "global", None, "warning", "hygiene",
      "Sát khuẩn dụng cụ và bề mặt; đeo găng tay. Mỹ phẩm tự làm có thể nhiễm vi sinh nếu không vệ sinh tốt."),
    w("wrn_g_weigh", "global", None, "info", "process",
      "Luôn cân nguyên liệu theo gam bằng cân 0,01 g; không thay thế bằng thìa/cốc đong."),
    w("wrn_g_no_medical", "global", None, "info", "legal",
      "Công thức chỉ mang tính chia sẻ cộng đồng, không phải tư vấn y khoa. Phụ nữ mang thai, trẻ em và người có bệnh da nên hỏi ý kiến bác sĩ."),
    w("wrn_g_selling", "global", None, "warning", "legal",
      "Muốn bán sản phẩm tại Việt Nam cần công bố mỹ phẩm theo Thông tư 06/2011/TT-BYT và các văn bản sửa đổi.", ["src_vn_tt06"]),
    # ingredient level
    w("wrn_i_almond", "ingredient", "ing_almond", "danger", "allergy",
      "Dầu hạnh nhân có nguồn gốc hạt cây: người dị ứng hạt không nên dùng."),
    w("wrn_i_phenoxy", "ingredient", "ing_phenoxyethanol", "warning", "dosage",
      "Phenoxyethanol tối đa 1,0% trong sản phẩm hoàn chỉnh.", ["src_eu_annex_v", "src_asean_annex_vi"]),
    w("wrn_i_benzoate", "ingredient", "ing_sodium_benzoate", "warning", "dosage",
      "Natri benzoat: tối đa 0,5% (tính theo axit) với sản phẩm lưu trên da, 2,5% với sản phẩm rửa trôi; chỉ hiệu quả ở pH ≤ 5,5.",
      ["src_eu_annex_v", "src_asean_annex_vi"]),
    w("wrn_i_sorbate", "ingredient", "ing_potassium_sorbate", "warning", "dosage",
      "Kali sorbat: tối đa 0,6% (tính theo axit sorbic); chỉ hiệu quả ở pH ≤ 5,5.", ["src_eu_annex_v", "src_asean_annex_vi"]),
    w("wrn_i_lavender", "ingredient", "ing_lavender_oil", "warning", "allergy",
      "Tinh dầu oải hương chứa linalool, limonene: có thể gây dị ứng; phải ghi trên nhãn khi vượt 0,01% (rửa trôi) hoặc 0,001% (lưu trên da).",
      ["src_eu_allergens"]),
    w("wrn_i_btms", "ingredient", "ing_btms50_blend", "warning", "handling",
      "Tránh hít bụi hạt BTMS và tránh dây vào mắt; đeo khẩu trang và kính khi cân."),
    w("wrn_i_tocopherol", "ingredient", "ing_tocopherol", "info", "misconception",
      "Vitamin E chỉ chống ôi dầu, không thay thế chất bảo quản cho sản phẩm có nước."),
    # recipe level
    w("wrn_r_lip_hot", "recipe", "rcp_lip_balm", "warning", "handling",
      "Sáp nóng chảy có thể gây bỏng: không để trẻ em thao tác, không đun trực tiếp trên lửa."),
    w("wrn_r_butter_water", "recipe", "rcp_whipped_body_butter", "info", "storage",
      "Sản phẩm khan: giữ khô, không để nước lọt vào hũ (dùng tay khô hoặc thìa)."),
    w("wrn_r_lotion_preserve", "recipe", "rcp_body_lotion", "danger", "preservation",
      "Có nước: BẮT BUỘC dùng chất bảo quản phổ rộng và kiểm tra pH. Không bỏ bước bảo quản. Hủy nếu có mùi lạ, đổi màu, mốc, tách lớp."),
    w("wrn_r_aloe_ph", "recipe", "rcp_aloe_gel", "danger", "preservation",
      "Hệ bảo quản benzoat/sorbat mất tác dụng nếu pH > 5,5: bắt buộc đo pH. Bảo quản mát, dùng trong 3 tháng."),
    w("wrn_r_toner_eye", "recipe", "rcp_niacinamide_toner", "info", "usage",
      "Tránh vùng mắt. Niacinamide có thể gây ửng đỏ tạm thời ở da nhạy cảm."),
    w("wrn_r_wash_eye", "recipe", "rcp_gentle_body_wash", "warning", "usage",
      "Chất hoạt động bề mặt gây cay mắt; nếu dính mắt, rửa ngay bằng nhiều nước. Decyl glucoside nguyên chất có tính kiềm: đeo kính và găng."),
    w("wrn_r_cond_eye", "recipe", "rcp_hair_conditioner", "warning", "usage",
      "Tránh dây vào mắt; xả sạch sau khi dùng."),
    w("wrn_r_toner_preserve", "recipe", "rcp_niacinamide_toner", "danger", "preservation",
      "Có nước: bắt buộc giữ hệ bảo quản và đo pH. Hủy nếu đục, có mùi lạ hoặc cặn lạ."),
    w("wrn_r_wash_preserve", "recipe", "rcp_gentle_body_wash", "danger", "preservation",
      "Có nước: bắt buộc đo pH ≤ 5,5 để benzoat/sorbat có tác dụng. Không pha loãng thêm nước sau khi đóng chai."),
    w("wrn_r_cond_preserve", "recipe", "rcp_hair_conditioner", "danger", "preservation",
      "Có nước: bắt buộc dùng chất bảo quản. Không để chai mở trong phòng tắm; hủy nếu tách lớp hoặc có mùi lạ."),
    w("wrn_r_scrub", "recipe", "rcp_sugar_scrub", "warning", "usage",
      "Không dùng cho mặt, da trầy xước hoặc vừa cạo. Dầu làm sàn nhà tắm trơn trượt: cẩn thận khi đứng."),
]

# ---------------------------------------------------------------- users / roles
roles = [
    {"id": "role_member", "name": "member", "name_vi": "Thành viên",
     "permissions": ["recipe.read", "recipe.download", "recipe.create_draft", "comment.create", "warning.propose", "recipe.favorite"]},
    {"id": "role_moderator", "name": "moderator", "name_vi": "Điều hành viên",
     "permissions": ["recipe.read", "recipe.download", "comment.moderate", "recipe.review", "warning.review"]},
    {"id": "role_admin", "name": "admin", "name_vi": "Quản trị viên",
     "permissions": ["*"]},
]
users = [
    {"id": "usr_editorial", "username": "opencosmetic-editorial", "display_name": "Nhóm biên tập OpenCosmetic", "email": None,
     "role_ids": ["role_member"], "is_system": True, "created_at": NOW,
     "note": "Tài khoản hệ thống làm tác giả dữ liệu mẫu; không có quyền tự duyệt."},
    {"id": "usr_admin_placeholder", "username": "admin", "display_name": "Quản trị viên (thay bằng tài khoản thật)", "email": None,
     "role_ids": ["role_admin"], "is_system": True, "created_at": NOW,
     "note": "Placeholder – tạo tài khoản thật khi triển khai; mật khẩu không bao giờ nằm trong seed."},
]
moderation_events = []  # empty: nothing approved yet

# ---------------------------------------------------------------- v1.1 enrichment
# ASEAN Annex VI (applied in Vietnam via TT 06/2011/TT-BYT): same values as EU for these entries.
ASEAN_REF = {"lim_phenoxyethanol": "Annex VI/29", "lim_benzoate_rinse": "Annex VI/1",
             "lim_benzoate_leave": "Annex VI/1", "lim_sorbate": "Annex VI/4"}
for l in list(regulatory_limits):
    l["note"] = None
    regulatory_limits.append({**l, "id": l["id"] + "_asean", "jurisdiction": "ASEAN", "ref": ASEAN_REF[l["id"]],
                              "source_id": "src_asean_annex_vi",
                              "note": "Theo ACD Annex VI rev.12 (cập nhật 11/2012); kiểm tra bản sửa đổi mới nhất của ASEAN trước khi duyệt."})

# Hàn Quốc (chỉ dùng cho tra cứu pháp lý theo khu vực; kiểm tra công thức vẫn theo EU + ASEAN)
sources.append({"id": "src_kr_safety_std", "title": "화장품 안전기준 등에 관한 규정 – 별표 2 (giới hạn chất bảo quản)",
                "publisher": "MFDS Hàn Quốc", "url": "https://koreascience.kr/article/JAKO201531362062709.pdf",
                "type": "regulation", "accessed": "2026-12-11",
                "note": "Giá trị đối chiếu qua bài tổng hợp hướng dẫn phân tích giới hạn phối trộn của KFDA; kiểm tra Phụ lục 2 bản hiện hành trước khi đưa ra thị trường."})
regulatory_limits += [
    {"id": "lim_phenoxyethanol_kr", "ingredient_id": "ing_phenoxyethanol", "jurisdiction": "KR", "ref": "별표 2", "product_type": "all",
     "max_pct": 1.0, "basis": "as_is", "acid_factor": 1.0, "conditions": None, "source_id": "src_kr_safety_std", "note": None},
    {"id": "lim_benzoate_kr", "ingredient_id": "ing_sodium_benzoate", "jurisdiction": "KR", "ref": "별표 2", "product_type": "all",
     "max_pct": 0.5, "basis": "as_acid", "acid_factor": 0.847, "conditions": None, "source_id": "src_kr_safety_std",
     "note": "Giới hạn chung 0,5% tính theo axit benzoic; mức riêng cho sản phẩm rửa trôi cần đối chiếu Phụ lục 2 bản hiện hành."},
    {"id": "lim_sorbate_kr", "ingredient_id": "ing_potassium_sorbate", "jurisdiction": "KR", "ref": "별표 2", "product_type": "all",
     "max_pct": 0.6, "basis": "as_acid", "acid_factor": 0.746, "conditions": None, "source_id": "src_kr_safety_std", "note": None},
]

# ---------------------------------------------------------------- v1.2 kho INCI mở rộng (nguyên liệu hay dùng)
sources += [
    {"id": "src_eu_annex_iii", "title": "Regulation (EC) No 1223/2009, Annex III – substances subject to restrictions",
     "publisher": "EUR-Lex", "url": "https://eur-lex.europa.eu/eli/reg/2009/1223/oj", "type": "regulation", "accessed": "2026-12-11",
     "note": "Đối chiếu bản hợp nhất mới nhất trên EUR-Lex."},
    {"id": "src_eu_2024_996", "title": "Commission Regulation (EU) 2024/996 – vitamin A, alpha-arbutin, arbutin and other substances",
     "publisher": "EUR-Lex", "url": "https://eur-lex.europa.eu/eli/reg/2024/996/oj", "type": "regulation", "accessed": "2026-12-11",
     "note": "Giới hạn retinol (tính theo retinol tương đương) áp dụng theo lộ trình của quy định."},
    {"id": "src_eu_annex_vi", "title": "Regulation (EC) No 1223/2009, Annex VI – list of UV filters allowed in cosmetic products",
     "publisher": "EUR-Lex", "url": "https://eur-lex.europa.eu/eli/reg/2009/1223/oj", "type": "regulation", "accessed": "2026-12-16",
     "note": "Đối chiếu bản hợp nhất mới nhất (gồm Quy định 2022/1176 về homosalate, octocrylene, benzophenone-3)."},
]
V12 = [
    ing("ing_sodium_hyaluronate", "Natri hyaluronat (HA)", "Sodium hyaluronate", "Sodium Hyaluronate", ["humectant"], "water", {"min": 0.05, "max": 1},
        notes="Tính theo bột; thường dùng dung dịch pha sẵn 1%."),
    ing("ing_propanediol", "Propanediol (gốc ngô)", "Propanediol", "Propanediol", ["humectant", "solvent"], "water", {"min": 2, "max": 10}),
    ing("ing_butylene_glycol", "Butylene glycol", "Butylene glycol", "Butylene Glycol", ["humectant", "solvent"], "water", {"min": 1, "max": 10}),
    ing("ing_sodium_pca", "Natri PCA", "Sodium PCA", "Sodium PCA", ["humectant"], "water", {"min": 0.5, "max": 2}),
    ing("ing_urea", "Urê", "Urea", "Urea", ["humectant", "active"], "water", {"min": 2, "max": 10},
        notes="Không đun nóng lâu; dung dịch dần tăng pH theo thời gian."),
    ing("ing_allantoin", "Allantoin", "Allantoin", "Allantoin", ["active"], "water", {"min": 0.1, "max": 0.5}),
    ing("ing_betaine", "Betaine", "Betaine", "Betaine", ["humectant"], "water", {"min": 1, "max": 5}),
    ing("ing_squalane", "Squalane", "Squalane", "Squalane", ["emollient"], "oil", {"min": 1, "max": 20}),
    ing("ing_cct", "Triglyceride caprylic/capric", "Caprylic/capric triglyceride", "Caprylic/Capric Triglyceride", ["emollient"], "oil", {"min": 2, "max": 20}),
    ing("ing_ipm", "Isopropyl myristate", "Isopropyl myristate", "Isopropyl Myristate", ["emollient"], "oil", {"min": 1, "max": 10}),
    ing("ing_coco_caprylate", "Coco-caprylate/caprate", "Coco-caprylate/caprate", "Coco-Caprylate/Caprate", ["emollient"], "oil", {"min": 2, "max": 15}),
    ing("ing_dimethicone", "Dimethicone (silicone)", "Dimethicone", "Dimethicone", ["emollient", "conditioning"], "oil", {"min": 0.5, "max": 5}),
    ing("ing_argan", "Dầu argan", "Argan oil", "Argania Spinosa Kernel Oil", ["emollient"], "oil", {"min": 1, "max": 100}),
    ing("ing_rosehip", "Dầu tầm xuân", "Rosehip oil", "Rosa Canina Fruit Oil", ["emollient"], "oil", {"min": 1, "max": 100}),
    ing("ing_cetyl_alcohol", "Cồn béo cetyl", "Cetyl alcohol", "Cetyl Alcohol", ["co_emulsifier", "thickener"], "oil", {"min": 1, "max": 5}),
    ing("ing_stearic_acid", "Axit stearic", "Stearic acid", "Stearic Acid", ["co_emulsifier", "thickener"], "oil", {"min": 1, "max": 5}),
    ing("ing_glyceryl_stearate", "Glyceryl stearate", "Glyceryl stearate", "Glyceryl Stearate", ["co_emulsifier", "emulsifier"], "oil", {"min": 1, "max": 5}),
    ing("ing_glyceryl_stearate_citrate", "Glyceryl stearate citrate", "Glyceryl stearate citrate", "Glyceryl Stearate Citrate", ["emulsifier"], "oil", {"min": 2, "max": 5}),
    ing("ing_montanov68_blend", "Chất nhũ hoá glucoside (Montanov 68)", "Cetearyl glucoside emulsifier",
        "Cetearyl Alcohol (and) Cetearyl Glucoside", ["emulsifier"], "oil", {"min": 2, "max": 6},
        components=["Cetearyl Alcohol", "Cetearyl Glucoside"]),
    ing("ing_lecithin", "Lecithin", "Lecithin", "Lecithin", ["emulsifier"], "oil", {"min": 0.5, "max": 5}, allergens=["soy"],
        notes="Thường từ đậu nành hoặc hướng dương; ghi rõ nguồn cho người dị ứng."),
    ing("ing_polysorbate20", "Polysorbate 20", "Polysorbate 20", "Polysorbate 20", ["emulsifier"], "water", {"min": 0.5, "max": 5},
        notes="Chất hoà tan tinh dầu vào nước; thường 2–4 phần polysorbate cho 1 phần tinh dầu."),
    ing("ing_hec", "Hydroxyethylcellulose", "Hydroxyethylcellulose", "Hydroxyethylcellulose", ["thickener"], "water", {"min": 0.5, "max": 2}),
    ing("ing_carbomer", "Carbomer", "Carbomer", "Carbomer", ["thickener"], "water", {"min": 0.1, "max": 1},
        notes="Phải trung hoà (natri hydroxit) mới tạo gel."),
    ing("ing_sclerotium", "Gôm sclerotium", "Sclerotium gum", "Sclerotium Gum", ["thickener"], "water", {"min": 0.5, "max": 2}),
    ing("ing_kaolin", "Đất sét trắng kaolin", "Kaolin", "Kaolin", ["thickener"], "solid", {"min": 5, "max": 60}),
    ing("ing_sci", "Sodium cocoyl isethionate (SCI)", "Sodium cocoyl isethionate", "Sodium Cocoyl Isethionate", ["surfactant"], "solid", {"min": 5, "max": 50},
        notes="Dạng hạt / bột; đeo khẩu trang khi cân."),
    ing("ing_coco_glucoside", "Coco-glucoside", "Coco-glucoside", "Coco-Glucoside", ["surfactant"], "water", {"min": 5, "max": 30}),
    ing("ing_lauryl_glucoside", "Lauryl glucoside", "Lauryl glucoside", "Lauryl Glucoside", ["surfactant"], "water", {"min": 5, "max": 30}),
    ing("ing_sodium_chloride", "Muối ăn (natri clorua)", "Sodium chloride", "Sodium Chloride", ["thickener"], "water", {"min": 0.2, "max": 2},
        notes="Làm đặc sữa tắm / dầu gội; thêm từng chút, quá nhiều sẽ làm loãng lại."),
    ing("ing_lactic_acid", "Axit lactic", "Lactic acid", "Lactic Acid", ["ph_adjuster", "exfoliant"], "cool_down", None),
    ing("ing_sodium_hydroxide", "Natri hydroxit (xút)", "Sodium hydroxide", "Sodium Hydroxide", ["ph_adjuster"], "water", None,
        notes="Ăn mòn: dùng dung dịch loãng, găng tay và kính bảo hộ."),
    ing("ing_disodium_edta", "Disodium EDTA", "Disodium EDTA", "Disodium EDTA", ["preservative_booster"], "water", {"min": 0.05, "max": 0.2}),
    ing("ing_sodium_phytate", "Natri phytat", "Sodium phytate", "Sodium Phytate", ["preservative_booster"], "water", {"min": 0.05, "max": 0.2}),
    ing("ing_benzyl_alcohol", "Benzyl alcohol", "Benzyl alcohol", "Benzyl Alcohol", ["preservative"], "cool_down", {"min": 0.5, "max": 1.0},
        src=["src_cosing", "src_eu_annex_v"]),
    ing("ing_dehydroacetic_acid", "Axit dehydroacetic", "Dehydroacetic acid", "Dehydroacetic Acid", ["preservative"], "cool_down", {"min": 0.1, "max": 0.6},
        src=["src_cosing", "src_eu_annex_v"]),
    ing("ing_chlorphenesin", "Chlorphenesin", "Chlorphenesin", "Chlorphenesin", ["preservative"], "cool_down", {"min": 0.1, "max": 0.3},
        src=["src_cosing", "src_eu_annex_v"]),
    ing("ing_caprylyl_glycol", "Caprylyl glycol", "Caprylyl glycol", "Caprylyl Glycol", ["preservative_booster", "humectant"], "cool_down", {"min": 0.3, "max": 1}),
    ing("ing_hexanediol", "1,2-Hexanediol", "1,2-Hexanediol", "1,2-Hexanediol", ["preservative_booster", "humectant"], "cool_down", {"min": 0.5, "max": 3}),
    ing("ing_gluconolactone", "Gluconolactone (PHA)", "Gluconolactone", "Gluconolactone", ["preservative_booster", "exfoliant"], "water", {"min": 0.5, "max": 2}),
    ing("ing_ascorbic_acid", "Vitamin C (axit ascorbic)", "Ascorbic acid", "Ascorbic Acid", ["active", "antioxidant"], "water", {"min": 5, "max": 20},
        notes="Dễ oxy hoá: pha mẻ nhỏ, chai tối màu, pH thấp."),
    ing("ing_salicylic_acid", "Axit salicylic (BHA)", "Salicylic acid", "Salicylic Acid", ["active", "exfoliant"], "cool_down", {"min": 0.5, "max": 2},
        src=["src_cosing", "src_eu_annex_iii"], notes="Không dùng cho trẻ dưới 3 tuổi (trừ dầu gội)."),
    ing("ing_alpha_arbutin", "Alpha-arbutin", "Alpha-arbutin", "Alpha-Arbutin", ["active"], "water", {"min": 0.5, "max": 2}, src=["src_cosing", "src_eu_2024_996"]),
    ing("ing_arbutin", "Arbutin (beta)", "Arbutin", "Arbutin", ["active"], "water", {"min": 2, "max": 5}),
    ing("ing_adenosine", "Adenosine", "Adenosine", "Adenosine", ["active"], "water", {"min": 0.04, "max": 0.1}),
    ing("ing_retinol", "Retinol (vitamin A)", "Retinol", "Retinol", ["active"], "oil", {"min": 0.01, "max": 0.3},
        src=["src_cosing", "src_eu_2024_996"], notes="Rất dễ oxy hoá; chỉ dùng nguyên liệu pha sẵn có chất ổn định."),
    ing("ing_centella", "Chiết xuất rau má", "Centella asiatica extract", "Centella Asiatica Extract", ["botanical_extract", "active"], "water", {"min": 0.5, "max": 5}),
    ing("ing_green_tea", "Chiết xuất trà xanh", "Green tea extract", "Camellia Sinensis Leaf Extract", ["botanical_extract", "antioxidant"], "water", {"min": 0.5, "max": 5}),
    ing("ing_tea_tree_oil", "Tinh dầu tràm trà", "Tea tree oil", "Melaleuca Alternifolia Leaf Oil", ["fragrance", "botanical_extract"], "cool_down", {"min": 0.5, "max": 1},
        allergens=["limonene", "linalool", "fragrance"], src=["src_cosing", "src_eu_allergens"],
        notes="Dễ oxy hoá thành chất gây kích ứng: chai tối, kèm tocopherol."),
]
ingredients += V12
ING.update({i["id"]: i for i in V12})
# v1.3: bổ sung 73 nguyên liệu hay dùng khi tự làm, chọn từ danh mục INCI (CosIng, Ủy ban châu Âu) và hướng dẫn dùng
# trong data/catalog/catalog_guides.csv (biên tập của dự án). Tên tiếng Việt và ghi chú do dự án viết.
def v13(id, name_vi, name_en, inci, functions, phase, lo, hi, origin, notes=None, allergens=None):
    i = ing(id, name_vi, name_en, inci, functions, phase, {"min": lo, "max": hi} if lo is not None else None, notes=notes, allergens=allergens)
    i["_origin"] = origin
    return i

V13 = [
    # Dầu, bơ, sáp
    v13("ing_avocado_oil", "Dầu bơ", "Avocado oil", "Persea Gratissima Oil", ["emollient"], "oil", 1, 20, "plant"),
    v13("ing_macadamia_oil", "Dầu mắc ca", "Macadamia seed oil", "Macadamia Ternifolia Seed Oil", ["emollient"], "oil", 1, 20, "plant",
        allergens=["tree_nut"], notes="Nguồn gốc hạt cây: cảnh báo người dị ứng hạt."),
    v13("ing_apricot_kernel_oil", "Dầu nhân hạt mơ", "Apricot kernel oil", "Prunus Armeniaca Kernel Oil", ["emollient"], "oil", 1, 20, "plant"),
    v13("ing_soybean_oil", "Dầu đậu nành", "Soybean oil", "Glycine Soja Oil", ["emollient"], "oil", 1, 20, "plant", allergens=["soy"]),
    v13("ing_evening_primrose_oil", "Dầu hoa anh thảo", "Evening primrose oil", "Oenothera Biennis Oil", ["emollient"], "cool_down", 1, 10, "plant",
        notes="Rất dễ ôi: thêm khi đã nguội, kèm tocopherol."),
    v13("ing_wheat_germ_oil", "Dầu mầm lúa mì", "Wheat germ oil", "Triticum Vulgare Germ Oil", ["emollient", "antioxidant"], "oil", 1, 10, "plant",
        allergens=["gluten"]),
    v13("ing_camellia_oil", "Dầu hạt trà hoa", "Camellia seed oil", "Camellia Japonica Seed Oil", ["emollient"], "oil", 1, 20, "plant"),
    v13("ing_babassu_oil", "Dầu babassu", "Babassu oil", "Orbignya Oleifera Seed Oil", ["emollient"], "oil", 1, 20, "plant"),
    v13("ing_meadowfoam_oil", "Dầu meadowfoam", "Meadowfoam seed oil", "Limnanthes Alba Seed Oil", ["emollient"], "oil", 1, 15, "plant",
        notes="Rất bền oxy hoá, giúp kéo dài hạn dùng của hỗn hợp dầu."),
    v13("ing_baobab_oil", "Dầu baobab", "Baobab seed oil", "Adansonia Digitata Seed Oil", ["emollient"], "oil", 1, 20, "plant"),
    v13("ing_tamanu_oil", "Dầu mù u (tamanu)", "Tamanu oil", "Calophyllum Inophyllum Seed Oil", ["emollient"], "oil", 1, 10, "plant",
        notes="Mùi mạnh; thử trên vùng da nhỏ trước."),
    v13("ing_neem_oil", "Dầu neem", "Neem seed oil", "Melia Azadirachta Seed Oil", ["emollient"], "oil", 0.5, 10, "plant", notes="Mùi rất mạnh."),
    v13("ing_cocoa_butter", "Bơ ca cao", "Cocoa butter", "Theobroma Cacao Seed Butter", ["butter", "emollient"], "oil", 2, 30, "plant"),
    v13("ing_mango_butter", "Bơ xoài", "Mango butter", "Mangifera Indica Seed Butter", ["butter", "emollient"], "oil", 1, 20, "plant"),
    v13("ing_murumuru_butter", "Bơ murumuru", "Murumuru butter", "Astrocaryum Murumuru Seed Butter", ["butter", "emollient"], "oil", 1, 10, "plant"),
    v13("ing_cupuacu_butter", "Bơ cupuaçu", "Cupuacu butter", "Theobroma Grandiflorum Seed Butter", ["butter", "emollient"], "oil", 1, 15, "plant"),
    v13("ing_rice_bran_wax", "Sáp cám gạo", "Rice bran wax", "Oryza Sativa Bran Wax", ["wax", "thickener"], "oil", 1, 10, "plant",
        notes="Thay sáp ong trong công thức thuần chay; đun chảy khoảng 80 °C."),
    v13("ing_carnauba_wax", "Sáp carnauba", "Carnauba wax", "Copernicia Cerifera Wax", ["wax", "thickener"], "oil", 1, 10, "plant",
        notes="Sáp cứng, nhiệt nóng chảy khoảng 85 °C; dùng ít hơn sáp ong."),
    # Ester làm mềm
    v13("ing_c1215_alkyl_benzoate", "C12-15 alkyl benzoate", "C12-15 alkyl benzoate", "C12-15 Alkyl Benzoate", ["emollient"], "oil", 2, 15, "synthetic"),
    v13("ing_dicaprylyl_carbonate", "Dicaprylyl carbonate", "Dicaprylyl carbonate", "Dicaprylyl Carbonate", ["emollient"], "oil", 2, 15, "plant_derived_modified"),
    v13("ing_isopropyl_palmitate", "Isopropyl palmitate", "Isopropyl palmitate", "Isopropyl Palmitate", ["emollient"], "oil", 1, 15, "plant_derived_modified"),
    v13("ing_cholesterol", "Cholesterol", "Cholesterol", "Cholesterol", ["emollient"], "oil", 0.1, 1, "plant_or_synthetic",
        notes="Thường phối ceramide và axit béo để phục hồi hàng rào da."),
    # Giữ ẩm
    v13("ing_sodium_lactate", "Natri lactat", "Sodium lactate", "Sodium Lactate", ["humectant", "ph_adjuster"], "water", 0.5, 5, "fermented"),
    v13("ing_trehalose", "Trehalose", "Trehalose", "Trehalose", ["humectant"], "water", 0.5, 5, "fermented"),
    v13("ing_sorbitol", "Sorbitol", "Sorbitol", "Sorbitol", ["humectant"], "water", 1, 10, "plant_derived_modified"),
    v13("ing_pentylene_glycol", "Pentylene glycol", "Pentylene glycol", "Pentylene Glycol", ["humectant", "preservative_booster"], "water", 1, 5, "plant_or_synthetic"),
    v13("ing_sodium_polyglutamate", "Natri polyglutamat (PGA)", "Sodium polyglutamate", "Sodium Polyglutamate", ["humectant"], "water", 0.05, 1, "fermented"),
    v13("ing_honey", "Mật ong", "Honey", "Honey", ["humectant"], "cool_down", 0.5, 5, "animal",
        notes="Thêm khi dưới 40 °C; không phù hợp công thức thuần chay."),
    v13("ing_inulin", "Inulin", "Inulin", "Inulin", ["humectant"], "water", 0.5, 5, "plant"),
    # Làm đặc, tạo gel
    v13("ing_cellulose_gum", "Cellulose gum (CMC)", "Cellulose gum", "Cellulose Gum", ["thickener"], "water", 0.3, 2, "plant_derived_modified",
        notes="Rắc vào nước khi khuấy mạnh, hoặc phân tán trong glycerin trước."),
    v13("ing_guar_gum", "Gôm guar", "Guar gum", "Cyamopsis Tetragonoloba Gum", ["thickener"], "water", 0.2, 2, "plant"),
    v13("ing_gellan_gum", "Gôm gellan", "Gellan gum", "Gellan Gum", ["thickener"], "water", 0.1, 1, "fermented",
        notes="Phân tán vào nước nóng; giữ được hạt lơ lửng."),
    v13("ing_agar", "Thạch agar", "Agar", "Agar", ["thickener"], "water", 0.2, 2, "plant", notes="Đun sôi trong nước cho tan rồi để nguội đông lại."),
    v13("ing_bentonite", "Đất sét bentonite", "Bentonite clay", "Bentonite", ["thickener"], "solid", 1, 50, "mineral",
        notes="Rắc vào nước, để ngậm nước rồi mới khuấy; tránh dụng cụ kim loại phản ứng."),
    v13("ing_tapioca_starch", "Tinh bột sắn", "Tapioca starch", "Tapioca Starch", ["thickener"], "solid", 1, 10, "plant"),
    # Nhũ hoá, đồng nhũ hoá, hoà tan
    v13("ing_glyceryl_stearate_se", "Glyceryl stearate SE (tự nhũ)", "Glyceryl stearate SE", "Glyceryl Stearate SE", ["emulsifier"], "oil", 2, 6, "plant_derived_modified"),
    v13("ing_pg3_methylglucose_distearate", "Polyglyceryl-3 methylglucose distearate", "Polyglyceryl-3 methylglucose distearate",
        "Polyglyceryl-3 Methylglucose Distearate", ["emulsifier"], "oil", 2, 4, "plant_derived_modified", notes="Chất nhũ hoá O/W không PEG; đun pha dầu 75–80 °C."),
    v13("ing_sodium_stearoyl_glutamate", "Sodium stearoyl glutamate", "Sodium stearoyl glutamate", "Sodium Stearoyl Glutamate", ["emulsifier", "co_emulsifier"], "water", 0.3, 2, "plant_derived_modified"),
    v13("ing_stearyl_alcohol", "Cồn béo stearyl", "Stearyl alcohol", "Stearyl Alcohol", ["co_emulsifier", "thickener"], "oil", 0.5, 5, "plant_derived_modified"),
    v13("ing_behenyl_alcohol", "Cồn béo behenyl", "Behenyl alcohol", "Behenyl Alcohol", ["co_emulsifier", "thickener"], "oil", 0.5, 5, "plant_derived_modified"),
    v13("ing_polysorbate80", "Polysorbate 80", "Polysorbate 80", "Polysorbate 80", ["emulsifier"], "water", 0.5, 5, "plant_derived_modified",
        notes="Chất hoà tan dầu và tinh dầu vào nước; trộn trước với dầu rồi mới cho nước."),
    v13("ing_polyglyceryl4_caprate", "Polyglyceryl-4 caprate", "Polyglyceryl-4 caprate", "Polyglyceryl-4 Caprate", ["emulsifier"], "water", 0.5, 5, "plant_derived_modified",
        notes="Chất hoà tan không PEG cho toner, nước hoa hồng có tinh dầu."),
    # Hoạt động bề mặt
    v13("ing_sodium_cocoyl_glutamate", "Sodium cocoyl glutamate", "Sodium cocoyl glutamate", "Sodium Cocoyl Glutamate", ["surfactant"], "water", 3, 15, "plant_derived_modified"),
    v13("ing_sodium_lauroyl_sarcosinate", "Sodium lauroyl sarcosinate", "Sodium lauroyl sarcosinate", "Sodium Lauroyl Sarcosinate", ["surfactant"], "water", 2, 15, "plant_derived_modified"),
    v13("ing_coco_betaine", "Coco-betaine", "Coco-betaine", "Coco-Betaine", ["surfactant"], "water", 2, 10, "plant_derived_modified"),
    v13("ing_sodium_cocoamphoacetate", "Sodium cocoamphoacetate", "Sodium cocoamphoacetate", "Sodium Cocoamphoacetate", ["surfactant"], "water", 2, 10, "plant_derived_modified"),
    v13("ing_slmi", "Sodium lauroyl methyl isethionate", "Sodium lauroyl methyl isethionate", "Sodium Lauroyl Methyl Isethionate", ["surfactant"], "water", 3, 15, "plant_derived_modified"),
    # Tăng hiệu lực bảo quản, tạo phức, chỉnh pH
    v13("ing_glda", "GLDA (tetrasodium glutamate diacetate)", "Tetrasodium glutamate diacetate", "Tetrasodium Glutamate Diacetate", ["preservative_booster"], "water", 0.05, 0.2, "plant_derived_modified",
        notes="Chất tạo phức phân huỷ sinh học, thay EDTA."),
    v13("ing_sodium_levulinate", "Natri levulinat", "Sodium levulinate", "Sodium Levulinate", ["preservative_booster"], "water", 0.3, 1, "plant_derived_modified",
        notes="Chỉ hỗ trợ; vẫn cần hệ bảo quản đủ phổ cho sản phẩm có nước."),
    v13("ing_sodium_anisate", "Natri anisat", "Sodium anisate", "Sodium Anisate", ["preservative_booster"], "water", 0.1, 0.3, "plant_derived_modified",
        notes="Chỉ hỗ trợ chống nấm; hiệu quả ở pH dưới 5,5."),
    v13("ing_glyceryl_caprylate", "Glyceryl caprylate", "Glyceryl caprylate", "Glyceryl Caprylate", ["preservative_booster", "emollient"], "oil", 0.3, 1, "plant_derived_modified"),
    v13("ing_hydroxyacetophenone", "Hydroxyacetophenone", "Hydroxyacetophenone", "Hydroxyacetophenone", ["antioxidant", "preservative_booster"], "water", 0.3, 1, "synthetic"),
    v13("ing_arginine", "Arginine", "Arginine", "Arginine", ["ph_adjuster", "humectant"], "water", 0.1, 2, "fermented",
        notes="Kiềm nhẹ, dùng trung hoà carbomer hoặc nâng pH thay xút."),
    v13("ing_potassium_hydroxide", "Kali hydroxit", "Potassium hydroxide", "Potassium Hydroxide", ["ph_adjuster"], "water", None, None, "mineral",
        notes="Ăn mòn: pha loãng trước, găng tay và kính bảo hộ."),
    v13("ing_sodium_citrate", "Natri citrat", "Sodium citrate", "Sodium Citrate", ["ph_adjuster"], "water", 0.1, 1, "fermented",
        notes="Phối axit citric để làm hệ đệm giữ pH ổn định."),
    # Chống oxy hoá, hoạt chất
    v13("ing_tocopheryl_acetate", "Vitamin E acetat", "Tocopheryl acetate", "Tocopheryl Acetate", ["active", "antioxidant"], "oil", 0.1, 2, "plant_or_synthetic",
        notes="Bền hơn tocopherol nhưng chống ôi dầu kém hơn; thêm khi dưới 60 °C."),
    v13("ing_ascorbyl_palmitate", "Ascorbyl palmitate", "Ascorbyl palmitate", "Ascorbyl Palmitate", ["antioxidant"], "oil", 0.01, 0.2, "synthetic"),
    v13("ing_bisabolol", "Bisabolol", "Bisabolol", "Bisabolol", ["active"], "cool_down", 0.1, 1, "plant_or_synthetic"),
    v13("ing_caffeine", "Caffeine", "Caffeine", "Caffeine", ["active"], "water", 0.5, 3, "synthetic", notes="Hoà trong nước ấm; tan kém ở nồng độ cao."),
    v13("ing_ceramide_np", "Ceramide NP", "Ceramide NP", "Ceramide NP", ["active"], "oil", 0.05, 1, "fermented",
        notes="Hoà tan hoàn toàn trong pha dầu nóng rồi mới nhũ hoá, tránh kết tinh."),
    v13("ing_sodium_ascorbyl_phosphate", "Natri ascorbyl phosphat (SAP)", "Sodium ascorbyl phosphate", "Sodium Ascorbyl Phosphate", ["active", "antioxidant"], "cool_down", 1, 5, "synthetic",
        notes="Dẫn xuất vitamin C bền; giữ pH khoảng 6–7."),
    v13("ing_ethyl_ascorbic_acid", "3-O-Ethyl ascorbic acid", "3-O-Ethyl ascorbic acid", "3-O-Ethyl Ascorbic Acid", ["active", "antioxidant"], "cool_down", 0.5, 3, "synthetic"),
    v13("ing_ascorbyl_glucoside", "Ascorbyl glucoside", "Ascorbyl glucoside", "Ascorbyl Glucoside", ["active", "antioxidant"], "cool_down", 0.5, 2, "synthetic"),
    v13("ing_mandelic_acid", "Axit mandelic", "Mandelic acid", "Mandelic Acid", ["active", "exfoliant"], "water", 2, 10, "synthetic",
        notes="AHA phân tử lớn, dịu hơn axit glycolic; chỉnh pH sau cùng và dùng kem chống nắng ban ngày."),
    v13("ing_ectoin", "Ectoin", "Ectoin", "Ectoin", ["active"], "water", 0.1, 2, "fermented"),
    v13("ing_bakuchiol", "Bakuchiol", "Bakuchiol", "Bakuchiol", ["active"], "oil", 0.5, 2, "plant"),
    v13("ing_madecassoside", "Madecassoside (hoạt chất rau má)", "Madecassoside", "Madecassoside", ["active"], "cool_down", 0.05, 0.5, "plant"),
    v13("ing_zinc_gluconate", "Kẽm gluconat", "Zinc gluconate", "Zinc Gluconate", ["active"], "water", 0.1, 1, "synthetic"),
    # Chiết xuất, nước cất
    v13("ing_chamomile_extract", "Chiết xuất cúc La Mã", "Chamomile extract", "Chamomilla Recutita Flower Extract", ["botanical_extract"], "cool_down", 0.1, 3, "plant"),
    v13("ing_oat_extract", "Chiết xuất yến mạch", "Oat kernel extract", "Avena Sativa Kernel Extract", ["botanical_extract"], "cool_down", 0.5, 3, "plant"),
    v13("ing_licorice_extract", "Chiết xuất rễ cam thảo", "Licorice root extract", "Glycyrrhiza Inflata Root Extract", ["botanical_extract", "active"], "cool_down", 0.05, 0.5, "plant"),
    v13("ing_rose_water", "Nước cất hoa hồng", "Rose flower water", "Rosa Damascena Flower Water", ["solvent", "botanical_extract"], "water", 5, 90, "plant",
        notes="Thay một phần nước; dễ nhiễm khuẩn, vẫn cần chất bảo quản."),
    v13("ing_aloe_powder", "Bột nha đam cô đặc", "Aloe leaf juice powder", "Aloe Barbadensis Leaf Juice Powder", ["botanical_extract", "humectant"], "water", 0.1, 1, "plant",
        notes="Bột cô đặc: 0,5% thường tương đương khoảng 100 phần nước nha đam (theo tỉ lệ cô đặc của nhà cung cấp)."),
]
ingredients += V13
ING.update({i["id"]: i for i in V13})
# v1.4: thêm 186 nguyên liệu từ danh mục INCI (CosIng) có hướng dẫn dùng biên tập trong data/catalog/catalog_guides.csv.
# Bỏ qua chất có trong Phụ lục II–VI của EU, chất màu, lọc UV, hương liệu, tinh dầu. Tên tiếng Việt và ghi chú do dự án viết.
V14 = [
    v13('ing_rosa_rubiginosa_oil', 'Dầu hạt tầm xuân Rubiginosa', 'Rosa rubiginosa seed oil', 'Rosa Rubiginosa Seed Oil', ['emollient'], 'cool_down', 1, 20, 'plant', notes='Dễ ôi: thêm khi đã nguội, kèm tocopherol.'),
    v13('ing_rosa_moschata_oil', 'Dầu hạt hồng xạ', 'Musk rose seed oil', 'Rosa Moschata Seed Oil', ['emollient'], 'cool_down', 1, 10, 'plant', notes='Dễ ôi: thêm khi đã nguội, kèm tocopherol.'),
    v13('ing_kukui_oil', 'Dầu hạt lai (kukui)', 'Kukui nut oil', 'Aleurites Moluccanus Seed Oil', ['emollient'], 'oil', 1, 20, 'plant', allergens=['tree_nut']),
    v13('ing_pracaxi_oil', 'Dầu pracaxi', 'Pracaxi oil', 'Pentaclethra Macroloba Seed Oil', ['emollient'], 'oil', 1, 10, 'plant'),
    v13('ing_walnut_oil', 'Dầu óc chó', 'Walnut oil', 'Juglans Regia Seed Oil', ['emollient'], 'oil', 1, 15, 'plant', notes='Nguồn gốc hạt cây: cảnh báo người dị ứng hạt.', allergens=['tree_nut']),
    v13('ing_cranberry_seed_oil', 'Dầu hạt nam việt quất', 'Cranberry seed oil', 'Vaccinium Macrocarpon Seed Oil', ['emollient', 'antioxidant'], 'oil', 1, 10, 'plant'),
    v13('ing_raspberry_seed_oil', 'Dầu hạt mâm xôi', 'Red raspberry seed oil', 'Rubus Idaeus Seed Oil', ['emollient'], 'cool_down', 1, 10, 'plant', notes='Không phải chất chống nắng dù hay bị quảng cáo như vậy.'),
    v13('ing_passionfruit_oil', 'Dầu hạt chanh dây', 'Passion fruit seed oil', 'Passiflora Edulis Seed Oil', ['emollient'], 'oil', 1, 15, 'plant'),
    v13('ing_plum_kernel_oil', 'Dầu nhân hạt mận', 'Plum kernel oil', 'Prunus Domestica Seed Oil', ['emollient'], 'oil', 1, 15, 'plant'),
    v13('ing_peach_kernel_oil', 'Dầu nhân hạt đào', 'Peach kernel oil', 'Prunus Persica Kernel Oil', ['emollient'], 'oil', 1, 20, 'plant'),
    v13('ing_cherry_kernel_oil', 'Dầu nhân hạt anh đào', 'Cherry kernel oil', 'Prunus Cerasus Seed Oil', ['emollient'], 'oil', 1, 15, 'plant'),
    v13('ing_buriti_oil', 'Dầu buriti', 'Buriti fruit oil', 'Mauritia Flexuosa Fruit Oil', ['emollient', 'antioxidant'], 'oil', 0.5, 5, 'plant', notes='Màu cam đậm, dùng lượng nhỏ.'),
    v13('ing_oat_oil', 'Dầu yến mạch', 'Oat kernel oil', 'Avena Sativa Kernel Oil', ['emollient'], 'oil', 1, 10, 'plant', allergens=['gluten']),
    v13('ing_rapeseed_oil', 'Dầu hạt cải', 'Rapeseed oil', 'Brassica Campestris Seed Oil', ['emollient'], 'oil', 1, 20, 'plant'),
    v13('ing_canola_oil', 'Dầu canola', 'Canola oil', 'Canola Oil', ['emollient'], 'oil', 1, 30, 'plant'),
    v13('ing_blueberry_seed_oil', 'Dầu hạt việt quất', 'Blueberry seed oil', 'Vaccinium Corymbosum Seed Oil', ['emollient'], 'oil', 1, 10, 'plant'),
    v13('ing_high_oleic_sunflower_oil', 'Dầu hướng dương giàu oleic', 'High-oleic sunflower oil', 'Helianthus Annuus Hybrid Oil', ['emollient'], 'oil', 1, 30, 'plant', notes='Bền oxy hoá hơn dầu hướng dương thường.'),
    v13('ing_shea_oil', 'Dầu shea (phần lỏng)', 'Shea oil', 'Butyrospermum Parkii Oil', ['emollient'], 'oil', 1, 20, 'plant'),
    v13('ing_illipe_butter', 'Bơ illipe', 'Illipe butter', 'Shorea Stenoptera Seed Butter', ['butter', 'emollient'], 'oil', 2, 20, 'plant', notes='Cứng, hợp son dưỡng và bánh bơ.'),
    v13('ing_sal_butter', 'Bơ sal', 'Sal butter', 'Shorea Robusta Seed Butter', ['butter', 'emollient'], 'oil', 2, 20, 'plant'),
    v13('ing_olive_unsaponifiables', 'Phần không xà phòng hoá của dầu ô liu', 'Olive oil unsaponifiables', 'Olea Europaea Oil Unsaponifiables', ['emollient'], 'oil', 0.5, 3, 'plant'),
    v13('ing_jojoba_esters', 'Este jojoba', 'Jojoba esters', 'Jojoba Esters', ['emollient'], 'oil', 1, 10, 'plant_derived_modified'),
    v13('ing_candelilla_wax', 'Sáp candelilla', 'Candelilla wax', 'Candelilla Cera', ['wax', 'thickener'], 'oil', 2, 15, 'plant', notes='Thay sáp ong cho công thức thuần chay; dùng khoảng một nửa lượng sáp ong.'),
    v13('ing_sunflower_wax', 'Sáp hướng dương', 'Sunflower wax', 'Helianthus Annuus Seed Cera', ['wax', 'thickener'], 'oil', 1, 10, 'plant'),
    v13('ing_japan_wax', 'Sáp quả sơn (Japan wax)', 'Japan wax', 'Rhus Succedanea Fruit Cera', ['wax', 'thickener'], 'oil', 1, 10, 'plant'),
    v13('ing_mimosa_wax', 'Sáp hoa mimosa', 'Mimosa flower wax', 'Acacia Decurrens Flower Cera', ['wax'], 'oil', 0.5, 5, 'plant', notes='Có mùi hoa, chứa thành phần hương tự nhiên.'),
    v13('ing_lanolin', 'Lanolin (mỡ lông cừu)', 'Lanolin', 'Lanolin', ['emollient'], 'oil', 1, 20, 'animal', notes='Không thuần chay; một số người dị ứng lanolin.'),
    v13('ing_isononyl_isononanoate', 'Este isononyl isononanoat', 'Isononyl isononanoate', 'Isononyl Isononanoate', ['emollient'], 'oil', 1, 15, 'synthetic'),
    v13('ing_cetearyl_ethylhexanoate', 'Este cetearyl ethylhexanoat', 'Cetearyl ethylhexanoate', 'Cetearyl Ethylhexanoate', ['emollient'], 'oil', 1, 15, 'synthetic'),
    v13('ing_ethylhexyl_stearate', 'Este ethylhexyl stearat', 'Ethylhexyl stearate', 'Ethylhexyl Stearate', ['emollient'], 'oil', 1, 15, 'synthetic'),
    v13('ing_cetyl_palmitate', 'Sáp este cetyl palmitat', 'Cetyl palmitate', 'Cetyl Palmitate', ['emollient', 'thickener'], 'oil', 0.5, 5, 'plant_or_synthetic'),
    v13('ing_myristyl_myristate', 'Este myristyl myristat', 'Myristyl myristate', 'Myristyl Myristate', ['emollient', 'thickener'], 'oil', 1, 5, 'plant_or_synthetic'),
    v13('ing_dicaprylyl_ether', 'Dicaprylyl ether', 'Dicaprylyl ether', 'Dicaprylyl Ether', ['emollient'], 'oil', 2, 15, 'synthetic'),
    v13('ing_diisopropyl_sebacate', 'Diisopropyl sebacat', 'Diisopropyl sebacate', 'Diisopropyl Sebacate', ['emollient'], 'oil', 1, 10, 'synthetic'),
    v13('ing_hexyl_laurate', 'Este hexyl laurat', 'Hexyl laurate', 'Hexyl Laurate', ['emollient'], 'oil', 1, 10, 'synthetic'),
    v13('ing_isoamyl_laurate', 'Este isoamyl laurat (thay silicone)', 'Isoamyl laurate', 'Isoamyl Laurate', ['emollient'], 'oil', 1, 15, 'plant_derived_modified'),
    v13('ing_isoamyl_cocoate', 'Este isoamyl cocoat', 'Isoamyl cocoate', 'Isoamyl Cocoate', ['emollient'], 'oil', 1, 15, 'plant_derived_modified'),
    v13('ing_caprylyl_caprylate', 'Este caprylyl caprylat', 'Caprylyl caprylate', 'Caprylyl Caprylate', ['emollient'], 'oil', 1, 10, 'plant_derived_modified'),
    v13('ing_ethylhexyl_olivate', 'Este ethylhexyl olivat', 'Ethylhexyl olivate', 'Ethylhexyl Olivate', ['emollient'], 'oil', 1, 10, 'plant_derived_modified'),
    v13('ing_shea_ethyl_esters', 'Este ethyl của bơ shea', 'Shea butter ethyl esters', 'Shea Butter Ethyl Esters', ['emollient'], 'oil', 1, 10, 'plant_derived_modified'),
    v13('ing_diisostearyl_malate', 'Diisostearyl malat', 'Diisostearyl malate', 'Diisostearyl Malate', ['emollient'], 'oil', 5, 30, 'synthetic', notes='Tạo độ bóng cho son.'),
    v13('ing_triheptanoin', 'Triheptanoin', 'Triheptanoin', 'Triheptanoin', ['emollient'], 'oil', 1, 10, 'plant_or_synthetic'),
    v13('ing_propanediol_dicaprylate', 'Propanediol dicaprylat', 'Propanediol dicaprylate', 'Propanediol Dicaprylate', ['emollient'], 'oil', 1, 10, 'plant_derived_modified'),
    v13('ing_decyl_oleate', 'Este decyl oleat', 'Decyl oleate', 'Decyl Oleate', ['emollient'], 'oil', 1, 15, 'plant_or_synthetic'),
    v13('ing_cetyl_ethylhexanoate', 'Este cetyl ethylhexanoat', 'Cetyl ethylhexanoate', 'Cetyl Ethylhexanoate', ['emollient'], 'oil', 1, 15, 'synthetic'),
    v13('ing_diisopropyl_adipate', 'Diisopropyl adipat', 'Diisopropyl adipate', 'Diisopropyl Adipate', ['emollient'], 'oil', 1, 10, 'synthetic'),
    v13('ing_c1315_alkane', 'C13-15 alkane (thay silicone)', 'C13-15 alkane', 'C13-15 Alkane', ['emollient'], 'oil', 1, 20, 'plant_derived_modified'),
    v13('ing_coconut_alkanes', 'Alkane dừa (thay silicone)', 'Coconut alkanes', 'Coconut Alkanes', ['emollient'], 'oil', 1, 20, 'plant_derived_modified'),
    v13('ing_amodimethicone', 'Amodimethicone', 'Amodimethicone', 'Amodimethicone', ['conditioning'], 'cool_down', 0.5, 3, 'synthetic', notes='Silicone dưỡng tóc, bám vào phần tóc hư tổn.'),
    v13('ing_palmitic_acid', 'Axit palmitic', 'Palmitic acid', 'Palmitic Acid', ['co_emulsifier', 'thickener'], 'oil', 1, 10, 'plant_or_synthetic'),
    v13('ing_oleic_acid', 'Axit oleic', 'Oleic acid', 'Oleic Acid', ['emollient'], 'oil', 0.5, 5, 'plant_or_synthetic'),
    v13('ing_linoleic_acid', 'Axit linoleic', 'Linoleic acid', 'Linoleic Acid', ['emollient', 'active'], 'oil', 0.1, 2, 'plant'),
    v13('ing_myristyl_alcohol', 'Cồn béo myristyl', 'Myristyl alcohol', 'Myristyl Alcohol', ['co_emulsifier', 'thickener'], 'oil', 0.5, 3, 'plant_or_synthetic'),
    v13('ing_propylene_glycol', 'Propylene glycol', 'Propylene glycol', 'Propylene Glycol', ['humectant', 'solvent'], 'water', 1, 10, 'synthetic'),
    v13('ing_xylitol', 'Xylitol', 'Xylitol', 'Xylitol', ['humectant'], 'water', 1, 5, 'plant_derived_modified'),
    v13('ing_hyaluronic_acid', 'Axit hyaluronic', 'Hyaluronic acid', 'Hyaluronic Acid', ['humectant'], 'water', 0.05, 1, 'fermented'),
    v13('ing_hydrolyzed_sodium_hyaluronate', 'HA thuỷ phân (phân tử thấp)', 'Hydrolyzed sodium hyaluronate', 'Hydrolyzed Sodium Hyaluronate', ['humectant'], 'water', 0.01, 0.5, 'fermented'),
    v13('ing_sodium_acetylated_hyaluronate', 'HA acetyl hoá', 'Sodium acetylated hyaluronate', 'Sodium Acetylated Hyaluronate', ['humectant'], 'water', 0.01, 0.1, 'fermented'),
    v13('ing_saccharide_isomerate', 'Saccharide isomerate', 'Saccharide isomerate', 'Saccharide Isomerate', ['humectant'], 'water', 1, 5, 'plant_derived_modified'),
    v13('ing_erythritol', 'Erythritol', 'Erythritol', 'Erythritol', ['humectant'], 'water', 0.5, 5, 'fermented'),
    v13('ing_diglycerin', 'Diglycerin', 'Diglycerin', 'Diglycerin', ['humectant'], 'water', 1, 5, 'plant_or_synthetic'),
    v13('ing_hydroxyethyl_urea', 'Hydroxyethyl urea', 'Hydroxyethyl urea', 'Hydroxyethyl Urea', ['humectant'], 'water', 1, 10, 'synthetic'),
    v13('ing_isopentyldiol', 'Isopentyldiol', 'Isopentyldiol', 'Isopentyldiol', ['humectant', 'solvent'], 'water', 1, 5, 'synthetic'),
    v13('ing_methylpropanediol', 'Methylpropanediol', 'Methylpropanediol', 'Methylpropanediol', ['solvent', 'humectant'], 'water', 1, 10, 'synthetic'),
    v13('ing_beta_glucan', 'Beta-glucan', 'Beta-glucan', 'Beta-Glucan', ['humectant', 'active'], 'water', 0.1, 2, 'plant'),
    v13('ing_tremella_extract', 'Chiết xuất nấm tuyết', 'Snow mushroom extract', 'Tremella Fuciformis Sporocarp Extract', ['botanical_extract', 'humectant'], 'water', 0.1, 3, 'plant'),
    v13('ing_biosaccharide_gum1', 'Biosaccharide gum-1', 'Biosaccharide gum-1', 'Biosaccharide Gum-1', ['humectant'], 'water', 1, 5, 'fermented'),
    v13('ing_carrageenan', 'Carrageenan (rong sụn)', 'Carrageenan', 'Carrageenan', ['thickener'], 'water', 0.2, 1.5, 'plant'),
    v13('ing_hpmc', 'HPMC (hydroxypropyl methylcellulose)', 'Hydroxypropyl methylcellulose', 'Hydroxypropyl Methylcellulose', ['thickener'], 'water', 0.2, 2, 'plant_derived_modified'),
    v13('ing_algin', 'Alginat (natri alginat)', 'Algin', 'Algin', ['thickener'], 'water', 0.5, 3, 'plant'),
    v13('ing_pectin', 'Pectin', 'Pectin', 'Pectin', ['thickener'], 'water', 0.2, 2, 'plant'),
    v13('ing_konjac_powder', 'Bột nưa (konjac)', 'Konjac root powder', 'Amorphophallus Konjac Root Powder', ['thickener'], 'water', 0.5, 5, 'plant'),
    v13('ing_aristoflex_avc', 'Ammonium acryloyldimethyltaurate (gel nhanh)', 'Ammonium polyacryloyldimethyl taurate', 'Ammonium Polyacryloyldimethyl Taurate', ['thickener'], 'water', 0.3, 2, 'synthetic'),
    v13('ing_hectorite', 'Đất sét hectorit', 'Hectorite', 'Hectorite', ['thickener'], 'water', 0.5, 3, 'mineral'),
    v13('ing_magnesium_sulfate', 'Muối Epsom (magie sulfat)', 'Epsom salt', 'Magnesium Sulfate', ['thickener'], 'solid', 0.5, 1, 'mineral', notes='Dùng làm muối tắm; trong nhũ tương nước trong dầu giúp ổn định.'),
    v13('ing_sea_salt', 'Muối biển', 'Sea salt', 'Sea Salt', ['exfoliant'], 'solid', 1, 50, 'mineral'),
    v13('ing_silica', 'Silica (bột mịn)', 'Silica', 'Silica', ['thickener'], 'solid', 0.5, 10, 'mineral', notes='Bột rất mịn: đeo khẩu trang khi cân.'),
    v13('ing_arrowroot_powder', 'Bột hoàng tinh (arrowroot)', 'Arrowroot powder', 'Maranta Arundinacea Root Powder', ['thickener'], 'solid', 1, 20, 'plant'),
    v13('ing_rice_powder', 'Bột gạo', 'Rice powder', 'Oryza Sativa Powder', ['thickener'], 'solid', 1, 20, 'plant'),
    v13('ing_oat_flour', 'Bột yến mạch', 'Oat flour', 'Avena Sativa Kernel Flour', ['botanical_extract'], 'solid', 1, 10, 'plant', allergens=['gluten']),
    v13('ing_colloidal_oatmeal', 'Yến mạch keo', 'Colloidal oatmeal', 'Colloidal Oatmeal', ['active', 'botanical_extract'], 'water', 1, 5, 'plant', allergens=['gluten']),
    v13('ing_illite_clay', 'Đất sét xanh (illit)', 'Green clay (illite)', 'Illite', ['thickener'], 'solid', 10, 50, 'mineral'),
    v13('ing_rhassoul_clay', 'Đất sét rhassoul', 'Rhassoul clay', 'Moroccan Lava Clay', ['thickener'], 'solid', 10, 50, 'mineral'),
    v13('ing_walnut_shell_powder', 'Bột vỏ óc chó', 'Walnut shell powder', 'Juglans Regia Shell Powder', ['exfoliant'], 'solid', 1, 5, 'plant', notes='Hạt cứng: chỉ dùng cho cơ thể, không chà mặt.', allergens=['tree_nut']),
    v13('ing_apricot_seed_powder', 'Bột hạt mơ', 'Apricot seed powder', 'Prunus Armeniaca Seed Powder', ['exfoliant'], 'solid', 1, 5, 'plant', notes='Hạt cứng: chỉ dùng cho cơ thể, không chà mặt.'),
    v13('ing_pumice', 'Bột đá bọt', 'Pumice', 'Pumice', ['exfoliant'], 'solid', 2, 20, 'mineral', notes='Chỉ dùng cho bàn tay, bàn chân.'),
    v13('ing_coffee_powder', 'Bột cà phê', 'Coffee powder', 'Coffea Arabica Seed Powder', ['exfoliant'], 'solid', 5, 30, 'plant'),
    v13('ing_bamboo_powder', 'Bột thân tre', 'Bamboo stem powder', 'Bambusa Arundinacea Stem Powder', ['exfoliant'], 'solid', 0.5, 5, 'plant'),
    v13('ing_irish_moss_powder', 'Bột rêu Ireland (sea moss)', 'Irish moss powder', 'Chondrus Crispus Powder', ['thickener'], 'water', 0.5, 5, 'plant'),
    v13('ing_potassium_cetyl_phosphate', 'Kali cetyl phosphat', 'Potassium cetyl phosphate', 'Potassium Cetyl Phosphate', ['emulsifier'], 'oil', 0.5, 3, 'synthetic'),
    v13('ing_pg3_diisostearate', 'Polyglyceryl-3 diisostearat (nhũ nước trong dầu)', 'Polyglyceryl-3 diisostearate', 'Polyglyceryl-3 Diisostearate', ['emulsifier'], 'oil', 1, 5, 'plant_derived_modified'),
    v13('ing_pg2_dipolyhydroxystearate', 'Polyglyceryl-2 dipolyhydroxystearat (nhũ nước trong dầu)', 'Polyglyceryl-2 dipolyhydroxystearate', 'Polyglyceryl-2 Dipolyhydroxystearate', ['emulsifier'], 'oil', 1, 4, 'plant_derived_modified'),
    v13('ing_sodium_stearoyl_lactylate', 'Natri stearoyl lactylat', 'Sodium stearoyl lactylate', 'Sodium Stearoyl Lactylate', ['co_emulsifier', 'emulsifier'], 'oil', 0.5, 3, 'plant_derived_modified'),
    v13('ing_methyl_glucose_sesquistearate', 'Methyl glucose sesquistearat', 'Methyl glucose sesquistearate', 'Methyl Glucose Sesquistearate', ['emulsifier'], 'oil', 1, 3, 'plant_derived_modified'),
    v13('ing_pg6_distearate', 'Polyglyceryl-6 distearat', 'Polyglyceryl-6 distearate', 'Polyglyceryl-6 Distearate', ['emulsifier'], 'oil', 1, 4, 'plant_derived_modified'),
    v13('ing_sucrose_cocoate', 'Sucrose cocoat', 'Sucrose cocoate', 'Sucrose Cocoate', ['emulsifier', 'surfactant'], 'water', 0.5, 5, 'plant_derived_modified'),
    v13('ing_polysorbate60', 'Polysorbate 60', 'Polysorbate 60', 'Polysorbate 60', ['emulsifier'], 'water', 0.5, 5, 'synthetic'),
    v13('ing_pg10_laurate', 'Polyglyceryl-10 laurat (chất hoà tan)', 'Polyglyceryl-10 laurate', 'Polyglyceryl-10 Laurate', ['emulsifier'], 'cool_down', 1, 5, 'plant_derived_modified'),
    v13('ing_pg6_caprylate', 'Polyglyceryl-6 caprylat (chất hoà tan)', 'Polyglyceryl-6 caprylate', 'Polyglyceryl-6 Caprylate', ['emulsifier'], 'cool_down', 1, 5, 'plant_derived_modified'),
    v13('ing_caprylyl_capryl_glucoside', 'Caprylyl/capryl glucoside', 'Caprylyl/capryl glucoside', 'Caprylyl/Capryl Glucoside', ['surfactant', 'emulsifier'], 'water', 1, 10, 'plant_derived_modified'),
    v13('ing_sles', 'SLES (natri laureth sulfat)', 'Sodium laureth sulfate', 'Sodium Laureth Sulfate', ['surfactant'], 'water', 5, 15, 'synthetic', notes='Phối với betaine để dịu hơn.'),
    v13('ing_sls', 'SLS (natri lauryl sulfat)', 'Sodium lauryl sulfate', 'Sodium Lauryl Sulfate', ['surfactant'], 'water', 1, 12, 'synthetic', notes='Tẩy rửa mạnh: không hợp da nhạy cảm; bột mịn gây kích ứng đường thở khi cân.'),
    v13('ing_aos', 'Natri C14-16 olefin sulfonat (AOS)', 'Sodium C14-16 olefin sulfonate', 'Sodium C14-16 Olefin Sulfonate', ['surfactant'], 'water', 5, 15, 'synthetic'),
    v13('ing_sodium_coco_sulfate', 'Natri coco-sulfat', 'Sodium coco-sulfate', 'Sodium Coco-Sulfate', ['surfactant'], 'solid', 5, 15, 'plant_derived_modified'),
    v13('ing_sodium_methyl_cocoyl_taurate', 'Natri methyl cocoyl taurat', 'Sodium methyl cocoyl taurate', 'Sodium Methyl Cocoyl Taurate', ['surfactant'], 'water', 3, 15, 'plant_derived_modified'),
    v13('ing_disodium_cocoamphodiacetate', 'Dinatri cocoamphodiacetat', 'Disodium cocoamphodiacetate', 'Disodium Cocoamphodiacetate', ['surfactant'], 'water', 2, 10, 'plant_derived_modified'),
    v13('ing_cocamidopropyl_hydroxysultaine', 'Cocamidopropyl hydroxysultaine', 'Cocamidopropyl hydroxysultaine', 'Cocamidopropyl Hydroxysultaine', ['surfactant'], 'water', 2, 10, 'plant_derived_modified'),
    v13('ing_sodium_lauroyl_isethionate', 'Natri lauroyl isethionat (SLI)', 'Sodium lauroyl isethionate', 'Sodium Lauroyl Isethionate', ['surfactant'], 'solid', 5, 50, 'plant_derived_modified'),
    v13('ing_sodium_cocoyl_glycinate', 'Natri cocoyl glycinat', 'Sodium cocoyl glycinate', 'Sodium Cocoyl Glycinate', ['surfactant'], 'water', 3, 15, 'plant_derived_modified'),
    v13('ing_disodium_laureth_sulfosuccinate', 'Dinatri laureth sulfosuccinat', 'Disodium laureth sulfosuccinate', 'Disodium Laureth Sulfosuccinate', ['surfactant'], 'water', 2, 10, 'synthetic'),
    v13('ing_disodium_lauryl_sulfosuccinate', 'Dinatri lauryl sulfosuccinat', 'Disodium lauryl sulfosuccinate', 'Disodium Lauryl Sulfosuccinate', ['surfactant'], 'solid', 3, 15, 'synthetic', notes='Hay dùng trong bom tắm, thanh tạo bọt.'),
    v13('ing_slsa', 'Natri lauryl sulfoacetat (SLSA)', 'Sodium lauryl sulfoacetate', 'Sodium Lauryl Sulfoacetate', ['surfactant'], 'solid', 3, 15, 'synthetic', notes='Bột mịn: đeo khẩu trang khi cân.'),
    v13('ing_sodium_lauroamphoacetate', 'Natri lauroamphoacetat', 'Sodium lauroamphoacetate', 'Sodium Lauroamphoacetate', ['surfactant'], 'water', 3, 15, 'plant_derived_modified'),
    v13('ing_potassium_cocoate', 'Xà phòng kali dầu dừa (xà phòng lỏng)', 'Potassium cocoate', 'Potassium Cocoate', ['surfactant'], 'water', 10, 40, 'plant_derived_modified', notes='pH kiềm (khoảng 9–10), không chỉnh xuống axit được.'),
    v13('ing_sodium_olivate', 'Xà phòng natri dầu ô liu', 'Sodium olivate', 'Sodium Olivate', ['surfactant'], 'solid', 10, 40, 'plant_derived_modified'),
    v13('ing_sodium_cocoate', 'Xà phòng natri dầu dừa', 'Sodium cocoate', 'Sodium Cocoate', ['surfactant'], 'solid', 10, 40, 'plant_derived_modified'),
    v13('ing_quillaja_extract', 'Chiết xuất vỏ quillaja (saponin)', 'Quillaja bark extract', 'Quillaja Saponaria Bark Extract', ['surfactant', 'botanical_extract'], 'water', 0.5, 5, 'plant'),
    v13('ing_soapwort_extract', 'Chiết xuất cỏ xà phòng', 'Soapwort leaf extract', 'Saponaria Officinalis Leaf Extract', ['surfactant', 'botanical_extract'], 'water', 0.5, 5, 'plant'),
    v13('ing_shikakai_extract', 'Chiết xuất quả shikakai', 'Shikakai fruit extract', 'Acacia Concinna Fruit Extract', ['surfactant', 'botanical_extract'], 'water', 0.5, 5, 'plant'),
    v13('ing_guar_hpc', 'Guar cation (guar hydroxypropyltrimonium chloride)', 'Guar hydroxypropyltrimonium chloride', 'Guar Hydroxypropyltrimonium Chloride', ['conditioning', 'thickener'], 'water', 0.1, 0.5, 'plant_derived_modified'),
    v13('ing_stearamidopropyl_dimethylamine', 'Stearamidopropyl dimethylamine', 'Stearamidopropyl dimethylamine', 'Stearamidopropyl Dimethylamine', ['conditioning', 'emulsifier'], 'oil', 0.5, 3, 'synthetic', notes='Cần axit (lactic, citric) để chuyển sang dạng cation.'),
    v13('ing_hydrolyzed_silk', 'Lụa thuỷ phân', 'Hydrolyzed silk', 'Hydrolyzed Silk', ['conditioning', 'humectant'], 'cool_down', 0.1, 2, 'animal'),
    v13('ing_hydrolyzed_collagen', 'Collagen thuỷ phân', 'Hydrolyzed collagen', 'Hydrolyzed Collagen', ['conditioning', 'humectant'], 'cool_down', 0.5, 5, 'animal'),
    v13('ing_keratin', 'Keratin', 'Keratin', 'Keratin', ['conditioning'], 'cool_down', 0.1, 2, 'animal'),
    v13('ing_hydrolyzed_quinoa', 'Protein diêm mạch thuỷ phân', 'Hydrolyzed quinoa', 'Hydrolyzed Quinoa', ['conditioning'], 'cool_down', 0.1, 2, 'plant'),
    v13('ing_hydrolyzed_oats', 'Protein yến mạch thuỷ phân', 'Hydrolyzed oats', 'Hydrolyzed Oats', ['conditioning'], 'cool_down', 0.1, 2, 'plant', allergens=['gluten']),
    v13('ing_trisodium_edds', 'Trinatri EDDS (tạo phức phân huỷ sinh học)', 'Trisodium ethylenediamine disuccinate', 'Trisodium Ethylenediamine Disuccinate', ['preservative_booster'], 'water', 0.05, 0.3, 'synthetic'),
    v13('ing_sodium_gluconate', 'Natri gluconat', 'Sodium gluconate', 'Sodium Gluconate', ['preservative_booster'], 'water', 0.1, 0.5, 'fermented'),
    v13('ing_phytic_acid', 'Axit phytic', 'Phytic acid', 'Phytic Acid', ['preservative_booster', 'ph_adjuster'], 'water', 0.05, 0.2, 'plant'),
    v13('ing_malic_acid', 'Axit malic', 'Malic acid', 'Malic Acid', ['ph_adjuster', 'exfoliant'], 'water', 0.05, 1, 'plant_or_synthetic'),
    v13('ing_tartaric_acid', 'Axit tartaric', 'Tartaric acid', 'Tartaric Acid', ['ph_adjuster'], 'water', 0.05, 0.5, 'plant_or_synthetic'),
    v13('ing_glycolic_acid', 'Axit glycolic (AHA)', 'Glycolic acid', 'Glycolic Acid', ['active', 'exfoliant'], 'water', 1, 10, 'synthetic', notes='Tăng nhạy cảm với nắng: dùng kèm kem chống nắng.'),
    v13('ing_sodium_carbonate', 'Natri carbonat (soda)', 'Sodium carbonate', 'Sodium Carbonate', ['ph_adjuster'], 'water', 0.1, 5, 'mineral', notes='Kiềm mạnh: đeo găng khi pha.'),
    v13('ing_caprylhydroxamic_acid', 'Axit caprylhydroxamic', 'Caprylhydroxamic acid', 'Caprylhydroxamic Acid', ['preservative_booster'], 'cool_down', 0.1, 0.3, 'synthetic'),
    v13('ing_glyceryl_undecylenate', 'Glyceryl undecylenat', 'Glyceryl undecylenate', 'Glyceryl Undecylenate', ['preservative_booster', 'emollient'], 'oil', 0.3, 1, 'plant_derived_modified'),
    v13('ing_glyceryl_laurate', 'Glyceryl laurat', 'Glyceryl laurate', 'Glyceryl Laurate', ['preservative_booster', 'emollient'], 'oil', 0.5, 3, 'plant_derived_modified'),
    v13('ing_capryloyl_glycine', 'Capryloyl glycine', 'Capryloyl glycine', 'Capryloyl Glycine', ['active', 'preservative_booster'], 'cool_down', 0.5, 2, 'synthetic'),
    v13('ing_p_anisic_acid', 'Axit p-anisic', 'p-Anisic acid', 'p-Anisic Acid', ['preservative_booster'], 'cool_down', 0.1, 0.3, 'plant_or_synthetic'),
    v13('ing_phenethyl_alcohol', 'Phenethyl alcohol', 'Phenethyl alcohol', 'Phenethyl Alcohol', ['preservative_booster'], 'cool_down', 0.2, 1, 'synthetic', notes='Có mùi hoa hồng nhẹ.'),
    v13('ing_hexylglycerin', 'Hexylglycerin', 'Hexylglycerin', 'Hexylglycerin', ['preservative_booster', 'humectant'], 'cool_down', 0.3, 1, 'synthetic'),
    v13('ing_bht', 'BHT', 'Butylated hydroxytoluene', 'BHT', ['antioxidant'], 'oil', 0.01, 0.1, 'synthetic'),
    v13('ing_thd_ascorbate', 'Vitamin C tan trong dầu (tetrahexyldecyl ascorbat)', 'Tetrahexyldecyl ascorbate', 'Tetrahexyldecyl Ascorbate', ['active', 'antioxidant'], 'cool_down', 0.5, 3, 'synthetic'),
    v13('ing_magnesium_ascorbyl_phosphate', 'Magie ascorbyl phosphat (MAP)', 'Magnesium ascorbyl phosphate', 'Magnesium Ascorbyl Phosphate', ['active', 'antioxidant'], 'water', 0.5, 3, 'synthetic'),
    v13('ing_ferulic_acid', 'Axit ferulic', 'Ferulic acid', 'Ferulic Acid', ['antioxidant'], 'cool_down', 0.2, 1, 'plant'),
    v13('ing_resveratrol', 'Resveratrol', 'Resveratrol', 'Resveratrol', ['antioxidant', 'active'], 'cool_down', 0.1, 1, 'plant'),
    v13('ing_coenzyme_q10', 'Coenzyme Q10 (ubiquinone)', 'Coenzyme Q10', 'Ubiquinone', ['antioxidant', 'active'], 'oil', 0.03, 1, 'fermented'),
    v13('ing_glutathione', 'Glutathione', 'Glutathione', 'Glutathione', ['antioxidant', 'active'], 'cool_down', 0.1, 2, 'fermented'),
    v13('ing_alpha_lipoic_acid', 'Axit alpha-lipoic', 'Alpha-lipoic acid', 'Thioctic Acid', ['antioxidant'], 'cool_down', 0.1, 1, 'synthetic'),
    v13('ing_tetrahydrocurcumin', 'Tetrahydrocurcumin', 'Tetrahydrocurcumin', 'Tetrahydrodiferuloylmethane', ['antioxidant', 'active'], 'cool_down', 0.1, 1, 'plant_derived_modified'),
    v13('ing_tranexamic_acid', 'Axit tranexamic', 'Tranexamic acid', 'Tranexamic Acid', ['active'], 'water', 2, 3, 'synthetic'),
    v13('ing_azelaic_acid', 'Axit azelaic', 'Azelaic acid', 'Azelaic Acid', ['active'], 'water', 1, 10, 'synthetic', notes='Khó tan: cần phân tán kỹ hoặc dùng dạng muối kali azeloyl diglycinat.'),
    v13('ing_potassium_azeloyl_diglycinate', 'Kali azeloyl diglycinat', 'Potassium azeloyl diglycinate', 'Potassium Azeloyl Diglycinate', ['active'], 'water', 1, 5, 'synthetic'),
    v13('ing_acetyl_glucosamine', 'N-acetyl glucosamine', 'Acetyl glucosamine', 'Acetyl Glucosamine', ['active'], 'water', 1, 4, 'synthetic'),
    v13('ing_biotin', 'Biotin (vitamin B7)', 'Biotin', 'Biotin', ['active'], 'water', 0.01, 0.6, 'synthetic'),
    v13('ing_pro_xylane', 'Hydroxypropyl tetrahydropyrantriol', 'Hydroxypropyl tetrahydropyrantriol', 'Hydroxypropyl Tetrahydropyrantriol', ['active', 'humectant'], 'water', 0.5, 3, 'synthetic'),
    v13('ing_palmitoyl_pentapeptide4', 'Peptide palmitoyl pentapeptide-4', 'Palmitoyl pentapeptide-4', 'Palmitoyl Pentapeptide-4', ['active'], 'cool_down', 0.0002, 0.001, 'synthetic', notes='Thường bán dạng dung dịch pha sẵn; tính theo dung dịch.'),
    v13('ing_palmitoyl_tetrapeptide7', 'Peptide palmitoyl tetrapeptide-7', 'Palmitoyl tetrapeptide-7', 'Palmitoyl Tetrapeptide-7', ['active'], 'cool_down', 0.0001, 0.001, 'synthetic', notes='Thường bán dạng dung dịch pha sẵn; tính theo dung dịch.'),
    v13('ing_acetyl_octapeptide3', 'Peptide acetyl octapeptide-3', 'Acetyl octapeptide-3', 'Acetyl Octapeptide-3', ['active'], 'cool_down', 0.001, 0.01, 'synthetic', notes='Thường bán dạng dung dịch pha sẵn; tính theo dung dịch.'),
    v13('ing_ceramide_ap', 'Ceramide AP', 'Ceramide AP', 'Ceramide AP', ['active'], 'oil', 0.05, 1, 'synthetic'),
    v13('ing_ceramide_eop', 'Ceramide EOP', 'Ceramide EOP', 'Ceramide EOP', ['active'], 'oil', 0.01, 0.5, 'synthetic'),
    v13('ing_phytosterols', 'Phytosterol', 'Phytosterols', 'Phytosterols', ['emollient', 'active'], 'oil', 0.1, 1, 'plant'),
    v13('ing_dipotassium_glycyrrhizate', 'Dikali glycyrrhizat (từ cam thảo)', 'Dipotassium glycyrrhizate', 'Dipotassium Glycyrrhizate', ['active'], 'water', 0.1, 0.5, 'plant_derived_modified'),
    v13('ing_lactobionic_acid', 'Axit lactobionic (PHA)', 'Lactobionic acid', 'Lactobionic Acid', ['active', 'exfoliant'], 'water', 2, 10, 'synthetic'),
    v13('ing_snail_secretion', 'Dịch nhầy ốc sên', 'Snail secretion filtrate', 'Snail Secretion Filtrate', ['active'], 'water', 1, 50, 'animal', notes='Không thuần chay.'),
    v13('ing_galactomyces', 'Dịch lên men galactomyces', 'Galactomyces ferment filtrate', 'Galactomyces Ferment Filtrate', ['active'], 'water', 10, 90, 'fermented'),
    v13('ing_bifida_ferment', 'Dịch ly giải lên men bifida', 'Bifida ferment lysate', 'Bifida Ferment Lysate', ['active'], 'water', 1, 10, 'fermented'),
    v13('ing_rice_ferment', 'Dịch lên men gạo (sake)', 'Rice ferment filtrate', 'Rice Ferment Filtrate', ['active'], 'water', 1, 20, 'fermented'),
    v13('ing_goat_milk', 'Sữa dê', 'Goat milk', 'Goat Milk', ['active'], 'water', 1, 10, 'animal', notes='Không thuần chay; dễ hỏng: cần hệ bảo quản mạnh hoặc chỉ dùng trong xà phòng.', allergens=['milk']),
    v13('ing_menthyl_lactate', 'Menthyl lactat (tạo mát)', 'Menthyl lactate', 'Menthyl Lactate', ['active'], 'cool_down', 0.1, 1, 'synthetic'),
    v13('ing_roman_chamomile_water', 'Nước cất hoa cúc La Mã', 'Roman chamomile flower water', 'Anthemis Nobilis Flower Water', ['solvent', 'botanical_extract'], 'water', 5, 90, 'plant'),
    v13('ing_neroli_water', 'Nước cất hoa cam đắng (neroli)', 'Neroli flower water', 'Citrus Aurantium Amara Flower Water', ['solvent', 'botanical_extract'], 'water', 5, 90, 'plant'),
    v13('ing_cornflower_water', 'Nước cất hoa xa cúc lam', 'Cornflower water', 'Centaurea Cyanus Flower Water', ['solvent', 'botanical_extract'], 'water', 5, 90, 'plant'),
    v13('ing_rosemary_water', 'Nước cất lá hương thảo', 'Rosemary leaf water', 'Rosmarinus Officinalis Leaf Water', ['solvent', 'botanical_extract'], 'water', 5, 30, 'plant'),
    v13('ing_coconut_water', 'Nước dừa', 'Coconut water', 'Cocos Nucifera Fruit Juice', ['solvent', 'botanical_extract'], 'water', 1, 20, 'plant', notes='Dễ hỏng: cần hệ bảo quản đủ mạnh.'),
    v13('ing_birch_sap', 'Nhựa cây bạch dương', 'Birch sap', 'Betula Alba Juice', ['solvent', 'botanical_extract'], 'water', 5, 90, 'plant'),
    v13('ing_ginkgo_extract', 'Chiết xuất lá bạch quả', 'Ginkgo leaf extract', 'Ginkgo Biloba Leaf Extract', ['botanical_extract', 'antioxidant'], 'water', 0.1, 2, 'plant'),
    v13('ing_acai_extract', 'Chiết xuất quả açaí', 'Açaí fruit extract', 'Euterpe Oleracea Fruit Extract', ['botanical_extract', 'antioxidant'], 'water', 0.1, 2, 'plant'),
    v13('ing_lotus_extract', 'Chiết xuất hoa sen', 'Lotus flower extract', 'Nelumbo Nucifera Flower Extract', ['botanical_extract'], 'water', 0.1, 2, 'plant'),
    v13('ing_neem_leaf_extract', 'Chiết xuất lá neem', 'Neem leaf extract', 'Melia Azadirachta Leaf Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant'),
    v13('ing_rooibos_extract', 'Chiết xuất trà rooibos', 'Rooibos leaf extract', 'Aspalathus Linearis Leaf Extract', ['botanical_extract', 'antioxidant'], 'water', 0.1, 3, 'plant'),
    v13('ing_white_peony_extract', 'Chiết xuất rễ bạch thược', 'White peony root extract', 'Paeonia Albiflora Root Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant'),
    v13('ing_honeysuckle_extract', 'Chiết xuất hoa kim ngân', 'Honeysuckle flower extract', 'Lonicera Japonica Flower Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant'),
    v13('ing_carrot_root_extract', 'Chiết xuất củ cà rốt', 'Carrot root extract', 'Daucus Carota Sativa Root Extract', ['botanical_extract', 'antioxidant'], 'oil', 0.1, 3, 'plant'),
    v13('ing_nettle', 'Tầm ma', 'Nettle', 'Urtica Dioica', ['botanical_extract'], 'water', 0.1, 3, 'plant'),
    v13('ing_burdock_extract', 'Chiết xuất rễ ngưu bàng', 'Burdock root extract', 'Arctium Majus Root Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant'),
    v13('ing_bladderwrack', 'Tảo nâu Fucus', 'Bladderwrack', 'Fucus Vesiculosus', ['botanical_extract'], 'water', 0.1, 3, 'plant'),
]
ingredients += V14
ING.update({i["id"]: i for i in V14})
# v1.5: thêm 137 nguyên liệu từ danh mục INCI (CosIng) có hướng dẫn biên tập; cùng tiêu chí như v1.4.
V15 = [
    v13('ing_pg3_beeswax', 'Polyglyceryl-3 sáp ong', 'Polyglyceryl-3 beeswax', 'Polyglyceryl-3 Beeswax', ['emulsifier', 'wax'], 'oil', 1, 5, 'animal', notes='Không thuần chay.'),
    v13('ing_c1215_alkyl_lactate', 'C12-15 alkyl lactat', 'C12-15 alkyl lactate', 'C12-15 Alkyl Lactate', ['emollient'], 'oil', 1, 5, 'synthetic'),
    v13('ing_isopropyl_isostearate', 'Isopropyl isostearat', 'Isopropyl isostearate', 'Isopropyl Isostearate', ['emollient'], 'oil', 1, 10, 'synthetic'),
    v13('ing_isostearyl_isostearate', 'Isostearyl isostearat', 'Isostearyl isostearate', 'Isostearyl Isostearate', ['emollient'], 'oil', 1, 10, 'synthetic'),
    v13('ing_ethylhexyl_cocoate', 'Ethylhexyl cocoat', 'Ethylhexyl cocoate', 'Ethylhexyl Cocoate', ['emollient'], 'oil', 1, 10, 'plant_derived_modified'),
    v13('ing_neopentyl_glycol_diheptanoate', 'Neopentyl glycol diheptanoat (thay silicone)', 'Neopentyl glycol diheptanoate', 'Neopentyl Glycol Diheptanoate', ['emollient'], 'oil', 1, 10, 'plant_derived_modified'),
    v13('ing_diheptyl_succinate', 'Diheptyl succinat (thay silicone)', 'Diheptyl succinate', 'Diheptyl Succinate', ['emollient'], 'oil', 1, 10, 'plant_derived_modified'),
    v13('ing_ethylhexyl_isononanoate', 'Ethylhexyl isononanoat', 'Ethylhexyl isononanoate', 'Ethylhexyl Isononanoate', ['emollient'], 'oil', 1, 15, 'synthetic'),
    v13('ing_diethylhexyl_carbonate', 'Diethylhexyl carbonat', 'Diethylhexyl carbonate', 'Diethylhexyl Carbonate', ['emollient'], 'oil', 1, 10, 'synthetic'),
    v13('ing_isodecyl_neopentanoate', 'Isodecyl neopentanoat', 'Isodecyl neopentanoate', 'Isodecyl Neopentanoate', ['emollient'], 'oil', 1, 10, 'synthetic'),
    v13('ing_lauryl_laurate', 'Lauryl laurat', 'Lauryl laurate', 'Lauryl Laurate', ['emollient', 'thickener'], 'oil', 1, 5, 'plant_derived_modified'),
    v13('ing_decyl_cocoate', 'Decyl cocoat', 'Decyl cocoate', 'Decyl Cocoate', ['emollient'], 'oil', 1, 10, 'plant_derived_modified'),
    v13('ing_propylheptyl_caprylate', 'Propylheptyl caprylat', 'Propylheptyl caprylate', 'Propylheptyl Caprylate', ['emollient'], 'oil', 1, 15, 'synthetic'),
    v13('ing_phenyl_trimethicone', 'Phenyl trimethicone', 'Phenyl trimethicone', 'Phenyl Trimethicone', ['emollient', 'conditioning'], 'oil', 1, 10, 'synthetic', notes='Silicone tạo độ bóng cho tóc.'),
    v13('ing_caprylyl_methicone', 'Caprylyl methicone', 'Caprylyl methicone', 'Caprylyl Methicone', ['emollient'], 'oil', 1, 10, 'synthetic'),
    v13('ing_polyglycerin3', 'Polyglycerin-3', 'Polyglycerin-3', 'Polyglycerin-3', ['humectant'], 'water', 1, 5, 'plant_or_synthetic'),
    v13('ing_glycereth26', 'Glycereth-26', 'Glycereth-26', 'Glycereth-26', ['humectant'], 'water', 1, 5, 'synthetic'),
    v13('ing_cationic_hyaluronate', 'HA cation (hydroxypropyltrimonium hyaluronat)', 'Hydroxypropyltrimonium hyaluronate', 'Hydroxypropyltrimonium Hyaluronate', ['humectant', 'conditioning'], 'water', 0.01, 0.2, 'fermented'),
    v13('ing_sodium_hyaluronate_crosspolymer', 'HA liên kết chéo', 'Sodium hyaluronate crosspolymer', 'Sodium Hyaluronate Crosspolymer', ['humectant'], 'water', 0.01, 0.5, 'fermented'),
    v13('ing_glycogen', 'Glycogen', 'Glycogen', 'Glycogen', ['humectant'], 'water', 0.1, 2, 'plant_or_synthetic'),
    v13('ing_serine', 'Serin (axit amin)', 'Serine', 'Serine', ['humectant'], 'water', 0.05, 1, 'fermented'),
    v13('ing_proline', 'Prolin (axit amin)', 'Proline', 'Proline', ['humectant'], 'water', 0.05, 1, 'fermented'),
    v13('ing_glycine', 'Glycin (axit amin)', 'Glycine', 'Glycine', ['humectant'], 'water', 0.1, 2, 'synthetic'),
    v13('ing_alanine', 'Alanin (axit amin)', 'Alanine', 'Alanine', ['humectant'], 'water', 0.05, 1, 'fermented'),
    v13('ing_polyacrylate_crosspolymer6', 'Polyacrylate crosspolymer-6 (gel bền điện giải)', 'Polyacrylate crosspolymer-6', 'Polyacrylate Crosspolymer-6', ['thickener'], 'water', 0.5, 2, 'synthetic'),
    v13('ing_sodium_polyacryloyldimethyl_taurate', 'Natri polyacryloyldimethyl taurat', 'Sodium polyacryloyldimethyl taurate', 'Sodium Polyacryloyldimethyl Taurate', ['thickener'], 'water', 0.3, 2, 'synthetic'),
    v13('ing_hydroxypropylcellulose', 'Hydroxypropylcellulose', 'Hydroxypropylcellulose', 'Hydroxypropylcellulose', ['thickener'], 'water', 0.2, 2, 'plant_derived_modified', notes='Tan được cả trong cồn.'),
    v13('ing_methylcellulose', 'Methylcellulose', 'Methylcellulose', 'Methylcellulose', ['thickener'], 'water', 0.5, 3, 'plant_derived_modified'),
    v13('ing_cetyl_hec', 'Cetyl hydroxyethylcellulose', 'Cetyl hydroxyethylcellulose', 'Cetyl Hydroxyethylcellulose', ['thickener'], 'water', 0.2, 1, 'plant_derived_modified'),
    v13('ing_tamarind_gum', 'Gôm hạt me', 'Tamarind seed gum', 'Tamarindus Indica Seed Gum', ['thickener', 'humectant'], 'water', 0.2, 2, 'plant'),
    v13('ing_dehydroxanthan_gum', 'Gôm dehydroxanthan', 'Dehydroxanthan gum', 'Dehydroxanthan Gum', ['thickener'], 'water', 0.3, 2, 'fermented'),
    v13('ing_pullulan', 'Pullulan', 'Pullulan', 'Pullulan', ['thickener'], 'water', 0.5, 5, 'fermented', notes='Tạo màng căng nhẹ trên da.'),
    v13('ing_montmorillonite', 'Đất sét montmorillonit', 'Montmorillonite', 'Montmorillonite', ['thickener'], 'solid', 10, 50, 'mineral'),
    v13('ing_sea_silt', 'Bùn biển', 'Sea silt', 'Sea Silt', ['thickener'], 'solid', 5, 30, 'mineral'),
    v13('ing_volcanic_ash', 'Tro núi lửa', 'Volcanic ash', 'Volcanic Ash', ['thickener'], 'solid', 1, 10, 'mineral'),
    v13('ing_pg3_polyricinoleate', 'Polyglyceryl-3 polyricinoleat (nhũ nước trong dầu)', 'Polyglyceryl-3 polyricinoleate', 'Polyglyceryl-3 Polyricinoleate', ['emulsifier'], 'oil', 1, 4, 'plant_derived_modified'),
    v13('ing_sorbitan_sesquioleate', 'Sorbitan sesquioleat', 'Sorbitan sesquioleate', 'Sorbitan Sesquioleate', ['emulsifier'], 'oil', 1, 5, 'plant_derived_modified'),
    v13('ing_glyceryl_oleate_citrate', 'Glyceryl oleat citrat (nhũ hoá lạnh)', 'Glyceryl oleate citrate', 'Glyceryl Oleate Citrate', ['emulsifier'], 'oil', 1, 3, 'plant_derived_modified'),
    v13('ing_pg2_caprate', 'Polyglyceryl-2 caprat', 'Polyglyceryl-2 caprate', 'Polyglyceryl-2 Caprate', ['emulsifier'], 'oil', 1, 5, 'plant_derived_modified'),
    v13('ing_lysolecithin', 'Lysolecithin', 'Lysolecithin', 'Lysolecithin', ['emulsifier'], 'water', 0.5, 3, 'plant_derived_modified'),
    v13('ing_sodium_cocoyl_alaninate', 'Natri cocoyl alaninat', 'Sodium cocoyl alaninate', 'Sodium Cocoyl Alaninate', ['surfactant'], 'water', 3, 15, 'plant_derived_modified'),
    v13('ing_sodium_lauroyl_glycinate', 'Natri lauroyl glycinat', 'Sodium lauroyl glycinate', 'Sodium Lauroyl Glycinate', ['surfactant'], 'water', 3, 15, 'plant_derived_modified'),
    v13('ing_potassium_cocoyl_glycinate', 'Kali cocoyl glycinat', 'Potassium cocoyl glycinate', 'Potassium Cocoyl Glycinate', ['surfactant'], 'water', 3, 15, 'plant_derived_modified'),
    v13('ing_sodium_cocoyl_apple_amino_acids', 'Natri cocoyl axit amin táo', 'Sodium cocoyl apple amino acids', 'Sodium Cocoyl Apple Amino Acids', ['surfactant'], 'water', 3, 15, 'plant_derived_modified'),
    v13('ing_sodium_lauroyl_oat_amino_acids', 'Natri lauroyl axit amin yến mạch', 'Sodium lauroyl oat amino acids', 'Sodium Lauroyl Oat Amino Acids', ['surfactant'], 'water', 3, 15, 'plant_derived_modified', allergens=['gluten']),
    v13('ing_disodium_cocoyl_glutamate', 'Dinatri cocoyl glutamat', 'Disodium cocoyl glutamate', 'Disodium Cocoyl Glutamate', ['surfactant'], 'water', 3, 15, 'plant_derived_modified'),
    v13('ing_sodium_lauryl_glucose_carboxylate', 'Natri lauryl glucose carboxylat', 'Sodium lauryl glucose carboxylate', 'Sodium Lauryl Glucose Carboxylate', ['surfactant'], 'water', 3, 10, 'plant_derived_modified'),
    v13('ing_lauryl_hydroxysultaine', 'Lauryl hydroxysultaine', 'Lauryl hydroxysultaine', 'Lauryl Hydroxysultaine', ['surfactant'], 'water', 2, 10, 'synthetic'),
    v13('ing_lauramidopropyl_betaine', 'Lauramidopropyl betaine', 'Lauramidopropyl betaine', 'Lauramidopropyl Betaine', ['surfactant'], 'water', 2, 10, 'plant_derived_modified'),
    v13('ing_disodium_coco_glucoside_citrate', 'Dinatri coco-glucoside citrat', 'Disodium coco-glucoside citrate', 'Disodium Coco-Glucoside Citrate', ['surfactant'], 'water', 2, 10, 'plant_derived_modified'),
    v13('ing_potassium_olivate', 'Xà phòng kali dầu ô liu', 'Potassium olivate', 'Potassium Olivate', ['surfactant'], 'water', 5, 30, 'plant_derived_modified'),
    v13('ing_sodium_shea_butterate', 'Xà phòng natri bơ shea', 'Sodium shea butterate', 'Sodium Shea Butterate', ['surfactant'], 'solid', 5, 30, 'plant_derived_modified'),
    v13('ing_sodium_castorate', 'Xà phòng natri dầu thầu dầu', 'Sodium castorate', 'Sodium Castorate', ['surfactant'], 'solid', 5, 20, 'plant_derived_modified'),
    v13('ing_yucca_extract', 'Chiết xuất rễ yucca (saponin)', 'Yucca root extract', 'Yucca Schidigera Root Extract', ['surfactant', 'botanical_extract'], 'water', 0.5, 3, 'plant'),
    v13('ing_ammonium_lauryl_sulfate', 'Amoni lauryl sulfat', 'Ammonium lauryl sulfate', 'Ammonium Lauryl Sulfate', ['surfactant'], 'water', 5, 15, 'synthetic', notes='Chỉ dùng ở pH dưới 7 để tránh mùi amoniac.'),
    v13('ing_behenamidopropyl_dimethylamine', 'Behenamidopropyl dimethylamine', 'Behenamidopropyl dimethylamine', 'Behenamidopropyl Dimethylamine', ['conditioning', 'emulsifier'], 'oil', 0.5, 3, 'synthetic', notes='Cần axit để chuyển sang dạng cation.'),
    v13('ing_brassicamidopropyl_dimethylamine', 'Brassicamidopropyl dimethylamine', 'Brassicamidopropyl dimethylamine', 'Brassicamidopropyl Dimethylamine', ['conditioning', 'emulsifier'], 'oil', 0.5, 3, 'plant_derived_modified', notes='Cần axit để chuyển sang dạng cation.'),
    v13('ing_cationic_starch', 'Tinh bột cation', 'Starch hydroxypropyltrimonium chloride', 'Starch Hydroxypropyltrimonium Chloride', ['conditioning'], 'water', 0.2, 2, 'plant_derived_modified'),
    v13('ing_hydrolyzed_pea_protein', 'Protein đậu Hà Lan thuỷ phân', 'Hydrolyzed pea protein', 'Hydrolyzed Pea Protein', ['conditioning'], 'cool_down', 0.5, 3, 'plant'),
    v13('ing_hydrolyzed_almond_protein', 'Protein hạnh nhân thuỷ phân', 'Hydrolyzed sweet almond protein', 'Hydrolyzed Sweet Almond Protein', ['conditioning'], 'cool_down', 0.1, 2, 'plant', allergens=['tree_nut']),
    v13('ing_silk_amino_acids', 'Axit amin tơ tằm', 'Silk amino acids', 'Silk Amino Acids', ['conditioning', 'humectant'], 'cool_down', 0.1, 2, 'animal'),
    v13('ing_sericin', 'Sericin (keo tơ tằm)', 'Sericin', 'Sericin', ['conditioning', 'humectant'], 'cool_down', 0.1, 2, 'animal'),
    v13('ing_panthenyl_ethyl_ether', 'Panthenyl ethyl ether', 'Panthenyl ethyl ether', 'Panthenyl Ethyl Ether', ['conditioning', 'humectant'], 'water', 0.2, 1, 'synthetic'),
    v13('ing_sodium_gluceptate', 'Natri glucoheptonat', 'Sodium gluceptate', 'Sodium Gluceptate', ['preservative_booster'], 'water', 0.05, 0.3, 'synthetic'),
    v13('ing_tetrasodium_iminodisuccinate', 'Tetranatri iminodisuccinat', 'Tetrasodium iminodisuccinate', 'Tetrasodium Iminodisuccinate', ['preservative_booster'], 'water', 0.1, 0.5, 'synthetic'),
    v13('ing_lactobacillus_ferment', 'Dịch lên men Lactobacillus', 'Lactobacillus ferment', 'Lactobacillus Ferment', ['preservative_booster', 'active'], 'cool_down', 0.5, 5, 'fermented'),
    v13('ing_potassium_citrate', 'Kali citrat', 'Potassium citrate', 'Potassium Citrate', ['ph_adjuster'], 'water', 0.05, 1, 'synthetic'),
    v13('ing_astaxanthin', 'Astaxanthin', 'Astaxanthin', 'Astaxanthin', ['antioxidant'], 'oil', 0.01, 0.1, 'plant', notes='Màu đỏ cam đậm.'),
    v13('ing_ergothioneine', 'Ergothioneine', 'Ergothioneine', 'Ergothioneine', ['antioxidant'], 'water', 0.01, 0.5, 'fermented'),
    v13('ing_oryzanol', 'Oryzanol (từ cám gạo)', 'Oryzanol', 'Oryzanol', ['antioxidant'], 'oil', 0.1, 1, 'plant'),
    v13('ing_tocopheryl_glucoside', 'Tocopheryl glucoside (vitamin E tan nước)', 'Tocopheryl glucoside', 'Tocopheryl Glucoside', ['antioxidant'], 'water', 0.1, 1, 'synthetic'),
    v13('ing_phenylethyl_resorcinol', 'Phenylethyl resorcinol', 'Phenylethyl resorcinol', 'Phenylethyl Resorcinol', ['active'], 'cool_down', 0.3, 1, 'synthetic', notes='Dễ ngả màu khi gặp sáng: dùng bao bì tối màu.'),
    v13('ing_hexylresorcinol', 'Hexylresorcinol', 'Hexylresorcinol', 'Hexylresorcinol', ['active', 'antioxidant'], 'cool_down', 0.5, 1, 'synthetic'),
    v13('ing_undecylenoyl_phenylalanine', 'Undecylenoyl phenylalanin', 'Undecylenoyl phenylalanine', 'Undecylenoyl Phenylalanine', ['active'], 'water', 1, 2, 'synthetic', notes='Cần trung hoà bằng kiềm để tan.'),
    v13('ing_thiamidol', 'Isobutylamido thiazolyl resorcinol', 'Isobutylamido thiazolyl resorcinol', 'Isobutylamido Thiazolyl Resorcinol', ['active'], 'cool_down', 0.1, 0.2, 'synthetic'),
    v13('ing_dipeptide_diaminobutyroyl', 'Peptide dipeptide diaminobutyroyl benzylamide diacetat', 'Dipeptide diaminobutyroyl benzylamide diacetate', 'Dipeptide Diaminobutyroyl Benzylamide Diacetate', ['active'], 'cool_down', 0.5, 4, 'synthetic', notes='Thường bán dạng dung dịch pha sẵn; tính theo dung dịch.'),
    v13('ing_palmitoyl_tripeptide38', 'Peptide palmitoyl tripeptide-38', 'Palmitoyl tripeptide-38', 'Palmitoyl Tripeptide-38', ['active'], 'cool_down', 0.0002, 0.002, 'synthetic', notes='Thường bán dạng dung dịch pha sẵn; tính theo dung dịch.'),
    v13('ing_palmitoyl_tripeptide5', 'Peptide palmitoyl tripeptide-5', 'Palmitoyl tripeptide-5', 'Palmitoyl Tripeptide-5', ['active'], 'cool_down', 0.0005, 0.005, 'synthetic', notes='Thường bán dạng dung dịch pha sẵn; tính theo dung dịch.'),
    v13('ing_acetyl_tetrapeptide5', 'Peptide acetyl tetrapeptide-5 (vùng mắt)', 'Acetyl tetrapeptide-5', 'Acetyl Tetrapeptide-5', ['active'], 'cool_down', 0.0005, 0.005, 'synthetic', notes='Thường bán dạng dung dịch pha sẵn; tính theo dung dịch.'),
    v13('ing_biotinoyl_tripeptide1', 'Peptide biotinoyl tripeptide-1 (tóc, mi)', 'Biotinoyl tripeptide-1', 'Biotinoyl Tripeptide-1', ['active'], 'cool_down', 0.0005, 0.005, 'synthetic', notes='Thường bán dạng dung dịch pha sẵn; tính theo dung dịch.'),
    v13('ing_phytosphingosine', 'Phytosphingosin', 'Phytosphingosine', 'Phytosphingosine', ['active'], 'oil', 0.05, 0.2, 'fermented'),
    v13('ing_ceramide_ng', 'Ceramide NG', 'Ceramide NG', 'Ceramide NG', ['active'], 'oil', 0.05, 1, 'synthetic'),
    v13('ing_msm', 'MSM (dimethyl sulfone)', 'Dimethyl sulfone', 'Dimethyl Sulfone', ['active'], 'water', 0.5, 5, 'synthetic'),
    v13('ing_creatine', 'Creatin', 'Creatine', 'Creatine', ['active'], 'water', 0.1, 1, 'synthetic'),
    v13('ing_carnosine', 'Carnosin', 'Carnosine', 'Carnosine', ['active', 'antioxidant'], 'water', 0.1, 2, 'synthetic'),
    v13('ing_taurine', 'Taurin', 'Taurine', 'Taurine', ['active', 'humectant'], 'water', 0.1, 2, 'synthetic'),
    v13('ing_pyridoxine', 'Vitamin B6 (pyridoxin)', 'Pyridoxine', 'Pyridoxine', ['active'], 'water', 0.05, 0.5, 'synthetic'),
    v13('ing_cyanocobalamin', 'Vitamin B12 (cyanocobalamin)', 'Cyanocobalamin', 'Cyanocobalamin', ['active'], 'water', 0.01, 0.1, 'synthetic', notes='Màu hồng đỏ.'),
    v13('ing_escin', 'Escin (từ hạt dẻ ngựa)', 'Escin', 'Escin', ['active'], 'water', 0.1, 1, 'plant'),
    v13('ing_asiatic_acid', 'Axit asiatic (từ rau má)', 'Asiatic acid', 'Asiatic Acid', ['active'], 'cool_down', 0.01, 0.2, 'plant'),
    v13('ing_madecassic_acid', 'Axit madecassic (từ rau má)', 'Madecassic acid', 'Madecassic Acid', ['active'], 'cool_down', 0.01, 0.2, 'plant'),
    v13('ing_glycyrrhetinic_acid', 'Axit glycyrrhetinic (từ cam thảo)', 'Glycyrrhetinic acid', 'Glycyrrhetinic Acid', ['active'], 'cool_down', 0.1, 1, 'plant_derived_modified'),
    v13('ing_stearyl_glycyrrhetinate', 'Stearyl glycyrrhetinat (làm dịu tan dầu)', 'Stearyl glycyrrhetinate', 'Stearyl Glycyrrhetinate', ['active'], 'oil', 0.1, 1, 'plant_derived_modified'),
    v13('ing_saccharomyces_ferment', 'Dịch lên men nấm men Saccharomyces', 'Saccharomyces ferment filtrate', 'Saccharomyces Ferment Filtrate', ['active'], 'water', 1, 30, 'fermented'),
    v13('ing_lactococcus_ferment', 'Dịch ly giải lên men Lactococcus', 'Lactococcus ferment lysate', 'Lactococcus Ferment Lysate', ['active'], 'water', 0.5, 5, 'fermented'),
    v13('ing_lactobacillus_ferment_lysate', 'Dịch ly giải lên men Lactobacillus', 'Lactobacillus ferment lysate', 'Lactobacillus Ferment Lysate', ['active'], 'water', 0.5, 5, 'fermented'),
    v13('ing_yeast_extract', 'Chiết xuất nấm men', 'Yeast extract', 'Yeast Extract', ['active'], 'water', 0.1, 3, 'fermented'),
    v13('ing_royal_jelly', 'Sữa ong chúa', 'Royal jelly', 'Royal Jelly', ['active'], 'cool_down', 0.1, 1, 'animal', notes='Không thuần chay; người dị ứng phấn ong cần thận trọng.'),
    v13('ing_milk', 'Sữa bò', 'Milk', 'Milk', ['active'], 'water', 1, 10, 'animal', notes='Không thuần chay; dễ hỏng: cần hệ bảo quản mạnh hoặc chỉ dùng trong xà phòng.', allergens=['milk']),
    v13('ing_pearl_powder', 'Bột ngọc trai', 'Pearl powder', 'Pearl Powder', ['active'], 'solid', 0.5, 5, 'animal', notes='Không thuần chay.'),
    v13('ing_german_chamomile_water', 'Nước cất hoa cúc Đức', 'German chamomile flower water', 'Chamomilla Recutita Flower Water', ['solvent', 'botanical_extract'], 'water', 5, 90, 'plant'),
    v13('ing_centella_water', 'Nước cất lá rau má', 'Centella leaf water', 'Centella Asiatica Leaf Water', ['solvent', 'botanical_extract'], 'water', 10, 80, 'plant'),
    v13('ing_grape_water', 'Nước nho', 'Grape fruit water', 'Vitis Vinifera Fruit Water', ['solvent', 'botanical_extract'], 'water', 10, 80, 'plant'),
    v13('ing_sea_water', 'Nước biển', 'Sea water', 'Sea Water', ['solvent'], 'water', 1, 20, 'mineral'),
    v13('ing_guava_extract', 'Chiết xuất quả ổi', 'Guava fruit extract', 'Psidium Guajava Fruit Extract', ['botanical_extract', 'antioxidant'], 'water', 0.1, 3, 'plant'),
    v13('ing_lychee_extract', 'Chiết xuất quả vải', 'Lychee fruit extract', 'Litchi Chinensis Fruit Extract', ['botanical_extract', 'antioxidant'], 'water', 0.1, 3, 'plant'),
    v13('ing_dragon_fruit_extract', 'Chiết xuất thanh long', 'Dragon fruit extract', 'Hylocereus Undatus Fruit Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant'),
    v13('ing_pineapple_extract', 'Chiết xuất quả dứa', 'Pineapple fruit extract', 'Ananas Sativus Fruit Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant'),
    v13('ing_banana_extract', 'Chiết xuất quả chuối', 'Banana fruit extract', 'Musa Sapientum Fruit Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant'),
    v13('ing_apple_extract', 'Chiết xuất quả táo', 'Apple fruit extract', 'Pyrus Malus Fruit Extract', ['botanical_extract', 'antioxidant'], 'water', 0.5, 3, 'plant'),
    v13('ing_peach_extract', 'Chiết xuất quả đào', 'Peach fruit extract', 'Prunus Persica Fruit Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant'),
    v13('ing_strawberry_extract', 'Chiết xuất dâu tây', 'Strawberry fruit extract', 'Fragaria Ananassa Fruit Extract', ['botanical_extract', 'antioxidant'], 'water', 0.1, 3, 'plant'),
    v13('ing_raspberry_extract', 'Chiết xuất quả mâm xôi', 'Raspberry fruit extract', 'Rubus Idaeus Fruit Extract', ['botanical_extract', 'antioxidant'], 'water', 0.1, 3, 'plant'),
    v13('ing_bilberry_extract', 'Chiết xuất quả việt quất đen', 'Bilberry fruit extract', 'Vaccinium Myrtillus Fruit Extract', ['botanical_extract', 'antioxidant'], 'water', 0.5, 3, 'plant'),
    v13('ing_persimmon_extract', 'Chiết xuất quả hồng', 'Persimmon fruit extract', 'Diospyros Kaki Fruit Extract', ['botanical_extract', 'antioxidant'], 'water', 0.1, 3, 'plant'),
    v13('ing_kiwi_extract', 'Chiết xuất quả kiwi', 'Kiwi fruit extract', 'Actinidia Chinensis Fruit Extract', ['botanical_extract', 'antioxidant'], 'water', 0.1, 3, 'plant'),
    v13('ing_avocado_extract', 'Chiết xuất quả bơ', 'Avocado fruit extract', 'Persea Gratissima Fruit Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant'),
    v13('ing_pumpkin', 'Bí ngô', 'Pumpkin', 'Cucurbita Pepo', ['botanical_extract'], 'water', 0.1, 3, 'plant'),
    v13('ing_kakadu_plum_extract', 'Chiết xuất mận Kakadu', 'Kakadu plum extract', 'Terminalia Ferdinandiana Fruit Extract', ['botanical_extract', 'antioxidant'], 'water', 0.1, 2, 'plant'),
    v13('ing_soybean_extract', 'Chiết xuất hạt đậu nành', 'Soybean seed extract', 'Glycine Soja Seed Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', allergens=['soy']),
    v13('ing_sophora_extract', 'Chiết xuất rễ khổ sâm', 'Sophora root extract', 'Sophora Angustifolia Root Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant'),
    v13('ing_gardenia_fruit_extract', 'Chiết xuất quả dành dành', 'Gardenia fruit extract', 'Gardenia Florida Fruit Extract', ['botanical_extract', 'antioxidant'], 'water', 0.1, 3, 'plant'),
    v13('ing_imperata_extract', 'Chiết xuất rễ cỏ tranh', 'Imperata root extract', 'Imperata Cylindrica Root Extract', ['botanical_extract', 'humectant'], 'water', 0.1, 3, 'plant'),
    v13('ing_ophiopogon_extract', 'Chiết xuất rễ mạch môn', 'Ophiopogon root extract', 'Ophiopogon Japonicus Root Extract', ['botanical_extract', 'humectant'], 'water', 0.1, 3, 'plant'),
    v13('ing_galangal_extract', 'Chiết xuất củ riềng', 'Galangal root extract', 'Alpinia Officinarum Root Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant'),
    v13('ing_linden_extract', 'Chiết xuất hoa đoạn', 'Linden flower extract', 'Tilia Cordata Flower Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant'),
    v13('ing_daisy_extract', 'Chiết xuất hoa cúc dại', 'Daisy flower extract', 'Bellis Perennis Flower Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant'),
    v13('ing_birch_leaf_extract', 'Chiết xuất lá bạch dương', 'Birch leaf extract', 'Betula Alba Leaf Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant'),
    v13('ing_butchers_broom_extract', 'Chiết xuất rễ cây cọ chổi', "Butcher's broom root extract", 'Ruscus Aculeatus Root Extract', ['botanical_extract'], 'water', 0.1, 2, 'plant'),
    v13('ing_saffron_extract', 'Chiết xuất nhuỵ nghệ tây', 'Saffron flower extract', 'Crocus Sativus Flower Extract', ['botanical_extract', 'antioxidant'], 'water', 0.1, 3, 'plant'),
    v13('ing_lily_extract', 'Chiết xuất hoa loa kèn trắng', 'Madonna lily flower extract', 'Lilium Candidum Flower Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant'),
    v13('ing_rosa_gallica_extract', 'Chiết xuất hoa hồng Pháp', 'French rose flower extract', 'Rosa Gallica Flower Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant'),
    v13('ing_white_water_lily_extract', 'Chiết xuất hoa súng trắng', 'White water lily extract', 'Nymphaea Alba Flower Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant'),
    v13('ing_slippery_elm_extract', 'Chiết xuất vỏ du trơn', 'Slippery elm bark extract', 'Ulmus Fulva Bark Extract', ['botanical_extract', 'conditioning'], 'water', 0.1, 3, 'plant', notes='Tạo độ trơn, hay dùng trong dầu xả.'),
    v13('ing_sugar_kelp_extract', 'Chiết xuất tảo bẹ đường', 'Sugar kelp extract', 'Laminaria Saccharina Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant'),
    v13('ing_ascophyllum', 'Tảo nâu Ascophyllum', 'Ascophyllum nodosum', 'Ascophyllum Nodosum', ['botanical_extract'], 'water', 0.1, 3, 'plant'),
    v13('ing_giant_kelp_extract', 'Chiết xuất tảo bẹ khổng lồ', 'Giant kelp extract', 'Macrocystis Pyrifera Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant'),
]
ingredients += V15
ING.update({i["id"]: i for i in V15})
# v1.6: thêm 132 nguyên liệu từ danh mục INCI (CosIng) có hướng dẫn biên tập; cùng tiêu chí như v1.4.
V16 = [
    v13('ing_olus_oil', 'Dầu thực vật (olus)', 'Vegetable oil', 'Olus Oil', ['emollient'], 'oil', 2, 20, 'plant'),
    v13('ing_macadamia_integrifolia_oil', 'Dầu mắc ca (Integrifolia)', 'Macadamia integrifolia seed oil', 'Macadamia Integrifolia Seed Oil', ['emollient'], 'oil', 1, 20, 'plant', notes='Nguồn gốc hạt cây: cảnh báo người dị ứng hạt.', allergens=['tree_nut']),
    v13('ing_squalene', 'Squalene', 'Squalene', 'Squalene', ['emollient'], 'oil', 1, 10, 'plant_or_synthetic', notes='Kém bền oxy hoá hơn squalane; chọn nguồn thực vật (ô liu, rau dền).'),
    v13('ing_hydrogenated_jojoba_oil', 'Dầu jojoba hydro hoá', 'Hydrogenated jojoba oil', 'Hydrogenated Jojoba Oil', ['emollient', 'wax'], 'oil', 0.5, 10, 'plant_derived_modified'),
    v13('ing_hydrolyzed_jojoba_esters', 'Este jojoba thuỷ phân', 'Hydrolyzed jojoba esters', 'Hydrolyzed Jojoba Esters', ['conditioning', 'humectant'], 'water', 0.5, 3, 'plant_derived_modified'),
    v13('ing_sunflower_unsaponifiables', 'Phần không xà phòng hoá của dầu hướng dương', 'Sunflower oil unsaponifiables', 'Helianthus Annuus Seed Oil Unsaponifiables', ['emollient'], 'oil', 0.5, 3, 'plant'),
    v13('ing_hydrogenated_olive_unsaponifiables', 'Phần không xà phòng hoá dầu ô liu hydro hoá', 'Hydrogenated olive oil unsaponifiables', 'Hydrogenated Olive Oil Unsaponifiables', ['emollient'], 'oil', 0.5, 3, 'plant_derived_modified'),
    v13('ing_hydrogenated_ethylhexyl_olivate', 'Ethylhexyl olivat hydro hoá', 'Hydrogenated ethylhexyl olivate', 'Hydrogenated Ethylhexyl Olivate', ['emollient'], 'oil', 1, 10, 'plant_derived_modified'),
    v13('ing_olive_decyl_esters', 'Este decyl dầu ô liu (bù béo)', 'Olive oil decyl esters', 'Olive Oil Decyl Esters', ['emollient'], 'water', 1, 5, 'plant_derived_modified', notes='Bù béo cho sữa rửa, dầu gội.'),
    v13('ing_phytosteryl_macadamiate', 'Phytosteryl macadamiat', 'Phytosteryl macadamiate', 'Phytosteryl Macadamiate', ['emollient'], 'oil', 0.5, 5, 'plant_derived_modified', allergens=['tree_nut']),
    v13('ing_meadowfoam_estolide', 'Meadowfoam estolide', 'Meadowfoam estolide', 'Meadowfoam Estolide', ['emollient'], 'oil', 1, 10, 'plant_derived_modified'),
    v13('ing_cetyl_ricinoleate', 'Cetyl ricinoleat', 'Cetyl ricinoleate', 'Cetyl Ricinoleate', ['emollient'], 'oil', 1, 10, 'plant_derived_modified'),
    v13('ing_glyceryl_ricinoleate', 'Glyceryl ricinoleat', 'Glyceryl ricinoleate', 'Glyceryl Ricinoleate', ['emollient'], 'oil', 0.5, 3, 'plant_derived_modified'),
    v13('ing_c1018_triglycerides', 'C10-18 triglycerid', 'C10-18 triglycerides', 'C10-18 Triglycerides', ['emollient', 'thickener'], 'oil', 1, 10, 'plant_derived_modified'),
    v13('ing_cocoglycerides', 'Cocoglycerid', 'Cocoglycerides', 'Cocoglycerides', ['emollient'], 'oil', 0.5, 5, 'plant_derived_modified'),
    v13('ing_hydrogenated_coco_glycerides', 'Coco-glycerid hydro hoá', 'Hydrogenated coco-glycerides', 'Hydrogenated Coco-Glycerides', ['emollient', 'thickener'], 'oil', 1, 10, 'plant_derived_modified'),
    v13('ing_c1523_alkane', 'C15-23 alkane (thay silicone)', 'C15-23 alkane', 'C15-23 Alkane', ['emollient'], 'oil', 1, 15, 'plant_derived_modified'),
    v13('ing_undecane', 'Undecane (thay silicone bay hơi)', 'Undecane', 'Undecane', ['emollient'], 'oil', 1, 15, 'plant_derived_modified'),
    v13('ing_hexyldecanol', 'Hexyldecanol', 'Hexyldecanol', 'Hexyldecanol', ['emollient'], 'oil', 1, 10, 'synthetic'),
    v13('ing_ethylhexyl_ethylhexanoate', 'Ethylhexyl ethylhexanoat', 'Ethylhexyl ethylhexanoate', 'Ethylhexyl Ethylhexanoate', ['emollient'], 'oil', 1, 15, 'synthetic'),
    v13('ing_dipropylheptyl_carbonate', 'Dipropylheptyl carbonat', 'Dipropylheptyl carbonate', 'Dipropylheptyl Carbonate', ['emollient'], 'oil', 1, 10, 'synthetic'),
    v13('ing_pg_dicaprylate', 'Propylene glycol dicaprylat', 'Propylene glycol dicaprylate', 'Propylene Glycol Dicaprylate', ['emollient'], 'oil', 1, 10, 'synthetic'),
    v13('ing_heptyl_undecylenate', 'Heptyl undecylenat (thay silicone)', 'Heptyl undecylenate', 'Heptyl Undecylenate', ['emollient'], 'oil', 1, 15, 'plant_derived_modified'),
    v13('ing_hexyldecyl_laurate', 'Hexyldecyl laurat', 'Hexyldecyl laurate', 'Hexyldecyl Laurate', ['emollient'], 'oil', 1, 10, 'synthetic'),
    v13('ing_urushi_wax', 'Sáp vỏ quả sơn ta', 'Rhus verniciflua peel wax', 'Rhus Verniciflua Peel Cera', ['wax', 'thickener'], 'oil', 1, 10, 'plant'),
    v13('ing_ozokerite', 'Sáp khoáng ozokerit', 'Ozokerite', 'Ozokerite', ['wax', 'thickener'], 'oil', 2, 15, 'mineral'),
    v13('ing_ceresin', 'Sáp ceresin', 'Ceresin', 'Ceresin', ['wax', 'thickener'], 'oil', 2, 15, 'mineral'),
    v13('ing_microcrystalline_wax', 'Sáp vi tinh thể', 'Microcrystalline wax', 'Cera Microcristallina', ['wax', 'thickener'], 'oil', 1, 15, 'mineral'),
    v13('ing_mineral_oil', 'Dầu khoáng (paraffin lỏng)', 'Mineral oil', 'Paraffinum Liquidum', ['emollient'], 'oil', 1, 30, 'mineral', notes='Chọn loại tinh khiết dùng cho mỹ phẩm hoặc dược phẩm.'),
    v13('ing_hydrogenated_vegetable_oil', 'Dầu thực vật hydro hoá', 'Hydrogenated vegetable oil', 'Hydrogenated Vegetable Oil', ['butter', 'emollient'], 'oil', 1, 20, 'plant_derived_modified'),
    v13('ing_trihydroxystearin', 'Trihydroxystearin (làm đặc dầu)', 'Trihydroxystearin', 'Trihydroxystearin', ['thickener'], 'oil', 0.5, 3, 'plant_derived_modified'),
    v13('ing_glyceryl_behenate', 'Glyceryl behenat', 'Glyceryl behenate', 'Glyceryl Behenate', ['thickener', 'co_emulsifier'], 'oil', 1, 5, 'plant_derived_modified'),
    v13('ing_glycol_distearate', 'Glycol distearat (tạo ánh ngọc trai)', 'Glycol distearate', 'Glycol Distearate', ['co_emulsifier', 'thickener'], 'water', 0.5, 3, 'synthetic', notes='Tạo ánh ngọc trai trong dầu gội, sữa tắm.'),
    v13('ing_glycol_stearate', 'Glycol stearat', 'Glycol stearate', 'Glycol Stearate', ['co_emulsifier', 'thickener'], 'water', 0.5, 3, 'synthetic'),
    v13('ing_behenic_acid', 'Axit behenic', 'Behenic acid', 'Behenic Acid', ['co_emulsifier', 'thickener'], 'oil', 0.5, 3, 'plant_or_synthetic'),
    v13('ing_ethylcellulose', 'Ethylcellulose (làm đặc dầu)', 'Ethylcellulose', 'Ethylcellulose', ['thickener'], 'oil', 0.5, 5, 'plant_derived_modified'),
    v13('ing_dextrin_palmitate', 'Dextrin palmitat (gel dầu)', 'Dextrin palmitate', 'Dextrin Palmitate', ['thickener'], 'oil', 1, 5, 'plant_derived_modified'),
    v13('ing_hydrogenated_starch_hydrolysate', 'Tinh bột thuỷ phân hydro hoá', 'Hydrogenated starch hydrolysate', 'Hydrogenated Starch Hydrolysate', ['humectant'], 'water', 1, 10, 'plant_derived_modified'),
    v13('ing_glucose', 'Glucose', 'Glucose', 'Glucose', ['humectant'], 'water', 0.5, 5, 'plant'),
    v13('ing_fructose', 'Fructose', 'Fructose', 'Fructose', ['humectant'], 'water', 0.5, 5, 'plant'),
    v13('ing_xylitylglucoside', 'Xylitylglucoside', 'Xylitylglucoside', 'Xylitylglucoside', ['humectant'], 'water', 1, 5, 'plant_derived_modified'),
    v13('ing_pca', 'Axit PCA', 'PCA', 'PCA', ['humectant'], 'water', 0.5, 2, 'fermented'),
    v13('ing_inositol', 'Inositol', 'Inositol', 'Inositol', ['humectant'], 'water', 0.1, 2, 'plant_or_synthetic'),
    v13('ing_polyglycerin10', 'Polyglycerin-10', 'Polyglycerin-10', 'Polyglycerin-10', ['humectant'], 'water', 1, 5, 'plant_or_synthetic'),
    v13('ing_polyglutamic_acid', 'Axit polyglutamic (PGA)', 'Polyglutamic acid', 'Polyglutamic Acid', ['humectant'], 'water', 0.05, 1, 'fermented'),
    v13('ing_butanediol', '1,2-Butanediol', '1,2-Butanediol', '1,2-Butanediol', ['humectant', 'solvent'], 'water', 1, 5, 'synthetic'),
    v13('ing_phytantriol', 'Phytantriol', 'Phytantriol', 'Phytantriol', ['humectant', 'conditioning'], 'water', 0.1, 1, 'synthetic'),
    v13('ing_potassium_lactate', 'Kali lactat', 'Potassium lactate', 'Potassium Lactate', ['humectant', 'ph_adjuster'], 'water', 0.5, 3, 'fermented'),
    v13('ing_histidine', 'Histidin (axit amin)', 'Histidine', 'Histidine', ['humectant'], 'water', 0.05, 1, 'fermented'),
    v13('ing_glutamic_acid', 'Axit glutamic', 'Glutamic acid', 'Glutamic Acid', ['humectant'], 'water', 0.05, 1, 'fermented'),
    v13('ing_aspartic_acid', 'Axit aspartic', 'Aspartic acid', 'Aspartic Acid', ['humectant'], 'water', 0.05, 1, 'fermented'),
    v13('ing_lysine_hcl', 'Lysin HCl (axit amin)', 'Lysine HCl', 'Lysine HCL', ['humectant'], 'water', 0.05, 1, 'fermented'),
    v13('ing_valine', 'Valin (axit amin)', 'Valine', 'Valine', ['humectant'], 'water', 0.05, 1, 'fermented'),
    v13('ing_leucine', 'Leucin (axit amin)', 'Leucine', 'Leucine', ['humectant'], 'water', 0.05, 1, 'fermented'),
    v13('ing_isoleucine', 'Isoleucin (axit amin)', 'Isoleucine', 'Isoleucine', ['humectant'], 'water', 0.05, 1, 'fermented'),
    v13('ing_citrulline', 'Citrullin (axit amin)', 'Citrulline', 'Citrulline', ['humectant'], 'water', 0.05, 1, 'fermented'),
    v13('ing_glutamine', 'Glutamin (axit amin)', 'Glutamine', 'Glutamine', ['humectant'], 'water', 0.05, 1, 'fermented'),
    v13('ing_gelatin', 'Gelatin', 'Gelatin', 'Gelatin', ['thickener'], 'water', 0.5, 5, 'animal', notes='Không thuần chay.'),
    v13('ing_sodium_carboxymethyl_beta_glucan', 'Natri carboxymethyl beta-glucan', 'Sodium carboxymethyl beta-glucan', 'Sodium Carboxymethyl Beta-Glucan', ['humectant', 'active'], 'water', 0.1, 2, 'fermented'),
    v13('ing_glucomannan', 'Glucomannan', 'Glucomannan', 'Glucomannan', ['thickener'], 'water', 0.1, 1, 'plant'),
    v13('ing_chitosan', 'Chitosan', 'Chitosan', 'Chitosan', ['conditioning', 'thickener'], 'water', 0.1, 1, 'animal', notes='Thường từ vỏ giáp xác: cảnh báo người dị ứng hải sản.'),
    v13('ing_distarch_phosphate', 'Distarch phosphat (tinh bột biến tính)', 'Distarch phosphate', 'Distarch Phosphate', ['thickener'], 'solid', 1, 10, 'plant_derived_modified'),
    v13('ing_sodium_hydroxypropyl_starch_phosphate', 'Tinh bột biến tính (natri hydroxypropyl starch phosphat)', 'Sodium hydroxypropyl starch phosphate', 'Sodium Hydroxypropyl Starch Phosphate', ['thickener'], 'water', 1, 5, 'plant_derived_modified'),
    v13('ing_magnesium_chloride', 'Magie clorua (dầu magie)', 'Magnesium chloride', 'Magnesium Chloride', ['thickener'], 'water', 0.2, 1, 'mineral'),
    v13('ing_potassium_alum', 'Phèn chua', 'Potassium alum', 'Potassium Alum', ['active'], 'water', 1, 5, 'mineral'),
    v13('ing_sorbitan_isostearate', 'Sorbitan isostearat', 'Sorbitan isostearate', 'Sorbitan Isostearate', ['emulsifier'], 'oil', 1, 5, 'plant_derived_modified'),
    v13('ing_pg4_isostearate', 'Polyglyceryl-4 isostearat', 'Polyglyceryl-4 isostearate', 'Polyglyceryl-4 Isostearate', ['emulsifier'], 'oil', 1, 5, 'plant_derived_modified'),
    v13('ing_polyhydroxystearic_acid', 'Axit polyhydroxystearic (chất phân tán)', 'Polyhydroxystearic acid', 'Polyhydroxystearic Acid', ['emulsifier'], 'oil', 0.5, 3, 'plant_derived_modified'),
    v13('ing_sodium_lauroyl_lactylate', 'Natri lauroyl lactylat', 'Sodium lauroyl lactylate', 'Sodium Lauroyl Lactylate', ['emulsifier'], 'water', 0.5, 3, 'plant_derived_modified'),
    v13('ing_sucrose_distearate', 'Sucrose distearat', 'Sucrose distearate', 'Sucrose Distearate', ['emulsifier'], 'oil', 1, 5, 'plant_derived_modified'),
    v13('ing_phosphatidylcholine', 'Phosphatidylcholin', 'Phosphatidylcholine', 'Phosphatidylcholine', ['emulsifier'], 'oil', 0.5, 5, 'plant_derived_modified'),
    v13('ing_pg3_cocoate', 'Polyglyceryl-3 cocoat', 'Polyglyceryl-3 cocoate', 'Polyglyceryl-3 Cocoate', ['emulsifier'], 'water', 1, 4, 'plant_derived_modified'),
    v13('ing_glyceryl_caprate', 'Glyceryl caprat', 'Glyceryl caprate', 'Glyceryl Caprate', ['preservative_booster', 'emollient'], 'oil', 0.3, 1, 'plant_derived_modified'),
    v13('ing_sodium_methyl_lauroyl_taurate', 'Natri methyl lauroyl taurat', 'Sodium methyl lauroyl taurate', 'Sodium Methyl Lauroyl Taurate', ['surfactant'], 'water', 3, 15, 'plant_derived_modified'),
    v13('ing_disodium_lauroyl_glutamate', 'Dinatri lauroyl glutamat', 'Disodium lauroyl glutamate', 'Disodium Lauroyl Glutamate', ['surfactant'], 'water', 2, 10, 'plant_derived_modified'),
    v13('ing_sodium_olivoyl_glutamate', 'Natri olivoyl glutamat', 'Sodium olivoyl glutamate', 'Sodium Olivoyl Glutamate', ['surfactant'], 'water', 2, 10, 'plant_derived_modified'),
    v13('ing_lauryl_betaine', 'Lauryl betaine', 'Lauryl betaine', 'Lauryl Betaine', ['surfactant'], 'water', 2, 10, 'plant_derived_modified'),
    v13('ing_sodium_olivamphoacetate', 'Natri olivamphoacetat', 'Sodium olivamphoacetate', 'Sodium Olivamphoacetate', ['surfactant'], 'water', 2, 10, 'plant_derived_modified'),
    v13('ing_cocoyl_methyl_glucamide', 'Cocoyl methyl glucamid', 'Cocoyl methyl glucamide', 'Cocoyl Methyl Glucamide', ['surfactant', 'thickener'], 'water', 1, 5, 'plant_derived_modified'),
    v13('ing_sodium_stearate', 'Natri stearat (xà phòng cứng)', 'Sodium stearate', 'Sodium Stearate', ['surfactant', 'thickener'], 'solid', 3, 10, 'plant_derived_modified'),
    v13('ing_sodium_sunflowerseedate', 'Xà phòng natri dầu hướng dương', 'Sodium sunflowerseedate', 'Sodium Sunflowerseedate', ['surfactant'], 'solid', 10, 40, 'plant_derived_modified'),
    v13('ing_juazeiro_extract', 'Chiết xuất vỏ cây juazeiro (saponin)', 'Juazeiro bark extract', 'Ziziphus Joazeiro Bark Extract', ['surfactant', 'botanical_extract'], 'water', 0.1, 3, 'plant'),
    v13('ing_gypsophila_extract', 'Chiết xuất rễ hoa baby (saponin)', 'Gypsophila root extract', 'Gypsophila Paniculata Root Extract', ['surfactant', 'botanical_extract'], 'water', 0.1, 3, 'plant'),
    v13('ing_collagen', 'Collagen', 'Collagen', 'Collagen', ['conditioning', 'humectant'], 'cool_down', 0.1, 2, 'animal', notes='Không thuần chay.'),
    v13('ing_whey_protein', 'Whey protein', 'Whey protein', 'Whey Protein', ['conditioning'], 'cool_down', 0.1, 2, 'animal', allergens=['milk']),
    v13('ing_milk_protein', 'Protein sữa', 'Milk protein', 'Milk Protein', ['conditioning'], 'cool_down', 0.1, 2, 'animal', allergens=['milk']),
    v13('ing_hydrolyzed_lupine_protein', 'Protein đậu lupin thuỷ phân', 'Hydrolyzed lupine protein', 'Hydrolyzed Lupine Protein', ['conditioning'], 'cool_down', 0.1, 2, 'plant'),
    v13('ing_hydrolyzed_vegetable_protein', 'Protein thực vật thuỷ phân', 'Hydrolyzed vegetable protein', 'Hydrolyzed Vegetable Protein', ['conditioning'], 'cool_down', 0.1, 2, 'plant'),
    v13('ing_hydrolyzed_hazelnut_protein', 'Protein hạt phỉ thuỷ phân', 'Hydrolyzed hazelnut protein', 'Hydrolyzed Hazelnut Protein', ['conditioning'], 'cool_down', 0.5, 3, 'plant', allergens=['tree_nut']),
    v13('ing_lauroyl_lysine', 'Lauroyl lysin (bột mịn trơn)', 'Lauroyl lysine', 'Lauroyl Lysine', ['thickener', 'conditioning'], 'solid', 1, 10, 'plant_derived_modified'),
    v13('ing_distearoylethyl_methosulfate', 'Esterquat dưỡng tóc (distearoylethyl hydroxyethylmonium methosulfat)', 'Distearoylethyl hydroxyethylmonium methosulfate', 'Distearoylethyl Hydroxyethylmonium Methosulfate', ['conditioning', 'emulsifier'], 'oil', 0.5, 3, 'synthetic'),
    v13('ing_trisodium_edta', 'Trinatri EDTA', 'Trisodium EDTA', 'Trisodium EDTA', ['preservative_booster'], 'water', 0.05, 0.2, 'synthetic'),
    v13('ing_disodium_phosphate', 'Dinatri phosphat (đệm pH)', 'Disodium phosphate', 'Disodium Phosphate', ['ph_adjuster'], 'water', 0.05, 1, 'mineral'),
    v13('ing_potassium_carbonate', 'Kali carbonat', 'Potassium carbonate', 'Potassium Carbonate', ['ph_adjuster'], 'water', 0.05, 1, 'mineral', notes='Kiềm mạnh: đeo găng khi pha.'),
    v13('ing_aminomethyl_propanediol', 'Aminomethyl propanediol', 'Aminomethyl propanediol', 'Aminomethyl Propanediol', ['ph_adjuster'], 'water', 0.1, 1, 'synthetic'),
    v13('ing_phosphoric_acid', 'Axit phosphoric', 'Phosphoric acid', 'Phosphoric Acid', ['ph_adjuster'], 'water', 0.01, 0.5, 'mineral', notes='Axit mạnh: pha loãng trước khi dùng, đeo găng.'),
    v13('ing_vinegar', 'Giấm', 'Vinegar', 'Vinegar', ['ph_adjuster'], 'water', 1, 10, 'fermented'),
    v13('ing_xylityl_sesquicaprylate', 'Xylityl sesquicaprylat', 'Xylityl sesquicaprylate', 'Xylityl Sesquicaprylate', ['preservative_booster', 'humectant'], 'cool_down', 0.5, 2, 'plant_derived_modified'),
    v13('ing_sodium_ascorbate', 'Natri ascorbat', 'Sodium ascorbate', 'Sodium Ascorbate', ['antioxidant', 'active'], 'cool_down', 0.5, 5, 'synthetic', notes='Kém bền trong nước: pha mới, dùng trong thời gian ngắn.'),
    v13('ing_ethyl_ferulate', 'Ethyl ferulat', 'Ethyl ferulate', 'Ethyl Ferulate', ['antioxidant'], 'oil', 0.1, 1, 'plant_derived_modified'),
    v13('ing_quercetin', 'Quercetin', 'Quercetin', 'Quercetin', ['antioxidant'], 'cool_down', 0.01, 0.5, 'plant'),
    v13('ing_glucosylrutin', 'Glucosylrutin', 'Glucosylrutin', 'Glucosylrutin', ['antioxidant'], 'water', 0.1, 0.5, 'plant_derived_modified'),
    v13('ing_copper_gluconate', 'Đồng gluconat', 'Copper gluconate', 'Copper Gluconate', ['active'], 'water', 0.05, 0.5, 'synthetic'),
    v13('ing_pantothenic_acid', 'Axit pantothenic (vitamin B5)', 'Pantothenic acid', 'Pantothenic Acid', ['active', 'humectant'], 'water', 0.1, 2, 'synthetic'),
    v13('ing_folic_acid', 'Axit folic (vitamin B9)', 'Folic acid', 'Folic Acid', ['active'], 'water', 0.01, 0.5, 'synthetic', notes='Màu vàng.'),
    v13('ing_carnitine', 'Carnitin', 'Carnitine', 'Carnitine', ['active'], 'water', 0.1, 2, 'synthetic'),
    v13('ing_palmitoyl_hexapeptide12', 'Peptide palmitoyl hexapeptide-12', 'Palmitoyl hexapeptide-12', 'Palmitoyl Hexapeptide-12', ['active'], 'cool_down', 0.0001, 0.001, 'synthetic', notes='Thường bán dạng dung dịch pha sẵn; tính theo dung dịch.'),
    v13('ing_myristoyl_pentapeptide17', 'Peptide myristoyl pentapeptide-17 (mi)', 'Myristoyl pentapeptide-17', 'Myristoyl Pentapeptide-17', ['active'], 'cool_down', 0.001, 0.01, 'synthetic', notes='Thường bán dạng dung dịch pha sẵn; tính theo dung dịch.'),
    v13('ing_acetyl_tetrapeptide2', 'Peptide acetyl tetrapeptide-2', 'Acetyl tetrapeptide-2', 'Acetyl Tetrapeptide-2', ['active'], 'cool_down', 0.0005, 0.005, 'synthetic', notes='Thường bán dạng dung dịch pha sẵn; tính theo dung dịch.'),
    v13('ing_acetyl_tetrapeptide3', 'Peptide acetyl tetrapeptide-3 (tóc)', 'Acetyl tetrapeptide-3', 'Acetyl Tetrapeptide-3', ['active'], 'cool_down', 0.0005, 0.005, 'synthetic', notes='Thường bán dạng dung dịch pha sẵn; tính theo dung dịch.'),
    v13('ing_hydroxypalmitoyl_sphinganine', 'Hydroxypalmitoyl sphinganin', 'Hydroxypalmitoyl sphinganine', 'Hydroxypalmitoyl Sphinganine', ['active'], 'oil', 0.05, 0.5, 'synthetic'),
    v13('ing_bromelain', 'Bromelain (enzyme dứa)', 'Bromelain', 'Bromelain', ['exfoliant', 'active'], 'cool_down', 0.1, 1, 'plant', notes='Enzyme mất hoạt tính khi nóng; thử trên vùng da nhỏ.'),
    v13('ing_papain', 'Papain (enzyme đu đủ)', 'Papain', 'Papain', ['exfoliant', 'active'], 'cool_down', 0.1, 1, 'plant', notes='Enzyme mất hoạt tính khi nóng; thử trên vùng da nhỏ.'),
    v13('ing_yogurt', 'Sữa chua', 'Yogurt', 'Yogurt', ['active'], 'water', 0.5, 5, 'animal', notes='Dễ hỏng: cần hệ bảo quản mạnh.', allergens=['milk']),
    v13('ing_donkey_milk', 'Sữa lừa', 'Donkey milk', 'Donkey Milk', ['active'], 'water', 1, 10, 'animal', notes='Không thuần chay; dễ hỏng.', allergens=['milk']),
    v13('ing_albumen', 'Lòng trắng trứng', 'Egg white', 'Albumen', ['active'], 'water', 1, 10, 'animal', notes='Dễ hỏng: dùng ngay hoặc có hệ bảo quản.', allergens=['egg']),
    v13('ing_rosa_centifolia_water', 'Nước cất hoa hồng trăm cánh', 'Cabbage rose water', 'Rosa Centifolia Flower Water', ['solvent', 'botanical_extract'], 'water', 5, 90, 'plant'),
    v13('ing_orange_water', 'Nước cất quả cam', 'Orange fruit water', 'Citrus Aurantium Dulcis Fruit Water', ['solvent', 'botanical_extract'], 'water', 5, 30, 'plant'),
    v13('ing_myrrh_extract', 'Chiết xuất nhựa một dược', 'Myrrh resin extract', 'Commiphora Myrrha Resin Extract', ['botanical_extract'], 'oil', 0.1, 1, 'plant'),
    v13('ing_tiare_extract', 'Chiết xuất hoa tiare', 'Tiare flower extract', 'Gardenia Taitensis Flower Extract', ['botanical_extract'], 'oil', 0.1, 3, 'plant'),
    v13('ing_quinoa_extract', 'Chiết xuất hạt diêm mạch', 'Quinoa seed extract', 'Chenopodium Quinoa Seed Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant'),
    v13('ing_bamboo_shoot_extract', 'Chiết xuất măng tre', 'Bamboo shoot extract', 'Bambusa Vulgaris Shoot Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant'),
    v13('ing_sakura_extract', 'Chiết xuất hoa anh đào', 'Cherry blossom extract', 'Prunus Serrulata Flower Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant'),
    v13('ing_cornflower_extract', 'Chiết xuất hoa xa cúc lam', 'Cornflower extract', 'Centaurea Cyanus Flower Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant'),
    v13('ing_yuzu_extract', 'Chiết xuất quả yuzu', 'Yuzu fruit extract', 'Citrus Junos Fruit Extract', ['botanical_extract', 'antioxidant'], 'water', 0.1, 3, 'plant'),
    v13('ing_apple_stem_cell', 'Chiết xuất nuôi cấy tế bào táo', 'Apple fruit cell culture extract', 'Malus Domestica Fruit Cell Culture Extract', ['botanical_extract', 'active'], 'water', 0.1, 2, 'plant'),
    v13('ing_camellia_oleifera_leaf_extract', 'Chiết xuất lá trà dầu', 'Camellia oleifera leaf extract', 'Camellia Oleifera Leaf Extract', ['botanical_extract', 'antioxidant'], 'water', 0.1, 3, 'plant'),
    v13('ing_hibiscus_mutabilis_extract', 'Chiết xuất hoa phù dung', 'Cotton rose flower extract', 'Hibiscus Mutabilis Flower Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant'),
    v13('ing_orange_extract', 'Chiết xuất quả cam', 'Orange fruit extract', 'Citrus Sinensis Fruit Extract', ['botanical_extract', 'antioxidant'], 'water', 0.1, 3, 'plant'),
    v13('ing_robusta_extract', 'Chiết xuất hạt cà phê robusta', 'Robusta coffee seed extract', 'Coffea Robusta Seed Extract', ['botanical_extract', 'antioxidant'], 'water', 0.1, 3, 'plant'),
    v13('ing_blackberry_extract', 'Chiết xuất quả mâm xôi đen', 'Blackberry fruit extract', 'Rubus Fruticosus Fruit Extract', ['botanical_extract', 'antioxidant'], 'water', 0.1, 3, 'plant'),
    v13('ing_blackcurrant', 'Lý chua đen', 'Blackcurrant', 'Ribes Nigrum', ['botanical_extract', 'antioxidant'], 'water', 0.1, 3, 'plant'),
]
ingredients += V16
ING.update({i["id"]: i for i in V16})
# v1.7: chất bảo quản được phép (Phụ lục V EU, Phụ lục VI ASEAN) và tinh dầu, kèm giới hạn pháp lý và cảnh báo (chờ duyệt).
V17 = [
    v13('ing_benzoic_acid', 'Axit benzoic', 'Benzoic acid', 'Benzoic Acid', ['preservative'], 'water', 0.1, 0.5, 'synthetic', notes='Chất bảo quản Phụ lục V: lưu trên da tối đa 0,5%, rửa trôi 2,5%; chỉ hiệu quả ở pH ≤ 5,5.'),
    v13('ing_sorbic_acid', 'Axit sorbic', 'Sorbic acid', 'Sorbic Acid', ['preservative'], 'water', 0.1, 0.6, 'synthetic', notes='Chất bảo quản Phụ lục V: tối đa 0,6%; chỉ hiệu quả ở pH ≤ 5,5.'),
    v13('ing_potassium_benzoate', 'Kali benzoat', 'Potassium benzoate', 'Potassium Benzoate', ['preservative'], 'water', 0.2, 0.6, 'synthetic', notes='Chất bảo quản Phụ lục V: tối đa 0,5% tính theo axit benzoic (khoảng 0,65% muối); chỉ hiệu quả ở pH ≤ 5,5.'),
    v13('ing_sodium_dehydroacetate', 'Natri dehydroacetat', 'Sodium dehydroacetate', 'Sodium Dehydroacetate', ['preservative'], 'water', 0.1, 0.6, 'synthetic', notes='Chất bảo quản Phụ lục V: tối đa 0,6% tính theo axit; không dùng cho sản phẩm dạng xịt.'),
    v13('ing_methylparaben', 'Methylparaben', 'Methylparaben', 'Methylparaben', ['preservative'], 'water', 0.1, 0.4, 'synthetic', notes='Chất bảo quản Phụ lục V: tối đa 0,4% (tính theo axit) cho một paraben, tổng các paraben tối đa 0,8%.'),
    v13('ing_ethylparaben', 'Ethylparaben', 'Ethylparaben', 'Ethylparaben', ['preservative'], 'water', 0.1, 0.4, 'synthetic', notes='Chất bảo quản Phụ lục V: tối đa 0,4% (tính theo axit) cho một paraben, tổng các paraben tối đa 0,8%.'),
    v13('ing_rosemary_oil', 'Tinh dầu hương thảo', 'Rosemary leaf oil', 'Rosmarinus Officinalis Leaf Oil', ['fragrance', 'botanical_extract'], 'cool_down', 0.1, 1, 'plant', notes='Tinh dầu: chứa chất gây dị ứng hương liệu phải ghi nhãn (limonene, linalool, camphor). Không dùng cho người động kinh.', allergens=['limonene', 'linalool', 'fragrance']),
    v13('ing_geranium_oil', 'Tinh dầu phong lữ (geranium)', 'Geranium flower oil', 'Pelargonium Graveolens Flower Oil', ['fragrance', 'botanical_extract'], 'cool_down', 0.05, 0.5, 'plant', notes='Tinh dầu: giàu citronellol, geraniol, linalool – các chất gây dị ứng phải ghi nhãn.', allergens=['citronellol', 'geraniol', 'linalool', 'fragrance']),
    v13('ing_roman_chamomile_oil', 'Tinh dầu cúc La Mã', 'Roman chamomile oil', 'Anthemis Nobilis Flower Oil', ['fragrance', 'botanical_extract'], 'cool_down', 0.05, 0.5, 'plant', notes='Tinh dầu: có thể gây dị ứng với người dị ứng họ Cúc; chứa chất gây dị ứng phải ghi nhãn.', allergens=['fragrance']),
    v13('ing_ylang_ylang_oil', 'Tinh dầu ngọc lan tây (ylang ylang)', 'Ylang ylang flower oil', 'Cananga Odorata Flower Oil', ['fragrance', 'botanical_extract'], 'cool_down', 0.05, 0.5, 'plant', notes='Tinh dầu: chứa linalool, benzyl benzoat, benzyl salicylat, geraniol, farnesol, isoeugenol – các chất gây dị ứng phải ghi nhãn; dễ gây mẫn cảm.', allergens=['linalool', 'benzyl_benzoate', 'benzyl_salicylate', 'geraniol', 'farnesol', 'isoeugenol', 'fragrance']),
    v13('ing_palmarosa_oil', 'Tinh dầu palmarosa', 'Palmarosa oil', 'Cymbopogon Martini Oil', ['fragrance', 'botanical_extract'], 'cool_down', 0.05, 0.5, 'plant', notes='Tinh dầu: giàu geraniol, chứa linalool – các chất gây dị ứng phải ghi nhãn.', allergens=['geraniol', 'linalool', 'fragrance']),
    v13('ing_cornmint_oil', 'Tinh dầu bạc hà Á', 'Cornmint leaf oil', 'Mentha Arvensis Leaf Oil', ['fragrance', 'botanical_extract'], 'cool_down', 0.05, 1, 'plant', notes='Tinh dầu: tạo mát mạnh, chứa limonene phải ghi nhãn. Không dùng cho trẻ nhỏ, tránh vùng mắt.', allergens=['limonene', 'fragrance']),
    v13('ing_eucalyptus_oil', 'Tinh dầu khuynh diệp (bạch đàn)', 'Eucalyptus leaf oil', 'Eucalyptus Globulus Leaf/Twig Oil', ['fragrance', 'botanical_extract'], 'cool_down', 0.05, 1, 'plant', notes='Tinh dầu: giàu eucalyptol, chứa limonene phải ghi nhãn. Không dùng gần mũi trẻ nhỏ.', allergens=['limonene', 'fragrance']),
    v13('ing_lavandin_oil', 'Tinh dầu oải hương lai (lavandin)', 'Lavandin oil', 'Lavandula Intermedia Flower/Leaf/Stem Oil', ['fragrance', 'botanical_extract'], 'cool_down', 0.1, 1, 'plant', notes='Tinh dầu: chứa linalool, linalyl acetat, camphor, limonene – các chất gây dị ứng phải ghi nhãn.', allergens=['linalool', 'limonene', 'fragrance']),
    v13('ing_sweet_orange_oil', 'Tinh dầu vỏ cam ngọt', 'Sweet orange peel oil', 'Citrus Aurantium Dulcis Peel Oil', ['fragrance', 'botanical_extract'], 'cool_down', 0.1, 1, 'plant', notes='Tinh dầu: gần như toàn bộ là limonene, chứa linalool, citral – phải ghi nhãn; limonene oxy hoá dễ gây mẫn cảm.', allergens=['limonene', 'linalool', 'citral', 'fragrance']),
    v13('ing_litsea_oil', 'Tinh dầu màng tang (litsea)', 'Litsea cubeba fruit oil', 'Litsea Cubeba Fruit Oil', ['fragrance', 'botanical_extract'], 'cool_down', 0.05, 0.3, 'plant', notes='Tinh dầu: giàu citral (chất gây mẫn cảm mạnh), chứa limonene, geraniol, linalool – phải ghi nhãn; giữ mức thấp.', allergens=['citral', 'limonene', 'geraniol', 'linalool', 'fragrance']),
    v13('ing_neroli_oil', 'Tinh dầu hoa cam đắng (neroli)', 'Neroli oil', 'Citrus Aurantium Amara Flower Oil', ['fragrance', 'botanical_extract'], 'cool_down', 0.05, 0.5, 'plant', notes='Tinh dầu: chứa linalool, limonene, geraniol, farnesol – các chất gây dị ứng phải ghi nhãn.', allergens=['linalool', 'limonene', 'geraniol', 'farnesol', 'fragrance']),
    v13('ing_cedarwood_oil', 'Tinh dầu tuyết tùng Atlas', 'Atlas cedarwood oil', 'Cedrus Atlantica Bark Oil', ['fragrance', 'botanical_extract'], 'cool_down', 0.05, 1, 'plant', notes="Tinh dầu thuộc Phụ lục III/122 EU: phải ghi 'Cedrus Atlantica Oil/Extract' trong bảng thành phần khi vượt ngưỡng ghi nhãn chất gây dị ứng.", allergens=['fragrance']),
]
for _i, _s in zip(V17, [['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi'], ['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi'], ['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi'], ['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi'], ['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi'], ['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi'], ['src_cosing', 'src_eu_allergens'], ['src_cosing', 'src_eu_allergens'], ['src_cosing', 'src_eu_allergens'], ['src_cosing', 'src_eu_allergens'], ['src_cosing', 'src_eu_allergens'], ['src_cosing', 'src_eu_allergens'], ['src_cosing', 'src_eu_allergens'], ['src_cosing', 'src_eu_allergens'], ['src_cosing', 'src_eu_allergens'], ['src_cosing', 'src_eu_allergens'], ['src_cosing', 'src_eu_allergens'], ['src_cosing', 'src_eu_allergens', 'src_eu_annex_iii']]):
    _i['source_ids'] = _s
ingredients += V17
ING.update({i["id"]: i for i in V17})
warnings += [
    w("wrn_i_benzoic_acid", "ingredient", "ing_benzoic_acid", "warning", "dosage",
      "Axit benzoic: tối đa 0,5% với sản phẩm lưu trên da, 2,5% với sản phẩm rửa trôi (1,7% với sản phẩm răng miệng); chỉ hiệu quả ở pH ≤ 5,5.",
      ["src_eu_annex_v", "src_asean_annex_vi"]),
    w("wrn_i_sorbic_acid", "ingredient", "ing_sorbic_acid", "warning", "dosage",
      "Axit sorbic: tối đa 0,6%, tính chung với các muối sorbat; chỉ hiệu quả ở pH ≤ 5,5.", ["src_eu_annex_v", "src_asean_annex_vi"]),
    w("wrn_i_potassium_benzoate", "ingredient", "ing_potassium_benzoate", "warning", "dosage",
      "Kali benzoat: tối đa 0,5% tính theo axit benzoic (khoảng 0,65% muối); cộng dồn với các benzoat khác; chỉ hiệu quả ở pH ≤ 5,5.",
      ["src_eu_annex_v", "src_asean_annex_vi"]),
    w("wrn_i_sodium_dehydroacetate", "ingredient", "ing_sodium_dehydroacetate", "warning", "dosage",
      "Natri dehydroacetat: tối đa 0,6% tính theo axit dehydroacetic; không dùng trong sản phẩm dạng xịt.", ["src_eu_annex_v", "src_asean_annex_vi"]),
    w("wrn_i_parabens", "ingredient", "ing_methylparaben", "warning", "dosage",
      "Methylparaben: tối đa 0,4% (tính theo axit) khi dùng một paraben; tổng các paraben tối đa 0,8%.", ["src_eu_annex_v", "src_asean_annex_vi"]),
    w("wrn_i_ethylparaben", "ingredient", "ing_ethylparaben", "warning", "dosage",
      "Ethylparaben: tối đa 0,4% (tính theo axit) khi dùng một paraben; tổng các paraben tối đa 0,8%.", ["src_eu_annex_v", "src_asean_annex_vi"]),
] + [
    w("wrn_i_" + _id[4:], "ingredient", _id, "warning", "allergy",
      _name + ": tinh dầu chứa chất gây dị ứng hương liệu; phải ghi tên chất gây dị ứng trên nhãn khi vượt 0,001% (lưu trên da) hoặc 0,01% (rửa trôi). "
      "Không dùng nguyên chất, thử trên vùng da nhỏ trước khi dùng.", ["src_eu_allergens"])
    for _id, _name in [("ing_rosemary_oil", "Tinh dầu hương thảo"), ("ing_geranium_oil", "Tinh dầu phong lữ"),
                       ("ing_roman_chamomile_oil", "Tinh dầu cúc La Mã"), ("ing_ylang_ylang_oil", "Tinh dầu ngọc lan tây"),
                       ("ing_palmarosa_oil", "Tinh dầu palmarosa"), ("ing_cornmint_oil", "Tinh dầu bạc hà Á"),
                       ("ing_eucalyptus_oil", "Tinh dầu khuynh diệp"), ("ing_lavandin_oil", "Tinh dầu lavandin"),
                       ("ing_sweet_orange_oil", "Tinh dầu vỏ cam ngọt"), ("ing_litsea_oil", "Tinh dầu màng tang"),
                       ("ing_neroli_oil", "Tinh dầu neroli"), ("ing_cedarwood_oil", "Tinh dầu tuyết tùng Atlas")]
]
# v1.8: chất dưỡng tóc cation, chất bảo quản và chất trị gàu có giới hạn (EU Phụ lục III/V, ASEAN), thêm tinh dầu kèm cảnh báo.
V18 = [
    v13('ing_cetrimonium_chloride', 'Cetrimonium clorua (CTAC)', 'Cetrimonium chloride', 'Cetrimonium Chloride', ['conditioning', 'emulsifier'], 'water', 0.2, 2.5, 'synthetic', notes='Phụ lục III/286 EU: dầu xả rửa trôi tối đa 2,5%, lưu trên tóc 1%, lưu trên mặt 0,5% (tính theo chất hoạt động, cộng dồn với steartrimonium clorua). Hàng thương mại thường là dung dịch 30%.'),
    v13('ing_behentrimonium_chloride', 'Behentrimonium clorua (BTAC)', 'Behentrimonium chloride', 'Behentrimonium Chloride', ['conditioning', 'emulsifier'], 'oil', 0.5, 5, 'plant_derived_modified', notes='Phụ lục III/287 EU: dầu xả rửa trôi tối đa 5%, sản phẩm lưu trên tóc hoặc mặt 3% (cộng dồn với cetrimonium, steartrimonium clorua).'),
    v13('ing_sodium_salicylate', 'Natri salicylat', 'Sodium salicylate', 'Sodium Salicylate', ['preservative'], 'water', 0.1, 0.5, 'synthetic', notes='Chất bảo quản Phụ lục V/3: tối đa 0,5% tính theo axit salicylic; không dùng cho trẻ dưới 3 tuổi (trừ dầu gội), sản phẩm răng miệng, dạng xịt.'),
    v13('ing_propylparaben', 'Propylparaben', 'Propylparaben', 'Propylparaben', ['preservative'], 'water', 0.05, 0.14, 'synthetic', notes='Chất bảo quản Phụ lục V/12a: tối đa 0,14% (tính theo axit, cộng với butylparaben); tổng paraben 0,8%; không dùng cho sản phẩm lưu trên vùng quấn tã trẻ dưới 3 tuổi.'),
    v13('ing_piroctone_olamine', 'Piroctone olamine (chống gàu)', 'Piroctone olamine', 'Piroctone Olamine', ['active', 'preservative'], 'water', 0.1, 1, 'synthetic', notes='Phụ lục V/35 EU: rửa trôi tối đa 1%, sản phẩm khác 0,5%. Muối amin: không phối với chất tạo nitrosamin (Phụ lục III/61).'),
    v13('ing_climbazole', 'Climbazole (chống gàu)', 'Climbazole', 'Climbazole', ['active', 'preservative'], 'oil', 0.2, 0.5, 'synthetic', notes='Phụ lục V/32 EU: dầu gội rửa trôi tối đa 0,5%; lotion tóc, kem mặt, sản phẩm chân 0,2%.'),
    v13('ing_o_cymen_5_ol', 'o-Cymen-5-ol', 'o-Cymen-5-ol', 'o-Cymen-5-ol', ['preservative'], 'cool_down', 0.05, 0.1, 'synthetic', notes='Chất bảo quản Phụ lục V/38: tối đa 0,1%.'),
    v13('ing_ethyl_lauroyl_arginate', 'Ethyl lauroyl arginat HCl (LAE)', 'Ethyl lauroyl arginate HCl', 'Ethyl Lauroyl Arginate HCl', ['preservative'], 'water', 0.1, 0.4, 'synthetic', notes='Chất bảo quản Phụ lục V/58: tối đa 0,4% (nước súc miệng 0,15%); không dùng cho trẻ dưới 10 tuổi, son môi, sản phẩm răng miệng khác, dạng xịt.'),
    v13('ing_spearmint_oil', 'Tinh dầu bạc hà lục (spearmint)', 'Spearmint leaf oil', 'Mentha Viridis Leaf Oil', ['fragrance', 'botanical_extract'], 'cool_down', 0.05, 1, 'plant', notes='Tinh dầu: giàu carvone, chứa limonene – các chất gây dị ứng phải ghi nhãn.', allergens=['limonene', 'fragrance']),
    v13('ing_cypress_oil', 'Tinh dầu bách (cypress)', 'Cypress leaf oil', 'Cupressus Sempervirens Leaf Oil', ['fragrance', 'botanical_extract'], 'cool_down', 0.05, 1, 'plant', notes='Tinh dầu thuộc Phụ lục III/123 EU: chỉ số peroxide dưới 10 mmol/L; chứa limonene phải ghi nhãn.', allergens=['limonene', 'fragrance']),
    v13('ing_siberian_fir_oil', 'Tinh dầu lá linh sam Siberia', 'Siberian fir needle oil', 'Abies Sibirica Needle Oil', ['fragrance', 'botanical_extract'], 'cool_down', 0.05, 1, 'plant', notes='Tinh dầu thuộc Phụ lục III/106 EU: chỉ số peroxide dưới 10 mmol/L; chứa limonene phải ghi nhãn.', allergens=['limonene', 'fragrance']),
    v13('ing_scots_pine_oil', 'Tinh dầu lá thông Scotland', 'Scots pine leaf oil', 'Pinus Sylvestris Leaf Oil', ['fragrance', 'botanical_extract'], 'cool_down', 0.05, 1, 'plant', notes='Tinh dầu thuộc Phụ lục III/110 EU: chỉ số peroxide dưới 10 mmol/L; chứa limonene phải ghi nhãn. Dễ oxy hoá thành chất gây mẫn cảm.', allergens=['limonene', 'fragrance']),
    v13('ing_virginia_cedarwood_oil', 'Tinh dầu gỗ tuyết tùng Virginia', 'Virginia cedarwood oil', 'Juniperus Virginiana Wood Oil', ['fragrance', 'botanical_extract'], 'cool_down', 0.05, 1, 'plant', notes='Tinh dầu thuộc danh sách chất gây dị ứng hương liệu (EU 2023/1545): phải ghi tên trên nhãn khi vượt ngưỡng.', allergens=['fragrance']),
    v13('ing_rose_oil', 'Tinh dầu hoa hồng trăm cánh', 'Cabbage rose flower oil', 'Rosa Centifolia Flower Oil', ['fragrance', 'botanical_extract'], 'cool_down', 0.01, 0.2, 'plant', notes='Tinh dầu: chứa citronellol, geraniol, eugenol, linalool, farnesol; bản thân tinh dầu thuộc danh sách chất gây dị ứng hương liệu (EU 2023/1545) phải ghi nhãn.', allergens=['citronellol', 'geraniol', 'eugenol', 'linalool', 'farnesol', 'fragrance']),
    v13('ing_carrot_seed_oil', 'Tinh dầu hạt cà rốt', 'Carrot seed oil', 'Daucus Carota Sativa Seed Oil', ['fragrance', 'botanical_extract'], 'cool_down', 0.1, 1, 'plant', notes='Tinh dầu (không phải dầu nền): mùi đất, chứa chất gây dị ứng phải ghi nhãn.', allergens=['fragrance']),
    v13('ing_calendula_oil', 'Dầu ngâm hoa cúc vạn thọ (calendula)', 'Calendula flower oil', 'Calendula Officinalis Flower Oil', ['emollient', 'botanical_extract'], 'oil', 1, 10, 'plant', notes='Có thể gây dị ứng ở người dị ứng họ Cúc.'),
]
for _i, _s in zip(V18, [['src_cosing', 'src_eu_annex_iii', 'src_eu_annex_v', 'src_asean_annex_vi'], ['src_cosing', 'src_eu_annex_iii', 'src_eu_annex_v', 'src_asean_annex_vi'], ['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi'], ['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi'], ['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi'], ['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi'], ['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi'], ['src_cosing', 'src_eu_annex_iii', 'src_eu_annex_v', 'src_asean_annex_vi'], ['src_cosing', 'src_eu_allergens'], ['src_cosing', 'src_eu_allergens', 'src_eu_annex_iii'], ['src_cosing', 'src_eu_allergens', 'src_eu_annex_iii'], ['src_cosing', 'src_eu_allergens', 'src_eu_annex_iii'], ['src_cosing', 'src_eu_allergens'], ['src_cosing', 'src_eu_allergens'], ['src_cosing', 'src_eu_allergens'], ['src_cosing']]):
    _i['source_ids'] = _s
ingredients += V18
ING.update({i["id"]: i for i in V18})
# v1.9: chất hoà tan, nhũ hoá PEG, polymer dưỡng tóc, dung môi, bột độn và ester nhẹ.
V19 = [
    v13('ing_peg7_glyceryl_cocoate', 'PEG-7 glyceryl cocoate (bù lipid)', 'PEG-7 glyceryl cocoate', 'PEG-7 Glyceryl Cocoate', ['emollient', 'emulsifier'], 'water', 1, 5, 'plant_derived_modified', notes='Tan trong nước; thêm 1–3% vào sữa rửa mặt, sữa tắm để giảm khô da sau khi rửa.'),
    v13('ing_ceteareth_20', 'Ceteareth-20', 'Ceteareth-20', 'Ceteareth-20', ['emulsifier'], 'oil', 1, 4, 'plant_derived_modified', notes='Chất nhũ hoá O/W HLB khoảng 15; thường phối với cetearyl alcohol hoặc glyceryl stearate. Có thể chứa vết 1,4-dioxane, chọn nguồn đã tinh chế.'),
    v13('ing_peg100_stearate', 'PEG-100 stearat', 'PEG-100 stearate', 'PEG-100 Stearate', ['emulsifier'], 'oil', 1, 5, 'plant_derived_modified', notes='Thường bán dạng hỗn hợp với glyceryl stearate (Arlacel 165); cho kem mịn, bền.'),
    v13('ing_peg150_distearate', 'PEG-150 distearat', 'PEG-150 distearate', 'PEG-150 Distearate', ['thickener'], 'water', 0.5, 3, 'plant_derived_modified', notes='Làm đặc dầu gội, sữa tắm; hoà tan ở 60–70 °C rồi thêm vào hệ hoạt động bề mặt.'),
    v13('ing_peg120_methyl_glucose_dioleate', 'PEG-120 methyl glucose dioleat', 'PEG-120 methyl glucose dioleate', 'PEG-120 Methyl Glucose Dioleate', ['thickener'], 'water', 0.5, 3, 'plant_derived_modified', notes='Làm đặc sữa rửa mặt, dầu gội trẻ em; dịu với mắt.'),
    v13('ing_polyquaternium_37', 'Polyquaternium-37', 'Polyquaternium-37', 'Polyquaternium-37', ['thickener', 'conditioning'], 'water', 0.5, 3, 'synthetic', notes='Polymer cation làm đặc nhanh ở nhiệt độ phòng; tạo gel trong suốt, dưỡng tóc. Không phối với carbomer hay chất anion nồng độ cao.'),
    v13('ing_polyquaternium_11', 'Polyquaternium-11', 'Polyquaternium-11', 'Polyquaternium-11', ['conditioning'], 'water', 0.5, 3, 'synthetic', notes='Polymer tạo màng giữ nếp tóc (gel, mousse); hàng thương mại thường là dung dịch 20%.'),
    v13('ing_sodium_polyacrylate', 'Natri polyacrylat', 'Sodium polyacrylate', 'Sodium Polyacrylate', ['thickener'], 'water', 0.2, 2, 'synthetic', notes='Làm đặc và ổn định nhũ tương; kém chịu điện giải.'),
    v13('ing_peg8', 'PEG-8', 'PEG-8', 'PEG-8', ['humectant', 'solvent'], 'water', 1, 10, 'synthetic', notes='Polyethylene glycol khối lượng thấp; giữ ẩm, hoà tan hoạt chất.'),
    v13('ing_peg12_dimethicone', 'PEG-12 dimethicone', 'PEG-12 dimethicone', 'PEG-12 Dimethicone', ['conditioning', 'emollient'], 'water', 0.5, 3, 'synthetic', notes='Silicone tan trong nước: cho cảm giác mượt trong toner, dầu gội, sữa tắm mà không bết.'),
    v13('ing_peg20_methyl_glucose_sesquistearate', 'PEG-20 methyl glucose sesquistearat', 'PEG-20 methyl glucose sesquistearate', 'PEG-20 Methyl Glucose Sesquistearate', ['emulsifier'], 'oil', 1, 3, 'plant_derived_modified', notes='Phối cặp với methyl glucose sesquistearate cho kem dịu nhẹ.'),
    v13('ing_peg4', 'PEG-4', 'PEG-4', 'PEG-4', ['solvent', 'humectant'], 'water', 1, 10, 'synthetic', notes='Dung môi lỏng, giữ ẩm; hay dùng hoà tan hoạt chất khó tan.'),
    v13('ing_polysorbate_85', 'Polysorbate 85', 'Polysorbate 85', 'Polysorbate 85', ['emulsifier'], 'oil', 0.5, 5, 'plant_derived_modified', notes='HLB khoảng 11; nhũ hoá dầu và làm mềm dầu tẩy trang.'),
    v13('ing_steareth_2', 'Steareth-2', 'Steareth-2', 'Steareth-2', ['emulsifier'], 'oil', 1, 4, 'synthetic', notes='HLB khoảng 5; phối cặp với steareth-21 (tỉ lệ khoảng 3:2) cho nhũ tương bền, chịu điện giải.'),
    v13('ing_steareth_21', 'Steareth-21', 'Steareth-21', 'Steareth-21', ['emulsifier'], 'oil', 1, 4, 'synthetic', notes='HLB khoảng 15,5; phối cặp với steareth-2.'),
    v13('ing_ceteareth_12', 'Ceteareth-12', 'Ceteareth-12', 'Ceteareth-12', ['emulsifier'], 'oil', 1, 4, 'plant_derived_modified', notes='HLB khoảng 13,5; phối với ceteareth-20 và cetearyl alcohol.'),
    v13('ing_oleth_10', 'Oleth-10', 'Oleth-10', 'Oleth-10', ['emulsifier'], 'oil', 0.5, 3, 'plant_derived_modified', notes='Nhũ hoá và hoà tan dầu, hương trong sản phẩm nước.'),
    v13('ing_peg60_hydrogenated_castor_oil', 'PEG-60 dầu thầu dầu hydro hoá', 'PEG-60 hydrogenated castor oil', 'PEG-60 Hydrogenated Castor Oil', ['emulsifier'], 'cool_down', 0.5, 5, 'plant_derived_modified', notes='Chất hoà tan tinh dầu, hương vào toner, xịt khoáng; thường cần 3–5 phần trên 1 phần tinh dầu. Trộn với tinh dầu trước rồi mới cho nước.'),
    v13('ing_alcohol_denat', 'Cồn biến tính', 'Denatured alcohol', 'Alcohol Denat.', ['solvent'], 'cool_down', 5, 70, 'plant_or_synthetic', notes='Ethanol đã thêm chất biến tính (không uống được). Dễ cháy; làm khô da khi dùng nhiều.'),
    v13('ing_alcohol', 'Cồn ethanol', 'Ethanol', 'Alcohol', ['solvent'], 'cool_down', 5, 70, 'plant_or_synthetic', notes='Dễ cháy, bảo quản bình kín xa lửa; làm khô da khi dùng nhiều cho da khô.'),
    v13('ing_hydrated_silica', 'Silica ngậm nước', 'Hydrated silica', 'Hydrated Silica', ['thickener', 'exfoliant'], 'water', 1, 25, 'mineral', notes='Hạt mài mịn trong kem đánh răng, tẩy da chết; dạng bột thấm dầu.'),
    v13('ing_maltodextrin', 'Maltodextrin', 'Maltodextrin', 'Maltodextrin', ['thickener'], 'water', 1, 10, 'plant', notes='Chất tạo màng, độn từ tinh bột; dùng trong mặt nạ bột, chất mang chiết xuất.'),
    v13('ing_cellulose', 'Cellulose (bột)', 'Cellulose', 'Cellulose', ['thickener'], 'solid', 1, 20, 'plant', notes='Bột độn thấm hút, cho phấn và mặt nạ khô; hạt thô hơn có thể dùng làm hạt mài nhẹ.'),
    v13('ing_sodium_phosphate', 'Natri phosphat', 'Sodium phosphate', 'Sodium Phosphate', ['ph_adjuster'], 'water', 0.05, 1, 'mineral', notes='Muối đệm pH; phối với disodium phosphate để giữ pH ổn định.'),
    v13('ing_lauric_acid', 'Axit lauric', 'Lauric acid', 'Lauric Acid', ['emulsifier', 'surfactant'], 'oil', 1, 10, 'plant', notes='Axit béo C12 từ dầu dừa; dùng trong xà phòng (bọt nhiều) và làm chất đồng nhũ hoá. Có thể gây bít tắc ở người dễ nổi mụn.'),
    v13('ing_microcrystalline_cellulose', 'Cellulose vi tinh thể', 'Microcrystalline cellulose', 'Microcrystalline Cellulose', ['thickener'], 'water', 0.5, 5, 'plant', notes='Ổn định gel, thường phối với cellulose gum; tạo kết cấu mịn.'),
    v13('ing_pvp', 'PVP (polyvinylpyrrolidone)', 'Polyvinylpyrrolidone', 'PVP', ['conditioning', 'thickener'], 'water', 1, 5, 'synthetic', notes='Polymer tạo màng giữ nếp tóc, mascara; hút ẩm, dễ dính nếu dùng nhiều.'),
    v13('ing_mannitol', 'Mannitol', 'Mannitol', 'Mannitol', ['humectant'], 'water', 0.5, 5, 'plant', notes='Đường rượu giữ ẩm, bắt gốc hydroxyl; ít dính hơn sorbitol.'),
    v13('ing_calcium_pantothenate', 'Canxi pantothenat (vitamin B5)', 'Calcium pantothenate', 'Calcium Pantothenate', ['conditioning', 'active'], 'water', 0.1, 1, 'synthetic', notes='Dạng muối bột của vitamin B5; tan trong nước.'),
    v13('ing_polyvinyl_alcohol', 'Polyvinyl alcohol (PVA)', 'Polyvinyl alcohol', 'Polyvinyl Alcohol', ['thickener'], 'water', 5, 15, 'synthetic', notes='Polymer tạo màng cho mặt nạ lột: hoà trong nước nóng 80–90 °C, khuấy đến khi trong rồi để nguội.'),
    v13('ing_beta_sitosterol', 'Beta-sitosterol (phytosterol)', 'Beta-sitosterol', 'Beta-Sitosterol', ['emollient', 'active'], 'oil', 0.1, 1, 'plant', notes='Sterol thực vật giống cholesterol; hỗ trợ hàng rào da, đun chảy trong pha dầu.'),
    v13('ing_sorbitan_laurate', 'Sorbitan laurat', 'Sorbitan laurate', 'Sorbitan Laurate', ['emulsifier'], 'oil', 0.5, 5, 'plant_derived_modified', notes='HLB khoảng 8,6; chất làm ướt, đồng nhũ hoá.'),
    v13('ing_disodium_stearoyl_glutamate', 'Dinatri stearoyl glutamat', 'Disodium stearoyl glutamate', 'Disodium Stearoyl Glutamate', ['co_emulsifier'], 'water', 0.2, 1, 'plant_derived_modified', notes='Đồng nhũ hoá gốc axit amin; tăng độ bền kem, cho cảm giác nhẹ.'),
    v13('ing_isopropyl_lauroyl_sarcosinate', 'Isopropyl lauroyl sarcosinat', 'Isopropyl lauroyl sarcosinate', 'Isopropyl Lauroyl Sarcosinate', ['emollient', 'solvent'], 'oil', 2, 10, 'synthetic', notes='Ester lỏng nhẹ, hoà tan tốt chất lọc UV dạng tinh thể.'),
    v13('ing_polyglyceryl_4_laurate', 'Polyglyceryl-4 laurat', 'Polyglyceryl-4 laurate', 'Polyglyceryl-4 Laurate', ['emulsifier'], 'cool_down', 1, 5, 'plant_derived_modified', notes='Chất hoà tan và nhũ hoá nhẹ không chứa PEG; dùng cho nước tẩy trang micellar.'),
    v13('ing_galactoarabinan', 'Galactoarabinan (polysaccharide gỗ thông)', 'Galactoarabinan', 'Galactoarabinan', ['humectant', 'thickener'], 'water', 0.5, 3, 'plant', notes='Polysaccharide từ gỗ thông rụng lá; tạo màng, giữ ẩm và hỗ trợ tẩy tế bào chết bằng AHA.'),
    v13('ing_diatomaceous_earth', 'Đất tảo cát (diatomite)', 'Diatomaceous earth', 'Diatomaceous Earth', ['exfoliant'], 'solid', 1, 10, 'mineral', notes='Bột khoáng xốp thấm dầu mạnh; dùng trong mặt nạ, bột rửa mặt. Tránh hít bụi mịn khi pha.'),
    v13('ing_oleyl_erucate', 'Oleyl erucat', 'Oleyl erucate', 'Oleyl Erucate', ['emollient'], 'oil', 1, 10, 'plant_derived_modified', notes='Ester lỏng giống sáp jojoba; bền oxy hoá.'),
    v13('ing_dextrin', 'Dextrin', 'Dextrin', 'Dextrin', ['thickener'], 'solid', 1, 10, 'plant', notes='Chất kết dính, thấm hút từ tinh bột; dùng trong phấn, mặt nạ bột.'),
    v13('ing_polyglyceryl_3_distearate', 'Polyglyceryl-3 distearat', 'Polyglyceryl-3 distearate', 'Polyglyceryl-3 Distearate', ['emulsifier'], 'oil', 1, 5, 'plant_derived_modified', notes='Chất nhũ hoá không PEG cho kem, lotion; thường phối với glyceryl stearate citrate.'),
    v13('ing_pentasodium_pentetate', 'Pentanatri pentetat', 'Pentasodium pentetate', 'Pentasodium Pentetate', ['preservative_booster'], 'water', 0.05, 0.2, 'synthetic', notes='Chất tạo phức mạnh, giữ màu và mùi; tăng hiệu lực chất bảo quản.'),
    v13('ing_sodium_methyl_oleoyl_taurate', 'Natri methyl oleoyl taurat', 'Sodium methyl oleoyl taurate', 'Sodium Methyl Oleoyl Taurate', ['surfactant'], 'water', 3, 15, 'plant_derived_modified', notes='Chất hoạt động bề mặt anion dịu, bọt mịn; hợp sữa rửa mặt cho da nhạy cảm.'),
    v13('ing_dimethyl_isosorbide', 'Dimethyl isosorbide', 'Dimethyl isosorbide', 'Dimethyl Isosorbide', ['solvent'], 'water', 1, 5, 'plant_derived_modified', notes='Dung môi giúp hoạt chất (niacinamide, retinoid) thấm sâu hơn; dùng khoảng 2–5%.'),
    v13('ing_hydrolyzed_elastin', 'Elastin thuỷ phân', 'Hydrolyzed elastin', 'Hydrolyzed Elastin', ['conditioning', 'humectant'], 'cool_down', 0.1, 2, 'animal', notes='Protein thuỷ phân tạo màng, giữ ẩm; nguồn động vật (không thuần chay).'),
    v13('ing_stearyl_heptanoate', 'Stearyl heptanoat', 'Stearyl heptanoate', 'Stearyl Heptanoate', ['emollient'], 'oil', 1, 8, 'plant_derived_modified', notes='Sáp mềm, cho kem lướt mượt và son bóng.'),
    v13('ing_sodium_cocoyl_hydrolyzed_wheat_protein', 'Natri cocoyl protein lúa mì thuỷ phân', 'Sodium cocoyl hydrolyzed wheat protein', 'Sodium Cocoyl Hydrolyzed Wheat Protein', ['surfactant', 'conditioning'], 'water', 1, 10, 'plant_derived_modified', notes='Chất hoạt động bề mặt gốc protein rất dịu; có nguồn lúa mì (gluten).', allergens=['gluten']),
    v13('ing_serica_powder', 'Bột tơ tằm', 'Silk powder', 'Serica Powder', ['conditioning'], 'solid', 0.5, 5, 'animal', notes='Bột tơ tằm cho phấn mịn, thấm dầu nhẹ; nguồn động vật.'),
    v13('ing_aminobutyric_acid', 'GABA (axit aminobutyric)', 'Gamma-aminobutyric acid', 'Aminobutyric Acid', ['active'], 'water', 0.1, 2, 'synthetic', notes='Axit amin tan trong nước, được quảng bá giúp thư giãn nếp nhăn biểu cảm và làm dịu; bằng chứng còn hạn chế.'),
    v13('ing_c13_14_isoparaffin', 'C13-14 isoparaffin', 'C13-14 isoparaffin', 'C13-14 Isoparaffin', ['emollient', 'solvent'], 'oil', 1, 10, 'synthetic', notes='Dầu hydrocarbon nhẹ; hay gặp trong polymer làm đặc dạng lỏng (polyacrylamide, laureth-7).'),
    v13('ing_isododecane', 'Isododecane', 'Isododecane', 'Isododecane', ['emollient', 'solvent'], 'oil', 2, 30, 'synthetic', notes='Dầu bay hơi nhanh, không nhờn; dùng trong son lâu trôi, mascara, tẩy trang. Dễ cháy.'),
    v13('ing_peg75_lanolin', 'PEG-75 lanolin', 'PEG-75 lanolin', 'PEG-75 Lanolin', ['emollient', 'conditioning'], 'water', 0.5, 5, 'animal', notes='Lanolin biến tính tan trong nước; bù lipid cho dầu gội, sữa tắm. Nguồn mỡ lông cừu.', allergens=['lanolin']),
    v13('ing_peg60_almond_glycerides', 'PEG-60 glyceride hạnh nhân', 'PEG-60 almond glycerides', 'PEG-60 Almond Glycerides', ['emulsifier', 'emollient'], 'water', 1, 5, 'plant_derived_modified', notes='Chất hoà tan và bù lipid gốc dầu hạnh nhân; cảnh báo người dị ứng hạt.', allergens=['tree_nut']),
    v13('ing_laureth_7_citrate', 'Laureth-7 citrat', 'Laureth-7 citrate', 'Laureth-7 Citrate', ['surfactant'], 'water', 2, 10, 'synthetic', notes='Chất hoạt động bề mặt anion dịu, ít gây cay mắt; dùng phụ trợ cho dầu gội, sữa tắm.'),
    v13('ing_cocamide_mea', 'Cocamide MEA', 'Cocamide MEA', 'Cocamide MEA', ['surfactant', 'thickener'], 'water', 1, 4, 'plant_derived_modified', notes='Tăng bọt và làm đặc dầu gội; dạng vảy, cần đun 60–70 °C. Không phối với chất tạo nitrosamin.'),
    v13('ing_coco_caprylate_pure', 'Coco-caprylat', 'Coco-caprylate', 'Coco-Caprylate', ['emollient'], 'oil', 2, 15, 'plant_derived_modified', notes='Ester lỏng nhẹ, khô nhanh, thay cyclomethicone trong sản phẩm tự nhiên.'),
]
ingredients += V19
ING.update({i["id"]: i for i in V19})
# v2.0: chất phổ biến trong mỹ phẩm thương mại: nhũ hoá, làm đặc pha dầu, dung môi, bột khoáng, xà phòng, polymer, chất hỗ trợ.
V20 = [
    v13('ing_edta_acid', 'EDTA (axit)', 'EDTA', 'EDTA', ['preservative_booster'], 'water', 0.05, 0.2, 'synthetic', notes='Dạng axit ít tan; thường dùng muối dinatri hoặc tetranatri EDTA. Khó phân huỷ sinh học, có thể thay bằng natri phytat.'),
    v13('ing_mica', 'Mica (bột khoáng ánh)', 'Mica', 'Mica', ['thickener'], 'solid', 1, 30, 'mineral', notes='Bột khoáng tạo ánh và độ trượt trong phấn, son, bột nhũ. Chọn nguồn có cam kết không dùng lao động trẻ em.'),
    v13('ing_menthol', 'Menthol (tinh thể bạc hà)', 'Menthol', 'Menthol', ['active', 'fragrance'], 'cool_down', 0.05, 1, 'plant_or_synthetic', notes='Tạo cảm giác mát, giảm ngứa; hoà tan vào pha dầu hoặc cồn trước. Trên 1% dễ gây cay rát, tránh vùng mắt và trẻ nhỏ.'),
    v13('ing_glyceryl_oleate', 'Glyceryl oleat', 'Glyceryl oleate', 'Glyceryl Oleate', ['emulsifier', 'emollient'], 'oil', 0.5, 5, 'plant_derived_modified', notes='Đồng nhũ hoá W/O, bù lipid trong sữa tắm, dầu tẩy trang.'),
    v13('ing_octyldodecanol', 'Octyldodecanol', 'Octyldodecanol', 'Octyldodecanol', ['emollient'], 'oil', 1, 15, 'plant_derived_modified', notes='Rượu béo lỏng, không nhờn; hay dùng trong son và kem nền.'),
    v13('ing_isopropyl_alcohol', 'Cồn isopropyl', 'Isopropyl alcohol', 'Isopropyl Alcohol', ['solvent'], 'cool_down', 1, 70, 'synthetic', notes='Dễ cháy; làm khô da hơn ethanol. Dùng chủ yếu cho sản phẩm vệ sinh, tẩy sơn.'),
    v13('ing_disteardimonium_hectorite', 'Disteardimonium hectorit', 'Disteardimonium hectorite', 'Disteardimonium Hectorite', ['thickener'], 'oil', 0.5, 3, 'mineral', notes='Đất sét hữu cơ làm đặc pha dầu, chống lắng bột; cần hoạt hoá bằng propylene carbonate hoặc cồn và khuấy mạnh.'),
    v13('ing_dipropylene_glycol', 'Dipropylene glycol', 'Dipropylene glycol', 'Dipropylene Glycol', ['solvent', 'humectant'], 'water', 1, 10, 'synthetic', notes='Dung môi cho hương liệu và chiết xuất.'),
    v13('ing_pentaerythrityl_hydroxyhydrocinnamate', 'Chất chống oxy hoá pha dầu (Tinogard TT)', 'Pentaerythrityl tetra-di-t-butyl hydroxyhydrocinnamate', 'Pentaerythrityl Tetra-di-t-Butyl Hydroxyhydrocinnamate', ['antioxidant'], 'oil', 0.02, 0.2, 'synthetic', notes='Chống ôi dầu rất hiệu quả ở 0,02–0,1%; thêm vào pha dầu trước khi đun.'),
    v13('ing_propylene_carbonate', 'Propylene carbonat', 'Propylene carbonate', 'Propylene Carbonate', ['solvent'], 'oil', 0.3, 2, 'synthetic', notes='Chất hoạt hoá đất sét hữu cơ (hectorit, bentonit) trong pha dầu.'),
    v13('ing_hexylene_glycol', 'Hexylene glycol', 'Hexylene glycol', 'Hexylene Glycol', ['solvent', 'humectant'], 'water', 0.5, 5, 'synthetic', notes='Dung môi, giảm độ nhớt; hỗ trợ bảo quản nhẹ.'),
    v13('ing_laureth_4', 'Laureth-4', 'Laureth-4', 'Laureth-4', ['emulsifier'], 'oil', 0.5, 5, 'synthetic', notes='Chất nhũ hoá HLB thấp, hoà tan dầu trong dầu tẩy trang.'),
    v13('ing_hydrogenated_palm_glycerides_citrate', 'Glyceride cọ hydro hoá citrat', 'Hydrogenated palm glycerides citrate', 'Hydrogenated Palm Glycerides Citrate', ['antioxidant'], 'oil', 0.05, 0.5, 'plant_derived_modified', notes='Chất hỗ trợ chống oxy hoá, thường bán kèm tocopherol và lecithin (Oxynex).'),
    v13('ing_aluminum_hydroxide', 'Nhôm hydroxit', 'Aluminum hydroxide', 'Aluminum Hydroxide', ['thickener'], 'solid', 0.5, 5, 'mineral', notes='Làm đục, phủ bề mặt bột màu; không phải chất giảm tiết mồ hôi.'),
    v13('ing_sodium_bicarbonate', 'Natri bicarbonat (baking soda)', 'Sodium bicarbonate', 'Sodium Bicarbonate', ['ph_adjuster', 'exfoliant'], 'solid', 0.5, 10, 'mineral', notes='Đệm kiềm, khử mùi, tạo sủi bọt với axit citric (viên sủi bồn tắm). pH khoảng 8,3: không dùng nhiều cho da mặt.'),
    v13('ing_ethylhexyl_palmitate', 'Ethylhexyl palmitat', 'Ethylhexyl palmitate', 'Ethylhexyl Palmitate', ['emollient'], 'oil', 1, 15, 'plant_derived_modified', notes='Ester khô nhanh, thay dầu khoáng; có thể gây bít tắc ở da dễ mụn.'),
    v13('ing_sodium_xylenesulfonate', 'Natri xylensulfonat', 'Sodium xylenesulfonate', 'Sodium Xylenesulfonate', ['solvent'], 'water', 0.5, 3, 'synthetic', notes='Chất tăng tan, giảm độ nhớt hệ tạo bọt.'),
    v13('ing_alumina', 'Alumina (nhôm oxit)', 'Alumina', 'Alumina', ['thickener', 'exfoliant'], 'solid', 0.5, 10, 'mineral', notes='Bột thấm hút, hạt mài vi điểm (microdermabrasion).'),
    v13('ing_triethyl_citrate', 'Triethyl citrat', 'Triethyl citrate', 'Triethyl Citrate', ['solvent'], 'cool_down', 0.5, 5, 'synthetic', notes='Khử mùi (ức chế enzyme vi khuẩn), dung môi hương, chất hoá dẻo sơn móng.'),
    v13('ing_paraffin', 'Sáp paraffin', 'Paraffin', 'Paraffin', ['wax'], 'oil', 1, 20, 'mineral', notes='Sáp dầu mỏ tinh chế; tạo độ cứng cho son, dùng ủ tay chân (parafin bath).'),
    v13('ing_silica_dimethyl_silylate', 'Silica dimethyl silylat', 'Silica dimethyl silylate', 'Silica Dimethyl Silylate', ['thickener'], 'oil', 0.5, 5, 'mineral', notes='Làm đặc dầu thành gel, chống chảy son; bột rất nhẹ, tránh hít.'),
    v13('ing_sodium_sulfate', 'Natri sulfat', 'Sodium sulfate', 'Sodium Sulfate', ['thickener'], 'water', 0.5, 5, 'mineral', notes='Muối chỉnh độ nhớt và độn trong bột tắm.'),
    v13('ing_trimethylsiloxysilicate', 'Trimethylsiloxysilicate', 'Trimethylsiloxysilicate', 'Trimethylsiloxysilicate', ['thickener'], 'oil', 1, 10, 'synthetic', notes='Nhựa silicone tạo màng lâu trôi cho son, kem nền, chống nắng.'),
    v13('ing_sodium_palmate', 'Natri palmat (xà phòng cọ)', 'Sodium palmate', 'Sodium Palmate', ['surfactant'], 'solid', 20, 80, 'plant_derived_modified', notes='Thành phần xà phòng bánh từ dầu cọ xà phòng hoá; pH 9–10.'),
    v13('ing_sodium_palm_kernelate', 'Natri palm kernelat', 'Sodium palm kernelate', 'Sodium Palm Kernelate', ['surfactant'], 'solid', 10, 40, 'plant_derived_modified', notes='Xà phòng từ dầu nhân cọ, cho bọt nhiều.'),
    v13('ing_trideceth_10', 'Trideceth-10', 'Trideceth-10', 'Trideceth-10', ['emulsifier'], 'water', 0.5, 5, 'synthetic', notes='Chất nhũ hoá, hoà tan dầu thơm.'),
    v13('ing_hydroxypropyl_guar_htc', 'Guar cation hydroxypropyl', 'Hydroxypropyl guar hydroxypropyltrimonium chloride', 'Hydroxypropyl Guar Hydroxypropyltrimonium Chloride', ['conditioning'], 'water', 0.1, 0.5, 'plant_derived_modified', notes='Polymer cation dưỡng tóc, tạo màng nhẹ trong dầu gội 2 trong 1.'),
    v13('ing_cetearyl_glucoside', 'Cetearyl glucosid', 'Cetearyl glucoside', 'Cetearyl Glucoside', ['emulsifier'], 'oil', 1, 5, 'plant_derived_modified', notes='Nhũ hoá O/W gốc đường, thường bán kèm cetearyl alcohol (Montanov 68).'),
    v13('ing_triethoxycaprylylsilane', 'Triethoxycaprylylsilane', 'Triethoxycaprylylsilane', 'Triethoxycaprylylsilane', ['thickener'], 'solid', 0.1, 2, 'synthetic', notes='Phủ bề mặt bột màu, kẽm oxit để chống vón và dễ phân tán trong dầu.'),
    v13('ing_dibutyl_adipate', 'Dibutyl adipat', 'Dibutyl adipate', 'Dibutyl Adipate', ['emollient', 'solvent'], 'oil', 1, 10, 'synthetic', notes='Ester rất nhẹ, hoà tan chất lọc UV dạng tinh thể.'),
    v13('ing_polybutene', 'Polybutene', 'Polybutene', 'Polybutene', ['emollient'], 'oil', 5, 40, 'synthetic', notes='Polymer lỏng rất dẻo, tạo độ bóng và bám cho son bóng.'),
    v13('ing_levulinic_acid', 'Axit levulinic', 'Levulinic acid', 'Levulinic Acid', ['preservative_booster'], 'water', 0.1, 0.5, 'plant', notes='Axit hữu cơ hỗ trợ bảo quản, thường phối với natri levulinat, p-anisic acid; cần pH dưới 5,5.'),
    v13('ing_myristic_acid', 'Axit myristic', 'Myristic acid', 'Myristic Acid', ['surfactant', 'emulsifier'], 'oil', 1, 15, 'plant', notes='Axit béo C14 cho bọt dày trong sữa rửa mặt dạng xà phòng (trung hoà bằng KOH).'),
    v13('ing_steareth_20', 'Steareth-20', 'Steareth-20', 'Steareth-20', ['emulsifier'], 'oil', 1, 4, 'synthetic', notes='HLB khoảng 15; chất nhũ hoá O/W, hoà tan.'),
    v13('ing_pantolactone', 'Pantolacton', 'Pantolactone', 'Pantolactone', ['humectant'], 'water', 0.1, 1, 'synthetic', notes='Chất giữ ẩm liên quan vitamin B5.'),
    v13('ing_behentrimonium_methosulfate', 'Behentrimonium methosulfat', 'Behentrimonium methosulfate', 'Behentrimonium Methosulfate', ['conditioning', 'emulsifier'], 'oil', 1, 5, 'plant_derived_modified', notes='Thành phần hoạt động của BTMS; dưỡng tóc cation dịu hơn behentrimonium clorua.'),
    v13('ing_poloxamer_407', 'Poloxamer 407', 'Poloxamer 407', 'Poloxamer 407', ['thickener', 'surfactant'], 'water', 1, 20, 'synthetic', notes='Tạo gel nhiệt (đặc lại khi ấm), chất làm sạch rất dịu cho nước tẩy trang, dung dịch kính áp tròng.'),
    v13('ing_peg200_hydrogenated_glyceryl_palmate', 'PEG-200 glyceryl palmat hydro hoá', 'PEG-200 hydrogenated glyceryl palmate', 'PEG-200 Hydrogenated Glyceryl Palmate', ['thickener'], 'water', 0.5, 3, 'plant_derived_modified', notes='Làm đặc sữa tắm, thường bán kèm PEG-7 glyceryl cocoate (Rewoderm).'),
    v13('ing_ppg5_ceteth_20', 'PPG-5-ceteth-20', 'PPG-5-ceteth-20', 'PPG-5-Ceteth-20', ['emulsifier'], 'cool_down', 0.5, 3, 'synthetic', notes='Chất hoà tan tinh dầu, hương liệu cho sản phẩm trong suốt.'),
    v13('ing_adipic_acid', 'Axit adipic', 'Adipic acid', 'Adipic Acid', ['ph_adjuster'], 'water', 0.05, 0.5, 'synthetic', notes='Axit hữu cơ chỉnh pH, chất đệm.'),
    v13('ing_sorbitan_olivate', 'Sorbitan olivat', 'Sorbitan olivate', 'Sorbitan Olivate', ['emulsifier'], 'oil', 1, 5, 'plant_derived_modified', notes='Thành phần của Olivem 1000 (cùng cetearyl olivate); tạo cấu trúc tinh thể lỏng.'),
    v13('ing_cetearyl_olivate', 'Cetearyl olivat', 'Cetearyl olivate', 'Cetearyl Olivate', ['emulsifier'], 'oil', 1, 5, 'plant_derived_modified', notes='Thành phần của Olivem 1000 (cùng sorbitan olivate).'),
    v13('ing_sodium_isethionate', 'Natri isethionat', 'Sodium isethionate', 'Sodium Isethionate', ['surfactant'], 'water', 1, 10, 'synthetic', notes='Thành phần phụ của thanh rửa mặt syndet, giảm độ cứng nước.'),
    v13('ing_peg_45m', 'PEG-45M (polyethylene oxide)', 'PEG-45M', 'PEG-45M', ['thickener'], 'water', 0.1, 1, 'synthetic', notes='Polymer rất dài, cho cảm giác trơn, tạo dây; dùng 0,1–0,5% trong sữa rửa mặt, gel cạo râu.'),
    v13('ing_stearalkonium_bentonite', 'Stearalkonium bentonit', 'Stearalkonium bentonite', 'Stearalkonium Bentonite', ['thickener'], 'oil', 1, 5, 'mineral', notes='Đất sét hữu cơ làm đặc pha dầu (sơn móng, son); cần chất hoạt hoá phân cực.'),
    v13('ing_hydrogenated_polydecene', 'Polydecene hydro hoá', 'Hydrogenated polydecene', 'Hydrogenated Polydecene', ['emollient'], 'oil', 1, 20, 'synthetic', notes='Dầu tổng hợp thay dầu khoáng, trơ, không mùi, bền oxy hoá.'),
    v13('ing_tribehenin', 'Tribehenin', 'Tribehenin', 'Tribehenin', ['thickener', 'wax'], 'oil', 0.5, 5, 'plant_derived_modified', notes='Làm đặc và tạo cấu trúc pha dầu (son, sáp), chống tách dầu.'),
    v13('ing_calcium_chloride', 'Canxi clorua', 'Calcium chloride', 'Calcium Chloride', ['thickener'], 'water', 0.1, 1, 'mineral', notes='Muối chỉnh độ nhớt; tạo gel với natri alginat (mặt nạ dẻo).'),
    v13('ing_ceteareth_25', 'Ceteareth-25', 'Ceteareth-25', 'Ceteareth-25', ['emulsifier'], 'oil', 1, 4, 'plant_derived_modified', notes='HLB khoảng 16; nhũ hoá O/W, hoà tan.'),
    v13('ing_threonine', 'Threonine', 'Threonine', 'Threonine', ['humectant'], 'water', 0.05, 1, 'fermented', notes='Axit amin thuộc NMF, giữ ẩm.'),
    v13('ing_cyclodextrin', 'Cyclodextrin', 'Cyclodextrin', 'Cyclodextrin', ['active'], 'water', 0.5, 5, 'fermented', notes='Phân tử vòng bao hoạt chất, hấp thụ mùi; dùng trong khử mùi, dầu gội khô.'),
    v13('ing_perlite', 'Perlit', 'Perlite', 'Perlite', ['exfoliant'], 'solid', 1, 10, 'mineral', notes='Bột khoáng núi lửa thấm dầu, hạt mài nhẹ. Tránh hít bụi.'),
    v13('ing_arachidyl_alcohol', 'Arachidyl alcohol', 'Arachidyl alcohol', 'Arachidyl Alcohol', ['thickener', 'co_emulsifier'], 'oil', 0.5, 3, 'plant_derived_modified', notes='Rượu béo C20, thường bán kèm behenyl alcohol và arachidyl glucoside (Montanov 202).'),
    v13('ing_peg4_rapeseedamide', 'PEG-4 rapeseedamide', 'PEG-4 rapeseedamide', 'PEG-4 Rapeseedamide', ['thickener', 'surfactant'], 'water', 0.5, 3, 'plant_derived_modified', notes='Làm đặc, tăng bọt; thay thế cocamide DEA.'),
    v13('ing_lauryl_alcohol', 'Lauryl alcohol', 'Lauryl alcohol', 'Lauryl Alcohol', ['co_emulsifier', 'emollient'], 'oil', 0.5, 3, 'plant_derived_modified', notes='Rượu béo C12, đồng nhũ hoá và làm mềm.'),
    v13('ing_oleamido_octadecanediol', 'Ceramide giả (2-oleamido-1,3-octadecanediol)', '2-Oleamido-1,3-octadecanediol', '2-Oleamido-1,3-Octadecanediol', ['emollient', 'active'], 'oil', 0.1, 1, 'synthetic', notes='Pseudo-ceramide hỗ trợ phục hồi hàng rào da.'),
    v13('ing_bis_aminopropyl_dimethicone', 'Bis-aminopropyl dimethicone', 'Bis-aminopropyl dimethicone', 'Bis-Aminopropyl Dimethicone', ['conditioning'], 'oil', 0.5, 2, 'synthetic', notes='Silicone amino bám vào vùng tóc hư tổn, giảm rối.'),
    v13('ing_vanilla_extract', 'Chiết xuất quả vani', 'Vanilla fruit extract', 'Vanilla Planifolia Fruit Extract', ['botanical_extract', 'fragrance'], 'cool_down', 0.1, 2, 'plant', notes='Tạo hương vani nhẹ và chống oxy hoá; dạng chiết dầu hay dùng cho son dưỡng.'),
    v13('ing_decylene_glycol', 'Decylene glycol', 'Decylene glycol', 'Decylene Glycol', ['preservative_booster'], 'cool_down', 0.1, 0.5, 'synthetic', notes='Diol kháng khuẩn nhẹ, hỗ trợ bảo quản và khử mùi.'),
    v13('ing_zinc_carbonate', 'Kẽm carbonat', 'Zinc carbonate', 'Zinc Carbonate', ['thickener'], 'solid', 0.5, 5, 'mineral', notes='Bột làm đục, làm dịu (calamine chứa kẽm carbonat).'),
    v13('ing_cocamide_mipa', 'Cocamide MIPA', 'Cocamide MIPA', 'Cocamide MIPA', ['surfactant', 'thickener'], 'water', 1, 4, 'plant_derived_modified', notes='Tăng bọt, làm đặc dầu gội; dạng vảy, đun 60–70 °C.'),
    v13('ing_calcium_carbonate', 'Canxi carbonat', 'Calcium carbonate', 'Calcium Carbonate', ['exfoliant', 'thickener'], 'solid', 5, 50, 'mineral', notes='Bột độn, hạt mài trong kem đánh răng, phấn; cũng là chất màu trắng (Phụ lục IV).'),
    v13('ing_magnesium_stearate', 'Magie stearat', 'Magnesium stearate', 'Magnesium Stearate', ['thickener'], 'solid', 1, 10, 'plant_derived_modified', notes='Tăng bám và kết dính cho phấn nén; chất màu được phép (Phụ lục IV).'),
]
ingredients += V20
ING.update({i["id"]: i for i in V20})
warnings += [
    w("wrn_i_ctac", "ingredient", "ing_cetrimonium_chloride", "warning", "dosage",
      "Cetrimonium clorua: dầu xả rửa trôi tối đa 2,5%, lưu trên tóc 1%, lưu trên mặt 0,5% (tính theo chất hoạt động; dung dịch 30% thì nhân khoảng 3,3 lần). Gây cay mắt mạnh.",
      ["src_eu_annex_iii", "src_asean_annex_vi"]),
    w("wrn_i_btac", "ingredient", "ing_behentrimonium_chloride", "warning", "dosage",
      "Behentrimonium clorua: dầu xả rửa trôi tối đa 5%, sản phẩm lưu trên tóc hoặc mặt 3% (cộng dồn với cetrimonium, steartrimonium clorua). Tránh mắt.",
      ["src_eu_annex_iii", "src_asean_annex_vi"]),
    w("wrn_i_sodium_salicylate", "ingredient", "ing_sodium_salicylate", "warning", "legal",
      "Natri salicylat: tối đa 0,5% tính theo axit; không dùng cho trẻ dưới 3 tuổi (trừ dầu gội), sản phẩm răng miệng, dạng xịt.",
      ["src_eu_annex_v", "src_asean_annex_vi"]),
    w("wrn_i_propylparaben", "ingredient", "ing_propylparaben", "warning", "legal",
      "Propylparaben: tối đa 0,14% (tính theo axit, cộng với butylparaben); không dùng cho sản phẩm lưu trên vùng quấn tã trẻ dưới 3 tuổi; nhãn sản phẩm trẻ em phải ghi 'Không dùng cho vùng quấn tã'.",
      ["src_eu_annex_v", "src_asean_annex_vi"]),
    w("wrn_i_piroctone", "ingredient", "ing_piroctone_olamine", "warning", "dosage",
      "Piroctone olamine: rửa trôi tối đa 1%, sản phẩm khác 0,5%. Không phối với chất tạo nitrosamin.", ["src_eu_annex_v", "src_asean_annex_vi"]),
    w("wrn_i_climbazole", "ingredient", "ing_climbazole", "warning", "dosage",
      "Climbazole: dầu gội rửa trôi tối đa 0,5%; lotion tóc, kem mặt, sản phẩm chân 0,2%.", ["src_eu_annex_v", "src_asean_annex_vi"]),
    w("wrn_i_o_cymen_5_ol", "ingredient", "ing_o_cymen_5_ol", "warning", "dosage",
      "o-Cymen-5-ol: tối đa 0,1% trong sản phẩm hoàn chỉnh.", ["src_eu_annex_v", "src_asean_annex_vi"]),
    w("wrn_i_lae", "ingredient", "ing_ethyl_lauroyl_arginate", "warning", "legal",
      "Ethyl lauroyl arginat HCl: tối đa 0,4%; không dùng cho trẻ dưới 10 tuổi, son môi, sản phẩm răng miệng (trừ nước súc miệng 0,15%), dạng xịt.",
      ["src_eu_annex_v", "src_asean_annex_vi"]),
] + [
    w("wrn_i_" + _id[4:], "ingredient", _id, "warning", "allergy",
      _name + ": tinh dầu chứa chất gây dị ứng hương liệu; phải ghi tên chất gây dị ứng trên nhãn khi vượt 0,001% (lưu trên da) hoặc 0,01% (rửa trôi). "
      "Không dùng nguyên chất, thử trên vùng da nhỏ trước khi dùng." + _extra, ["src_eu_allergens"])
    for _id, _name, _extra in [
        ("ing_spearmint_oil", "Tinh dầu bạc hà lục", ""),
        ("ing_cypress_oil", "Tinh dầu bách", " Nguyên liệu phải có chỉ số peroxide dưới 10 mmol/L (Phụ lục III/123)."),
        ("ing_siberian_fir_oil", "Tinh dầu linh sam Siberia", " Nguyên liệu phải có chỉ số peroxide dưới 10 mmol/L (Phụ lục III/106)."),
        ("ing_scots_pine_oil", "Tinh dầu thông Scotland", " Nguyên liệu phải có chỉ số peroxide dưới 10 mmol/L (Phụ lục III/110)."),
        ("ing_virginia_cedarwood_oil", "Tinh dầu tuyết tùng Virginia", ""),
        ("ing_rose_oil", "Tinh dầu hoa hồng trăm cánh", ""),
        ("ing_carrot_seed_oil", "Tinh dầu hạt cà rốt", "")]
]
# v2.1: chất có giới hạn: amin trung hoà (Phụ lục III/61–62), amit DEA, polymer acrylamide (III/66), chất bảo quản Phụ lục V, retinyl palmitat, 13 chất lọc UV (Phụ lục VI).
V21 = [
    v13('ing_triethanolamine', 'Triethanolamine (TEA)', 'Triethanolamine', 'Triethanolamine', ['ph_adjuster'], 'water', 0.1, 2.5, 'synthetic', notes='Phụ lục III/62 EU: sản phẩm lưu trên da tối đa 2,5%; không dùng với chất tạo nitrosamin; độ tinh khiết tối thiểu 99%, amin bậc hai tối đa 0,5%.'),
    v13('ing_aminomethyl_propanol', 'Aminomethyl propanol (AMP)', 'Aminomethyl propanol', 'Aminomethyl Propanol', ['ph_adjuster'], 'water', 0.05, 1, 'synthetic', notes='Phụ lục III/61 EU (monoalkanolamin): không dùng với chất tạo nitrosamin; amin bậc hai tối đa 0,5%. Trung hoà carbomer rất hiệu quả.'),
    v13('ing_ethanolamine', 'Ethanolamine (MEA)', 'Ethanolamine', 'Ethanolamine', ['ph_adjuster'], 'water', 0.1, 1, 'synthetic', notes='Phụ lục III/61 EU (monoalkanolamin): không dùng với chất tạo nitrosamin; amin bậc hai tối đa 0,5%. Có mùi amoniac, dùng chủ yếu trong thuốc nhuộm tóc.'),
    v13('ing_tromethamine', 'Tromethamine (Tris)', 'Tromethamine', 'Tromethamine', ['ph_adjuster'], 'water', 0.1, 2, 'synthetic', notes='Phụ lục III/61 EU (monoalkanolamin): không dùng với chất tạo nitrosamin; amin bậc hai tối đa 0,5%. Chất đệm pH dịu.'),
    v13('ing_cocamide_dea', 'Cocamide DEA', 'Cocamide DEA', 'Cocamide DEA', ['surfactant', 'thickener'], 'water', 1, 4, 'plant_derived_modified', notes='Phụ lục III/60 EU (dialkanolamit axit béo): amin bậc hai tối đa 0,5% trong sản phẩm; nguyên liệu tinh khiết tối thiểu 99%; nitrosamin tối đa 50 µg/kg; không dùng với chất tạo nitrosamin. Nên thay bằng cocamide MEA hoặc PEG-4 rapeseedamide.'),
    v13('ing_polyquaternium_7', 'Polyquaternium-7', 'Polyquaternium-7', 'Polyquaternium-7', ['conditioning'], 'water', 0.2, 2, 'synthetic', notes='Phụ lục III/66 EU (polyacrylamide): acrylamide tồn dư tối đa 0,1 mg/kg trong sản phẩm lưu trên cơ thể, 0,5 mg/kg trong sản phẩm khác. Mua nguyên liệu có phiếu kiểm nghiệm acrylamide.'),
    v13('ing_polyacrylamide', 'Polyacrylamide', 'Polyacrylamide', 'Polyacrylamide', ['thickener'], 'water', 1, 3, 'synthetic', notes='Phụ lục III/66 EU: acrylamide tồn dư tối đa 0,1 mg/kg trong sản phẩm lưu trên cơ thể, 0,5 mg/kg trong sản phẩm khác. Thường bán dạng hỗn hợp với C13-14 isoparaffin và laureth-7.'),
    v13('ing_butylparaben', 'Butylparaben', 'Butylparaben', 'Butylparaben', ['preservative'], 'water', 0.02, 0.14, 'synthetic', notes='Chất bảo quản Phụ lục V/12: tối đa 0,14% tính theo axit, cộng với propylparaben; tổng paraben 0,8%; không dùng cho sản phẩm lưu trên vùng quấn tã trẻ dưới 3 tuổi.'),
    v13('ing_ipbc', 'IPBC (iodopropynyl butylcarbamat)', 'Iodopropynyl butylcarbamate', 'Iodopropynyl Butylcarbamate', ['preservative'], 'cool_down', 0.005, 0.02, 'synthetic', notes='Chất bảo quản Phụ lục V/56: rửa trôi tối đa 0,02%, lưu trên da 0,01%, lăn khử mùi 0,0075%; không dùng cho sản phẩm môi, răng miệng, lotion và kem dưỡng thể, trẻ dưới 3 tuổi (trừ sữa tắm, dầu gội).'),
    v13('ing_methylisothiazolinone', 'Methylisothiazolinone (MI)', 'Methylisothiazolinone', 'Methylisothiazolinone', ['preservative'], 'cool_down', 0.0005, 0.0015, 'synthetic', notes='Chất bảo quản Phụ lục V/57: chỉ dùng cho sản phẩm rửa trôi, tối đa 0,0015%. Chất gây mẫn cảm da mạnh; cấm trong sản phẩm lưu trên da.'),
    v13('ing_chlorhexidine_digluconate', 'Chlorhexidine digluconat', 'Chlorhexidine digluconate', 'Chlorhexidine Digluconate', ['preservative', 'active'], 'cool_down', 0.05, 0.3, 'synthetic', notes='Chất bảo quản Phụ lục V/42: tối đa 0,3% tính theo chlorhexidine (khoảng 0,53% dạng digluconat). Kỵ chất hoạt động bề mặt anion.'),
    v13('ing_retinyl_palmitate', 'Retinyl palmitat (vitamin A ester)', 'Retinyl palmitate', 'Retinyl Palmitate', ['active', 'antioxidant'], 'oil', 0.05, 0.5, 'synthetic', notes='Quy định (EU) 2024/996: tối đa 0,3% retinol tương đương (khoảng 0,55% retinyl palmitat) cho mặt, tay và sản phẩm rửa trôi; lotion cơ thể 0,05% retinol tương đương. Dịu hơn retinol, dùng ban đêm.'),
    v13('ing_avobenzone', 'Avobenzone (lọc UVA)', 'Avobenzone', 'Butyl Methoxydibenzoylmethane', ['active'], 'oil', 2, 5, 'synthetic', notes='Phụ lục VI/8 EU: tối đa 5%. Kém bền ánh sáng, cần phối octocrylene hoặc bemotrizinol; kỵ kẽm oxit và titan dioxit không phủ.'),
    v13('ing_octocrylene', 'Octocrylene (lọc UVB)', 'Octocrylene', 'Octocrylene', ['active'], 'oil', 2, 10, 'synthetic', notes='Phụ lục VI/10 EU: tối đa 10% (xịt có khí đẩy 9%). Làm bền avobenzone.'),
    v13('ing_ethylhexyl_salicylate', 'Ethylhexyl salicylat (octisalate)', 'Ethylhexyl salicylate', 'Ethylhexyl Salicylate', ['active'], 'oil', 2, 5, 'synthetic', notes='Phụ lục VI/20 EU: tối đa 5%.'),
    v13('ing_homosalate', 'Homosalate (lọc UVB)', 'Homosalate', 'Homosalate', ['active'], 'oil', 1, 7.34, 'synthetic', notes='Phụ lục VI/3 EU (Quy định 2022/1176): tối đa 7,34% và chỉ dùng cho sản phẩm bôi mặt, trừ dạng xịt có khí đẩy.'),
    v13('ing_octinoxate', 'Octinoxate (lọc UVB)', 'Octinoxate', 'Ethylhexyl Methoxycinnamate', ['active'], 'oil', 2, 10, 'synthetic', notes='Phụ lục VI/12 EU: tối đa 10%. Kém bền ánh sáng khi phối avobenzone.'),
    v13('ing_ethylhexyl_triazone', 'Ethylhexyl triazone (lọc UVB)', 'Ethylhexyl triazone', 'Ethylhexyl Triazone', ['active'], 'oil', 1, 5, 'synthetic', notes='Phụ lục VI/15 EU: tối đa 5%. Hiệu quả cao, bền ánh sáng; cần dung môi ester để tan.'),
    v13('ing_bemotrizinol', 'Bemotrizinol (lọc UV phổ rộng)', 'Bemotrizinol', 'Bis-Ethylhexyloxyphenol Methoxyphenyl Triazine', ['active'], 'oil', 1, 10, 'synthetic', notes='Phụ lục VI/25 EU: tối đa 10%. Phổ rộng UVA và UVB, rất bền ánh sáng.'),
    v13('ing_dhhb', 'DHHB (lọc UVA)', 'Diethylamino hydroxybenzoyl hexyl benzoate', 'Diethylamino Hydroxybenzoyl Hexyl Benzoate', ['active'], 'oil', 1, 10, 'synthetic', notes='Phụ lục VI/28 EU: tối đa 10%. Lọc UVA bền ánh sáng.'),
    v13('ing_iscotrizinol', 'Iscotrizinol (lọc UVB)', 'Diethylhexyl butamido triazone', 'Diethylhexyl Butamido Triazone', ['active'], 'oil', 1, 10, 'synthetic', notes='Phụ lục VI/17 EU: tối đa 10%.'),
    v13('ing_ensulizole', 'Ensulizole (lọc UVB tan nước)', 'Ensulizole', 'Phenylbenzimidazole Sulfonic Acid', ['active'], 'water', 1, 8, 'synthetic', notes='Phụ lục VI/6 EU: tối đa 8% tính theo axit. Phải trung hoà (TEA, arginine) mới tan trong nước.'),
    v13('ing_benzophenone_4', 'Benzophenone-4 (sulisobenzone)', 'Benzophenone-4', 'Benzophenone-4', ['active'], 'water', 1, 5, 'synthetic', notes='Phụ lục VI/22 EU: tối đa 5% tính theo axit. Cũng dùng để chống phai màu sản phẩm.'),
    v13('ing_titanium_dioxide', 'Titan dioxit (lọc UV vật lý)', 'Titanium dioxide', 'Titanium Dioxide', ['active'], 'oil', 2, 25, 'mineral', notes='Phụ lục VI/27 EU: tối đa 25% khi dùng làm chất lọc UV; dạng nano phải theo điều kiện VI/27a và không dùng cho sản phẩm có thể hít vào phổi. Cũng là chất màu trắng (Phụ lục IV).'),
    v13('ing_zinc_oxide', 'Kẽm oxit (lọc UV vật lý)', 'Zinc oxide', 'Zinc Oxide', ['active'], 'oil', 5, 25, 'mineral', notes='Phụ lục VI/30 EU: tối đa 25%; không dùng cho sản phẩm có thể hít vào phổi (xịt, phấn bột). Cũng làm dịu da, dùng trong kem chống hăm.'),
]
for _i, _s in zip(V21, [['src_cosing', 'src_eu_annex_iii', 'src_asean_annex_vi'], ['src_cosing', 'src_eu_annex_iii', 'src_asean_annex_vi'], ['src_cosing', 'src_eu_annex_iii', 'src_asean_annex_vi'], ['src_cosing', 'src_eu_annex_iii', 'src_asean_annex_vi'], ['src_cosing', 'src_eu_annex_iii', 'src_asean_annex_vi'], ['src_cosing', 'src_eu_annex_iii', 'src_asean_annex_vi'], ['src_cosing', 'src_eu_annex_iii', 'src_asean_annex_vi'], ['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi'], ['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi'], ['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi'], ['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi'], ['src_cosing', 'src_eu_2024_996'], ['src_cosing', 'src_eu_annex_vi'], ['src_cosing', 'src_eu_annex_vi'], ['src_cosing', 'src_eu_annex_vi'], ['src_cosing', 'src_eu_annex_vi'], ['src_cosing', 'src_eu_annex_vi'], ['src_cosing', 'src_eu_annex_vi'], ['src_cosing', 'src_eu_annex_vi'], ['src_cosing', 'src_eu_annex_vi'], ['src_cosing', 'src_eu_annex_vi'], ['src_cosing', 'src_eu_annex_vi'], ['src_cosing', 'src_eu_annex_vi'], ['src_cosing', 'src_eu_annex_vi'], ['src_cosing', 'src_eu_annex_vi']]):
    _i['source_ids'] = _s
ingredients += V21
ING.update({i["id"]: i for i in V21})
# v2.2: chất nhũ hoá không PEG, đường và axit amin giữ ẩm, axit béo, ester, phospholipid tổng hợp, chất hoạt động bề mặt dịu.
V22 = [
    v13('ing_arachidyl_glucoside', 'Arachidyl glucosid', 'Arachidyl glucoside', 'Arachidyl Glucoside', ['emulsifier'], 'oil', 2, 5, 'plant_derived_modified', notes='Nhũ hoá O/W gốc đường, thường bán kèm arachidyl và behenyl alcohol (Montanov 202); cho kem nhẹ, không nhờn.'),
    v13('ing_polymethylsilsesquioxane', 'Bột silicone làm mờ', 'Polymethylsilsesquioxane', 'Polymethylsilsesquioxane', ['thickener'], 'solid', 1, 10, 'synthetic', notes='Hạt cầu silicone cho cảm giác mịn như phấn, làm mờ lỗ chân lông; phân tán vào pha dầu hoặc thêm cuối.'),
    v13('ing_calcium_gluconate', 'Canxi gluconat', 'Calcium gluconate', 'Calcium Gluconate', ['active', 'humectant'], 'water', 0.1, 1, 'synthetic', notes='Bổ sung canxi hỗ trợ hàng rào da; tan trong nước ấm.'),
    v13('ing_lactose', 'Lactose (đường sữa)', 'Lactose', 'Lactose', ['humectant'], 'solid', 0.5, 5, 'animal', notes='Đường sữa giữ ẩm, độn trong mặt nạ bột; người dị ứng sữa cần lưu ý.', allergens=['milk']),
    v13('ing_phenylalanine', 'Phenylalanine', 'Phenylalanine', 'Phenylalanine', ['humectant'], 'water', 0.05, 1, 'fermented', notes='Axit amin giữ ẩm.'),
    v13('ing_potassium_phosphate', 'Kali phosphat', 'Potassium phosphate', 'Potassium Phosphate', ['ph_adjuster'], 'water', 0.05, 1, 'mineral', notes='Muối đệm pH.'),
    v13('ing_potassium_chloride', 'Kali clorua', 'Potassium chloride', 'Potassium Chloride', ['thickener'], 'water', 0.2, 2, 'mineral', notes='Muối chỉnh độ nhớt hệ hoạt động bề mặt; thay natri clorua cho công thức giảm natri.'),
    v13('ing_sucrose_acetate_isobutyrate', 'Sucrose acetat isobutyrat', 'Sucrose acetate isobutyrate', 'Sucrose Acetate Isobutyrate', ['emollient'], 'oil', 1, 10, 'plant_derived_modified', notes='Chất lỏng rất đặc, tạo độ bám và bóng cho son bóng, sơn móng.'),
    v13('ing_ppg26_buteth_26', 'PPG-26-buteth-26', 'PPG-26-buteth-26', 'PPG-26-Buteth-26', ['emulsifier'], 'cool_down', 1, 5, 'synthetic', notes='Chất hoà tan hương liệu, thường phối PEG-40 dầu thầu dầu hydro hoá.'),
    v13('ing_fumaric_acid', 'Axit fumaric', 'Fumaric acid', 'Fumaric Acid', ['ph_adjuster'], 'water', 0.05, 1, 'synthetic', notes='Axit hữu cơ chỉnh pH, chất đệm.'),
    v13('ing_quaternium_80', 'Quaternium-80', 'Quaternium-80', 'Quaternium-80', ['conditioning'], 'water', 0.2, 2, 'synthetic', notes='Silicone cation dưỡng tóc, giảm rối, bóng tóc.'),
    v13('ing_skim_milk', 'Sữa tách béo', 'Skim milk', 'Sine Adipe Lac', ['conditioning', 'humectant'], 'cool_down', 0.5, 5, 'animal', notes='Sữa tách béo (thường dạng bột); dễ hỏng, cần hệ bảo quản mạnh. Người dị ứng sữa cần lưu ý.', allergens=['milk']),
    v13('ing_algae_extract', 'Chiết xuất tảo', 'Algae extract', 'Algae', ['botanical_extract', 'humectant'], 'water', 0.1, 3, 'plant', notes='Chiết xuất tảo chung (thành phần có thể khác nhau theo loài); giữ ẩm, bổ sung khoáng.'),
    v13('ing_ceteth_20', 'Ceteth-20', 'Ceteth-20', 'Ceteth-20', ['emulsifier'], 'oil', 1, 4, 'plant_derived_modified', notes='HLB khoảng 15,7; nhũ hoá O/W, hoà tan.'),
    v13('ing_magnesium_hydroxide', 'Magie hydroxit', 'Magnesium hydroxide', 'Magnesium Hydroxide', ['ph_adjuster'], 'solid', 0.5, 5, 'mineral', notes='Kiềm nhẹ, hút ẩm; dùng trong lăn khử mùi không nhôm (khoảng 2–5%).'),
    v13('ing_ppg2_hydroxyethyl_cocamide', 'PPG-2 hydroxyethyl cocamide', 'PPG-2 hydroxyethyl cocamide', 'PPG-2 Hydroxyethyl Cocamide', ['thickener', 'surfactant'], 'water', 0.5, 3, 'plant_derived_modified', notes='Làm đặc, tăng bọt dạng lỏng (pha lạnh được); thay cocamide DEA.'),
    v13('ing_hydrogenated_vegetable_glycerides_citrate', 'Glyceride thực vật hydro hoá citrat', 'Hydrogenated vegetable glycerides citrate', 'Hydrogenated Vegetable Glycerides Citrate', ['co_emulsifier'], 'oil', 0.5, 2, 'plant_derived_modified', notes='Đồng nhũ hoá, ổn định nhũ tương; hỗ trợ chống oxy hoá.'),
    v13('ing_rhamnose', 'Rhamnose', 'Rhamnose', 'Rhamnose', ['humectant', 'active'], 'water', 0.5, 3, 'plant', notes='Đường đơn giữ ẩm, được quảng bá làm dịu và hỗ trợ chống lão hoá.'),
    v13('ing_oleyl_alcohol', 'Oleyl alcohol', 'Oleyl alcohol', 'Oleyl Alcohol', ['emollient', 'solvent'], 'oil', 1, 10, 'plant_derived_modified', notes='Rượu béo lỏng, làm mềm, tăng thấm.'),
    v13('ing_zinc_stearate', 'Kẽm stearat', 'Zinc stearate', 'Zinc Stearate', ['thickener'], 'solid', 1, 10, 'plant_derived_modified', notes='Tăng bám, chống vón cho phấn; tránh hít bụi mịn.'),
    v13('ing_glyceryl_linoleate', 'Glyceryl linoleat', 'Glyceryl linoleate', 'Glyceryl Linoleate', ['emollient'], 'oil', 0.5, 3, 'plant_derived_modified', notes='Bù axit béo thiết yếu (vitamin F).'),
    v13('ing_sodium_laurate', 'Natri laurat', 'Sodium laurate', 'Sodium Laurate', ['surfactant'], 'solid', 10, 40, 'plant_derived_modified', notes='Xà phòng của axit lauric, bọt nhiều; pH kiềm.'),
    v13('ing_zinc_ricinoleate', 'Kẽm ricinoleat', 'Zinc ricinoleate', 'Zinc Ricinoleate', ['active'], 'oil', 1, 5, 'plant_derived_modified', notes='Chất bắt mùi (giữ phân tử mùi) trong lăn khử mùi; không ngăn tiết mồ hôi. Cần chất hoạt hoá phân tán.'),
    v13('ing_gelatin_crosspolymer', 'Gelatin liên kết chéo', 'Gelatin crosspolymer', 'Gelatin Crosspolymer', ['humectant', 'conditioning'], 'water', 0.1, 2, 'animal', notes='Protein tạo màng giữ ẩm; nguồn động vật.'),
    v13('ing_linoleamidopropyl_pg_dimonium', 'Phospholipid tổng hợp (linoleamidopropyl)', 'Linoleamidopropyl PG-dimonium chloride phosphate', 'Linoleamidopropyl PG-Dimonium Chloride Phosphate', ['conditioning', 'preservative_booster'], 'water', 0.5, 3, 'synthetic', notes='Phospholipid dưỡng, kháng khuẩn nhẹ, giảm kích ứng của chất hoạt động bề mặt.'),
    v13('ing_c12_20_alkyl_glucoside', 'C12-20 alkyl glucosid', 'C12-20 alkyl glucoside', 'C12-20 Alkyl Glucoside', ['emulsifier'], 'oil', 2, 5, 'plant_derived_modified', notes='Nhũ hoá gốc đường, bán kèm C14-22 alcohols (Montanov L) cho lotion lỏng.'),
    v13('ing_c14_22_alcohols', 'Rượu béo C14-22', 'C14-22 alcohols', 'C14-22 Alcohols', ['co_emulsifier', 'thickener'], 'oil', 1, 4, 'plant_derived_modified', notes='Đồng nhũ hoá phối C12-20 alkyl glucoside.'),
    v13('ing_caprylic_acid', 'Axit caprylic', 'Caprylic acid', 'Caprylic Acid', ['preservative_booster', 'surfactant'], 'oil', 0.1, 2, 'plant', notes='Axit béo C8, hỗ trợ kháng khuẩn; mùi mạnh, có thể kích ứng ở nồng độ cao.'),
    v13('ing_hydroxystearic_acid', 'Axit hydroxystearic', 'Hydroxystearic acid', 'Hydroxystearic Acid', ['thickener'], 'oil', 0.5, 5, 'plant_derived_modified', notes='Tạo gel dầu (dầu tẩy trang dạng sáp, son).'),
    v13('ing_phenylpropanol', 'Phenylpropanol', 'Phenylpropanol', 'Phenylpropanol', ['preservative_booster'], 'cool_down', 0.5, 1, 'synthetic', notes='Hỗ trợ bảo quản, thường phối caprylyl glycol; mùi hoa nhẹ.'),
    v13('ing_pg6_stearate', 'Polyglyceryl-6 stearat', 'Polyglyceryl-6 stearate', 'Polyglyceryl-6 Stearate', ['emulsifier'], 'oil', 2, 5, 'plant_derived_modified', notes='Nhũ hoá O/W không PEG, phối polyglyceryl-6 behenat (Emulium Mellifera).'),
    v13('ing_pg6_behenate', 'Polyglyceryl-6 behenat', 'Polyglyceryl-6 behenate', 'Polyglyceryl-6 Behenate', ['co_emulsifier'], 'oil', 0.5, 2, 'plant_derived_modified', notes='Ổn định nhũ tương, phối polyglyceryl-6 stearat.'),
    v13('ing_sodium_acetate', 'Natri acetat', 'Sodium acetate', 'Sodium Acetate', ['ph_adjuster'], 'water', 0.05, 1, 'synthetic', notes='Muối đệm pH.'),
    v13('ing_magnesium_aspartate', 'Magie aspartat', 'Magnesium aspartate', 'Magnesium Aspartate', ['active'], 'water', 0.1, 1, 'synthetic', notes='Khoáng chất bổ sung magie, hỗ trợ hàng rào da (thường phối kẽm, đồng gluconat).'),
    v13('ing_methyl_gluceth_20', 'Methyl gluceth-20', 'Methyl gluceth-20', 'Methyl Gluceth-20', ['humectant'], 'water', 1, 5, 'plant_derived_modified', notes='Chất giữ ẩm ít dính, cho cảm giác mượt.'),
    v13('ing_butyloctyl_salicylate', 'Butyloctyl salicylat', 'Butyloctyl salicylate', 'Butyloctyl Salicylate', ['emollient', 'solvent'], 'oil', 1, 5, 'synthetic', notes='Ester hoà tan chất lọc UV, tăng SPF nhờ phân tán tốt; bản thân không phải chất lọc UV được phép.'),
    v13('ing_maltose', 'Maltose', 'Maltose', 'Maltose', ['humectant'], 'water', 0.5, 5, 'plant', notes='Đường đôi giữ ẩm.'),
    v13('ing_pg10_stearate', 'Polyglyceryl-10 stearat', 'Polyglyceryl-10 stearate', 'Polyglyceryl-10 Stearate', ['emulsifier'], 'oil', 1, 4, 'plant_derived_modified', notes='Nhũ hoá O/W không PEG.'),
    v13('ing_diethylhexyl_syringylidenemalonate', 'Diethylhexyl syringylidenemalonat', 'Diethylhexyl syringylidenemalonate', 'Diethylhexyl Syringylidenemalonate', ['antioxidant'], 'oil', 0.5, 2, 'synthetic', notes='Ổn định quang cho avobenzone và retinol, chống oxy hoá.'),
    v13('ing_pentaerythrityl_tetraethylhexanoate', 'Pentaerythrityl tetraethylhexanoat', 'Pentaerythrityl tetraethylhexanoate', 'Pentaerythrityl Tetraethylhexanoate', ['emollient'], 'oil', 1, 10, 'synthetic', notes='Ester đặc, tạo độ bóng, phân tán màu.'),
    v13('ing_triethylhexanoin', 'Triethylhexanoin', 'Triethylhexanoin', 'Triethylhexanoin', ['emollient'], 'oil', 1, 15, 'synthetic', notes='Ester khô thoáng, bền oxy hoá; thay dầu khoáng.'),
    v13('ing_dicetyl_phosphate', 'Dicetyl phosphat', 'Dicetyl phosphate', 'Dicetyl Phosphate', ['emulsifier'], 'oil', 2, 5, 'synthetic', notes='Nhũ hoá anion, phối ceteth-10 phosphat và cetearyl alcohol (Crodafos CES); chịu được hoạt chất axit.'),
    v13('ing_ceteth_10_phosphate', 'Ceteth-10 phosphat', 'Ceteth-10 phosphate', 'Ceteth-10 Phosphate', ['emulsifier'], 'oil', 1, 3, 'synthetic', notes='Nhũ hoá anion phối dicetyl phosphat.'),
    v13('ing_isostearic_acid', 'Axit isostearic', 'Isostearic acid', 'Isostearic Acid', ['emollient', 'emulsifier'], 'oil', 0.5, 5, 'plant_derived_modified', notes='Axit béo lỏng, phân tán bột màu, đồng nhũ hoá.'),
    v13('ing_linolenic_acid', 'Axit linolenic (omega-3)', 'Linolenic acid', 'Linolenic Acid', ['emollient', 'active'], 'oil', 0.1, 2, 'plant', notes='Axit béo omega-3, dễ oxy hoá: kèm chất chống oxy hoá.'),
    v13('ing_creatinine', 'Creatinine', 'Creatinine', '1-Methylhydantoin-2-imide', ['active'], 'water', 0.1, 1, 'synthetic', notes='Thường phối creatine; được quảng bá giúp da căng mịn.'),
    v13('ing_erythorbic_acid', 'Axit erythorbic', 'Erythorbic acid', 'Erythorbic Acid', ['antioxidant'], 'water', 0.05, 0.5, 'fermented', notes='Đồng phân của axit ascorbic, chống oxy hoá cho sản phẩm (không có tác dụng vitamin C).'),
    v13('ing_pg10_myristate', 'Polyglyceryl-10 myristat', 'Polyglyceryl-10 myristate', 'Polyglyceryl-10 Myristate', ['emulsifier'], 'cool_down', 1, 5, 'plant_derived_modified', notes='Chất hoà tan, nhũ hoá nhẹ không PEG.'),
    v13('ing_sorbitan_tristearate', 'Sorbitan tristearat', 'Sorbitan tristearate', 'Sorbitan Tristearate', ['emulsifier'], 'oil', 0.5, 3, 'plant_derived_modified', notes='Ổn định W/O, chống nở hoa (bloom) cho son và sáp bơ.'),
    v13('ing_cocamidopropyl_pg_dimonium', 'Phospholipid tổng hợp (cocamidopropyl)', 'Cocamidopropyl PG-dimonium chloride phosphate', 'Cocamidopropyl PG-Dimonium Chloride Phosphate', ['conditioning'], 'water', 1, 5, 'plant_derived_modified', notes='Phospholipid tổng hợp làm dịu, giảm kích ứng của chất hoạt động bề mặt; dưỡng tóc.'),
    v13('ing_glyceryl_isostearate', 'Glyceryl isostearat', 'Glyceryl isostearate', 'Glyceryl Isostearate', ['emulsifier', 'emollient'], 'oil', 0.5, 3, 'plant_derived_modified', notes='Đồng nhũ hoá W/O, làm mềm.'),
    v13('ing_magnesium_oxide', 'Magie oxit', 'Magnesium oxide', 'Magnesium Oxide', ['ph_adjuster'], 'solid', 0.5, 5, 'mineral', notes='Bột thấm hút, đệm kiềm trong khử mùi.'),
    v13('ing_disodium_cetearyl_sulfosuccinate', 'Dinatri cetearyl sulfosuccinat', 'Disodium cetearyl sulfosuccinate', 'Disodium Cetearyl Sulfosuccinate', ['emulsifier', 'surfactant'], 'oil', 1, 5, 'plant_derived_modified', notes='Nhũ hoá anion, cũng làm sạch dịu.'),
    v13('ing_c12_13_alkyl_lactate', 'C12-13 alkyl lactat', 'C12-13 alkyl lactate', 'C12-13 Alkyl Lactate', ['emollient'], 'oil', 1, 5, 'synthetic', notes='Ester làm mềm khô, giảm cảm giác nhờn.'),
    v13('ing_capric_acid', 'Axit capric', 'Capric acid', 'Capric Acid', ['surfactant', 'preservative_booster'], 'oil', 0.1, 2, 'plant', notes='Axit béo C10 (xà phòng), hỗ trợ kháng khuẩn.'),
    v13('ing_triisostearin', 'Triisostearin', 'Triisostearin', 'Triisostearin', ['emollient'], 'oil', 1, 15, 'plant_derived_modified', notes='Ester đặc, tạo độ bóng cho son.'),
    v13('ing_glyceryl_linolenate', 'Glyceryl linolenat', 'Glyceryl linolenate', 'Glyceryl Linolenate', ['emollient'], 'oil', 0.5, 3, 'plant_derived_modified', notes='Bù axit béo omega-3.'),
    v13('ing_triacetin', 'Triacetin', 'Triacetin', 'Triacetin', ['solvent'], 'cool_down', 0.5, 5, 'synthetic', notes='Dung môi hương liệu, hoá dẻo, hỗ trợ khử mùi.'),
    v13('ing_sphingomonas_ferment', 'Dịch lên men Sphingomonas', 'Sphingomonas ferment extract', 'Sphingomonas Ferment Extract', ['humectant', 'thickener'], 'water', 0.5, 3, 'fermented', notes='Polysaccharide lên men tạo màng giữ ẩm, làm đặc nhẹ.'),
    v13('ing_pg3_caprylate', 'Polyglyceryl-3 caprylat', 'Polyglyceryl-3 caprylate', 'Polyglyceryl-3 Caprylate', ['emulsifier', 'preservative_booster'], 'cool_down', 0.5, 3, 'plant_derived_modified', notes='Chất hoà tan và hỗ trợ bảo quản không PEG.'),
    v13('ing_cetearyl_behenate', 'Cetearyl behenat', 'Cetearyl behenate', 'Cetearyl Behenate', ['wax', 'emollient'], 'oil', 1, 5, 'plant_derived_modified', notes='Sáp ester làm mềm, tạo cấu trúc.'),
    v13('ing_hydrolyzed_chickpea_extract', 'Chiết xuất đậu gà thuỷ phân', 'Hydrolyzed chickpea seed extract', 'Hydrolyzed Cicer Seed Extract', ['botanical_extract', 'active'], 'water', 0.5, 3, 'plant', notes='Chiết xuất đậu gà thuỷ phân, quảng bá hỗ trợ săn chắc.'),
    v13('ing_magnesium_silicate', 'Magie silicat', 'Magnesium silicate', 'Magnesium Silicate', ['thickener'], 'solid', 1, 10, 'mineral', notes='Bột thấm hút, làm đặc.'),
    v13('ing_disodium_2_sulfolaurate', 'Dinatri 2-sulfolaurat', 'Disodium 2-sulfolaurate', 'Disodium 2-Sulfolaurate', ['surfactant'], 'water', 2, 10, 'plant_derived_modified', notes='Chất hoạt động bề mặt anion dịu, không sulfat ethoxy hoá.'),
    v13('ing_sodium_methyl_2_sulfolaurate', 'Natri methyl 2-sulfolaurat', 'Sodium methyl 2-sulfolaurate', 'Sodium Methyl 2-Sulfolaurate', ['surfactant'], 'water', 2, 10, 'plant_derived_modified', notes='Chất hoạt động bề mặt anion dịu, bọt tốt, thường phối dinatri 2-sulfolaurat.'),
    v13('ing_hpt_hydrolyzed_wheat_protein', 'Protein lúa mì cation', 'Hydroxypropyltrimonium hydrolyzed wheat protein', 'Hydroxypropyltrimonium Hydrolyzed Wheat Protein', ['conditioning'], 'cool_down', 0.5, 3, 'plant_derived_modified', notes='Protein cation bám vào tóc hư tổn; nguồn lúa mì (gluten).', allergens=['gluten']),
    v13('ing_peg400', 'PEG-400', 'PEG-400', 'PEG-400', ['solvent', 'humectant'], 'water', 1, 10, 'synthetic', notes='Polyethylene glycol lỏng; dung môi, giữ ẩm.'),
    v13('ing_peg10', 'PEG-10', 'PEG-10', 'PEG-10', ['solvent', 'humectant'], 'water', 1, 10, 'synthetic', notes='Dung môi, giữ ẩm.'),
]
ingredients += V22
ING.update({i["id"]: i for i in V22})
warnings += [
    w("wrn_i_tea", "ingredient", "ing_triethanolamine", "warning", "legal",
      "Triethanolamine: sản phẩm lưu trên da tối đa 2,5%; không phối với chất tạo nitrosamin (ví dụ chất bảo quản giải phóng formaldehyde, bronopol).",
      ["src_eu_annex_iii", "src_asean_annex_vi"]),
] + [
    w("wrn_i_" + _id[4:], "ingredient", _id, "warning", "legal",
      _name + ": thuộc Phụ lục III/61 EU; không phối với chất tạo nitrosamin, nguyên liệu có amin bậc hai tối đa 0,5%.", ["src_eu_annex_iii", "src_asean_annex_vi"])
    for _id, _name in [("ing_aminomethyl_propanol", "Aminomethyl propanol"), ("ing_ethanolamine", "Ethanolamine"), ("ing_tromethamine", "Tromethamine")]
] + [
    w("wrn_i_cocamide_dea", "ingredient", "ing_cocamide_dea", "warning", "legal",
      "Cocamide DEA: không phối với chất tạo nitrosamin; amin bậc hai tối đa 0,5% trong sản phẩm, nitrosamin tối đa 50 µg/kg. Nên thay bằng cocamide MEA.",
      ["src_eu_annex_iii", "src_asean_annex_vi"]),
] + [
    w("wrn_i_" + _id[4:], "ingredient", _id, "warning", "legal",
      _name + ": acrylamide tồn dư tối đa 0,1 mg/kg (sản phẩm lưu trên cơ thể) hoặc 0,5 mg/kg (sản phẩm khác); chỉ mua nguyên liệu có phiếu kiểm nghiệm.",
      ["src_eu_annex_iii", "src_asean_annex_vi"])
    for _id, _name in [("ing_polyquaternium_7", "Polyquaternium-7"), ("ing_polyacrylamide", "Polyacrylamide")]
] + [
    w("wrn_i_butylparaben", "ingredient", "ing_butylparaben", "warning", "legal",
      "Butylparaben: tối đa 0,14% (tính theo axit, cộng với propylparaben); không dùng cho sản phẩm lưu trên vùng quấn tã trẻ dưới 3 tuổi.",
      ["src_eu_annex_v", "src_asean_annex_vi"]),
    w("wrn_i_ipbc", "ingredient", "ing_ipbc", "warning", "legal",
      "IPBC: rửa trôi tối đa 0,02%, lưu trên da 0,01%; không dùng cho sản phẩm môi, răng miệng, lotion và kem dưỡng thể, trẻ dưới 3 tuổi (trừ sữa tắm, dầu gội).",
      ["src_eu_annex_v", "src_asean_annex_vi"]),
    w("wrn_i_methylisothiazolinone", "ingredient", "ing_methylisothiazolinone", "danger", "allergy",
      "Methylisothiazolinone: chất gây mẫn cảm da mạnh. Chỉ dùng cho sản phẩm rửa trôi, tối đa 0,0015%; cấm trong sản phẩm lưu trên da.",
      ["src_eu_annex_v", "src_asean_annex_vi"]),
    w("wrn_i_chlorhexidine", "ingredient", "ing_chlorhexidine_digluconate", "warning", "dosage",
      "Chlorhexidine digluconat: tối đa 0,3% tính theo chlorhexidine (khoảng 0,53% digluconat); tránh mắt, tai giữa.",
      ["src_eu_annex_v", "src_asean_annex_vi"]),
    w("wrn_i_retinyl_palmitate", "ingredient", "ing_retinyl_palmitate", "warning", "dosage",
      "Retinyl palmitat: tối đa 0,3% retinol tương đương (khoảng 0,55%) cho mặt và tay, lotion cơ thể 0,05%. Phụ nữ mang thai nên hỏi bác sĩ; dùng ban đêm, chống nắng ban ngày.",
      ["src_eu_2024_996"]),
] + [
    w("wrn_i_" + _id[4:], "ingredient", _id, "danger", "usage",
      _name + ": chất lọc UV theo Phụ lục VI EU (tối đa " + _mx + "). Kem chống nắng tự làm không thể biết SPF, PA nếu không đo ở phòng thí nghiệm; không dựa vào sản phẩm tự làm để chống nắng.",
      ["src_eu_annex_vi"])
    for _id, _name, _mx in [
        ("ing_avobenzone", "Avobenzone", "5%"), ("ing_octocrylene", "Octocrylene", "10%"),
        ("ing_ethylhexyl_salicylate", "Ethylhexyl salicylat", "5%"), ("ing_homosalate", "Homosalate", "7,34%, chỉ sản phẩm bôi mặt"),
        ("ing_octinoxate", "Octinoxate", "10%"), ("ing_ethylhexyl_triazone", "Ethylhexyl triazone", "5%"),
        ("ing_bemotrizinol", "Bemotrizinol", "10%"), ("ing_dhhb", "DHHB", "10%"), ("ing_iscotrizinol", "Iscotrizinol", "10%"),
        ("ing_ensulizole", "Ensulizole", "8% tính theo axit"), ("ing_benzophenone_4", "Benzophenone-4", "5% tính theo axit"),
        ("ing_titanium_dioxide", "Titan dioxit", "25%; không dùng dạng có thể hít vào phổi"), ("ing_zinc_oxide", "Kẽm oxit", "25%; không dùng dạng có thể hít vào phổi")]
]
# v2.3: chất bảo quản và chất chống oxy hoá có giới hạn (Phụ lục V), thêm 2 chất lọc UV (Phụ lục VI).
V23 = [
    v13('ing_sodium_metabisulfite', 'Natri metabisulfit', 'Sodium metabisulfite', 'Sodium Metabisulfite', ['antioxidant', 'preservative'], 'water', 0.05, 0.3, 'synthetic', notes='Phụ lục V/9 EU (sulfit vô cơ): tối đa 0,2% tính theo SO2 tự do (khoảng 0,3% natri metabisulfit). Có mùi lưu huỳnh; người hen nhạy sulfit cần lưu ý.'),
    v13('ing_benzalkonium_chloride', 'Benzalkonium clorua (BAC)', 'Benzalkonium chloride', 'Benzalkonium Chloride', ['preservative', 'conditioning'], 'water', 0.05, 0.1, 'synthetic', notes='Phụ lục V/54 EU: chất bảo quản tối đa 0,1%. Phụ lục III/65: dầu gội, dầu xả rửa trôi tối đa 3%. Tránh mắt; kỵ chất hoạt động bề mặt anion.'),
    v13('ing_formic_acid', 'Axit formic', 'Formic acid', 'Formic Acid', ['ph_adjuster', 'preservative'], 'water', 0.01, 0.5, 'synthetic', notes='Chất bảo quản Phụ lục V/14: tối đa 0,5% tính theo axit. Ăn mòn ở dạng đậm đặc.'),
    v13('ing_sodium_methylparaben', 'Natri methylparaben', 'Sodium methylparaben', 'Sodium Methylparaben', ['preservative'], 'water', 0.1, 0.4, 'synthetic', notes='Chất bảo quản Phụ lục V/12: tối đa 0,4% tính theo axit cho một ester; tổng paraben 0,8%. Dạng muối tan nước nhưng làm tăng pH.'),
    v13('ing_oxybenzone', 'Oxybenzone (benzophenone-3)', 'Oxybenzone', 'Benzophenone-3', ['active'], 'oil', 0.5, 6, 'synthetic', notes='Phụ lục VI/4 EU (Quy định 2022/1176): sản phẩm mặt, tay, môi tối đa 6% (trừ dạng xịt); sản phẩm cơ thể 2,2%; 0,5% khi chỉ dùng để bảo vệ sản phẩm. Có thể gây dị ứng ánh sáng.'),
    v13('ing_drometrizole_trisiloxane', 'Drometrizole trisiloxane (Mexoryl XL)', 'Drometrizole trisiloxane', 'Drometrizole Trisiloxane', ['active'], 'oil', 1, 15, 'synthetic', notes='Phụ lục VI/16 EU: tối đa 15%. Lọc UVA và UVB, tan trong dầu.'),
]
for _i, _s in zip(V23, [['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi'], ['src_cosing', 'src_eu_annex_v', 'src_eu_annex_iii', 'src_asean_annex_vi'], ['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi'], ['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi'], ['src_cosing', 'src_eu_annex_vi'], ['src_cosing', 'src_eu_annex_vi']]):
    _i['source_ids'] = _s
ingredients += V23
ING.update({i["id"]: i for i in V23})
# v2.4: hoạt chất, sáp tổng hợp, nhũ hoá polyglyceryl, đường giữ ẩm, chiết xuất, chất xử lý bột.
V24 = [
    v13('ing_asiaticoside', 'Asiaticoside (hoạt chất rau má)', 'Asiaticoside', 'Asiaticoside', ['active'], 'water', 0.05, 0.5, 'plant', notes='Hoạt chất tinh khiết từ rau má: làm dịu, hỗ trợ phục hồi; hoà tan trong glycol trước.'),
    v13('ing_c20_40_alkyl_stearate', 'C20-40 alkyl stearat', 'C20-40 alkyl stearate', 'C20-40 Alkyl Stearate', ['wax'], 'oil', 1, 10, 'synthetic', notes='Sáp tổng hợp tạo cấu trúc cho son, mascara.'),
    v13('ing_glycolipids', 'Glycolipid', 'Glycolipids', 'Glycolipids', ['emollient', 'humectant'], 'water', 0.1, 2, 'plant_or_synthetic', notes='Lipid gắn đường hỗ trợ giữ ẩm và hàng rào da.'),
    v13('ing_laureth_9', 'Laureth-9 (polidocanol)', 'Laureth-9', 'Laureth-9', ['emulsifier', 'active'], 'water', 0.5, 3, 'synthetic', notes='Chất nhũ hoá có tác dụng giảm ngứa (polidocanol) trong kem dịu da.'),
    v13('ing_oleanolic_acid', 'Axit oleanolic', 'Oleanolic acid', 'Oleanolic Acid', ['active'], 'oil', 0.05, 0.5, 'plant', notes='Triterpen từ lá ô liu, quảng bá hỗ trợ giảm dầu; tan kém, cần dung môi.'),
    v13('ing_peg4_dilaurate', 'PEG-4 dilaurat', 'PEG-4 dilaurate', 'PEG-4 Dilaurate', ['emulsifier'], 'oil', 0.5, 3, 'synthetic', notes='Chất nhũ hoá HLB thấp, làm mềm.'),
    v13('ing_stearyl_stearate', 'Stearyl stearat', 'Stearyl stearate', 'Stearyl Stearate', ['wax', 'emollient'], 'oil', 1, 5, 'plant_derived_modified', notes='Sáp ester làm mềm, tạo cấu trúc mịn.'),
    v13('ing_sucrose_tetrastearate_triacetate', 'Sucrose tetrastearat triacetat', 'Sucrose tetrastearate triacetate', 'Sucrose Tetrastearate Triacetate', ['emollient'], 'oil', 0.5, 3, 'plant_derived_modified', notes='Ester đường làm mềm, ổn định son.'),
    v13('ing_triacontanyl_pvp', 'Triacontanyl PVP', 'Triacontanyl PVP', 'Triacontanyl PVP', ['thickener'], 'oil', 0.5, 2, 'synthetic', notes='Polymer tạo màng chống nước cho kem chống nắng, mascara.'),
    v13('ing_tributyl_citrate', 'Tributyl citrat', 'Tributyl citrate', 'Tributyl Citrate', ['solvent'], 'oil', 1, 10, 'synthetic', notes='Chất hoá dẻo cho sơn móng, dung môi.'),
    v13('ing_glyceryl_dibehenate', 'Glyceryl dibehenat', 'Glyceryl dibehenate', 'Glyceryl Dibehenate', ['thickener'], 'oil', 1, 5, 'plant_derived_modified', notes='Làm đặc pha dầu, tạo gel dầu (thường kèm tribehenin).'),
    v13('ing_olive_oil_peg7_esters', 'Dầu ô liu tan nước (PEG-7 ester)', 'Olive oil PEG-7 esters', 'Olive Oil PEG-7 Esters', ['emollient', 'emulsifier'], 'water', 1, 5, 'plant_derived_modified', notes='Bù lipid cho sữa tắm, dầu gội; tan trong nước.'),
    v13('ing_peg20_glyceryl_triisostearate', 'PEG-20 glyceryl triisostearat', 'PEG-20 glyceryl triisostearate', 'PEG-20 Glyceryl Triisostearate', ['emulsifier'], 'oil', 5, 20, 'synthetic', notes='Chất nhũ hoá cho dầu tẩy trang, giúp dầu tan đi khi gặp nước.'),
    v13('ing_peg40', 'PEG-40', 'PEG-40', 'PEG-40', ['humectant', 'thickener'], 'water', 1, 5, 'synthetic', notes='Polyethylene glycol, giữ ẩm, làm đặc nhẹ.'),
    v13('ing_pg10_caprylate', 'Polyglyceryl-10 caprylat', 'Polyglyceryl-10 caprylate', 'Polyglyceryl-10 Caprylate', ['emulsifier'], 'cool_down', 1, 5, 'plant_derived_modified', notes='Chất hoà tan không PEG.'),
    v13('ing_pg2_diisostearate', 'Polyglyceryl-2 diisostearat', 'Polyglyceryl-2 diisostearate', 'Polyglyceryl-2 Diisostearate', ['emulsifier'], 'oil', 1, 4, 'plant_derived_modified', notes='Nhũ hoá W/O không PEG.'),
    v13('ing_rosa_canina_flower_extract', 'Chiết xuất hoa tầm xuân', 'Dog rose flower extract', 'Rosa Canina Flower Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Chiết xuất hoa tầm xuân chống oxy hoá, làm dịu.'),
    v13('ing_trideceth_7', 'Trideceth-7', 'Trideceth-7', 'Trideceth-7', ['emulsifier'], 'water', 0.5, 5, 'synthetic', notes='Chất nhũ hoá, làm ướt.'),
    v13('ing_methyl_cyclohexylpentanol', '2-Methyl 5-cyclohexylpentanol', '2-Methyl 5-cyclohexylpentanol', '2-Methyl 5-Cyclohexylpentanol', ['preservative_booster', 'fragrance'], 'cool_down', 0.1, 0.5, 'synthetic', notes='Chất khử mùi kháng khuẩn nhẹ cho lăn khử mùi.'),
    v13('ing_bis_cetearyl_amodimethicone', 'Bis-cetearyl amodimethicone', 'Bis-cetearyl amodimethicone', 'Bis-Cetearyl Amodimethicone', ['conditioning'], 'oil', 0.5, 2, 'synthetic', notes='Silicone amino dưỡng tóc, bám vùng hư tổn.'),
    v13('ing_butyloctanol', 'Butyloctanol', 'Butyloctanol', 'Butyloctanol', ['solvent', 'emollient'], 'oil', 1, 5, 'synthetic', notes='Rượu béo nhánh lỏng, dung môi, làm mềm.'),
    v13('ing_dilauryl_thiodipropionate', 'Dilauryl thiodipropionat', 'Dilauryl thiodipropionate', 'Dilauryl Thiodipropionate', ['antioxidant'], 'oil', 0.05, 0.5, 'synthetic', notes='Chất chống oxy hoá phụ cho pha dầu, phối tocopherol.'),
    v13('ing_ethyl_vanillin', 'Ethyl vanillin', 'Ethyl vanillin', 'Ethyl Vanillin', ['fragrance'], 'cool_down', 0.01, 0.5, 'synthetic', notes='Hương vani mạnh hơn vanillin; dùng cho son dưỡng, sản phẩm có vị.'),
    v13('ing_hydrolyzed_corn_starch_octenylsuccinate', 'Tinh bột ngô biến tính thấm hút', 'Hydrolyzed corn starch octenylsuccinate', 'Hydrolyzed Corn Starch Octenylsuccinate', ['thickener'], 'solid', 1, 5, 'plant_derived_modified', notes='Tinh bột biến tính thấm dầu, cho cảm giác khô mịn.'),
    v13('ing_laminaria_ochroleuca_extract', 'Chiết xuất tảo bẹ Laminaria', 'Laminaria ochroleuca extract', 'Laminaria Ochroleuca Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Tảo bẹ, quảng bá bảo vệ da khỏi ánh sáng xanh.'),
    v13('ing_magnesium_myristate', 'Magie myristat', 'Magnesium myristate', 'Magnesium Myristate', ['thickener'], 'solid', 1, 10, 'plant_derived_modified', notes='Tăng bám, kết dính cho phấn nén.'),
    v13('ing_mannose', 'Mannose', 'Mannose', 'Mannose', ['humectant'], 'water', 0.1, 2, 'plant', notes='Đường đơn giữ ẩm.'),
    v13('ing_myristyl_glucoside', 'Myristyl glucosid', 'Myristyl glucoside', 'Myristyl Glucoside', ['emulsifier'], 'oil', 1, 4, 'plant_derived_modified', notes='Nhũ hoá gốc đường (phối myristyl alcohol, Montanov 14).'),
    v13('ing_passiflora_fruit_extract', 'Chiết xuất quả chanh dây', 'Passion fruit extract', 'Passiflora Incarnata Fruit Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Chiết xuất trái cây giữ ẩm.'),
    v13('ing_pg3_stearate', 'Polyglyceryl-3 stearat', 'Polyglyceryl-3 stearate', 'Polyglyceryl-3 Stearate', ['emulsifier'], 'oil', 1, 4, 'plant_derived_modified', notes='Nhũ hoá O/W không PEG.'),
    v13('ing_yacon_juice', 'Nước ép củ yacon', 'Yacon root juice', 'Polymnia Sonchifolia Root Juice', ['humectant', 'botanical_extract'], 'water', 0.5, 5, 'plant', notes='Giàu fructooligosaccharide giữ ẩm; dễ hỏng, cần bảo quản tốt.'),
    v13('ing_sodium_glycolate', 'Natri glycolat', 'Sodium glycolate', 'Sodium Glycolate', ['ph_adjuster'], 'water', 0.1, 2, 'synthetic', notes='Muối của axit glycolic; đệm pH sản phẩm AHA, giảm cay rát.'),
    v13('ing_sphingolipids', 'Sphingolipid', 'Sphingolipids', 'Sphingolipids', ['emollient'], 'oil', 0.1, 1, 'plant_or_synthetic', notes='Lipid hàng rào da, họ hàng ceramide.'),
    v13('ing_trisiloxane', 'Trisiloxane', 'Trisiloxane', 'Trisiloxane', ['emollient', 'solvent'], 'oil', 1, 20, 'synthetic', notes='Silicone bay hơi nhẹ, khô nhanh.'),
    v13('ing_undecylenoyl_glycine', 'Undecylenoyl glycine', 'Undecylenoyl glycine', 'Undecylenoyl Glycine', ['active'], 'water', 0.5, 2, 'plant_derived_modified', notes='Kháng khuẩn, hỗ trợ trị gàu và giảm mụn; cần trung hoà để tan.'),
    v13('ing_acetylated_lanolin_alcohol', 'Rượu lanolin acetyl hoá', 'Acetylated lanolin alcohol', 'Acetylated Lanolin Alcohol', ['emollient'], 'oil', 1, 10, 'animal', notes='Dẫn xuất lanolin làm mềm, ít dính.', allergens=['lanolin']),
    v13('ing_hydrolyzed_glycosaminoglycans', 'Glycosaminoglycan thuỷ phân', 'Hydrolyzed glycosaminoglycans', 'Hydrolyzed Glycosaminoglycans', ['humectant'], 'water', 0.5, 3, 'animal', notes='Giữ ẩm giống HA; thường nguồn động vật.'),
    v13('ing_hydroxypropylammonium_gluconate', 'Hydroxypropylammonium gluconat', 'Hydroxypropylammonium gluconate', 'Hydroxypropylammonium Gluconate', ['humectant', 'conditioning'], 'water', 0.5, 3, 'synthetic', notes='Chất giữ ẩm, dưỡng tóc.'),
    v13('ing_isopropyl_titanium_triisostearate', 'Isopropyl titan triisostearat', 'Isopropyl titanium triisostearate', 'Isopropyl Titanium Triisostearate', ['thickener'], 'oil', 0.1, 1, 'synthetic', notes='Xử lý bề mặt bột màu, giúp phân tán đều trong dầu.'),
    v13('ing_niacin', 'Niacin (axit nicotinic)', 'Niacin', 'Niacin', ['active'], 'water', 0.01, 0.1, 'synthetic', notes='Dạng axit của vitamin B3: gây đỏ, nóng da (giãn mạch) ngay ở nồng độ thấp; khác niacinamide.'),
    v13('ing_poloxamer_338', 'Poloxamer 338', 'Poloxamer 338', 'Poloxamer 338', ['surfactant', 'thickener'], 'water', 1, 10, 'synthetic', notes='Chất hoạt động bề mặt không ion, tạo gel.'),
]
ingredients += V24
ING.update({i["id"]: i for i in V24})
warnings += [
    w("wrn_i_sodium_metabisulfite", "ingredient", "ing_sodium_metabisulfite", "warning", "allergy",
      "Natri metabisulfit: tối đa 0,2% tính theo SO2 (khoảng 0,3%); có thể gây phản ứng ở người hen nhạy sulfit.", ["src_eu_annex_v", "src_asean_annex_vi"]),
    w("wrn_i_benzalkonium_chloride", "ingredient", "ing_benzalkonium_chloride", "warning", "dosage",
      "Benzalkonium clorua: chất bảo quản tối đa 0,1%; dầu gội, dầu xả rửa trôi tối đa 3%. Gây kích ứng mắt mạnh; không phối với chất hoạt động bề mặt anion.",
      ["src_eu_annex_v", "src_eu_annex_iii"]),
    w("wrn_i_formic_acid", "ingredient", "ing_formic_acid", "warning", "handling",
      "Axit formic: tối đa 0,5% trong sản phẩm; dạng đậm đặc gây bỏng, đeo găng và kính khi pha.", ["src_eu_annex_v", "src_asean_annex_vi"]),
    w("wrn_i_sodium_methylparaben", "ingredient", "ing_sodium_methylparaben", "warning", "legal",
      "Natri methylparaben: tối đa 0,4% tính theo axit; tổng các paraben 0,8%.", ["src_eu_annex_v", "src_asean_annex_vi"]),
    w("wrn_i_oxybenzone", "ingredient", "ing_oxybenzone", "danger", "usage",
      "Oxybenzone: chất lọc UV theo Phụ lục VI EU (mặt, tay, môi 6%; cơ thể 2,2%); có thể gây dị ứng ánh sáng. Kem chống nắng tự làm không thể biết SPF, PA nếu không đo ở phòng thí nghiệm.",
      ["src_eu_annex_vi"]),
    w("wrn_i_drometrizole_trisiloxane", "ingredient", "ing_drometrizole_trisiloxane", "danger", "usage",
      "Drometrizole trisiloxane: chất lọc UV theo Phụ lục VI EU (tối đa 15%). Kem chống nắng tự làm không thể biết SPF, PA nếu không đo ở phòng thí nghiệm.",
      ["src_eu_annex_vi"]),
]
# v2.5: chất tự nhuộm da DHA (cảnh báo), chất bảo quản Phụ lục V, chất lọc UVA tan nước (Phụ lục VI).
V25 = [
    v13('ing_dihydroxyacetone', 'DHA (dihydroxyacetone, tự nhuộm da)', 'Dihydroxyacetone', 'Dihydroxyacetone', ['active'], 'cool_down', 3, 10, 'fermented', notes='Phản ứng với keratin tạo màu rám sau 2–6 giờ; giữ pH 3–5, tránh kim loại và amin. SCCS đánh giá an toàn đến 10% (kem), 14% (xịt chuyên nghiệp phải tránh hít). Màu tự nhuộm không chống nắng.'),
    v13('ing_ecamsule', 'Ecamsule (Mexoryl SX, lọc UVA tan nước)', 'Ecamsule', 'Terephthalylidene Dicamphor Sulfonic Acid', ['active'], 'water', 1, 10, 'synthetic', notes='Phụ lục VI/7 EU: tối đa 10% tính theo axit. Phải trung hoà (TEA, arginine) để tan trong nước.'),
    v13('ing_benzethonium_chloride', 'Benzethonium clorua', 'Benzethonium chloride', 'Benzethonium Chloride', ['preservative'], 'water', 0.05, 0.1, 'synthetic', notes='Chất bảo quản Phụ lục V/53: tối đa 0,1%; không dùng cho sản phẩm răng miệng. Gây cay mắt; kỵ chất hoạt động bề mặt anion.'),
    v13('ing_calcium_sorbate', 'Canxi sorbat', 'Calcium sorbate', 'Calcium Sorbate', ['preservative'], 'water', 0.1, 0.6, 'synthetic', notes='Chất bảo quản Phụ lục V/4: tối đa 0,6% tính theo axit sorbic; chỉ hiệu quả ở pH dưới 5,5.'),
    v13('ing_calcium_propionate', 'Canxi propionat', 'Calcium propionate', 'Calcium Propionate', ['preservative'], 'water', 0.2, 2, 'synthetic', notes='Chất bảo quản Phụ lục V/2: tối đa 2% tính theo axit propionic; chống nấm, hiệu quả ở pH axit.'),
]
for _i, _s in zip(V25, [['src_cosing'], ['src_cosing', 'src_eu_annex_vi'], ['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi'], ['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi'], ['src_cosing', 'src_eu_annex_v', 'src_asean_annex_vi']]):
    _i['source_ids'] = _s
ingredients += V25
ING.update({i["id"]: i for i in V25})
# v2.6: nhũ hoá polyglyceryl, chất làm sạch dịu, đường và axit amin, ester, chất tạo mát, chiết xuất.
V26 = [
    v13('ing_dipalmitoylethyl_hydroxyethylmonium', 'Esterquat dưỡng tóc (dipalmitoylethyl)', 'Dipalmitoylethyl hydroxyethylmonium methosulfate', 'Dipalmitoylethyl Hydroxyethylmonium Methosulfate', ['conditioning'], 'oil', 0.5, 3, 'plant_derived_modified', notes='Chất dưỡng tóc cation dạng esterquat, dễ phân huỷ sinh học hơn quat thường.'),
    v13('ing_octadecyl_hydroxyhydrocinnamate', 'Chất chống oxy hoá pha dầu (octadecyl)', 'Octadecyl di-t-butyl-4-hydroxyhydrocinnamate', 'Octadecyl Di-t-Butyl-4-Hydroxyhydrocinnamate', ['antioxidant'], 'oil', 0.01, 0.2, 'synthetic', notes='Chống ôi dầu ở 0,05–0,2%; thêm vào pha dầu.'),
    v13('ing_peg20_stearate', 'PEG-20 stearat', 'PEG-20 stearate', 'PEG-20 Stearate', ['emulsifier'], 'oil', 1, 4, 'plant_derived_modified', notes='Nhũ hoá O/W, HLB khoảng 15.'),
    v13('ing_dodecane', 'Dodecane', 'Dodecane', 'Dodecane', ['emollient', 'solvent'], 'oil', 1, 15, 'plant_or_synthetic', notes='Dầu bay hơi nhẹ, thay cyclomethicone; có nguồn từ dầu dừa.'),
    v13('ing_cationic_keratin', 'Keratin cation thuỷ phân', 'Cocodimonium hydroxypropyl hydrolyzed keratin', 'Cocodimonium Hydroxypropyl Hydrolyzed Keratin', ['conditioning'], 'cool_down', 0.5, 3, 'animal', notes='Keratin gắn nhóm cation bám vào tóc hư tổn; nguồn động vật.'),
    v13('ing_peg90_glyceryl_isostearate', 'PEG-90 glyceryl isostearat', 'PEG-90 glyceryl isostearate', 'PEG-90 Glyceryl Isostearate', ['surfactant', 'emulsifier'], 'water', 1, 5, 'synthetic', notes='Chất làm sạch dịu trong nước tẩy trang, gel tẩy trang.'),
    v13('ing_sodium_rapeseedate', 'Natri rapeseedat (xà phòng dầu cải)', 'Sodium rapeseedate', 'Sodium Rapeseedate', ['surfactant'], 'solid', 10, 40, 'plant_derived_modified', notes='Xà phòng từ dầu hạt cải; pH kiềm.'),
    v13('ing_potassium_stearate', 'Kali stearat', 'Potassium stearate', 'Potassium Stearate', ['surfactant', 'co_emulsifier'], 'oil', 0.5, 10, 'plant_derived_modified', notes='Xà phòng tạo tại chỗ trong kem (axit stearic + KOH), đồng nhũ hoá cho kem cạo râu.'),
    v13('ing_water_mint_extract', 'Chiết xuất bạc hà nước', 'Water mint leaf extract', 'Mentha Aquatica Leaf Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Chiết xuất bạc hà nước làm mát nhẹ, làm dịu.'),
    v13('ing_triolein', 'Triolein', 'Triolein', 'Triolein', ['emollient'], 'oil', 1, 10, 'plant_derived_modified', notes='Triglycerid của axit oleic, giống dầu ô liu tinh khiết.'),
    v13('ing_pg3_caprate', 'Polyglyceryl-3 caprat', 'Polyglyceryl-3 caprate', 'Polyglyceryl-3 Caprate', ['emulsifier'], 'cool_down', 1, 5, 'plant_derived_modified', notes='Chất hoà tan, nhũ hoá nhẹ không PEG.'),
    v13('ing_acrylates_crosspolymer_4', 'Acrylates crosspolymer-4', 'Acrylates crosspolymer-4', 'Acrylates Crosspolymer-4', ['thickener'], 'water', 1, 4, 'synthetic', notes='Làm đặc và giữ hạt lơ lửng trong hệ tạo bọt; trung hoà sau khi thêm chất hoạt động bề mặt.'),
    v13('ing_c20_22_alcohols', 'Rượu béo C20-22', 'C20-22 alcohols', 'C20-22 Alcohols', ['co_emulsifier', 'thickener'], 'oil', 1, 4, 'plant_derived_modified', notes='Đồng nhũ hoá phối C20-22 alkyl phosphat (Sensanov WR).'),
    v13('ing_c20_22_alkyl_phosphate', 'C20-22 alkyl phosphat', 'C20-22 alkyl phosphate', 'C20-22 Alkyl Phosphate', ['emulsifier'], 'oil', 1, 3, 'synthetic', notes='Nhũ hoá anion phối C20-22 alcohols; bền với điện giải và chất lọc UV.'),
    v13('ing_sodium_myristoyl_sarcosinate', 'Natri myristoyl sarcosinat', 'Sodium myristoyl sarcosinate', 'Sodium Myristoyl Sarcosinate', ['surfactant'], 'water', 2, 10, 'plant_derived_modified', notes='Chất hoạt động bề mặt amino axit dịu, bọt mịn.'),
    v13('ing_lactoferrin', 'Lactoferrin', 'Lactoferrin', 'Lactoferrin', ['active'], 'cool_down', 0.01, 0.5, 'animal', notes='Protein sữa kháng khuẩn nhẹ, làm dịu; nhạy nhiệt, thêm dưới 40 °C.', allergens=['milk']),
    v13('ing_laureth5_carboxylic_acid', 'Laureth-5 axit carboxylic', 'Laureth-5 carboxylic acid', 'Laureth-5 Carboxylic Acid', ['surfactant'], 'water', 2, 10, 'synthetic', notes='Chất làm sạch rất dịu, ít cay mắt.'),
    v13('ing_magnesium_laureth_sulfate', 'Magie laureth sulfat', 'Magnesium laureth sulfate', 'Magnesium Laureth Sulfate', ['surfactant'], 'water', 3, 15, 'synthetic', notes='Chất hoạt động bề mặt anion dịu hơn natri laureth sulfat.'),
    v13('ing_dimethylsilanol_hyaluronate', 'HA gắn silanol', 'Dimethylsilanol hyaluronate', 'Dimethylsilanol Hyaluronate', ['humectant'], 'cool_down', 0.5, 5, 'synthetic', notes='Axit hyaluronic gắn silic hữu cơ; giữ ẩm, tạo màng.'),
    v13('ing_ammonium_glycyrrhizate', 'Amoni glycyrrhizat (cam thảo)', 'Ammonium glycyrrhizate', 'Ammonium Glycyrrhizate', ['active'], 'water', 0.05, 0.5, 'plant_derived_modified', notes='Hoạt chất làm dịu từ rễ cam thảo.'),
    v13('ing_calcium_silicate', 'Canxi silicat', 'Calcium silicate', 'Calcium Silicate', ['thickener'], 'solid', 1, 10, 'mineral', notes='Bột thấm dầu mạnh cho phấn, dầu gội khô.'),
    v13('ing_cocamide_methyl_mea', 'Cocamide methyl MEA', 'Cocamide methyl MEA', 'Cocamide Methyl MEA', ['surfactant', 'thickener'], 'water', 1, 4, 'plant_derived_modified', notes='Tăng bọt, làm đặc dạng lỏng; thay cocamide DEA.'),
    v13('ing_hydroxypropylgluconamide', 'Hydroxypropylgluconamide', 'Hydroxypropylgluconamide', 'Hydroxypropylgluconamide', ['humectant', 'conditioning'], 'water', 0.5, 3, 'synthetic', notes='Chất giữ ẩm, dưỡng tóc.'),
    v13('ing_pg4_oleate', 'Polyglyceryl-4 oleat', 'Polyglyceryl-4 oleate', 'Polyglyceryl-4 Oleate', ['emulsifier'], 'oil', 1, 5, 'plant_derived_modified', notes='Nhũ hoá, hoà tan dầu không PEG.'),
    v13('ing_tyrosine', 'Tyrosine', 'Tyrosine', 'Tyrosine', ['humectant'], 'water', 0.05, 1, 'fermented', notes='Axit amin giữ ẩm.'),
    v13('ing_glyceryl_polymethacrylate', 'Glyceryl polymethacrylat', 'Glyceryl polymethacrylate', 'Glyceryl Polymethacrylate', ['humectant', 'thickener'], 'water', 1, 5, 'synthetic', notes='Polymer giữ ẩm dạng gel (Lubrajel), cho cảm giác trơn.'),
    v13('ing_inulin_lauryl_carbamate', 'Inulin lauryl carbamat', 'Inulin lauryl carbamate', 'Inulin Lauryl Carbamate', ['co_emulsifier'], 'water', 0.2, 1, 'plant_derived_modified', notes='Ổn định nhũ tương bằng polymer, cho phép nhũ tương ít chất nhũ hoá.'),
    v13('ing_xylose', 'Xylose', 'Xylose', 'Xylose', ['humectant'], 'water', 0.1, 2, 'plant', notes='Đường đơn giữ ẩm.'),
    v13('ing_cetyl_acetate', 'Cetyl acetat', 'Cetyl acetate', 'Cetyl Acetate', ['emollient'], 'oil', 1, 10, 'plant_derived_modified', notes='Ester làm mềm, thường phối rượu lanolin acetyl hoá.'),
    v13('ing_lauryl_lactate', 'Lauryl lactat', 'Lauryl lactate', 'Lauryl Lactate', ['emollient'], 'oil', 0.5, 3, 'plant_derived_modified', notes='Ester làm mềm, tăng thấm.'),
    v13('ing_maltitol', 'Maltitol', 'Maltitol', 'Maltitol', ['humectant'], 'water', 0.5, 5, 'plant', notes='Đường rượu giữ ẩm.'),
    v13('ing_octyldodecyl_neopentanoate', 'Octyldodecyl neopentanoat', 'Octyldodecyl neopentanoate', 'Octyldodecyl Neopentanoate', ['emollient'], 'oil', 1, 10, 'synthetic', notes='Ester làm mềm khô thoáng.'),
    v13('ing_propyl_gallate', 'Propyl gallat', 'Propyl gallate', 'Propyl Gallate', ['antioxidant'], 'oil', 0.01, 0.1, 'synthetic', notes='Chất chống oxy hoá pha dầu 0,01–0,1%; có thể gây dị ứng tiếp xúc ở người nhạy cảm.'),
    v13('ing_peg35_castor_oil', 'PEG-35 dầu thầu dầu', 'PEG-35 castor oil', 'PEG-35 Castor Oil', ['emulsifier'], 'cool_down', 1, 5, 'plant_derived_modified', notes='Chất hoà tan tinh dầu, nhũ hoá.'),
    v13('ing_cystine', 'Cystine', 'Cystine', 'Cystine', ['conditioning'], 'water', 0.05, 0.5, 'fermented', notes='Axit amin chứa lưu huỳnh dưỡng tóc.'),
    v13('ing_glyceryl_dilaurate', 'Glyceryl dilaurat', 'Glyceryl dilaurate', 'Glyceryl Dilaurate', ['emollient', 'co_emulsifier'], 'oil', 0.5, 3, 'plant_derived_modified', notes='Làm mềm, đồng nhũ hoá.'),
    v13('ing_pg6_laurate', 'Polyglyceryl-6 laurat', 'Polyglyceryl-6 laurate', 'Polyglyceryl-6 Laurate', ['emulsifier'], 'cool_down', 1, 5, 'plant_derived_modified', notes='Chất hoà tan, nhũ hoá nhẹ không PEG.'),
    v13('ing_peg30_glyceryl_stearate', 'PEG-30 glyceryl stearat', 'PEG-30 glyceryl stearate', 'PEG-30 Glyceryl Stearate', ['emulsifier'], 'oil', 1, 4, 'plant_derived_modified', notes='Nhũ hoá O/W.'),
    v13('ing_dipalmitoyl_hydroxyproline', 'Dipalmitoyl hydroxyprolin', 'Dipalmitoyl hydroxyproline', 'Dipalmitoyl Hydroxyproline', ['active'], 'oil', 0.5, 3, 'synthetic', notes='Dẫn xuất axit amin tan dầu, quảng bá hỗ trợ săn chắc.'),
    v13('ing_pg2_stearate', 'Polyglyceryl-2 stearat', 'Polyglyceryl-2 stearate', 'Polyglyceryl-2 Stearate', ['emulsifier'], 'oil', 1, 4, 'plant_derived_modified', notes='Nhũ hoá không PEG.'),
    v13('ing_pg6_polyricinoleate', 'Polyglyceryl-6 polyricinoleat', 'Polyglyceryl-6 polyricinoleate', 'Polyglyceryl-6 Polyricinoleate', ['emulsifier'], 'oil', 1, 4, 'plant_derived_modified', notes='Nhũ hoá W/O không PEG.'),
    v13('ing_behenyl_behenate', 'Behenyl behenat', 'Behenyl behenate', 'Behenyl Behenate', ['wax'], 'oil', 1, 5, 'plant_derived_modified', notes='Sáp ester cứng, tạo cấu trúc son.'),
    v13('ing_lauryl_lactyl_lactate', 'Lauryl lactyl lactat', 'Lauryl lactyl lactate', 'Lauryl Lactyl Lactate', ['emollient'], 'water', 0.5, 3, 'synthetic', notes='Làm mềm, tăng bọt trong sữa rửa.'),
    v13('ing_menthone_glycerin_acetal', 'Menthone glycerin acetal (Frescolat MGA)', 'Menthone glycerin acetal', 'Menthone Glycerin Acetal', ['active'], 'cool_down', 0.1, 1, 'synthetic', notes='Chất tạo mát kéo dài, ít mùi hơn menthol.'),
    v13('ing_peg200_glyceryl_stearate', 'PEG-200 glyceryl stearat', 'PEG-200 glyceryl stearate', 'PEG-200 Glyceryl Stearate', ['thickener'], 'water', 0.5, 3, 'plant_derived_modified', notes='Làm đặc hệ tạo bọt, giảm kích ứng.'),
    v13('ing_cetyl_phosphate', 'Cetyl phosphat', 'Cetyl phosphate', 'Cetyl Phosphate', ['emulsifier'], 'oil', 0.5, 2, 'synthetic', notes='Nhũ hoá anion cho kem chống nắng; trung hoà bằng kiềm.'),
    v13('ing_glyceryl_cocoate', 'Glyceryl cocoat', 'Glyceryl cocoate', 'Glyceryl Cocoate', ['emollient'], 'oil', 0.5, 5, 'plant_derived_modified', notes='Bù lipid, làm mềm.'),
    v13('ing_c13_16_isoparaffin', 'C13-16 isoparaffin', 'C13-16 isoparaffin', 'C13-16 Isoparaffin', ['emollient', 'solvent'], 'oil', 1, 15, 'synthetic', notes='Dầu hydrocarbon bay hơi nhẹ.'),
    v13('ing_ceramide_eos', 'Ceramide 1 (EOS)', 'Ceramide 1', 'Ceramide 1', ['emollient', 'active'], 'oil', 0.05, 1, 'synthetic', notes='Ceramide hàng rào da (tên cũ của ceramide EOS); đun chảy trong pha dầu.'),
    v13('ing_ethyl_menthane_carboxamide', 'Ethyl menthane carboxamide (WS-3)', 'Ethyl menthane carboxamide', 'Ethyl Menthane Carboxamide', ['active'], 'cool_down', 0.05, 0.5, 'synthetic', notes='Chất tạo mát không mùi, không cay mắt như menthol.'),
    v13('ing_glyceryl_distearate', 'Glyceryl distearat', 'Glyceryl distearate', 'Glyceryl Distearate', ['co_emulsifier', 'thickener'], 'oil', 1, 5, 'plant_derived_modified', notes='Đồng nhũ hoá, làm đặc.'),
    v13('ing_isomalt', 'Isomalt', 'Isomalt', 'Isomalt', ['humectant'], 'water', 0.5, 5, 'plant', notes='Đường rượu giữ ẩm.'),
    v13('ing_sodium_glutamate', 'Natri glutamat', 'Sodium glutamate', 'Sodium Glutamate', ['humectant', 'ph_adjuster'], 'water', 0.1, 1, 'fermented', notes='Muối của axit amin glutamic, giữ ẩm.'),
    v13('ing_bis_ethylhexyl_benzylmalonate', 'Chất ổn định quang (benzylmalonat)', 'Bis-ethylhexyl hydroxydimethoxy benzylmalonate', 'Bis-Ethylhexyl Hydroxydimethoxy Benzylmalonate', ['antioxidant'], 'oil', 0.5, 2, 'synthetic', notes='Chống oxy hoá, ổn định quang cho hoạt chất nhạy sáng.'),
    v13('ing_magnesium_gluconate', 'Magie gluconat', 'Magnesium gluconate', 'Magnesium Gluconate', ['active'], 'water', 0.1, 1, 'synthetic', notes='Khoáng chất bổ sung magie.'),
    v13('ing_sarcosine', 'Sarcosine', 'Sarcosine', 'Sarcosine', ['active'], 'water', 0.1, 1, 'synthetic', notes='Dẫn xuất axit amin, quảng bá hỗ trợ kiểm soát dầu.'),
    v13('ing_cetearyl_wheat_straw_glycosides', 'Cetearyl glycosid rơm lúa mì', 'Cetearyl wheat straw glycosides', 'Cetearyl Wheat Straw Glycosides', ['emulsifier'], 'oil', 2, 5, 'plant_derived_modified', notes='Nhũ hoá gốc đường, phối cetearyl alcohol (Fluidanov 20X).'),
    v13('ing_calcium_lactate', 'Canxi lactat', 'Calcium lactate', 'Calcium Lactate', ['ph_adjuster', 'active'], 'water', 0.1, 2, 'fermented', notes='Khoáng chất, đệm pH.'),
    v13('ing_dextran', 'Dextran', 'Dextran', 'Dextran', ['humectant', 'thickener'], 'water', 0.5, 3, 'fermented', notes='Polysaccharide lên men giữ ẩm, tạo màng.'),
    v13('ing_heptyl_glucoside', 'Heptyl glucosid', 'Heptyl glucoside', 'Heptyl Glucoside', ['surfactant'], 'water', 0.5, 3, 'plant_derived_modified', notes='Chất hoà tan, làm ướt; giúp hoà tan chất khó tan.'),
    v13('ing_isostearyl_alcohol', 'Isostearyl alcohol', 'Isostearyl alcohol', 'Isostearyl Alcohol', ['emollient'], 'oil', 1, 5, 'plant_derived_modified', notes='Rượu béo lỏng, làm mềm.'),
    v13('ing_lauramine_oxide', 'Lauramine oxide', 'Lauramine oxide', 'Lauramine Oxide', ['surfactant', 'thickener'], 'water', 1, 5, 'synthetic', notes='Tăng bọt, làm đặc; không phối với chất tạo nitrosamin.'),
    v13('ing_melatonin', 'Melatonin', 'Melatonin', 'Melatonin', ['antioxidant', 'active'], 'oil', 0.01, 0.1, 'synthetic', notes='Chất chống oxy hoá; dùng nồng độ rất thấp, tan trong cồn hoặc glycol.'),
    v13('ing_pg2_isostearate', 'Polyglyceryl-2 isostearat', 'Polyglyceryl-2 isostearate', 'Polyglyceryl-2 Isostearate', ['emulsifier'], 'oil', 1, 4, 'plant_derived_modified', notes='Nhũ hoá W/O không PEG.'),
    v13('ing_potassium_laurate', 'Kali laurat', 'Potassium laurate', 'Potassium Laurate', ['surfactant'], 'water', 5, 30, 'plant_derived_modified', notes='Xà phòng lỏng từ axit lauric.'),
    v13('ing_comfrey_extract', 'Chiết xuất lá liền mộc', 'Comfrey leaf extract', 'Symphytum Officinale Leaf Extract', ['botanical_extract'], 'water', 0.1, 2, 'plant', notes='Chứa allantoin, làm dịu; chọn nguyên liệu đã loại alkaloid pyrrolizidin, không dùng trên da tổn thương.'),
    v13('ing_wheat_germ_extract', 'Chiết xuất mầm lúa mì', 'Wheat germ extract', 'Triticum Vulgare Germ Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Nguồn lúa mì (gluten).', allergens=['gluten']),
    v13('ing_wild_blueberry_extract', 'Chiết xuất việt quất dại', 'Wild blueberry fruit extract', 'Vaccinium Angustifolium Fruit Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Giàu anthocyanin chống oxy hoá.'),
    v13('ing_c9_12_alkane', 'C9-12 alkane', 'C9-12 alkane', 'C9-12 Alkane', ['emollient', 'solvent'], 'oil', 1, 20, 'plant_derived_modified', notes='Dầu bay hơi rất nhẹ, thay cyclomethicone.'),
    v13('ing_tara_fruit_extract', 'Chiết xuất quả tara', 'Tara fruit extract', 'Caesalpinia Spinosa Fruit Extract', ['botanical_extract', 'thickener'], 'water', 0.5, 3, 'plant', notes='Tạo màng căng tức thì (hiệu ứng nâng nhẹ).'),
    v13('ing_poloxamer_188', 'Poloxamer 188', 'Poloxamer 188', 'Poloxamer 188', ['surfactant'], 'water', 0.5, 5, 'synthetic', notes='Chất hoà tan, làm sạch rất dịu.'),
    v13('ing_pg3_laurate', 'Polyglyceryl-3 laurat', 'Polyglyceryl-3 laurate', 'Polyglyceryl-3 Laurate', ['emulsifier'], 'cool_down', 1, 5, 'plant_derived_modified', notes='Chất hoà tan, nhũ hoá nhẹ.'),
    v13('ing_sodium_polyaspartate', 'Natri polyaspartat', 'Sodium polyaspartate', 'Sodium Polyaspartate', ['humectant', 'preservative_booster'], 'water', 0.1, 1, 'synthetic', notes='Giữ ẩm, tạo phức; phân huỷ sinh học.'),
    v13('ing_isosorbide_dicaprylate', 'Isosorbide dicaprylat', 'Isosorbide dicaprylate', 'Isosorbide Dicaprylate', ['emollient', 'active'], 'oil', 0.5, 3, 'plant_derived_modified', notes='Ester thực vật hỗ trợ hàng rào da, quảng bá tăng aquaporin.'),
    v13('ing_cetrimonium_methosulfate', 'Cetrimonium methosulfat', 'Cetrimonium methosulfate', 'Cetrimonium Methosulfate', ['conditioning'], 'water', 0.5, 2, 'synthetic', notes='Chất dưỡng tóc cation; tránh mắt.'),
    v13('ing_isopropyl_stearate', 'Isopropyl stearat', 'Isopropyl stearate', 'Isopropyl Stearate', ['emollient'], 'oil', 1, 10, 'plant_derived_modified', notes='Ester làm mềm; có thể gây bít tắc ở da dễ mụn.'),
    v13('ing_colostrum', 'Sữa non', 'Colostrum', 'Colostrum', ['active', 'conditioning'], 'cool_down', 0.1, 3, 'animal', notes='Sữa non giàu protein, quảng bá hỗ trợ phục hồi; dễ hỏng, nguồn động vật.', allergens=['milk']),
    v13('ing_hydrogenated_palm_kernel_glycerides', 'Glycerid nhân cọ hydro hoá', 'Hydrogenated palm kernel glycerides', 'Hydrogenated Palm Kernel Glycerides', ['emollient', 'thickener'], 'oil', 1, 10, 'plant_derived_modified', notes='Làm mềm, tạo cấu trúc.'),
]
ingredients += V26
ING.update({i["id"]: i for i in V26})
warnings += [
    w("wrn_i_dihydroxyacetone", "ingredient", "ing_dihydroxyacetone", "warning", "misconception",
      "DHA (tự nhuộm da): màu rám tạo ra không chống nắng; vẫn phải dùng kem chống nắng. Dùng 3–10%; dạng xịt phải tránh hít, che mắt và môi.",
      ["src_cosing"]),
    w("wrn_i_ecamsule", "ingredient", "ing_ecamsule", "danger", "usage",
      "Ecamsule: chất lọc UV theo Phụ lục VI EU (tối đa 10% tính theo axit). Kem chống nắng tự làm không thể biết SPF, PA nếu không đo ở phòng thí nghiệm.",
      ["src_eu_annex_vi"]),
    w("wrn_i_benzethonium", "ingredient", "ing_benzethonium_chloride", "warning", "dosage",
      "Benzethonium clorua: tối đa 0,1%; không dùng cho sản phẩm răng miệng; tránh mắt.", ["src_eu_annex_v", "src_asean_annex_vi"]),
    w("wrn_i_calcium_sorbate", "ingredient", "ing_calcium_sorbate", "warning", "dosage",
      "Canxi sorbat: tối đa 0,6% tính theo axit sorbic; chỉ hiệu quả ở pH dưới 5,5.", ["src_eu_annex_v", "src_asean_annex_vi"]),
    w("wrn_i_calcium_propionate", "ingredient", "ing_calcium_propionate", "warning", "dosage",
      "Canxi propionat: tối đa 2% tính theo axit propionic.", ["src_eu_annex_v", "src_asean_annex_vi"]),
]
# v2.7: chất có giới hạn theo Quy định (EU) 2024/996: retinyl acetat, axit kojic, genistein, daidzein.
V27 = [
    v13('ing_retinyl_acetate', 'Retinyl acetat (vitamin A ester)', 'Retinyl acetate', 'Retinyl Acetate', ['active', 'antioxidant'], 'oil', 0.05, 0.34, 'synthetic', notes='Quy định (EU) 2024/996: tối đa 0,3% retinol tương đương (khoảng 0,34% retinyl acetat) cho mặt, tay và sản phẩm rửa trôi; lotion cơ thể 0,05% retinol tương đương. Nhạy sáng, dùng ban đêm.'),
    v13('ing_kojic_acid', 'Axit kojic', 'Kojic acid', 'Kojic Acid', ['active'], 'water', 0.5, 1, 'fermented', notes='Quy định (EU) 2024/996: tối đa 1% và chỉ dùng cho sản phẩm bôi mặt, tay. Ức chế tyrosinase làm sáng da; dễ đổi màu nâu khi oxy hoá, có thể gây kích ứng, dị ứng.'),
    v13('ing_genistein', 'Genistein (isoflavone đậu nành)', 'Genistein', 'Genistein', ['antioxidant', 'active'], 'cool_down', 0.001, 0.007, 'plant', notes='Quy định (EU) 2024/996: tối đa 0,007%. Isoflavone chống oxy hoá; nồng độ rất thấp, thường bán dạng dung dịch pha sẵn.', allergens=['soy']),
    v13('ing_daidzein', 'Daidzein (isoflavone đậu nành)', 'Daidzein', 'Daidzein', ['antioxidant', 'active'], 'cool_down', 0.005, 0.02, 'plant', notes='Quy định (EU) 2024/996: tối đa 0,02%. Isoflavone chống oxy hoá; thường bán dạng dung dịch pha sẵn.', allergens=['soy']),
]
for _i, _s in zip(V27, [['src_cosing', 'src_eu_2024_996'], ['src_cosing', 'src_eu_2024_996'], ['src_cosing', 'src_eu_2024_996'], ['src_cosing', 'src_eu_2024_996']]):
    _i['source_ids'] = _s
ingredients += V27
ING.update({i["id"]: i for i in V27})
# v2.8: chiết xuất thực vật và tảo, silicone dưỡng tóc, polymer cation, nhũ hoá, ester, enzyme, peptide, axit amin.
V28 = [
    v13('ing_lentil_seed_extract', 'Chiết xuất hạt đậu lăng', 'Lentil seed extract', 'Lens Esculenta Seed Extract', ['botanical_extract', 'active'], 'water', 0.1, 3, 'plant', notes='Quảng bá thu nhỏ lỗ chân lông, săn da.'),
    v13('ing_peg40_sorbitan_perisostearate', 'PEG-40 sorbitan perisostearat', 'PEG-40 sorbitan perisostearate', 'PEG-40 Sorbitan Perisostearate', ['emulsifier'], 'oil', 2, 10, 'synthetic', notes='Nhũ hoá cho dầu tẩy trang, giúp dầu nhũ hoá khi gặp nước.'),
    v13('ing_lactoglobulin', 'Lactoglobulin (protein sữa)', 'Lactoglobulin', 'Lactoglobulin', ['conditioning', 'humectant'], 'cool_down', 0.1, 2, 'animal', notes='Protein sữa dưỡng, tạo màng; người dị ứng sữa cần lưu ý.', allergens=['milk']),
    v13('ing_apricot_fruit_extract', 'Chiết xuất quả mơ', 'Apricot fruit extract', 'Prunus Armeniaca Fruit Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Chiết xuất trái cây chống oxy hoá.'),
    v13('ing_acacia_seyal_gum', 'Gôm keo Seyal', 'Acacia seyal gum extract', 'Acacia Seyal Gum Extract', ['humectant', 'thickener'], 'water', 0.5, 3, 'plant', notes='Gôm thực vật giữ ẩm, tạo màng căng.'),
    v13('ing_c12_14_pareth_12', 'C12-14 pareth-12', 'C12-14 pareth-12', 'C12-14 Pareth-12', ['emulsifier', 'surfactant'], 'water', 0.5, 5, 'synthetic', notes='Chất nhũ hoá, làm sạch.'),
    v13('ing_dilinoleic_acid', 'Axit dilinoleic', 'Dilinoleic acid', 'Dilinoleic Acid', ['emollient'], 'oil', 0.5, 5, 'plant_derived_modified', notes='Axit béo dimer làm mềm, tạo màng.'),
    v13('ing_peg50_hydrogenated_palmamide', 'PEG-50 palmamide hydro hoá', 'PEG-50 hydrogenated palmamide', 'PEG-50 Hydrogenated Palmamide', ['thickener', 'surfactant'], 'water', 0.5, 3, 'plant_derived_modified', notes='Làm đặc, làm sạch dịu.'),
    v13('ing_saw_palmetto_extract', 'Chiết xuất cọ lùn (saw palmetto)', 'Saw palmetto fruit extract', 'Serenoa Serrulata Fruit Extract', ['botanical_extract'], 'oil', 0.1, 3, 'plant', notes='Quảng bá hỗ trợ da dầu, tóc thưa; bằng chứng còn hạn chế.'),
    v13('ing_c12_13_pareth_23', 'C12-13 pareth-23', 'C12-13 pareth-23', 'C12-13 Pareth-23', ['emulsifier', 'surfactant'], 'water', 0.5, 5, 'synthetic', notes='Chất nhũ hoá, làm sạch.'),
    v13('ing_cocodimonium_wheat_protein', 'Protein lúa mì cation (cocodimonium)', 'Cocodimonium hydroxypropyl hydrolyzed wheat protein', 'Cocodimonium Hydroxypropyl Hydrolyzed Wheat Protein', ['conditioning'], 'cool_down', 0.5, 3, 'plant_derived_modified', notes='Protein cation dưỡng tóc; nguồn lúa mì (gluten).', allergens=['gluten']),
    v13('ing_glycosphingolipids', 'Glycosphingolipid', 'Glycosphingolipids', 'Glycosphingolipids', ['emollient'], 'oil', 0.1, 1, 'plant_or_synthetic', notes='Lipid hàng rào da.'),
    v13('ing_hydrolyzed_sclerotium_gum', 'Gôm sclerotium thuỷ phân', 'Hydrolyzed sclerotium gum', 'Hydrolyzed Sclerotium Gum', ['humectant'], 'water', 0.5, 3, 'fermented', notes='Polysaccharide giữ ẩm, tạo màng mỏng.'),
    v13('ing_peg7_amodimethicone', 'PEG-7 amodimethicone', 'PEG-7 amodimethicone', 'PEG-7 Amodimethicone', ['conditioning'], 'water', 0.5, 2, 'synthetic', notes='Silicone amino tan nước, dưỡng tóc không bết.'),
    v13('ing_silicone_quaternium_26', 'Silicone quaternium-26', 'Silicone quaternium-26', 'Silicone Quaternium-26', ['conditioning'], 'water', 0.2, 2, 'synthetic', notes='Silicone cation dưỡng tóc.'),
    v13('ing_dimethicone_propyl_pg_betaine', 'Dimethicone propyl PG-betain', 'Dimethicone propyl PG-betaine', 'Dimethicone Propyl PG-Betaine', ['conditioning'], 'water', 0.5, 3, 'synthetic', notes='Silicone lưỡng tính, dưỡng trong dầu gội.'),
    v13('ing_peg5_ethylhexanoate', 'PEG-5 ethylhexanoat', 'PEG-5 ethylhexanoate', 'PEG-5 Ethylhexanoate', ['emulsifier'], 'water', 0.5, 3, 'synthetic', notes='Chất nhũ hoá, làm ướt.'),
    v13('ing_polyquaternium_67', 'Polyquaternium-67', 'Polyquaternium-67', 'Polyquaternium-67', ['conditioning'], 'water', 0.1, 1, 'plant_derived_modified', notes='Cellulose cation dưỡng tóc.'),
    v13('ing_ppg16', 'PPG-16', 'PPG-16', 'PPG-16', ['emollient', 'solvent'], 'oil', 1, 5, 'synthetic', notes='Polymer lỏng làm mềm, dung môi.'),
    v13('ing_peg7', 'PEG-7', 'PEG-7', 'PEG-7', ['humectant', 'solvent'], 'water', 1, 5, 'synthetic', notes='Polyethylene glycol giữ ẩm, dung môi.'),
    v13('ing_c20_24_alkyl_dimethicone', 'C20-24 alkyl dimethicone', 'C20-24 alkyl dimethicone', 'C20-24 Alkyl Dimethicone', ['thickener', 'emollient'], 'oil', 1, 5, 'synthetic', notes='Silicone sáp làm đặc pha dầu.'),
    v13('ing_hydrogenated_vegetable_glycerides', 'Glycerid thực vật hydro hoá', 'Hydrogenated vegetable glycerides', 'Hydrogenated Vegetable Glycerides', ['emollient', 'thickener'], 'oil', 1, 10, 'plant_derived_modified', notes='Làm mềm, tạo cấu trúc.'),
    v13('ing_polypropylsilsesquioxane', 'Polypropylsilsesquioxane', 'Polypropylsilsesquioxane', 'Polypropylsilsesquioxane', ['thickener'], 'oil', 1, 10, 'synthetic', notes='Nhựa silicone tạo màng lâu trôi.'),
    v13('ing_polyquaternium_51', 'Polyquaternium-51 (Lipidure)', 'Polyquaternium-51', 'Polyquaternium-51', ['humectant'], 'water', 0.1, 2, 'synthetic', notes='Polymer giống phospholipid giữ ẩm lâu.'),
    v13('ing_protease', 'Protease (enzyme)', 'Protease', 'Protease', ['exfoliant'], 'cool_down', 0.05, 1, 'fermented', notes='Enzyme tẩy tế bào chết dịu; nhạy nhiệt, thêm dưới 40 °C. Tránh hít bột enzyme.'),
    v13('ing_sweet_cherry_extract', 'Chiết xuất anh đào ngọt', 'Sweet cherry fruit extract', 'Prunus Avium Fruit Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Chống oxy hoá.'),
    v13('ing_quaternium_91', 'Quaternium-91', 'Quaternium-91', 'Quaternium-91', ['conditioning'], 'oil', 0.5, 3, 'synthetic', notes='Chất dưỡng tóc cation.'),
    v13('ing_silicone_quaternium_22', 'Silicone quaternium-22', 'Silicone quaternium-22', 'Silicone Quaternium-22', ['conditioning'], 'water', 0.2, 2, 'synthetic', notes='Silicone cation dưỡng tóc.'),
    v13('ing_c12_15_pareth_7', 'C12-15 pareth-7', 'C12-15 pareth-7', 'C12-15 Pareth-7', ['emulsifier', 'surfactant'], 'water', 0.5, 5, 'synthetic', notes='Chất nhũ hoá, làm sạch.'),
    v13('ing_behenyl_beeswax', 'Sáp ong behenyl', 'Behenyl beeswax', 'Behenyl Beeswax', ['wax'], 'oil', 1, 10, 'animal', notes='Sáp ong biến tính, mềm hơn sáp ong thường.'),
    v13('ing_acrylates_crosspolymer', 'Acrylates crosspolymer (bột thấm dầu)', 'Acrylates crosspolymer', 'Acrylates Crosspolymer', ['thickener'], 'solid', 0.5, 5, 'synthetic', notes='Bột polymer xốp thấm dầu, làm mờ.'),
    v13('ing_biosaccharide_gum_4', 'Biosaccharide gum-4', 'Biosaccharide gum-4', 'Biosaccharide Gum-4', ['humectant'], 'water', 1, 5, 'fermented', notes='Polysaccharide lên men, quảng bá chống bám bẩn ô nhiễm, làm dịu.'),
    v13('ing_orange_flower_extract', 'Chiết xuất hoa cam', 'Orange flower extract', 'Citrus Aurantium Dulcis Flower Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Làm dịu, hương nhẹ.'),
    v13('ing_cystoseira_extract', 'Chiết xuất tảo nâu Cystoseira', 'Cystoseira compressa extract', 'Cystoseira Compressa Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Tảo nâu làm dịu.'),
    v13('ing_dimer_dilinoleyl_dimer_dilinoleate', 'Dimer dilinoleyl dimer dilinoleat', 'Dimer dilinoleyl dimer dilinoleate', 'Dimer Dilinoleyl Dimer Dilinoleate', ['emollient'], 'oil', 1, 10, 'plant_derived_modified', notes='Ester đặc tạo bóng, bám cho son.'),
    v13('ing_hydrolyzed_algin', 'Alginat thuỷ phân', 'Hydrolyzed algin', 'Hydrolyzed Algin', ['humectant', 'conditioning'], 'water', 0.5, 3, 'plant', notes='Giữ ẩm, dưỡng tóc.'),
    v13('ing_orris_root_extract', 'Chiết xuất rễ diên vĩ', 'Orris root extract', 'Iris Florentina Root Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Làm dịu, hương phấn nhẹ.'),
    v13('ing_lysozyme', 'Lysozyme', 'Lysozyme', 'Lysozyme', ['active'], 'cool_down', 0.01, 0.5, 'animal', notes='Enzyme kháng khuẩn nhẹ (thường từ lòng trắng trứng); người dị ứng trứng cần lưu ý.'),
    v13('ing_peg40_sorbitan_peroleate', 'PEG-40 sorbitan peroleat', 'PEG-40 sorbitan peroleate', 'PEG-40 Sorbitan Peroleate', ['emulsifier'], 'oil', 2, 10, 'synthetic', notes='Nhũ hoá cho dầu tắm, dầu tẩy trang.'),
    v13('ing_phenoxyethyl_caprylate', 'Phenoxyethyl caprylat', 'Phenoxyethyl caprylate', 'Phenoxyethyl Caprylate', ['emollient', 'solvent'], 'oil', 1, 10, 'synthetic', notes='Ester hoà tan chất lọc UV, cảm giác nhẹ.'),
    v13('ing_pseudoalteromonas_ferment', 'Dịch lên men vi khuẩn biển', 'Pseudoalteromonas ferment extract', 'Pseudoalteromonas Ferment Extract', ['humectant', 'active'], 'water', 0.5, 3, 'fermented', notes='Dịch lên men từ vi khuẩn Nam Cực, giữ ẩm.'),
    v13('ing_rapeseed_sterols', 'Phytosterol hạt cải', 'Rapeseed sterols', 'Brassica Campestris Sterols', ['emollient'], 'oil', 0.5, 3, 'plant', notes='Sterol thực vật hỗ trợ hàng rào da.'),
    v13('ing_dipalmitoylethyl_dimonium_chloride', 'Esterquat dưỡng tóc (dipalmitoylethyl dimonium)', 'Dipalmitoylethyl dimonium chloride', 'Dipalmitoylethyl Dimonium Chloride', ['conditioning'], 'oil', 0.5, 3, 'plant_derived_modified', notes='Esterquat dưỡng tóc, dễ phân huỷ sinh học.'),
    v13('ing_magnesium_laureth8_sulfate', 'Magie laureth-8 sulfat', 'Magnesium laureth-8 sulfate', 'Magnesium Laureth-8 Sulfate', ['surfactant'], 'water', 3, 15, 'synthetic', notes='Chất hoạt động bề mặt anion dịu.'),
    v13('ing_caviar_extract', 'Chiết xuất trứng cá muối', 'Caviar extract', 'Caviar Extract', ['active', 'conditioning'], 'water', 0.1, 3, 'animal', notes='Chiết xuất từ trứng cá, nguồn động vật.'),
    v13('ing_glyceryl_palmitate', 'Glyceryl palmitat', 'Glyceryl palmitate', 'Glyceryl Palmitate', ['emollient', 'co_emulsifier'], 'oil', 0.5, 3, 'plant_derived_modified', notes='Làm mềm, đồng nhũ hoá.'),
    v13('ing_hydrolyzed_baobab_seed_extract', 'Chiết xuất hạt baobab thuỷ phân', 'Hydrolyzed baobab seed extract', 'Hydrolyzed Adansonia Digitata Seed Extract', ['conditioning'], 'water', 0.5, 3, 'plant', notes='Dưỡng và bảo vệ tóc.'),
    v13('ing_isotridecyl_isononanoate', 'Isotridecyl isononanoat', 'Isotridecyl isononanoate', 'Isotridecyl Isononanoate', ['emollient'], 'oil', 1, 10, 'synthetic', notes='Ester làm mềm khô thoáng.'),
    v13('ing_peg_180m', 'PEG-180M', 'PEG-180M', 'PEG-180M', ['thickener'], 'water', 0.05, 0.5, 'synthetic', notes='Polymer tạo trượt, tăng đặc.'),
    v13('ing_peg7_hydrogenated_castor_oil', 'PEG-7 dầu thầu dầu hydro hoá', 'PEG-7 hydrogenated castor oil', 'PEG-7 Hydrogenated Castor Oil', ['emulsifier'], 'oil', 1, 5, 'plant_derived_modified', notes='Nhũ hoá W/O.'),
    v13('ing_pelvetia_extract', 'Chiết xuất tảo nâu Pelvetia', 'Pelvetia canaliculata extract', 'Pelvetia Canaliculata Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Tảo nâu giữ ẩm.'),
    v13('ing_pea_sprout_extract', 'Chiết xuất mầm đậu Hà Lan', 'Pea sprout extract', 'Pisum Sativum Sprout Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Chiết xuất mầm.'),
    v13('ing_polyquaternium_44', 'Polyquaternium-44', 'Polyquaternium-44', 'Polyquaternium-44', ['conditioning'], 'water', 0.2, 2, 'synthetic', notes='Polymer cation dưỡng tóc, da.'),
    v13('ing_ppg20_methyl_glucose_ether', 'PPG-20 methyl glucose ether', 'PPG-20 methyl glucose ether', 'PPG-20 Methyl Glucose Ether', ['humectant', 'emollient'], 'water', 1, 5, 'plant_derived_modified', notes='Giữ ẩm, làm mềm.'),
    v13('ing_ppg3_caprylyl_ether', 'PPG-3 caprylyl ether', 'PPG-3 caprylyl ether', 'PPG-3 Caprylyl Ether', ['solvent', 'emollient'], 'oil', 0.5, 3, 'synthetic', notes='Dung môi, tăng bọt, làm mềm.'),
    v13('ing_sodium_laurylglucosides_hps', 'Natri laurylglucosid hydroxypropylsulfonat', 'Sodium laurylglucosides hydroxypropylsulfonate', 'Sodium Laurylglucosides Hydroxypropylsulfonate', ['surfactant'], 'water', 2, 10, 'plant_derived_modified', notes='Chất làm sạch gốc đường rất dịu.'),
    v13('ing_stearyl_behenate', 'Stearyl behenat', 'Stearyl behenate', 'Stearyl Behenate', ['wax'], 'oil', 1, 5, 'plant_derived_modified', notes='Sáp ester.'),
    v13('ing_trimethylolpropane', 'Trimethylolpropane', 'Trimethylolpropane', 'Trimethylolpropane', ['humectant', 'solvent'], 'water', 1, 5, 'synthetic', notes='Chất giữ ẩm, dung môi.'),
    v13('ing_elm_root_extract', 'Chiết xuất rễ du', 'Elm root extract', 'Ulmus Davidiana Root Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Làm dịu, giữ ẩm (mỹ phẩm Hàn).'),
    v13('ing_peg40_glyceryl_cocoate', 'PEG-40 glyceryl cocoat', 'PEG-40 glyceryl cocoate', 'PEG-40 Glyceryl Cocoate', ['emulsifier', 'emollient'], 'water', 1, 5, 'plant_derived_modified', notes='Chất hoà tan, bù lipid.'),
    v13('ing_lauryl_pca', 'Lauryl PCA', 'Lauryl PCA', 'Lauryl PCA', ['humectant', 'emollient'], 'oil', 0.5, 3, 'plant_derived_modified', notes='Giữ ẩm, làm mềm.'),
    v13('ing_ceteth_2', 'Ceteth-2', 'Ceteth-2', 'Ceteth-2', ['emulsifier'], 'oil', 0.5, 3, 'plant_derived_modified', notes='Nhũ hoá W/O.'),
    v13('ing_stearyl_beeswax', 'Sáp ong stearyl', 'Stearyl beeswax', 'Stearyl Beeswax', ['wax'], 'oil', 1, 10, 'animal', notes='Sáp ong biến tính.'),
    v13('ing_beheneth_10', 'Beheneth-10', 'Beheneth-10', 'Beheneth-10', ['emulsifier'], 'oil', 0.5, 3, 'plant_derived_modified', notes='Chất nhũ hoá.'),
    v13('ing_myristamidopropyl_pg_dimonium', 'Phospholipid tổng hợp (myristamidopropyl)', 'Myristamidopropyl PG-dimonium chloride phosphate', 'Myristamidopropyl PG-Dimonium Chloride Phosphate', ['conditioning', 'preservative_booster'], 'water', 0.5, 3, 'synthetic', notes='Phospholipid tổng hợp dưỡng, kháng khuẩn nhẹ.'),
    v13('ing_peony_flower_extract', 'Chiết xuất hoa mẫu đơn', 'Peony flower extract', 'Paeonia Officinalis Flower Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Làm dịu, hỗ trợ làm sáng.'),
    v13('ing_acetamide_mea', 'Acetamide MEA', 'Acetamide MEA', 'Acetamide MEA', ['humectant'], 'water', 1, 5, 'synthetic', notes='Chất giữ ẩm, tăng bọt.'),
    v13('ing_agave_leaf_extract', 'Chiết xuất lá thùa', 'Agave leaf extract', 'Agave Tequilana Leaf Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Giữ ẩm.'),
    v13('ing_ammonium_chloride', 'Amoni clorua', 'Ammonium chloride', 'Ammonium Chloride', ['thickener'], 'water', 0.2, 2, 'mineral', notes='Chỉnh độ nhớt cho hệ amoni lauryl sulfat.'),
    v13('ing_apigenin', 'Apigenin', 'Apigenin', 'Apigenin', ['antioxidant', 'active'], 'cool_down', 0.01, 0.5, 'plant', notes='Flavonoid chống oxy hoá, làm dịu; tan kém trong nước.'),
    v13('ing_bamboo_leaf_extract', 'Chiết xuất lá tre', 'Bamboo leaf extract', 'Bambusa Vulgaris Leaf Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Chống oxy hoá.'),
    v13('ing_c18_36_acid_glycol_ester', 'C18-36 acid glycol ester', 'C18-36 acid glycol ester', 'C18-36 Acid Glycol Ester', ['thickener', 'wax'], 'oil', 1, 5, 'synthetic', notes='Sáp ester làm đặc pha dầu.'),
    v13('ing_calcium_pantetheine_sulfonate', 'Canxi pantethein sulfonat', 'Calcium pantetheine sulfonate', 'Calcium Pantetheine Sulfonate', ['active'], 'water', 0.1, 1, 'synthetic', notes='Dẫn xuất vitamin B5 quảng bá làm sáng.'),
    v13('ing_tangerine_extract', 'Chiết xuất quả quýt', 'Tangerine fruit extract', 'Citrus Nobilis Fruit Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Chiết xuất trái cây.'),
    v13('ing_dibutyl_lauroyl_glutamide', 'Dibutyl lauroyl glutamid', 'Dibutyl lauroyl glutamide', 'Dibutyl Lauroyl Glutamide', ['thickener'], 'oil', 0.5, 3, 'synthetic', notes='Chất tạo gel dầu trong suốt (son, gel tẩy trang); hoà tan ở nhiệt độ cao.'),
    v13('ing_dimethicone_peg8_meadowfoamate', 'Dimethicone PEG-8 meadowfoamat', 'Dimethicone PEG-8 meadowfoamate', 'Dimethicone PEG-8 Meadowfoamate', ['conditioning'], 'water', 0.5, 3, 'synthetic', notes='Silicone tan nước dưỡng.'),
    v13('ing_hexapeptide_11', 'Hexapeptide-11', 'Hexapeptide-11', 'Hexapeptide-11', ['active'], 'cool_down', 0.0005, 0.005, 'synthetic', notes='Peptide chống lão hoá; thường bán dạng dung dịch pha loãng.'),
    v13('ing_hydrolyzed_conchiolin', 'Protein ngọc trai thuỷ phân', 'Hydrolyzed conchiolin protein', 'Hydrolyzed Conchiolin Protein', ['conditioning', 'humectant'], 'cool_down', 0.1, 2, 'animal', notes='Protein từ ngọc trai, giữ ẩm; nguồn động vật.'),
    v13('ing_isocetyl_stearate', 'Isocetyl stearat', 'Isocetyl stearate', 'Isocetyl Stearate', ['emollient'], 'oil', 1, 10, 'synthetic', notes='Ester làm mềm.'),
    v13('ing_lauryl_pyrrolidone', 'Lauryl pyrrolidon', 'Lauryl pyrrolidone', 'Lauryl Pyrrolidone', ['surfactant'], 'water', 0.5, 3, 'synthetic', notes='Chất làm ướt, tăng bọt.'),
    v13('ing_cress_sprout_extract', 'Chiết xuất mầm cải xoong', 'Cress sprout extract', 'Lepidium Sativum Sprout Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Chiết xuất mầm.'),
    v13('ing_magnesium_citrate', 'Magie citrat', 'Magnesium citrate', 'Magnesium Citrate', ['active'], 'water', 0.1, 1, 'synthetic', notes='Khoáng chất.'),
    v13('ing_maleic_acid', 'Axit maleic', 'Maleic acid', 'Maleic Acid', ['ph_adjuster', 'conditioning'], 'water', 0.1, 1, 'synthetic', notes='Chỉnh pH, bảo vệ liên kết tóc khi tẩy, nhuộm.'),
    v13('ing_octyldodeceth_16', 'Octyldodeceth-16', 'Octyldodeceth-16', 'Octyldodeceth-16', ['emulsifier'], 'oil', 0.5, 3, 'synthetic', notes='Nhũ hoá O/W.'),
    v13('ing_octyldodecyl_myristate', 'Octyldodecyl myristat', 'Octyldodecyl myristate', 'Octyldodecyl Myristate', ['emollient'], 'oil', 1, 10, 'plant_derived_modified', notes='Ester làm mềm.'),
    v13('ing_polyvinyl_laurate', 'Polyvinyl laurat', 'Polyvinyl laurate', 'Polyvinyl Laurate', ['thickener'], 'oil', 1, 5, 'synthetic', notes='Polymer tạo màng, làm đặc pha dầu.'),
    v13('ing_potassium_oleate', 'Kali oleat', 'Potassium oleate', 'Potassium Oleate', ['surfactant'], 'water', 5, 30, 'plant_derived_modified', notes='Xà phòng lỏng.'),
    v13('ing_almond_flower_extract', 'Chiết xuất hoa hạnh nhân', 'Almond flower extract', 'Prunus Amygdalus Dulcis Flower Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Chiết xuất hoa.'),
    v13('ing_sodium_methyl_isethionate', 'Natri methyl isethionat', 'Sodium methyl isethionate', 'Sodium Methyl Isethionate', ['surfactant', 'co_emulsifier'], 'water', 0.5, 3, 'synthetic', notes='Đồng nhũ hoá, làm sạch.'),
    v13('ing_sodium_pyruvate', 'Natri pyruvat', 'Sodium pyruvate', 'Sodium Pyruvate', ['active', 'antioxidant'], 'water', 0.1, 1, 'synthetic', notes='Chất dưỡng, chống oxy hoá.'),
    v13('ing_succinic_acid', 'Axit succinic', 'Succinic acid', 'Succinic Acid', ['ph_adjuster', 'active'], 'water', 0.1, 1, 'fermented', notes='Chỉnh pH, hỗ trợ da mụn.'),
    v13('ing_tridecyl_stearate', 'Tridecyl stearat', 'Tridecyl stearate', 'Tridecyl Stearate', ['emollient'], 'oil', 1, 10, 'synthetic', notes='Ester làm mềm.'),
    v13('ing_wheat_starch', 'Tinh bột lúa mì', 'Wheat starch', 'Triticum Vulgare Starch', ['thickener'], 'solid', 1, 20, 'plant', notes='Bột thấm hút; nguồn lúa mì.', allergens=['gluten']),
    v13('ing_undeceth_11', 'Undeceth-11', 'Undeceth-11', 'Undeceth-11', ['emulsifier', 'surfactant'], 'water', 0.5, 5, 'synthetic', notes='Chất nhũ hoá, làm sạch.'),
    v13('ing_distearyl_ether', 'Distearyl ether', 'Distearyl ether', 'Distearyl Ether', ['emollient', 'thickener'], 'oil', 0.5, 3, 'synthetic', notes='Làm mềm, tạo cấu trúc.'),
    v13('ing_meadowsweet_water', 'Nước cất hoa túc cầu (meadowsweet)', 'Meadowsweet flower water', 'Spiraea Ulmaria Flower Water', ['solvent', 'botanical_extract'], 'water', 5, 90, 'plant', notes='Nước cất làm se nhẹ; chứa salicylat tự nhiên.'),
    v13('ing_acetyl_hexapeptide_1', 'Acetyl hexapeptide-1', 'Acetyl hexapeptide-1', 'Acetyl Hexapeptide-1', ['active'], 'cool_down', 0.0005, 0.005, 'synthetic', notes='Peptide quảng bá làm dịu, hỗ trợ sắc tố.'),
    v13('ing_ammonium_sulfate', 'Amoni sulfat', 'Ammonium sulfate', 'Ammonium Sulfate', ['thickener'], 'water', 0.2, 2, 'mineral', notes='Chỉnh độ nhớt.'),
    v13('ing_amylase', 'Amylase (enzyme)', 'Amylase', 'Amylase', ['exfoliant'], 'cool_down', 0.01, 0.5, 'fermented', notes='Enzyme làm sạch nhẹ; tránh hít bột.'),
    v13('ing_anemarrhena_extract', 'Chiết xuất tri mẫu', 'Anemarrhena root extract', 'Anemarrhena Asphodeloides Root Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Làm dịu.'),
    v13('ing_beheneth_30', 'Beheneth-30', 'Beheneth-30', 'Beheneth-30', ['emulsifier'], 'oil', 0.5, 3, 'plant_derived_modified', notes='Chất nhũ hoá, ổn định.'),
    v13('ing_butyloctanoic_acid', 'Axit butyloctanoic', 'Butyloctanoic acid', 'Butyloctanoic Acid', ['emollient'], 'oil', 0.5, 3, 'synthetic', notes='Axit béo phân nhánh phân tán bột.'),
    v13('ing_chrysin', 'Chrysin', 'Chrysin', 'Chrysin', ['active'], 'cool_down', 0.01, 0.5, 'plant', notes='Flavonoid dùng cho vùng mắt (thâm quầng); tan kém.'),
    v13('ing_cysteine', 'Cysteine', 'Cysteine', 'Cysteine', ['antioxidant', 'conditioning'], 'water', 0.05, 0.5, 'fermented', notes='Axit amin chống oxy hoá; có mùi lưu huỳnh nhẹ.'),
    v13('ing_diphenyl_dimethicone', 'Diphenyl dimethicone', 'Diphenyl dimethicone', 'Diphenyl Dimethicone', ['emollient', 'conditioning'], 'oil', 0.5, 5, 'synthetic', notes='Silicone tạo bóng.'),
    v13('ing_diphenylsiloxy_phenyl_trimethicone', 'Diphenylsiloxy phenyl trimethicone', 'Diphenylsiloxy phenyl trimethicone', 'Diphenylsiloxy Phenyl Trimethicone', ['emollient', 'conditioning'], 'oil', 0.5, 5, 'synthetic', notes='Silicone tạo bóng cho son, tóc.'),
    v13('ing_ethylhexyl_methoxycrylene', 'Ethylhexyl methoxycrylen', 'Ethylhexyl methoxycrylene', 'Ethylhexyl Methoxycrylene', ['antioxidant'], 'oil', 1, 4, 'synthetic', notes='Ổn định quang cho avobenzone; bản thân không phải chất lọc UV được phép.'),
    v13('ing_sunflower_sprout_extract', 'Chiết xuất mầm hướng dương', 'Sunflower sprout extract', 'Helianthus Annuus Sprout Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Chiết xuất mầm.'),
    v13('ing_larch_wood_extract', 'Chiết xuất gỗ thông rụng lá', 'Larch wood extract', 'Larix Europaea Wood Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Chống oxy hoá (taxifolin).'),
    v13('ing_lauramide_mipa', 'Lauramide MIPA', 'Lauramide MIPA', 'Lauramide MIPA', ['surfactant', 'thickener'], 'water', 1, 4, 'plant_derived_modified', notes='Tăng bọt, làm đặc.'),
    v13('ing_laurdimonium_wheat_protein', 'Protein lúa mì cation (laurdimonium)', 'Laurdimonium hydroxypropyl hydrolyzed wheat protein', 'Laurdimonium Hydroxypropyl Hydrolyzed Wheat Protein', ['conditioning'], 'cool_down', 0.5, 3, 'plant_derived_modified', notes='Protein cation dưỡng tóc; nguồn lúa mì.', allergens=['gluten']),
    v13('ing_lysine_carboxymethyl_cysteinate', 'Lysine carboxymethyl cysteinat', 'Lysine carboxymethyl cysteinate', 'Lysine Carboxymethyl Cysteinate', ['active'], 'water', 0.5, 3, 'synthetic', notes='Quảng bá điều tiết bã nhờn da đầu.'),
    v13('ing_maltooligosyl_glucoside', 'Maltooligosyl glucosid', 'Maltooligosyl glucoside', 'Maltooligosyl Glucoside', ['humectant'], 'water', 0.5, 3, 'plant_derived_modified', notes='Đường tạo màng giữ ẩm.'),
    v13('ing_arrowroot_extract', 'Chiết xuất củ dong', 'Arrowroot root extract', 'Maranta Arundinacea Root Extract', ['botanical_extract', 'thickener'], 'water', 0.5, 3, 'plant', notes='Chiết xuất tinh bột củ dong.'),
    v13('ing_menthyl_acetate', 'Menthyl acetat', 'Menthyl acetate', 'Menthyl Acetate', ['active'], 'cool_down', 0.1, 1, 'synthetic', notes='Chất tạo mát nhẹ.'),
    v13('ing_methionine', 'Methionine', 'Methionine', 'Methionine', ['conditioning'], 'water', 0.05, 0.5, 'fermented', notes='Axit amin chứa lưu huỳnh dưỡng tóc.'),
    v13('ing_peg20_glyceryl_laurate', 'PEG-20 glyceryl laurat', 'PEG-20 glyceryl laurate', 'PEG-20 Glyceryl Laurate', ['emulsifier'], 'water', 1, 5, 'plant_derived_modified', notes='Nhũ hoá, hoà tan.'),
    v13('ing_pg6_oleate', 'Polyglyceryl-6 oleat', 'Polyglyceryl-6 oleate', 'Polyglyceryl-6 Oleate', ['emulsifier'], 'oil', 1, 4, 'plant_derived_modified', notes='Nhũ hoá, hoà tan không PEG.'),
    v13('ing_pg6_ricinoleate', 'Polyglyceryl-6 ricinoleat', 'Polyglyceryl-6 ricinoleate', 'Polyglyceryl-6 Ricinoleate', ['emulsifier'], 'oil', 1, 4, 'plant_derived_modified', notes='Nhũ hoá không PEG.'),
    v13('ing_ppg5_lanolin_wax', 'Sáp lanolin PPG-5', 'PPG-5 lanolin wax', 'PPG-5 Lanolin Wax', ['emollient'], 'oil', 1, 5, 'animal', notes='Lanolin biến tính làm mềm.', allergens=['lanolin']),
    v13('ing_shikimic_acid', 'Axit shikimic', 'Shikimic acid', 'Shikimic Acid', ['active'], 'water', 0.1, 1, 'plant', notes='Axit hữu cơ hỗ trợ da dầu, khử mùi.'),
    v13('ing_silanetriol', 'Silanetriol (silic hữu cơ)', 'Silanetriol', 'Silanetriol', ['active'], 'water', 0.5, 3, 'synthetic', notes='Silic hữu cơ dưỡng da.'),
    v13('ing_sodium_lauriminodipropionate', 'Natri lauriminodipropionat', 'Sodium lauriminodipropionate', 'Sodium Lauriminodipropionate', ['surfactant'], 'water', 2, 10, 'synthetic', notes='Chất hoạt động bề mặt lưỡng tính dịu.'),
]
ingredients += V28
ING.update({i["id"]: i for i in V28})
warnings += [
    w("wrn_i_retinyl_acetate", "ingredient", "ing_retinyl_acetate", "warning", "dosage",
      "Retinyl acetat: tối đa 0,3% retinol tương đương (khoảng 0,34%) cho mặt và tay, lotion cơ thể 0,05%. Phụ nữ mang thai nên hỏi bác sĩ; dùng ban đêm, chống nắng ban ngày.",
      ["src_eu_2024_996"]),
    w("wrn_i_kojic_acid", "ingredient", "ing_kojic_acid", "warning", "legal",
      "Axit kojic: tối đa 1%, chỉ cho sản phẩm bôi mặt, tay (EU 2024/996); có thể gây kích ứng, dị ứng; thử trên vùng da nhỏ trước.",
      ["src_eu_2024_996"]),
    w("wrn_i_genistein", "ingredient", "ing_genistein", "warning", "dosage",
      "Genistein: tối đa 0,007% (EU 2024/996); tính theo hàm lượng genistein trong dung dịch pha sẵn.", ["src_eu_2024_996"]),
    w("wrn_i_daidzein", "ingredient", "ing_daidzein", "warning", "dosage",
      "Daidzein: tối đa 0,02% (EU 2024/996); tính theo hàm lượng daidzein trong dung dịch pha sẵn.", ["src_eu_2024_996"]),
]
# v2.9: retinoid khác (retinal, retinyl propionat, HPR), lưu huỳnh, chất tạo ấm (methyl nicotinat, chiết xuất ớt), kèm cảnh báo.
V29 = [
    v13('ing_retinal', 'Retinal (retinaldehyde)', 'Retinaldehyde', 'Retinal', ['active'], 'oil', 0.01, 0.1, 'synthetic', notes='Retinoid mạnh hơn retinol khoảng 10 lần, chuyển trực tiếp thành axit retinoic; rất nhạy sáng và oxy. Dùng ban đêm, bắt đầu 0,02–0,05%.'),
    v13('ing_retinyl_propionate', 'Retinyl propionat', 'Retinyl propionate', 'Retinyl Propionate', ['active'], 'oil', 0.1, 0.5, 'synthetic', notes='Ester retinol dịu hơn retinol; nhạy sáng, dùng ban đêm.'),
    v13('ing_hpr', 'HPR (hydroxypinacolone retinoate)', 'Hydroxypinacolone retinoate', 'Hydroxypinacolone Retinoate', ['active'], 'oil', 0.1, 1, 'synthetic', notes='Ester của axit retinoic, gắn trực tiếp vào thụ thể; ít kích ứng hơn retinol. Thường bán dạng dung dịch 10% trong dimethyl isosorbide.'),
    v13('ing_sulfur', 'Lưu huỳnh (bột)', 'Sulfur', 'Sulfur', ['active'], 'solid', 1, 10, 'mineral', notes='Dùng trong mặt nạ, xà phòng trị mụn, gàu; làm khô da, mùi đặc trưng. Không phối với retinoid, benzoyl peroxid trong cùng lần dùng.'),
    v13('ing_methyl_nicotinate', 'Methyl nicotinat (tạo ấm)', 'Methyl nicotinate', 'Methyl Nicotinate', ['active'], 'cool_down', 0.05, 0.5, 'synthetic', notes='Gây giãn mạch, đỏ và nóng da trong vài phút; dùng trong dầu xoa bóp, sản phẩm làm căng môi.'),
    v13('ing_capsicum_extract', 'Chiết xuất ớt (tạo ấm)', 'Capsicum fruit extract', 'Capsicum Frutescens Fruit Extract', ['botanical_extract', 'active'], 'cool_down', 0.01, 0.5, 'plant', notes='Chứa capsaicin gây nóng rát; dùng trong dầu xoa bóp, sản phẩm làm ấm. Rửa tay sau khi pha, tránh mắt và niêm mạc.'),
]
for _i, _s in zip(V29, [['src_cosing'], ['src_cosing'], ['src_cosing'], ['src_cosing'], ['src_cosing'], ['src_cosing']]):
    _i['source_ids'] = _s
ingredients += V29
ING.update({i["id"]: i for i in V29})
# v3.0: ester, sáp, nhũ hoá, chất làm sạch dịu, chất dưỡng tóc cation, ceramide, peptide, chiết xuất thực vật và tảo.
V30 = [
    v13('ing_sodium_peg7_olive_oil_carboxylate', 'Natri PEG-7 olive oil carboxylat', 'Sodium PEG-7 olive oil carboxylate', 'Sodium PEG-7 Olive Oil Carboxylate', ['surfactant'], 'water', 2, 10, 'plant_derived_modified', notes='Chất làm sạch dịu gốc dầu ô liu, bù lipid.'),
    v13('ing_sorbeth30_tetraoleate', 'Sorbeth-30 tetraoleat', 'Sorbeth-30 tetraoleate', 'Sorbeth-30 Tetraoleate', ['emulsifier'], 'oil', 2, 10, 'synthetic', notes='Nhũ hoá cho dầu tẩy trang.'),
    v13('ing_sorbitan_sesquiisostearate', 'Sorbitan sesquiisostearat', 'Sorbitan sesquiisostearate', 'Sorbitan Sesquiisostearate', ['emulsifier'], 'oil', 1, 4, 'plant_derived_modified', notes='Nhũ hoá W/O.'),
    v13('ing_stearamidopropyl_pg_dimonium', 'Phospholipid tổng hợp (stearamidopropyl)', 'Stearamidopropyl PG-dimonium chloride phosphate', 'Stearamidopropyl PG-Dimonium Chloride Phosphate', ['conditioning'], 'water', 0.5, 3, 'synthetic', notes='Phospholipid tổng hợp dưỡng tóc.'),
    v13('ing_sucrose_polystearate', 'Sucrose polystearat', 'Sucrose polystearate', 'Sucrose Polystearate', ['emulsifier'], 'oil', 1, 4, 'plant_derived_modified', notes='Nhũ hoá gốc đường.'),
    v13('ing_thiamine_hcl', 'Vitamin B1 (thiamin HCl)', 'Thiamine HCl', 'Thiamine HCl', ['active'], 'water', 0.01, 0.5, 'synthetic', notes='Vitamin B1 tan nước.'),
    v13('ing_magnesium_oleth_sulfate', 'Magie oleth sulfat', 'Magnesium oleth sulfate', 'Magnesium Oleth Sulfate', ['surfactant'], 'water', 3, 15, 'synthetic', notes='Chất hoạt động bề mặt anion dịu.'),
    v13('ing_acetyl_tetrapeptide_11', 'Acetyl tetrapeptide-11', 'Acetyl tetrapeptide-11', 'Acetyl Tetrapeptide-11', ['active'], 'cool_down', 0.0005, 0.005, 'synthetic', notes='Peptide quảng bá săn chắc; thường bán dạng dung dịch pha loãng.'),
    v13('ing_acetyl_trifluoromethylphenyl_valylglycine', 'Peptide làm dịu (valylglycine)', 'Acetyl trifluoromethylphenyl valylglycine', 'Acetyl Trifluoromethylphenyl Valylglycine', ['active'], 'cool_down', 0.01, 0.1, 'synthetic', notes='Peptide làm dịu, giảm đỏ.'),
    v13('ing_cellulase', 'Cellulase (enzyme)', 'Cellulase', 'Cellulase', ['exfoliant'], 'cool_down', 0.01, 0.5, 'fermented', notes='Enzyme tẩy nhẹ; tránh hít bột.'),
    v13('ing_cetyl_lactate', 'Cetyl lactat', 'Cetyl lactate', 'Cetyl Lactate', ['emollient'], 'oil', 0.5, 5, 'plant_derived_modified', notes='Ester làm mềm.'),
    v13('ing_cinnamidopropyltrimonium_chloride', 'Cinnamidopropyltrimonium clorua', 'Cinnamidopropyltrimonium chloride', 'Cinnamidopropyltrimonium Chloride', ['conditioning'], 'water', 0.2, 2, 'synthetic', notes='Chất dưỡng tóc cation hấp thụ UV, bảo vệ màu tóc nhuộm.'),
    v13('ing_orange_juice', 'Nước ép cam', 'Orange juice', 'Citrus Aurantium Dulcis Juice', ['botanical_extract'], 'water', 0.5, 5, 'plant', notes='Nước ép trái cây; dễ hỏng, cần bảo quản tốt.', allergens=['citral', 'limonene']),
    v13('ing_disodium_lauroamphodiacetate', 'Dinatri lauroamphodiacetat', 'Disodium lauroamphodiacetate', 'Disodium Lauroamphodiacetate', ['surfactant'], 'water', 2, 10, 'plant_derived_modified', notes='Chất hoạt động bề mặt lưỡng tính dịu (dầu gội trẻ em).'),
    v13('ing_hydrogenated_poly_c6_14_olefin', 'Poly(C6-14 olefin) hydro hoá', 'Hydrogenated poly(C6-14 olefin)', 'Hydrogenated Poly(C6-14 Olefin)', ['emollient'], 'oil', 1, 20, 'synthetic', notes='Dầu tổng hợp làm mềm, bền.'),
    v13('ing_isoquercitrin', 'Isoquercitrin', 'Isoquercitrin', 'Isoquercitrin', ['antioxidant'], 'water', 0.01, 0.5, 'plant', notes='Flavonoid chống oxy hoá.'),
    v13('ing_laminaria_hyperborea_extract', 'Chiết xuất tảo bẹ Laminaria hyperborea', 'Laminaria hyperborea extract', 'Laminaria Hyperborea Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Tảo bẹ giữ ẩm.'),
    v13('ing_lauramidopropylamine_oxide', 'Lauramidopropylamine oxide', 'Lauramidopropylamine oxide', 'Lauramidopropylamine Oxide', ['surfactant'], 'water', 1, 5, 'synthetic', notes='Tăng bọt.'),
    v13('ing_laurdimonium_keratin', 'Keratin cation (laurdimonium)', 'Laurdimonium hydroxypropyl hydrolyzed keratin', 'Laurdimonium Hydroxypropyl Hydrolyzed Keratin', ['conditioning'], 'cool_down', 0.5, 3, 'animal', notes='Keratin cation dưỡng tóc; nguồn động vật.'),
    v13('ing_apple_mint_extract', 'Chiết xuất bạc hà táo', 'Apple mint leaf extract', 'Mentha Rotundifolia Leaf Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Làm mát nhẹ.'),
    v13('ing_palmitoyl_myristyl_serinate', 'Palmitoyl myristyl serinat', 'Palmitoyl myristyl serinate', 'Palmitoyl Myristyl Serinate', ['active'], 'oil', 0.1, 1, 'synthetic', notes='Tiền chất ceramide.'),
    v13('ing_peg11_methyl_ether_dimethicone', 'PEG-11 methyl ether dimethicone', 'PEG-11 methyl ether dimethicone', 'PEG-11 Methyl Ether Dimethicone', ['emulsifier'], 'oil', 1, 3, 'synthetic', notes='Nhũ hoá W/O silicone.'),
    v13('ing_peg150_stearate', 'PEG-150 stearat', 'PEG-150 stearate', 'PEG-150 Stearate', ['thickener'], 'water', 0.5, 3, 'plant_derived_modified', notes='Làm đặc hệ tạo bọt.'),
    v13('ing_peg_160m', 'PEG-160M', 'PEG-160M', 'PEG-160M', ['thickener'], 'water', 0.05, 0.5, 'synthetic', notes='Polymer tạo trượt.'),
    v13('ing_peg75_shea_butter_glycerides', 'Bơ hạt mỡ tan nước (PEG-75)', 'PEG-75 shea butter glycerides', 'PEG-75 Shea Butter Glycerides', ['emollient', 'emulsifier'], 'water', 1, 5, 'plant_derived_modified', notes='Bù lipid cho sản phẩm rửa.'),
    v13('ing_polyglycerin_6', 'Polyglycerin-6', 'Polyglycerin-6', 'Polyglycerin-6', ['humectant'], 'water', 1, 5, 'plant_derived_modified', notes='Chất giữ ẩm ít dính.'),
    v13('ing_pg2_oleate', 'Polyglyceryl-2 oleat', 'Polyglyceryl-2 oleate', 'Polyglyceryl-2 Oleate', ['emulsifier'], 'oil', 1, 4, 'plant_derived_modified', notes='Nhũ hoá W/O.'),
    v13('ing_pg3_oleate', 'Polyglyceryl-3 oleat', 'Polyglyceryl-3 oleate', 'Polyglyceryl-3 Oleate', ['emulsifier'], 'oil', 1, 4, 'plant_derived_modified', notes='Nhũ hoá W/O.'),
    v13('ing_potassium_myristate', 'Kali myristat', 'Potassium myristate', 'Potassium Myristate', ['surfactant'], 'water', 5, 30, 'plant_derived_modified', notes='Xà phòng cho sữa rửa mặt dạng kem.'),
    v13('ing_potassium_palm_kernelate', 'Kali palm kernelat', 'Potassium palm kernelate', 'Potassium Palm Kernelate', ['surfactant'], 'water', 5, 30, 'plant_derived_modified', notes='Xà phòng lỏng.'),
    v13('ing_ppg12_buteth_16', 'PPG-12-buteth-16', 'PPG-12-buteth-16', 'PPG-12-Buteth-16', ['solvent', 'emollient'], 'water', 1, 5, 'synthetic', notes='Dung môi, làm mềm.'),
    v13('ing_propolis_wax', 'Sáp keo ong', 'Propolis wax', 'Propolis Cera', ['wax'], 'oil', 0.5, 5, 'animal', notes='Sáp keo ong; keo ong có thể gây dị ứng.', allergens=['propolis']),
    v13('ing_pg_dibenzoate', 'Propylene glycol dibenzoat', 'Propylene glycol dibenzoate', 'Propylene Glycol Dibenzoate', ['emollient', 'solvent'], 'oil', 1, 10, 'synthetic', notes='Ester làm mềm, hoà tan.'),
    v13('ing_quaternium_82', 'Quaternium-82', 'Quaternium-82', 'Quaternium-82', ['conditioning'], 'oil', 0.5, 3, 'synthetic', notes='Chất dưỡng tóc cation.'),
    v13('ing_sodium_cocoyl_amino_acids', 'Natri cocoyl axit amin', 'Sodium cocoyl amino acids', 'Sodium Cocoyl Amino Acids', ['surfactant'], 'water', 3, 15, 'plant_derived_modified', notes='Chất làm sạch axit amin dịu.'),
    v13('ing_sodium_succinate', 'Natri succinat', 'Sodium succinate', 'Sodium Succinate', ['ph_adjuster'], 'water', 0.05, 1, 'synthetic', notes='Đệm pH.'),
    v13('ing_sodium_surfactin', 'Natri surfactin', 'Sodium surfactin', 'Sodium Surfactin', ['surfactant'], 'water', 0.05, 0.5, 'fermented', notes='Chất hoạt động bề mặt sinh học từ lên men.'),
    v13('ing_tricalcium_phosphate', 'Tricanxi phosphat', 'Tricalcium phosphate', 'Tricalcium Phosphate', ['thickener'], 'solid', 1, 20, 'mineral', notes='Chống vón, độn.'),
    v13('ing_triceteareth4_phosphate', 'Triceteareth-4 phosphat', 'Triceteareth-4 phosphate', 'Triceteareth-4 Phosphate', ['emulsifier'], 'oil', 1, 3, 'synthetic', notes='Nhũ hoá anion.'),
    v13('ing_trimethyl_pentaphenyl_trisiloxane', 'Trimethyl pentaphenyl trisiloxane', 'Trimethyl pentaphenyl trisiloxane', 'Trimethyl Pentaphenyl Trisiloxane', ['emollient'], 'oil', 0.5, 5, 'synthetic', notes='Silicone tạo bóng cho son.'),
    v13('ing_trisodium_hedta', 'Trinatri HEDTA', 'Trisodium HEDTA', 'Trisodium HEDTA', ['preservative_booster'], 'water', 0.05, 0.2, 'synthetic', notes='Chất tạo phức.'),
    v13('ing_zinc_laurate', 'Kẽm laurat', 'Zinc laurate', 'Zinc Laurate', ['thickener'], 'solid', 1, 5, 'plant_derived_modified', notes='Bột tăng bám, mịn.'),
    v13('ing_pg3_ricinoleate', 'Polyglyceryl-3 ricinoleat', 'Polyglyceryl-3 ricinoleate', 'Polyglyceryl-3 Ricinoleate', ['emulsifier'], 'oil', 1, 4, 'plant_derived_modified', notes='Nhũ hoá không PEG.'),
    v13('ing_sodium_laureth8_sulfate', 'Natri laureth-8 sulfat', 'Sodium laureth-8 sulfate', 'Sodium Laureth-8 Sulfate', ['surfactant'], 'water', 3, 15, 'synthetic', notes='Chất hoạt động bề mặt anion dịu.'),
    v13('ing_sodium_myristoyl_glutamate', 'Natri myristoyl glutamat', 'Sodium myristoyl glutamate', 'Sodium Myristoyl Glutamate', ['surfactant'], 'water', 2, 10, 'plant_derived_modified', notes='Chất làm sạch axit amin dịu, bọt kem.'),
    v13('ing_methyl_diisopropyl_propionamide', 'Methyl diisopropyl propionamide (WS-23)', 'Methyl diisopropyl propionamide', 'Methyl Diisopropyl Propionamide', ['active'], 'cool_down', 0.1, 1, 'synthetic', notes='Chất tạo mát không mùi.'),
    v13('ing_emu_oil', 'Dầu đà điểu emu', 'Emu oil', 'Emu Oil', ['emollient'], 'oil', 1, 15, 'animal', notes='Dầu động vật làm dịu, không thuần chay.'),
    v13('ing_beef_tallow', 'Mỡ bò', 'Beef tallow', 'Adeps Bovis', ['emollient', 'butter'], 'oil', 5, 50, 'animal', notes='Dùng nấu xà phòng, sáp dưỡng truyền thống; không thuần chay.'),
    v13('ing_tallow', 'Mỡ động vật (tallow)', 'Tallow', 'Tallow', ['emollient', 'butter'], 'oil', 10, 60, 'animal', notes='Dùng nấu xà phòng cứng, bọt kem.'),
    v13('ing_ethyl_linolenate', 'Ethyl linolenat', 'Ethyl linolenate', 'Ethyl Linolenate', ['emollient'], 'oil', 0.5, 3, 'plant_derived_modified', notes='Este axit linolenic; dễ oxy hoá.'),
    v13('ing_cetearyl_palmitate', 'Cetearyl palmitat', 'Cetearyl palmitate', 'Cetearyl Palmitate', ['wax', 'emollient'], 'oil', 1, 5, 'plant_derived_modified', notes='Sáp ester tạo độ đặc.'),
    v13('ing_hexyldecyl_stearate', 'Hexyldecyl stearat', 'Hexyldecyl stearate', 'Hexyldecyl Stearate', ['emollient'], 'oil', 1, 10, 'synthetic', notes='Ester làm mềm khô ráo.'),
    v13('ing_isostearyl_palmitate', 'Isostearyl palmitat', 'Isostearyl palmitate', 'Isostearyl Palmitate', ['emollient'], 'oil', 1, 10, 'plant_derived_modified', notes='Làm mềm, kết dính phấn.'),
    v13('ing_lauryl_oleate', 'Lauryl oleat', 'Lauryl oleate', 'Lauryl Oleate', ['emollient'], 'oil', 1, 10, 'plant_derived_modified', notes='Ester lỏng.'),
    v13('ing_myristyl_lactate', 'Myristyl lactat', 'Myristyl lactate', 'Myristyl Lactate', ['emollient'], 'oil', 1, 5, 'plant_derived_modified', notes='Có thể gây bít tắc ở da dễ mụn.'),
    v13('ing_octyldodecyl_stearate', 'Octyldodecyl stearat', 'Octyldodecyl stearate', 'Octyldodecyl Stearate', ['emollient'], 'oil', 1, 10, 'plant_derived_modified', notes='Ester làm mềm.'),
    v13('ing_triisononanoin', 'Triisononanoin', 'Triisononanoin', 'Triisononanoin', ['emollient'], 'oil', 1, 10, 'synthetic', notes='Tạo độ trượt.'),
    v13('ing_neopentyl_glycol_diethylhexanoate', 'Neopentyl glycol diethylhexanoat', 'Neopentyl glycol diethylhexanoate', 'Neopentyl Glycol Diethylhexanoate', ['emollient', 'solvent'], 'oil', 1, 10, 'synthetic', notes='Hoà tan chất lọc UV.'),
    v13('ing_pg_dicaprate', 'Propylene glycol dicaprat', 'Propylene glycol dicaprate', 'Propylene Glycol Dicaprate', ['emollient'], 'oil', 1, 10, 'synthetic', notes='Ester làm mềm nhẹ.'),
    v13('ing_pentaerythrityl_tetrabehenate', 'Pentaerythrityl tetrabehenat', 'Pentaerythrityl tetrabehenate', 'Pentaerythrityl Tetrabehenate', ['wax'], 'oil', 1, 5, 'synthetic', notes='Sáp tạo cấu trúc son.'),
    v13('ing_hydrogenated_polybutene', 'Polybutene hydro hoá', 'Hydrogenated polybutene', 'Hydrogenated Polybutene', ['emollient'], 'oil', 5, 50, 'synthetic', notes='Polymer tạo bóng, bám cho son bóng.'),
    v13('ing_diethylhexyl_adipate', 'Diethylhexyl adipat', 'Diethylhexyl adipate', 'Diethylhexyl Adipate', ['emollient', 'solvent'], 'oil', 1, 10, 'synthetic', notes='Làm mềm, dung môi.'),
    v13('ing_diethylhexyl_naphthalate', 'Diethylhexyl 2,6-naphthalat', 'Diethylhexyl 2,6-naphthalate', 'Diethylhexyl 2,6-Naphthalate', ['emollient', 'antioxidant'], 'oil', 1, 8, 'synthetic', notes='Ổn định avobenzone; bản thân không phải chất lọc UV được phép.'),
    v13('ing_tridecyl_salicylate', 'Tridecyl salicylat', 'Tridecyl salicylate', 'Tridecyl Salicylate', ['emollient'], 'oil', 1, 5, 'synthetic', notes='Ester làm mềm.'),
    v13('ing_isopropyl_lanolate', 'Isopropyl lanolat', 'Isopropyl lanolate', 'Isopropyl Lanolate', ['emollient'], 'oil', 1, 5, 'animal', notes='Từ lanolin.', allergens=['lanolin']),
    v13('ing_lanolin_wax', 'Sáp lanolin', 'Lanolin wax', 'Lanolin Cera', ['wax', 'emollient'], 'oil', 1, 10, 'animal', notes='Sáp từ lanolin.', allergens=['lanolin']),
    v13('ing_stearoxytrimethylsilane', 'Stearoxytrimethylsilane', 'Stearoxytrimethylsilane', 'Stearoxytrimethylsilane', ['emollient', 'wax'], 'oil', 0.5, 5, 'synthetic', notes='Sáp silicone tạo màng mịn.'),
    v13('ing_trimethoxycaprylylsilane', 'Trimethoxycaprylylsilane', 'Trimethoxycaprylylsilane', 'Trimethoxycaprylylsilane', ['thickener'], 'solid', 0.1, 2, 'synthetic', notes='Xử lý bề mặt bột.'),
    v13('ing_almond_oil_peg8_esters', 'Dầu hạnh nhân tan nước (PEG-8)', 'Sweet almond oil PEG-8 esters', 'Sweet Almond Oil PEG-8 Esters', ['emollient', 'emulsifier'], 'water', 1, 15, 'plant_derived_modified', notes='Dầu tắm tan nước; cảnh báo người dị ứng hạt.', allergens=['tree_nut']),
    v13('ing_tripalmitin', 'Tripalmitin', 'Tripalmitin', 'Tripalmitin', ['thickener'], 'oil', 1, 10, 'plant_derived_modified', notes='Làm đặc pha dầu.'),
    v13('ing_glycol_palmitate', 'Glycol palmitat', 'Glycol palmitate', 'Glycol Palmitate', ['thickener'], 'water', 0.5, 3, 'plant_derived_modified', notes='Tạo ánh ngọc trai, làm mờ.'),
    v13('ing_peg2_stearate', 'PEG-2 stearat', 'PEG-2 stearate', 'PEG-2 Stearate', ['emulsifier'], 'oil', 1, 5, 'plant_derived_modified', notes='Nhũ hoá, tạo ánh ngọc trai.'),
    v13('ing_butylene_glycol_cocoate', 'Butylene glycol cocoat', 'Butylene glycol cocoate', 'Butylene Glycol Cocoate', ['emollient'], 'oil', 1, 5, 'plant_derived_modified', notes='Làm mềm, ổn định nhũ tương.'),
    v13('ing_dibutyl_ethylhexanoyl_glutamide', 'Dibutyl ethylhexanoyl glutamid', 'Dibutyl ethylhexanoyl glutamide', 'Dibutyl Ethylhexanoyl Glutamide', ['thickener'], 'oil', 0.5, 3, 'synthetic', notes='Tạo gel dầu, phối dibutyl lauroyl glutamid.'),
    v13('ing_ceteareth_2', 'Ceteareth-2', 'Ceteareth-2', 'Ceteareth-2', ['emulsifier'], 'oil', 1, 4, 'plant_derived_modified', notes='Đồng nhũ hoá W/O.'),
    v13('ing_peg10_phytosterol', 'PEG-10 phytosterol', 'PEG-10 phytosterol', 'PEG-10 Phytosterol', ['emulsifier'], 'oil', 1, 4, 'plant_derived_modified', notes='Nhũ hoá, làm dịu.'),
    v13('ing_peg30_stearate', 'PEG-30 stearat', 'PEG-30 stearate', 'PEG-30 Stearate', ['emulsifier'], 'oil', 1, 5, 'plant_derived_modified', notes='Nhũ hoá.'),
    v13('ing_peg20_castor_oil', 'PEG-20 dầu thầu dầu', 'PEG-20 castor oil', 'PEG-20 Castor Oil', ['emulsifier'], 'cool_down', 1, 5, 'plant_derived_modified', notes='Hoà tan tinh dầu.'),
    v13('ing_peg50_shea_butter', 'Bơ shea tan nước (PEG-50)', 'PEG-50 shea butter', 'PEG-50 Shea Butter', ['emulsifier', 'emollient'], 'water', 1, 5, 'plant_derived_modified', notes='Nhũ hoá, dưỡng.'),
    v13('ing_peg7_tmp_coconut_ether', 'PEG-7 trimethylolpropane coconut ether', 'PEG-7 trimethylolpropane coconut ether', 'PEG-7 Trimethylolpropane Coconut Ether', ['emollient'], 'water', 1, 5, 'plant_derived_modified', notes='Làm mềm tan nước, giảm kích ứng chất tẩy rửa.'),
    v13('ing_peg80_glyceryl_cocoate', 'PEG-80 glyceryl cocoat', 'PEG-80 glyceryl cocoate', 'PEG-80 Glyceryl Cocoate', ['emulsifier'], 'water', 1, 5, 'plant_derived_modified', notes='Làm dịu chất tẩy rửa.'),
    v13('ing_polysorbate_40', 'Polysorbate 40', 'Polysorbate 40', 'Polysorbate 40', ['emulsifier'], 'cool_down', 0.5, 5, 'plant_derived_modified', notes='Nhũ hoá, hoà tan.'),
    v13('ing_pg10_dioleate', 'Polyglyceryl-10 dioleat', 'Polyglyceryl-10 dioleate', 'Polyglyceryl-10 Dioleate', ['emulsifier'], 'oil', 1, 5, 'plant_derived_modified', notes='Hoà tan dầu, không PEG.'),
    v13('ing_pg_laurate', 'Propylene glycol laurat', 'Propylene glycol laurate', 'Propylene Glycol Laurate', ['emulsifier', 'emollient'], 'oil', 1, 5, 'synthetic', notes='Nhũ hoá, làm mềm.'),
    v13('ing_pg_stearate', 'Propylene glycol stearat', 'Propylene glycol stearate', 'Propylene Glycol Stearate', ['emulsifier'], 'oil', 1, 5, 'synthetic', notes='Nhũ hoá, làm mờ.'),
    v13('ing_cocoglucosides_hpt_chloride', 'Cocoglucosid cation', 'Cocoglucosides hydroxypropyltrimonium chloride', 'Cocoglucosides Hydroxypropyltrimonium Chloride', ['surfactant', 'conditioning'], 'water', 1, 5, 'plant_derived_modified', notes='Chất làm sạch cation dịu, dưỡng.'),
    v13('ing_sodium_laureth11_carboxylate', 'Natri laureth-11 carboxylat', 'Sodium laureth-11 carboxylate', 'Sodium Laureth-11 Carboxylate', ['surfactant'], 'water', 2, 10, 'synthetic', notes='Rất dịu.'),
    v13('ing_sodium_oleoyl_sarcosinate', 'Natri oleoyl sarcosinat', 'Sodium oleoyl sarcosinate', 'Sodium Oleoyl Sarcosinate', ['surfactant'], 'water', 2, 10, 'plant_derived_modified', notes='Chất làm sạch axit amin.'),
    v13('ing_sodium_ricinoleate', 'Natri ricinoleat', 'Sodium ricinoleate', 'Sodium Ricinoleate', ['surfactant'], 'solid', 1, 10, 'plant_derived_modified', notes='Xà phòng dầu thầu dầu.'),
    v13('ing_potassium_jojobate', 'Kali jojobat', 'Potassium jojobate', 'Potassium Jojobate', ['surfactant'], 'water', 1, 10, 'plant_derived_modified', notes='Xà phòng dầu jojoba.'),
    v13('ing_cocoyl_hydrolyzed_keratin', 'Cocoyl keratin thuỷ phân', 'Cocoyl hydrolyzed keratin', 'Cocoyl Hydrolyzed Keratin', ['surfactant', 'conditioning'], 'water', 1, 5, 'animal', notes='Chất làm sạch gốc protein keratin.'),
    v13('ing_undecylenamidopropyl_betaine', 'Undecylenamidopropyl betain', 'Undecylenamidopropyl betaine', 'Undecylenamidopropyl Betaine', ['surfactant'], 'water', 1, 5, 'plant_derived_modified', notes='Chất làm sạch lưỡng tính, hỗ trợ chống gàu.'),
    v13('ing_pca_ethyl_cocoyl_arginate', 'PCA ethyl cocoyl arginat', 'PCA ethyl cocoyl arginate', 'PCA Ethyl Cocoyl Arginate', ['conditioning'], 'water', 0.5, 2, 'plant_derived_modified', notes='Chất hoạt động bề mặt cation dưỡng ẩm.'),
    v13('ing_lactamide_mea', 'Lactamide MEA', 'Lactamide MEA', 'Lactamide MEA', ['humectant', 'conditioning'], 'water', 1, 5, 'synthetic', notes='Giữ ẩm, chống tĩnh điện.'),
    v13('ing_cocamidopropyl_pg_dimonium_chloride', 'Cocamidopropyl PG-dimonium clorua', 'Cocamidopropyl PG-dimonium chloride', 'Cocamidopropyl PG-Dimonium Chloride', ['conditioning'], 'water', 0.5, 3, 'plant_derived_modified', notes='Dưỡng tóc, chống tĩnh điện.'),
    v13('ing_dihydroxypropyltrimonium_chloride', 'Dihydroxypropyltrimonium clorua', 'Dihydroxypropyltrimonium chloride', 'Dihydroxypropyltrimonium Chloride', ['humectant', 'conditioning'], 'water', 0.5, 3, 'synthetic', notes='Chất giữ ẩm cation.'),
    v13('ing_hpt_corn_starch', 'Tinh bột ngô cation', 'Hydroxypropyltrimonium hydrolyzed corn starch', 'Hydroxypropyltrimonium Hydrolyzed Corn Starch', ['conditioning'], 'water', 0.5, 3, 'plant_derived_modified', notes='Polymer cation dưỡng tóc.'),
    v13('ing_gum_arabic_extract', 'Gôm arabic', 'Gum arabic extract', 'Acacia Senegal Gum Extract', ['thickener', 'humectant'], 'water', 0.5, 3, 'plant', notes='Làm đặc nhẹ, tạo màng.'),
    v13('ing_octyldodecyl_citrate_crosspolymer', 'Octyldodecyl citrat crosspolymer', 'Octyldodecyl citrate crosspolymer', 'Octyldodecyl Citrate Crosspolymer', ['emollient'], 'oil', 0.5, 3, 'synthetic', notes='Polymer giữ ẩm, tạo màng.'),
    v13('ing_konjac_extract', 'Chiết xuất củ konjac', 'Konjac root extract', 'Amorphophallus Konjac Root Extract', ['humectant'], 'water', 0.1, 2, 'plant', notes='Giữ ẩm, tạo màng.'),
    v13('ing_milk_protein_lactis', 'Protein sữa (lactis proteinum)', 'Milk protein', 'Lactis Proteinum', ['conditioning'], 'cool_down', 0.5, 3, 'animal', notes='Dưỡng tóc, da; người dị ứng sữa cần lưu ý.', allergens=['milk']),
    v13('ing_calcium_ascorbate', 'Canxi ascorbat', 'Calcium ascorbate', 'Calcium Ascorbate', ['antioxidant', 'active'], 'water', 0.5, 3, 'synthetic', notes='Muối vitamin C, dịu hơn axit ascorbic nhưng kém bền trong nước.'),
    v13('ing_sodium_erythorbate', 'Natri erythorbat', 'Sodium erythorbate', 'Sodium Erythorbate', ['antioxidant'], 'water', 0.05, 0.5, 'synthetic', notes='Chống oxy hoá cho sản phẩm.'),
    v13('ing_acetyl_tyrosine', 'Acetyl tyrosine', 'Acetyl tyrosine', 'Acetyl Tyrosine', ['active'], 'water', 0.5, 2, 'synthetic', notes='Tiền chất melanin, quảng bá hỗ trợ rám nắng.'),
    v13('ing_ammonium_lactate', 'Amoni lactat', 'Ammonium lactate', 'Ammonium Lactate', ['humectant', 'exfoliant'], 'water', 1, 5, 'synthetic', notes='Giữ ẩm, làm mềm da sừng (gót chân, da gà).'),
    v13('ing_salicyloyl_phytosphingosine', 'Salicyloyl phytosphingosin', 'Salicyloyl phytosphingosine', 'Salicyloyl Phytosphingosine', ['active'], 'oil', 0.05, 0.2, 'synthetic', notes='Sphingolipid gắn salicyl.'),
    v13('ing_caprooyl_phytosphingosine', 'Caprooyl phytosphingosin', 'Caprooyl phytosphingosine', 'Caprooyl Phytosphingosine', ['active'], 'oil', 0.05, 0.2, 'synthetic', notes='Kháng khuẩn, làm dịu da mụn.'),
    v13('ing_ceramide_ns', 'Ceramide 2 (NS)', 'Ceramide 2', 'Ceramide 2', ['emollient', 'active'], 'oil', 0.1, 1, 'synthetic', notes='Tên cũ của ceramide NS.'),
    v13('ing_ceramide_ag', 'Ceramide AG', 'Ceramide AG', 'Ceramide Ag', ['emollient', 'active'], 'oil', 0.1, 1, 'synthetic', notes='Ceramide giữ ẩm.'),
    v13('ing_egcg_glucoside', 'EGCG glucosid (EGCG bền)', 'EGCG glucoside', 'Epigallocatechin Gallatyl Glucoside', ['antioxidant'], 'water', 0.1, 1, 'synthetic', notes='Dạng bền của EGCG trà xanh.'),
    v13('ing_palmitoyl_dipeptide_5', 'Palmitoyl dipeptide-5 (peptide)', 'Palmitoyl dipeptide-5 diaminobutyroyl hydroxythreonine', 'Palmitoyl Dipeptide-5 Diaminobutyroyl Hydroxythreonine', ['active'], 'cool_down', 0.001, 0.01, 'synthetic', notes='Peptide chống lão hoá.'),
    v13('ing_acetyl_methionine', 'Acetyl methionine', 'Acetyl methionine', 'Acetyl Methionine', ['antioxidant'], 'water', 0.1, 1, 'synthetic', notes='Chống oxy hoá.'),
    v13('ing_hydroxymethoxyphenyl_decanone', 'Hydroxymethoxyphenyl decanon (paradol)', 'Hydroxymethoxyphenyl decanone', 'Hydroxymethoxyphenyl Decanone', ['antioxidant', 'active'], 'oil', 0.05, 0.5, 'synthetic', notes='Chống oxy hoá, giảm dầu.'),
    v13('ing_glucuronic_acid', 'Axit glucuronic', 'Glucuronic acid', 'Glucuronic Acid', ['humectant', 'ph_adjuster'], 'water', 0.1, 2, 'fermented', notes='Axit đường giữ ẩm.'),
    v13('ing_zeolite', 'Zeolit', 'Zeolite', 'Zeolite', ['thickener'], 'solid', 1, 10, 'mineral', notes='Khoáng hấp thụ mùi, dầu; tránh hít bụi.'),
    v13('ing_calamine', 'Calamine', 'Calamine', 'Calamine', ['active'], 'solid', 1, 15, 'mineral', notes='Kẽm oxit và sắt oxit làm dịu, hút dầu (lotion calamine).'),
    v13('ing_hydrolyzed_carob_seed_extract', 'Chiết xuất hạt carob thuỷ phân', 'Hydrolyzed carob seed extract', 'Hydrolyzed Ceratonia Siliqua Seed Extract', ['active'], 'water', 0.1, 3, 'plant', notes='Quảng bá săn chắc.'),
    v13('ing_hydrolyzed_red_algae_extract', 'Chiết xuất tảo đỏ thuỷ phân', 'Hydrolyzed red algae extract', 'Hydrolyzed Rhodophyceae Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Giữ ẩm.'),
    v13('ing_flax_flower_extract', 'Chiết xuất hoa lanh', 'Flax flower extract', 'Linum Usitatissimum Flower Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Làm dịu.'),
    v13('ing_hedychium_root_extract', 'Chiết xuất rễ ngải tiên', 'Hedychium root extract', 'Hedychium Coronarium Root Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Quảng bá làm sáng.'),
    v13('ing_yoshino_cherry_leaf_extract', 'Chiết xuất lá anh đào Yoshino', 'Yoshino cherry leaf extract', 'Prunus Yedoensis Leaf Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Làm dịu.'),
    v13('ing_cloudberry_extract', 'Chiết xuất quả mâm xôi vàng (cloudberry)', 'Cloudberry fruit extract', 'Rubus Chamaemorus Fruit Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Chống oxy hoá.'),
    v13('ing_sansho_extract', 'Chiết xuất hạt tiêu Nhật', 'Sansho fruit extract', 'Zanthoxylum Piperitum Fruit Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Quảng bá thư giãn cơ biểu cảm; có thể gây tê nhẹ.'),
    v13('ing_albizia_bark_extract', 'Chiết xuất vỏ hợp hoan', 'Albizia bark extract', 'Albizia Julibrissin Bark Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Quảng bá giảm bọng mắt.'),
    v13('ing_aphloia_extract', 'Chiết xuất lá aphloia', 'Aphloia leaf extract', 'Aphloia Theiformis Leaf Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Bảo vệ, làm dịu.'),
    v13('ing_meadowsweet_extract', 'Chiết xuất hoa túc cầu', 'Meadowsweet flower extract', 'Spiraea Ulmaria Flower Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Chứa salicylat tự nhiên, kiểm soát dầu.'),
    v13('ing_argan_stem_cell', 'Chiết xuất tế bào gốc argan', 'Argan callus culture extract', 'Argania Spinosa Callus Culture Extract', ['active'], 'water', 0.1, 3, 'plant', notes='Nuôi cấy mô thực vật.'),
    v13('ing_asparagopsis_extract', 'Chiết xuất tảo đỏ Asparagopsis', 'Asparagopsis armata extract', 'Asparagopsis Armata Extract', ['botanical_extract', 'preservative_booster'], 'water', 0.1, 3, 'plant', notes='Kháng khuẩn nhẹ, bảo vệ.'),
    v13('ing_nannochloropsis_extract', 'Chiết xuất vi tảo Nannochloropsis', 'Nannochloropsis extract', 'Nannochloropsis Oculata Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Giữ ẩm.'),
    v13('ing_buckwheat_seed_extract', 'Chiết xuất hạt kiều mạch', 'Buckwheat seed extract', 'Polygonum Fagopyrum Seed Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Chống oxy hoá.'),
    v13('ing_sour_cherry_flower_extract', 'Chiết xuất hoa anh đào chua', 'Sour cherry flower extract', 'Prunus Cerasus Flower Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Chiết xuất hoa.'),
    v13('ing_rye_seed_extract', 'Chiết xuất hạt lúa mạch đen', 'Rye seed extract', 'Secale Cereale Seed Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Tạo màng căng nhẹ; có gluten.', allergens=['gluten']),
    v13('ing_agave_stem_extract', 'Chiết xuất thân thùa Mỹ', 'Agave americana stem extract', 'Agave Americana Stem Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Giữ ẩm.'),
    v13('ing_citron_extract', 'Chiết xuất quả thanh yên', 'Citron fruit extract', 'Citrus Medica Vulgaris Fruit Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Chiết xuất trái cây.'),
    v13('ing_gelidium_extract', 'Chiết xuất tảo thạch', 'Gelidium extract', 'Gelidium Sesquipedale Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Giữ ẩm.'),
    v13('ing_vervain_extract', 'Chiết xuất cỏ roi ngựa', 'Vervain leaf extract', 'Verbena Officinalis Leaf Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Làm dịu.'),
    v13('ing_ethyl_oleate', 'Ethyl oleat', 'Ethyl oleate', 'Ethyl Oleate', ['emollient'], 'oil', 1, 10, 'plant_derived_modified', notes='Làm mềm nhẹ, thấm nhanh.'),
    v13('ing_ethyl_linoleate', 'Ethyl linoleat', 'Ethyl linoleate', 'Ethyl Linoleate', ['emollient'], 'oil', 0.5, 5, 'plant_derived_modified', notes='Vitamin F; dễ oxy hoá.'),
    v13('ing_tricaprylin', 'Tricaprylin', 'Tricaprylin', 'Tricaprylin', ['emollient'], 'oil', 1, 15, 'plant_derived_modified', notes='Triglycerid khô ráo.'),
    v13('ing_ethyl_palmitate', 'Ethyl palmitat', 'Ethyl palmitate', 'Ethyl Palmitate', ['emollient'], 'oil', 1, 10, 'plant_derived_modified', notes='Làm mềm.'),
    v13('ing_c11_15_pareth_40', 'C11-15 pareth-40', 'C11-15 pareth-40', 'C11-15 Pareth-40', ['emulsifier'], 'cool_down', 0.5, 5, 'synthetic', notes='Hoà tan tinh dầu.'),
    v13('ing_laureth_8', 'Laureth-8', 'Laureth-8', 'Laureth-8', ['emulsifier'], 'water', 0.5, 5, 'synthetic', notes='Hoà tan, nhũ hoá.'),
    v13('ing_ceteareth_50', 'Ceteareth-50', 'Ceteareth-50', 'Ceteareth-50', ['emulsifier'], 'oil', 1, 4, 'plant_derived_modified', notes='Nhũ hoá O/W.'),
    v13('ing_laureth4_carboxylic_acid', 'Laureth-4 axit carboxylic', 'Laureth-4 carboxylic acid', 'Laureth-4 Carboxylic Acid', ['surfactant'], 'water', 1, 8, 'synthetic', notes='Chất làm sạch dịu.'),
    v13('ing_peg240', 'PEG-240', 'PEG-240', 'PEG-240', ['humectant', 'thickener'], 'water', 0.5, 3, 'synthetic', notes='Giữ ẩm, làm đặc nhẹ.'),
    v13('ing_polyquaternium_81', 'Polyquaternium-81', 'Polyquaternium-81', 'Polyquaternium-81', ['conditioning'], 'water', 0.1, 1, 'synthetic', notes='Polymer cation dưỡng tóc.'),
]
ingredients += V30
ING.update({i["id"]: i for i in V30})
warnings += [
    w("wrn_i_retinal", "ingredient", "ing_retinal", "warning", "usage",
      "Retinal: retinoid mạnh, dễ kích ứng; bắt đầu 0,02–0,05%, dùng ban đêm và chống nắng ban ngày. Phụ nữ mang thai hoặc cho con bú không nên dùng.",
      ["src_opencosmetic_editorial"]),
    w("wrn_i_retinyl_propionate", "ingredient", "ing_retinyl_propionate", "warning", "usage",
      "Retinyl propionat: retinoid; dùng ban đêm, chống nắng ban ngày. Phụ nữ mang thai nên hỏi bác sĩ.", ["src_opencosmetic_editorial"]),
    w("wrn_i_hpr", "ingredient", "ing_hpr", "warning", "usage",
      "HPR: retinoid; tính nồng độ theo hoạt chất (dung dịch 10% dùng 1% thì chỉ có 0,1% HPR). Phụ nữ mang thai hoặc cho con bú không nên dùng.",
      ["src_opencosmetic_editorial"]),
    w("wrn_i_sulfur", "ingredient", "ing_sulfur", "warning", "usage",
      "Lưu huỳnh: làm khô và có thể kích ứng; chỉ bôi vùng có mụn, không dùng chung lần với retinoid hoặc benzoyl peroxid.", ["src_opencosmetic_editorial"]),
    w("wrn_i_methyl_nicotinate", "ingredient", "ing_methyl_nicotinate", "warning", "dosage",
      "Methyl nicotinat: gây đỏ, nóng da mạnh; không quá 0,5%, không dùng trên mặt, da tổn thương hay cho trẻ em.", ["src_opencosmetic_editorial"]),
    w("wrn_i_capsicum", "ingredient", "ing_capsicum_extract", "warning", "handling",
      "Chiết xuất ớt: gây nóng rát; đeo găng khi pha, tránh mắt, niêm mạc, da tổn thương; không dùng cho trẻ em.", ["src_opencosmetic_editorial"]),
]
# v3.1: chất tạo ấm hexyl nicotinat và muối nhôm chống mồ hôi, kèm cảnh báo.
V31 = [
    v13('ing_hexyl_nicotinate', 'Hexyl nicotinat (tạo ấm)', 'Hexyl nicotinate', 'Hexyl Nicotinate', ['active'], 'oil', 0.01, 0.1, 'synthetic', notes='Gây giãn mạch, nóng đỏ da; dùng trong son làm căng môi, dầu xoa bóp ở nồng độ rất thấp.'),
    v13('ing_aluminum_chloride', 'Nhôm clorua (chống mồ hôi)', 'Aluminum chloride', 'Aluminum Chloride', ['active'], 'water', 5, 15, 'mineral', notes='Chất chống mồ hôi mạnh, dung dịch rất axit (pH khoảng 2–3); bôi lên da khô buổi tối, dễ gây rát và kích ứng. Không dùng ngay sau khi cạo, tẩy lông.'),
]
for _i, _s in zip(V31, [['src_cosing'], ['src_cosing']]):
    _i['source_ids'] = _s
ingredients += V31
ING.update({i["id"]: i for i in V31})
# v3.2: phần còn lại của danh mục: polymer và silicone dưỡng tóc, nhũ hoá ethoxylat, chất làm sạch, ester, sáp, bột khoáng, chiết xuất.
V32 = [
    v13('ing_polyquaternium_76', 'Polyquaternium-76', 'Polyquaternium-76', 'Polyquaternium-76', ['conditioning'], 'water', 0.1, 1, 'synthetic', notes='Polymer cation dưỡng, chống tĩnh điện.'),
    v13('ing_quaternium_33', 'Quaternium-33', 'Quaternium-33', 'Quaternium-33', ['conditioning'], 'water', 0.2, 2, 'plant_derived_modified', notes='Amoni bậc bốn dưỡng tóc hư tổn.'),
    v13('ing_silicone_quaternium_16', 'Silicone quaternium-16', 'Silicone quaternium-16', 'Silicone Quaternium-16', ['conditioning'], 'water', 0.2, 2, 'synthetic', notes='Silicone cation dưỡng tóc.'),
    v13('ing_pg_amodimethicone', 'PG-amodimethicone', 'PG-amodimethicone', 'PG-Amodimethicone', ['conditioning'], 'water', 0.2, 2, 'synthetic', notes='Silicone amino dưỡng tóc.'),
    v13('ing_trimethylsiloxyamodimethicone', 'Trimethylsiloxyamodimethicone', 'Trimethylsiloxyamodimethicone', 'Trimethylsiloxyamodimethicone', ['conditioning'], 'oil', 0.2, 2, 'synthetic', notes='Silicone amino dưỡng tóc.'),
    v13('ing_gluconamido_amodimethicone', 'Gluconamido amodimethicone', 'Gluconamido amodimethicone', 'Gluconamido Amodimethicone', ['conditioning'], 'water', 0.2, 2, 'synthetic', notes='Silicone amino tan nước.'),
    v13('ing_polysilicone_29', 'Polysilicone-29', 'Polysilicone-29', 'Polysilicone-29', ['conditioning'], 'oil', 0.5, 3, 'synthetic', notes='Silicone tạo màng giữ nếp, bóng tóc.'),
    v13('ing_c18_22_hydroxyalkyl_guar', 'Guar biến tính C18-22', 'C18-22 hydroxyalkyl hydroxypropyl guar', 'C18-22 Hydroxyalkyl Hydroxypropyl Guar', ['conditioning', 'thickener'], 'water', 0.2, 1.5, 'plant_derived_modified', notes='Guar biến tính dưỡng tóc, làm đặc.'),
    v13('ing_amylopectin', 'Amylopectin', 'Amylopectin', 'Amylopectin', ['thickener'], 'water', 0.5, 3, 'plant', notes='Tinh bột tạo màng, làm đặc.'),
    v13('ing_oxidized_starch_acetate', 'Tinh bột oxy hoá acetat', 'Oxidized starch acetate', 'Oxidized Starch Acetate', ['thickener'], 'water', 0.5, 5, 'plant_derived_modified', notes='Tinh bột biến tính làm mịn.'),
    v13('ing_c30_45_olefin', 'C30-45 olefin', 'C30-45 olefin', 'C30-45 Olefin', ['wax'], 'oil', 1, 10, 'synthetic', notes='Sáp hydrocarbon tạo cấu trúc.'),
    v13('ing_di_c20_40_alkyl_dimer_dilinoleate', 'Di-C20-40 alkyl dimer dilinoleat', 'Di-C20-40 alkyl dimer dilinoleate', 'Di-C20-40 Alkyl Dimer Dilinoleate', ['emollient'], 'oil', 1, 10, 'synthetic', notes='Làm mềm, tạo độ bám cho son.'),
    v13('ing_disteareth_75_ipdi', 'Disteareth-75 IPDI', 'Disteareth-75 IPDI', 'Disteareth-75 IPDI', ['thickener'], 'water', 0.2, 2, 'synthetic', notes='Chất làm đặc liên kết (polyurethane).'),
    v13('ing_ethylene_distearamide', 'Ethylene distearamide', 'Ethylene distearamide', 'Ethylene Distearamide', ['thickener', 'wax'], 'oil', 0.5, 3, 'synthetic', notes='Sáp amit làm đặc pha dầu.'),
    v13('ing_gluconic_acid', 'Axit gluconic', 'Gluconic acid', 'Gluconic Acid', ['ph_adjuster', 'preservative_booster'], 'water', 0.1, 1, 'fermented', notes='Tạo phức, chỉnh pH.'),
    v13('ing_methyl_lactate', 'Methyl lactat', 'Methyl lactate', 'Methyl Lactate', ['solvent'], 'water', 0.5, 5, 'synthetic', notes='Dung môi nhẹ.'),
    v13('ing_gallyl_glucoside', 'Gallyl glucosid', 'Gallyl glucoside', 'Gallyl Glucoside', ['antioxidant'], 'water', 0.1, 1, 'plant_derived_modified', notes='Chống oxy hoá.'),
    v13('ing_sodium_linoleate', 'Natri linoleat', 'Sodium linoleate', 'Sodium Linoleate', ['surfactant', 'emulsifier'], 'water', 0.5, 5, 'plant_derived_modified', notes='Xà phòng axit linoleic.'),
    v13('ing_trisodium_sulfosuccinate', 'Trinatri sulfosuccinat', 'Trisodium sulfosuccinate', 'Trisodium Sulfosuccinate', ['ph_adjuster'], 'water', 0.1, 2, 'synthetic', notes='Đệm, tạo phức.'),
    v13('ing_sodium_polystyrene_sulfonate', 'Natri polystyren sulfonat', 'Sodium polystyrene sulfonate', 'Sodium Polystyrene Sulfonate', ['thickener'], 'water', 0.1, 2, 'synthetic', notes='Ổn định nhũ tương, tạo màng.'),
    v13('ing_aluminum_glycinate', 'Nhôm glycinat', 'Aluminum glycinate', 'Aluminum Glycinate', ['ph_adjuster'], 'water', 0.5, 5, 'synthetic', notes='Làm se, đệm.'),
    v13('ing_isostearoyl_hydrolyzed_silk', 'Tơ tằm thuỷ phân acyl hoá', 'Isostearoyl hydrolyzed silk', 'Isostearoyl Hydrolyzed Silk', ['conditioning'], 'water', 0.5, 3, 'animal', notes='Protein tơ tằm dưỡng da.'),
    v13('ing_methyl_hydroxyhydrocinnamate', 'Chất chống oxy hoá pha dầu (methyl)', 'Methyl di-t-butyl hydroxyhydrocinnamate', 'Methyl Di-t-Butyl Hydroxyhydrocinnamate', ['antioxidant'], 'oil', 0.01, 0.1, 'synthetic', notes='Chống ôi dầu.'),
    v13('ing_tris_bht_mesitylene', 'Tris-BHT mesitylene', 'Tris-BHT mesitylene', 'Tris-BHT Mesitylene', ['antioxidant'], 'oil', 0.01, 0.1, 'synthetic', notes='Chống oxy hoá bảo vệ dầu.'),
    v13('ing_phenethyl_benzoate', 'Phenethyl benzoat', 'Phenethyl benzoate', 'Phenethyl Benzoate', ['emollient', 'solvent'], 'oil', 1, 10, 'synthetic', notes='Hoà tan chất lọc UV.'),
    v13('ing_beer', 'Bia', 'Beer', 'Beer', ['conditioning'], 'water', 1, 10, 'fermented', notes='Dưỡng tóc, tạo độ phồng; chứa cồn và gluten.'),
    v13('ing_green_tea_water', 'Nước cất lá trà xanh', 'Green tea leaf water', 'Camellia Sinensis Leaf Water', ['solvent', 'botanical_extract'], 'water', 5, 50, 'plant', notes='Thay một phần nước.'),
    v13('ing_barley_stem_water', 'Nước thân lúa mạch', 'Barley stem water', 'Hordeum Vulgare Stem Water', ['solvent'], 'water', 5, 30, 'plant', notes='Thay một phần nước.'),
    v13('ing_turmeric_extract', 'Chiết xuất nghệ', 'Turmeric root extract', 'Curcuma Longa Root Extract', ['botanical_extract', 'antioxidant'], 'water', 0.1, 1, 'plant', notes='Có thể nhuộm vàng da và vải.'),
    v13('ing_tea_tree_leaf_extract', 'Chiết xuất lá tràm trà', 'Tea tree leaf extract', 'Melaleuca Alternifolia Leaf Extract', ['botanical_extract'], 'water', 0.1, 2, 'plant', notes='Dạng chiết xuất nước, dịu hơn tinh dầu tràm trà.'),
    v13('ing_jasmine_extract', 'Chiết xuất hoa nhài', 'Jasmine extract', 'Jasminum Officinale Extract', ['botanical_extract'], 'water', 0.1, 2, 'plant', notes='Làm dịu.'),
    v13('ing_lonicera_caprifolium_extract', 'Chiết xuất kim ngân (caprifolium)', 'Honeysuckle (caprifolium) flower extract', 'Lonicera Caprifolium Flower Extract', ['botanical_extract', 'preservative_booster'], 'water', 0.5, 2, 'plant', notes='Hỗ trợ bảo quản nhẹ; không thay chất bảo quản.'),
    v13('ing_hydrolyzed_gardenia_extract', 'Chiết xuất dành dành thuỷ phân', 'Hydrolyzed gardenia extract', 'Hydrolyzed Gardenia Florida Extract', ['botanical_extract'], 'water', 0.1, 2, 'plant', notes='Chống oxy hoá.'),
    v13('ing_white_water_lily_root_extract', 'Chiết xuất rễ súng trắng', 'White water lily root extract', 'Nymphaea Alba Root Extract', ['botanical_extract'], 'water', 0.1, 2, 'plant', notes='Làm dịu.'),
    v13('ing_baptisia_extract', 'Chiết xuất rễ chàm dại', 'Wild indigo root extract', 'Baptisia Tinctoria Root Extract', ['botanical_extract'], 'water', 0.1, 2, 'plant', notes='Làm dịu.'),
    v13('ing_kangaroo_paw_extract', 'Chiết xuất hoa chân kangaroo', 'Kangaroo paw flower extract', 'Anigozanthos Flavidus Extract', ['botanical_extract'], 'water', 0.1, 2, 'plant', notes='Làm dịu da nhạy cảm.'),
    v13('ing_bamboo_stem_extract', 'Chiết xuất thân tre', 'Bamboo stem extract', 'Bambusa Vulgaris Stem Extract', ['botanical_extract'], 'water', 0.1, 2, 'plant', notes='Giàu silica.'),
    v13('ing_subtilisin', 'Subtilisin (enzyme)', 'Subtilisin', 'Subtilisin', ['exfoliant'], 'solid', 0.1, 1, 'fermented', notes='Enzyme tẩy tế bào chết trong bột rửa mặt; tránh hít bột.'),
    v13('ing_aluminum_chlorohydrate', 'Nhôm chlorohydrat (ACH)', 'Aluminum chlorohydrate', 'Aluminum Chlorohydrate', ['active'], 'water', 10, 25, 'mineral', notes='Hoạt chất chống mồ hôi phổ biến; không bôi lên da vừa cạo.'),
    v13('ing_aluminum_sesquichlorohydrate', 'Nhôm sesquichlorohydrat', 'Aluminum sesquichlorohydrate', 'Aluminum Sesquichlorohydrate', ['active'], 'water', 10, 25, 'mineral', notes='Chống mồ hôi.'),
    v13('ing_trideceth_6', 'Trideceth-6', 'Trideceth-6', 'Trideceth-6', ['emulsifier'], 'water', 0.5, 5, 'synthetic', notes='Nhũ hoá.'),
    v13('ing_neopentyl_glycol', 'Neopentyl glycol', 'Neopentyl glycol', 'Neopentyl Glycol', ['solvent'], 'water', 0.5, 5, 'synthetic', notes='Dung môi.'),
    v13('ing_laureth_2', 'Laureth-2', 'Laureth-2', 'Laureth-2', ['emulsifier'], 'oil', 0.5, 3, 'synthetic', notes='Nhũ hoá, hoà tan.'),
    v13('ing_peg150_pentaerythrityl_tetrastearate', 'PEG-150 pentaerythrityl tetrastearat', 'PEG-150 pentaerythrityl tetrastearate', 'PEG-150 Pentaerythrityl Tetrastearate', ['thickener'], 'water', 0.5, 3, 'synthetic', notes='Làm đặc hệ tạo bọt.'),
    v13('ing_triethylene_glycol', 'Triethylene glycol', 'Triethylene glycol', 'Triethylene Glycol', ['solvent', 'humectant'], 'water', 0.5, 5, 'synthetic', notes='Dung môi.'),
    v13('ing_acetic_acid', 'Axit acetic', 'Acetic acid', 'Acetic Acid', ['ph_adjuster'], 'water', 0.01, 0.5, 'fermented', notes='Chỉnh pH; dạng đậm đặc ăn mòn.'),
    v13('ing_trideceth_12', 'Trideceth-12', 'Trideceth-12', 'Trideceth-12', ['emulsifier'], 'water', 0.5, 5, 'synthetic', notes='Nhũ hoá.'),
    v13('ing_tridecyl_trimellitate', 'Tridecyl trimellitat', 'Tridecyl trimellitate', 'Tridecyl Trimellitate', ['emollient'], 'oil', 2, 20, 'synthetic', notes='Ester tạo bóng.'),
    v13('ing_magnesium_carbonate_hydroxide', 'Magie carbonat hydroxit', 'Magnesium carbonate hydroxide', 'Magnesium Carbonate Hydroxide', ['thickener'], 'solid', 1, 10, 'mineral', notes='Bột thấm hút.'),
    v13('ing_stearamide_amp', 'Stearamide AMP', 'Stearamide AMP', 'Stearamide AMP', ['thickener', 'surfactant'], 'water', 0.5, 3, 'synthetic', notes='Làm đặc, tăng bọt.'),
    v13('ing_stearalkonium_hectorite', 'Stearalkonium hectorit', 'Stearalkonium hectorite', 'Stearalkonium Hectorite', ['thickener'], 'oil', 1, 5, 'mineral', notes='Làm đặc pha dầu.'),
    v13('ing_trideceth_3', 'Trideceth-3', 'Trideceth-3', 'Trideceth-3', ['emulsifier'], 'oil', 0.5, 5, 'synthetic', notes='Nhũ hoá.'),
    v13('ing_zinc_neodecanoate', 'Kẽm neodecanoat', 'Zinc neodecanoate', 'Zinc Neodecanoate', ['thickener'], 'oil', 0.1, 2, 'synthetic', notes='Chống vón, làm mờ.'),
    v13('ing_distearyldimonium_chloride', 'Distearyldimonium clorua', 'Distearyldimonium chloride', 'Distearyldimonium Chloride', ['conditioning'], 'oil', 0.5, 3, 'synthetic', notes='Dưỡng tóc cation.'),
    v13('ing_tridecane', 'Tridecane', 'Tridecane', 'Tridecane', ['emollient', 'solvent'], 'oil', 1, 15, 'plant_or_synthetic', notes='Dầu bay hơi nhẹ.'),
    v13('ing_arachidic_acid', 'Axit arachidic', 'Arachidic acid', 'Arachidic Acid', ['thickener', 'co_emulsifier'], 'oil', 0.5, 3, 'plant', notes='Axit béo C20.'),
    v13('ing_pg2_triisostearate', 'Polyglyceryl-2 triisostearat', 'Polyglyceryl-2 triisostearate', 'Polyglyceryl-2 Triisostearate', ['emulsifier', 'emollient'], 'oil', 1, 5, 'plant_derived_modified', notes='Nhũ hoá W/O.'),
    v13('ing_boron_nitride', 'Bo nitrua', 'Boron nitride', 'Boron Nitride', ['thickener'], 'solid', 1, 10, 'mineral', notes='Bột mượt, ánh mờ cho phấn.'),
    v13('ing_sodium_tallowate', 'Natri tallowat (xà phòng mỡ)', 'Sodium tallowate', 'Sodium Tallowate', ['surfactant'], 'solid', 20, 80, 'animal', notes='Xà phòng mỡ động vật.'),
    v13('ing_trideceth_9', 'Trideceth-9', 'Trideceth-9', 'Trideceth-9', ['emulsifier'], 'water', 0.5, 5, 'synthetic', notes='Nhũ hoá.'),
    v13('ing_sodium_c12_13_pareth_sulfate', 'Natri C12-13 pareth sulfat', 'Sodium C12-13 pareth sulfate', 'Sodium C12-13 Pareth Sulfate', ['surfactant'], 'water', 5, 15, 'synthetic', notes='Chất hoạt động bề mặt anion.'),
    v13('ing_steareth_6', 'Steareth-6', 'Steareth-6', 'Steareth-6', ['emulsifier'], 'oil', 0.5, 3, 'synthetic', notes='Nhũ hoá.'),
    v13('ing_simethicone', 'Simethicone', 'Simethicone', 'Simethicone', ['solvent'], 'water', 0.01, 0.5, 'synthetic', notes='Chống tạo bọt khi pha.'),
    v13('ing_ceteareth_33', 'Ceteareth-33', 'Ceteareth-33', 'Ceteareth-33', ['emulsifier'], 'oil', 0.5, 3, 'plant_derived_modified', notes='Nhũ hoá O/W.'),
    v13('ing_laureth_3', 'Laureth-3', 'Laureth-3', 'Laureth-3', ['emulsifier', 'thickener'], 'water', 0.5, 3, 'synthetic', notes='Nhũ hoá, làm đặc hệ tạo bọt.'),
    v13('ing_hydrogenated_palm_glyceride', 'Glycerid cọ hydro hoá', 'Hydrogenated palm glyceride', 'Hydrogenated Palm Glyceride', ['emollient', 'co_emulsifier'], 'oil', 0.5, 5, 'plant_derived_modified', notes='Làm mềm, đồng nhũ hoá.'),
    v13('ing_peg_115m', 'PEG-115M', 'PEG-115M', 'PEG-115M', ['thickener'], 'water', 0.1, 1, 'synthetic', notes='Polymer tạo trượt.'),
    v13('ing_peg7_propylheptyl_ether', 'PEG-7 propylheptyl ether', 'PEG-7 propylheptyl ether', 'PEG-7 Propylheptyl Ether', ['emulsifier'], 'water', 0.5, 3, 'synthetic', notes='Ổn định nhũ tương, hoà tan.'),
    v13('ing_deceth_3', 'Deceth-3', 'Deceth-3', 'Deceth-3', ['emulsifier'], 'water', 0.5, 3, 'synthetic', notes='Làm ướt.'),
    v13('ing_hexadimethrine_chloride', 'Hexadimethrin clorua', 'Hexadimethrine chloride', 'Hexadimethrine Chloride', ['conditioning'], 'water', 0.1, 1, 'synthetic', notes='Polymer cation dưỡng tóc.'),
    v13('ing_hepes', 'HEPES (chất đệm)', 'HEPES', 'Hydroxyethylpiperazine Ethane Sulfonic Acid', ['ph_adjuster'], 'water', 0.1, 1, 'synthetic', notes='Chất đệm pH.'),
    v13('ing_poloxamine_1307', 'Poloxamine 1307', 'Poloxamine 1307', 'Poloxamine 1307', ['surfactant'], 'water', 0.5, 5, 'synthetic', notes='Làm sạch dịu.'),
    v13('ing_oleth_30', 'Oleth-30', 'Oleth-30', 'Oleth-30', ['emulsifier'], 'water', 0.5, 3, 'plant_derived_modified', notes='Hoà tan, nhũ hoá.'),
    v13('ing_ppg3_myristyl_ether', 'PPG-3 myristyl ether', 'PPG-3 myristyl ether', 'PPG-3 Myristyl Ether', ['emollient', 'solvent'], 'oil', 1, 10, 'synthetic', notes='Làm mềm.'),
    v13('ing_steareth_100', 'Steareth-100', 'Steareth-100', 'Steareth-100', ['emulsifier'], 'oil', 0.5, 3, 'synthetic', notes='Nhũ hoá HLB cao.'),
    v13('ing_peg80_sorbitan_laurate', 'PEG-80 sorbitan laurat', 'PEG-80 sorbitan laurate', 'PEG-80 Sorbitan Laurate', ['surfactant'], 'water', 1, 10, 'plant_derived_modified', notes='Dầu gội trẻ em.'),
    v13('ing_polysilicone_11', 'Polysilicone-11', 'Polysilicone-11', 'Polysilicone-11', ['thickener'], 'oil', 1, 5, 'synthetic', notes='Silicone tạo màng mờ.'),
    v13('ing_acetylated_glycol_stearate', 'Glycol stearat acetyl hoá', 'Acetylated glycol stearate', 'Acetylated Glycol Stearate', ['emollient'], 'oil', 1, 5, 'plant_derived_modified', notes='Làm mềm.'),
    v13('ing_poloxamer_124', 'Poloxamer 124', 'Poloxamer 124', 'Poloxamer 124', ['surfactant'], 'water', 0.5, 3, 'synthetic', notes='Hoà tan, làm sạch dịu.'),
    v13('ing_hydrogenated_palm_glycerides', 'Glycerid cọ hydro hoá (hỗn hợp)', 'Hydrogenated palm glycerides', 'Hydrogenated Palm Glycerides', ['emollient', 'co_emulsifier'], 'oil', 1, 5, 'plant_derived_modified', notes='Làm mềm, đồng nhũ hoá.'),
    v13('ing_ppg1_trideceth_6', 'PPG-1 trideceth-6', 'PPG-1 trideceth-6', 'PPG-1 Trideceth-6', ['surfactant'], 'water', 0.5, 3, 'synthetic', notes='Làm ướt.'),
    v13('ing_almond_seed_extract', 'Chiết xuất hạt hạnh nhân', 'Sweet almond seed extract', 'Prunus Amygdalus Dulcis Seed Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Cảnh báo dị ứng hạt.', allergens=['tree_nut']),
    v13('ing_quaternium_87', 'Quaternium-87', 'Quaternium-87', 'Quaternium-87', ['conditioning'], 'oil', 0.5, 3, 'synthetic', notes='Dưỡng tóc cation.'),
    v13('ing_sodium_oleate', 'Natri oleat', 'Sodium oleate', 'Sodium Oleate', ['surfactant'], 'solid', 5, 30, 'plant_derived_modified', notes='Xà phòng.'),
    v13('ing_dipotassium_phosphate', 'Dikali phosphat', 'Dipotassium phosphate', 'Dipotassium Phosphate', ['ph_adjuster'], 'water', 0.05, 1, 'mineral', notes='Đệm pH.'),
    v13('ing_hydrogenated_vegetable_glyceride', 'Glycerid thực vật hydro hoá (đơn)', 'Hydrogenated vegetable glyceride', 'Hydrogenated Vegetable Glyceride', ['emollient', 'co_emulsifier'], 'oil', 0.5, 5, 'plant_derived_modified', notes='Làm mềm.'),
    v13('ing_benzotriazolyl_dodecyl_p_cresol', 'Benzotriazolyl dodecyl p-cresol', 'Benzotriazolyl dodecyl p-cresol', 'Benzotriazolyl Dodecyl P-Cresol', ['antioxidant'], 'oil', 0.05, 0.5, 'synthetic', notes='Hấp thụ UV bảo vệ sản phẩm, không phải chất chống nắng.'),
    v13('ing_ceteareth60_myristyl_glycol', 'Ceteareth-60 myristyl glycol', 'Ceteareth-60 myristyl glycol', 'Ceteareth-60 Myristyl Glycol', ['thickener'], 'water', 0.5, 2, 'synthetic', notes='Làm đặc hệ tạo bọt.'),
    v13('ing_octyldodecyl_stearoyl_stearate', 'Octyldodecyl stearoyl stearat', 'Octyldodecyl stearoyl stearate', 'Octyldodecyl Stearoyl Stearate', ['emollient'], 'oil', 1, 10, 'synthetic', notes='Ester đậm.'),
    v13('ing_palmitamidopropyltrimonium_chloride', 'Palmitamidopropyltrimonium clorua', 'Palmitamidopropyltrimonium chloride', 'Palmitamidopropyltrimonium Chloride', ['conditioning'], 'water', 0.5, 3, 'plant_derived_modified', notes='Dưỡng tóc cation.'),
    v13('ing_pentaerythrityl_distearate', 'Pentaerythrityl distearat', 'Pentaerythrityl distearate', 'Pentaerythrityl Distearate', ['thickener', 'wax'], 'oil', 1, 5, 'synthetic', notes='Tạo cấu trúc pha dầu.'),
    v13('ing_ecklonia_extract', 'Chiết xuất tảo nâu Ecklonia', 'Ecklonia radiata extract', 'Ecklonia Radiata Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Tảo nâu.'),
    v13('ing_isoceteth_20', 'Isoceteth-20', 'Isoceteth-20', 'Isoceteth-20', ['emulsifier'], 'water', 0.5, 5, 'synthetic', notes='Hoà tan.'),
    v13('ing_methyl_trimethicone', 'Methyl trimethicone', 'Methyl trimethicone', 'Methyl Trimethicone', ['emollient', 'solvent'], 'oil', 1, 20, 'synthetic', notes='Silicone bay hơi nhẹ.'),
    v13('ing_oleth_20', 'Oleth-20', 'Oleth-20', 'Oleth-20', ['emulsifier'], 'water', 0.5, 3, 'plant_derived_modified', notes='Hoà tan.'),
    v13('ing_dpg_dibenzoate', 'Dipropylene glycol dibenzoat', 'Dipropylene glycol dibenzoate', 'Dipropylene Glycol Dibenzoate', ['emollient', 'solvent'], 'oil', 1, 10, 'synthetic', notes='Làm mềm, dung môi.'),
    v13('ing_hydrolyzed_pearl', 'Ngọc trai thuỷ phân', 'Hydrolyzed pearl', 'Hydrolyzed Pearl', ['active'], 'water', 0.1, 2, 'animal', notes='Quảng bá làm sáng.'),
    v13('ing_wine', 'Rượu vang', 'Wine', 'Wine', ['botanical_extract'], 'water', 0.5, 5, 'fermented', notes='Polyphenol nho; chứa cồn.'),
    v13('ing_sodium_palmitate', 'Natri palmitat', 'Sodium palmitate', 'Sodium Palmitate', ['surfactant'], 'solid', 10, 40, 'plant_derived_modified', notes='Xà phòng.'),
    v13('ing_glycereth2_cocoate', 'Glycereth-2 cocoat', 'Glycereth-2 cocoate', 'Glycereth-2 Cocoate', ['emulsifier', 'emollient'], 'water', 0.5, 3, 'plant_derived_modified', notes='Bù lipid cho sữa rửa.'),
    v13('ing_trisodium_phosphate', 'Trinatri phosphat', 'Trisodium phosphate', 'Trisodium Phosphate', ['ph_adjuster'], 'water', 0.05, 0.5, 'mineral', notes='Đệm kiềm.'),
    v13('ing_dicetyldimonium_chloride', 'Dicetyldimonium clorua', 'Dicetyldimonium chloride', 'Dicetyldimonium Chloride', ['conditioning'], 'oil', 0.5, 3, 'synthetic', notes='Dưỡng tóc cation.'),
    v13('ing_distearoylethyl_dimonium_chloride', 'Esterquat (distearoylethyl dimonium)', 'Distearoylethyl dimonium chloride', 'Distearoylethyl Dimonium Chloride', ['conditioning'], 'oil', 0.5, 3, 'plant_derived_modified', notes='Esterquat dưỡng tóc.'),
    v13('ing_peg3_distearate', 'PEG-3 distearat', 'PEG-3 distearate', 'PEG-3 Distearate', ['thickener'], 'water', 0.5, 3, 'plant_derived_modified', notes='Làm đục, ánh ngọc trai.'),
    v13('ing_peg4_laurate', 'PEG-4 laurat', 'PEG-4 laurate', 'PEG-4 Laurate', ['emulsifier'], 'water', 0.5, 3, 'plant_derived_modified', notes='Nhũ hoá.'),
    v13('ing_c12_15_pareth_3', 'C12-15 pareth-3', 'C12-15 pareth-3', 'C12-15 Pareth-3', ['emulsifier'], 'oil', 0.5, 3, 'synthetic', notes='Nhũ hoá, làm ướt.'),
    v13('ing_hydrogen_dimethicone', 'Hydrogen dimethicone', 'Hydrogen dimethicone', 'Hydrogen Dimethicone', ['thickener'], 'solid', 0.5, 3, 'synthetic', notes='Xử lý bề mặt bột.'),
    v13('ing_oleth_5', 'Oleth-5', 'Oleth-5', 'Oleth-5', ['emulsifier'], 'oil', 0.5, 3, 'plant_derived_modified', notes='Nhũ hoá.'),
    v13('ing_peg9_pdms_dimethicone', 'PEG-9 polydimethylsiloxyethyl dimethicone', 'PEG-9 polydimethylsiloxyethyl dimethicone', 'PEG-9 Polydimethylsiloxyethyl Dimethicone', ['emulsifier'], 'oil', 1, 3, 'synthetic', notes='Nhũ hoá W/O silicone.'),
    v13('ing_peg_90m', 'PEG-90M', 'PEG-90M', 'PEG-90M', ['thickener'], 'water', 0.05, 0.5, 'synthetic', notes='Tạo trượt.'),
    v13('ing_bis_peg18_methyl_ether_dimethyl_silane', 'Bis-PEG-18 methyl ether dimethyl silane', 'Bis-PEG-18 methyl ether dimethyl silane', 'Bis-PEG-18 Methyl Ether Dimethyl Silane', ['humectant', 'conditioning'], 'water', 0.5, 3, 'synthetic', notes='Silicone tan nước.'),
    v13('ing_c18_38_alkyl_hydroxystearoyl_stearate', 'C18-38 alkyl hydroxystearoyl stearat', 'C18-38 alkyl hydroxystearoyl stearate', 'C18-38 Alkyl Hydroxystearoyl Stearate', ['emollient', 'thickener'], 'oil', 1, 5, 'synthetic', notes='Làm mềm, tạo cấu trúc.'),
    v13('ing_polyquaternium_47', 'Polyquaternium-47', 'Polyquaternium-47', 'Polyquaternium-47', ['conditioning'], 'water', 0.5, 3, 'synthetic', notes='Polymer cation tạo màng.'),
    v13('ing_trideceth_5', 'Trideceth-5', 'Trideceth-5', 'Trideceth-5', ['emulsifier'], 'water', 0.5, 5, 'synthetic', notes='Nhũ hoá.'),
    v13('ing_c11_15_pareth_7', 'C11-15 pareth-7', 'C11-15 pareth-7', 'C11-15 Pareth-7', ['emulsifier', 'surfactant'], 'water', 0.5, 5, 'synthetic', notes='Nhũ hoá, làm sạch.'),
    v13('ing_sweet_orange_fruit_extract', 'Chiết xuất quả cam ngọt', 'Sweet orange fruit extract', 'Citrus Aurantium Dulcis Fruit Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Chiết xuất trái cây.'),
    v13('ing_diethylhexyl_sodium_sulfosuccinate', 'Diethylhexyl natri sulfosuccinat', 'Diethylhexyl sodium sulfosuccinate', 'Diethylhexyl Sodium Sulfosuccinate', ['surfactant'], 'water', 0.1, 2, 'synthetic', notes='Chất làm ướt.'),
    v13('ing_diisostearoyl_pg3_dimer_dilinoleate', 'Diisostearoyl polyglyceryl-3 dimer dilinoleat', 'Diisostearoyl polyglyceryl-3 dimer dilinoleate', 'Diisostearoyl Polyglyceryl-3 Dimer Dilinoleate', ['emulsifier'], 'oil', 1, 4, 'plant_derived_modified', notes='Nhũ hoá W/O.'),
    v13('ing_pca_glyceryl_oleate', 'PCA glyceryl oleat', 'PCA glyceryl oleate', 'PCA Glyceryl Oleate', ['emollient'], 'oil', 0.5, 3, 'plant_derived_modified', notes='Làm mềm.'),
    v13('ing_ppg3_benzyl_ether_myristate', 'PPG-3 benzyl ether myristat', 'PPG-3 benzyl ether myristate', 'PPG-3 Benzyl Ether Myristate', ['emollient', 'solvent'], 'oil', 1, 10, 'synthetic', notes='Hoà tan.'),
    v13('ing_sodium_laureth12_sulfate', 'Natri laureth-12 sulfat', 'Sodium laureth-12 sulfate', 'Sodium Laureth-12 Sulfate', ['surfactant'], 'water', 3, 15, 'synthetic', notes='Anion dịu.'),
    v13('ing_ammonium_laureth_sulfate', 'Amoni laureth sulfat', 'Ammonium laureth sulfate', 'Ammonium Laureth Sulfate', ['surfactant'], 'water', 5, 15, 'synthetic', notes='Dầu gội; pH dưới 7.'),
    v13('ing_sodium_myreth_sulfate', 'Natri myreth sulfat', 'Sodium myreth sulfate', 'Sodium Myreth Sulfate', ['surfactant'], 'water', 5, 15, 'synthetic', notes='Anion.'),
    v13('ing_steareth_30', 'Steareth-30', 'Steareth-30', 'Steareth-30', ['emulsifier'], 'oil', 0.5, 3, 'synthetic', notes='Nhũ hoá O/W.'),
    v13('ing_peg8_laurate', 'PEG-8 laurat', 'PEG-8 laurate', 'PEG-8 Laurate', ['emulsifier'], 'water', 0.5, 3, 'plant_derived_modified', notes='Nhũ hoá.'),
    v13('ing_sea_mud_extract', 'Chiết xuất bùn biển', 'Sea mud extract', 'Maris Limus Extract', ['botanical_extract'], 'water', 0.5, 5, 'mineral', notes='Khoáng chất.'),
    v13('ing_ceteareth_30', 'Ceteareth-30', 'Ceteareth-30', 'Ceteareth-30', ['emulsifier'], 'oil', 0.5, 3, 'plant_derived_modified', notes='Nhũ hoá O/W.'),
    v13('ing_hydrochloric_acid', 'Axit clohydric (loãng)', 'Hydrochloric acid', 'Hydrochloric Acid', ['ph_adjuster'], 'water', 0.01, 0.5, 'synthetic', notes='Chỉnh pH; dạng đậm đặc ăn mòn, chỉ dùng dung dịch loãng.'),
    v13('ing_polyquaternium_73', 'Polyquaternium-73', 'Polyquaternium-73', 'Polyquaternium-73', ['conditioning'], 'water', 0.5, 3, 'synthetic', notes='Polymer cation.'),
    v13('ing_sodium_coceth_sulfate', 'Natri coceth sulfat', 'Sodium coceth sulfate', 'Sodium Coceth Sulfate', ['surfactant'], 'water', 5, 15, 'plant_derived_modified', notes='Anion.'),
    v13('ing_thermus_ferment', 'Dịch lên men Thermus thermophilus', 'Thermus thermophilus ferment', 'Thermus Thermophillus Ferment', ['antioxidant'], 'water', 0.5, 3, 'fermented', notes='Chống oxy hoá.'),
    v13('ing_hco_dimer_dilinoleate', 'Dầu thầu dầu hydro hoá dimer dilinoleat', 'Hydrogenated castor oil dimer dilinoleate', 'Hydrogenated Castor Oil Dimer Dilinoleate', ['emollient'], 'oil', 1, 10, 'plant_derived_modified', notes='Tạo bóng son.'),
    v13('ing_cationic_oxidized_starch', 'Tinh bột cation oxy hoá', 'Hydroxypropyl oxidized starch PG-trimonium chloride', 'Hydroxypropyl Oxidized Starch PG-Trimonium Chloride', ['conditioning'], 'water', 0.5, 3, 'plant_derived_modified', notes='Tinh bột cation dưỡng.'),
    v13('ing_oleth_2', 'Oleth-2', 'Oleth-2', 'Oleth-2', ['emulsifier'], 'oil', 0.5, 3, 'plant_derived_modified', notes='Nhũ hoá W/O.'),
    v13('ing_trimethylsiloxyphenyl_dimethicone', 'Trimethylsiloxyphenyl dimethicone', 'Trimethylsiloxyphenyl dimethicone', 'Trimethylsiloxyphenyl Dimethicone', ['emollient'], 'oil', 1, 5, 'synthetic', notes='Tạo bóng.'),
    v13('ing_hydrogenated_microcrystalline_wax', 'Sáp vi tinh thể hydro hoá', 'Hydrogenated microcrystalline wax', 'Hydrogenated Microcrystalline Wax', ['wax'], 'oil', 1, 10, 'mineral', notes='Sáp khoáng.'),
    v13('ing_c11_15_pareth_9', 'C11-15 pareth-9', 'C11-15 pareth-9', 'C11-15 Pareth-9', ['surfactant'], 'water', 0.5, 5, 'synthetic', notes='Làm sạch.'),
    v13('ing_polyacrylic_acid', 'Axit polyacrylic', 'Polyacrylic acid', 'Polyacrylic Acid', ['thickener'], 'water', 0.2, 1, 'synthetic', notes='Làm đặc, cần trung hoà.'),
    v13('ing_methyl_cocoate', 'Methyl cocoat', 'Methyl cocoate', 'Methyl Cocoate', ['emollient'], 'oil', 1, 10, 'plant_derived_modified', notes='Ester làm mềm.'),
    v13('ing_sodium_trideceth_sulfate', 'Natri trideceth sulfat', 'Sodium trideceth sulfate', 'Sodium Trideceth Sulfate', ['surfactant'], 'water', 5, 15, 'synthetic', notes='Anion.'),
    v13('ing_stearyl_dimethicone', 'Stearyl dimethicone', 'Stearyl dimethicone', 'Stearyl Dimethicone', ['emollient', 'wax'], 'oil', 1, 5, 'synthetic', notes='Silicone sáp.'),
    v13('ing_ceteareth_6', 'Ceteareth-6', 'Ceteareth-6', 'Ceteareth-6', ['emulsifier'], 'oil', 0.5, 3, 'plant_derived_modified', notes='Nhũ hoá.'),
    v13('ing_peg120_methyl_glucose_trioleate', 'PEG-120 methyl glucose trioleat', 'PEG-120 methyl glucose trioleate', 'PEG-120 Methyl Glucose Trioleate', ['thickener'], 'water', 0.5, 3, 'plant_derived_modified', notes='Làm đặc hệ tạo bọt (dạng lỏng).'),
    v13('ing_sodium_thiosulfate', 'Natri thiosulfat', 'Sodium thiosulfate', 'Sodium Thiosulfate', ['antioxidant'], 'water', 0.01, 0.5, 'mineral', notes='Khử clo trong nước.'),
    v13('ing_steareth_200', 'Steareth-200', 'Steareth-200', 'Steareth-200', ['thickener'], 'water', 0.5, 2, 'synthetic', notes='Làm đặc hệ tạo bọt.'),
    v13('ing_trilaureth4_phosphate', 'Trilaureth-4 phosphat', 'Trilaureth-4 phosphate', 'Trilaureth-4 Phosphate', ['emulsifier'], 'oil', 1, 3, 'synthetic', notes='Nhũ hoá anion.'),
    v13('ing_decyl_alcohol', 'Decyl alcohol', 'Decyl alcohol', 'Decyl Alcohol', ['emollient'], 'oil', 0.5, 3, 'plant_derived_modified', notes='Rượu béo làm mềm.'),
    v13('ing_ethyl_trisiloxane', 'Ethyl trisiloxane', 'Ethyl trisiloxane', 'Ethyl Trisiloxane', ['emollient', 'solvent'], 'oil', 1, 15, 'synthetic', notes='Silicone bay hơi.'),
    v13('ing_lauramide_mea', 'Lauramide MEA', 'Lauramide MEA', 'Lauramide MEA', ['surfactant', 'thickener'], 'water', 1, 4, 'plant_derived_modified', notes='Tăng bọt, làm đặc.'),
    v13('ing_pg10_oleate', 'Polyglyceryl-10 oleat', 'Polyglyceryl-10 oleate', 'Polyglyceryl-10 Oleate', ['emulsifier'], 'cool_down', 1, 5, 'plant_derived_modified', notes='Hoà tan.'),
    v13('ing_sodium_myristate', 'Natri myristat', 'Sodium myristate', 'Sodium Myristate', ['surfactant'], 'solid', 5, 30, 'plant_derived_modified', notes='Xà phòng.'),
    v13('ing_sodium_oleth_sulfate', 'Natri oleth sulfat', 'Sodium oleth sulfate', 'Sodium Oleth Sulfate', ['surfactant'], 'water', 5, 15, 'synthetic', notes='Anion.'),
    v13('ing_beheneth_25', 'Beheneth-25', 'Beheneth-25', 'Beheneth-25', ['emulsifier'], 'oil', 0.5, 3, 'plant_derived_modified', notes='Nhũ hoá.'),
    v13('ing_isostearyl_neopentanoate', 'Isostearyl neopentanoat', 'Isostearyl neopentanoate', 'Isostearyl Neopentanoate', ['emollient'], 'oil', 1, 10, 'synthetic', notes='Ester làm mềm.'),
    v13('ing_cetyl_betaine', 'Cetyl betain', 'Cetyl betaine', 'Cetyl Betaine', ['surfactant'], 'water', 1, 5, 'synthetic', notes='Lưỡng tính.'),
    v13('ing_glucose_oxidase', 'Glucose oxidase (enzyme)', 'Glucose oxidase', 'Glucose Oxidase', ['preservative_booster'], 'cool_down', 0.001, 0.05, 'fermented', notes='Một phần của hệ bảo quản enzyme; không đủ làm chất bảo quản chính.'),
    v13('ing_vegetable_protein_silanetriol', 'Protein thực vật gắn silan', 'Hydrolyzed vegetable protein PG-propyl silanetriol', 'Hydrolyzed Vegetable Protein PG-Propyl Silanetriol', ['conditioning'], 'water', 0.5, 3, 'plant_derived_modified', notes='Phục hồi tóc.'),
    v13('ing_oyster_shell_extract', 'Chiết xuất vỏ hàu', 'Oyster shell extract', 'Ostrea Shell Extract', ['active'], 'water', 0.1, 3, 'animal', notes='Khoáng.'),
    v13('ing_quartz', 'Bột thạch anh', 'Quartz', 'Quartz', ['exfoliant'], 'solid', 1, 10, 'mineral', notes='Hạt mài; tránh hít bụi silica tinh thể.'),
    v13('ing_cotton_flower_extract', 'Chiết xuất hoa bông', 'Cotton flower extract', 'Gossypium Herbaceum Flower Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Giữ ẩm.'),
    v13('ing_neem_flower_extract', 'Chiết xuất hoa neem', 'Neem flower extract', 'Melia Azadirachta Flower Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Làm dịu.'),
    v13('ing_potato_starch_dodecenylsuccinate', 'Tinh bột khoai tây tạo bọt', 'Sodium hydrolyzed potato starch dodecenylsuccinate', 'Sodium Hydrolyzed Potato Starch Dodecenylsuccinate', ['surfactant'], 'water', 1, 5, 'plant_derived_modified', notes='Ổn định bọt.'),
    v13('ing_sodium_methyl_palmitate_sulfonate', 'Natri methyl palmitat sulfonat', 'Sodium methyl palmitate sulfonate', 'Sodium Methyl Palmitate Sulfonate', ['surfactant'], 'water', 3, 15, 'plant_derived_modified', notes='Anion.'),
    v13('ing_buteth_3', 'Buteth-3', 'Buteth-3', 'Buteth-3', ['solvent'], 'water', 1, 5, 'synthetic', notes='Dung môi.'),
    v13('ing_glyceryl_polyacrylate', 'Glyceryl polyacrylat', 'Glyceryl polyacrylate', 'Glyceryl Polyacrylate', ['humectant', 'thickener'], 'water', 0.5, 3, 'synthetic', notes='Polymer giữ ẩm.'),
    v13('ing_c30_45_silsesquioxane', 'Nhựa silicone C30-45', 'C30-45 alkyldimethylsilyl polypropylsilsesquioxane', 'C30-45 Alkyldimethylsilyl Polypropylsilsesquioxane', ['thickener'], 'oil', 1, 10, 'synthetic', notes='Tạo màng lâu trôi.'),
    v13('ing_coccinia_extract', 'Chiết xuất quả bầu dại', 'Coccinia fruit extract', 'Coccinia Indica Fruit Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Thường phối chiết xuất cà tím, nghệ.'),
    v13('ing_sodium_methyltaurate', 'Natri methyltaurat', 'Sodium methyltaurate', 'Sodium Methyltaurate', ['humectant'], 'water', 0.1, 1, 'synthetic', notes='Dưỡng ẩm.'),
    v13('ing_cationic_lemon_protein', 'Protein chanh cation', 'Hydroxypropyltrimonium lemon protein', 'Hydroxypropyltrimonium Lemon Protein', ['conditioning', 'humectant'], 'water', 0.5, 3, 'plant_derived_modified', notes='Giữ ẩm.'),
    v13('ing_orchid_extract', 'Chiết xuất hoa lan', 'Orchid flower extract', 'Orchis Mascula Flower Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Làm dịu.'),
    v13('ing_peg2_oleamine', 'PEG-2 oleamine', 'PEG-2 oleamine', 'PEG-2 Oleamine', ['emulsifier'], 'oil', 0.5, 3, 'synthetic', notes='Nhũ hoá.'),
    v13('ing_copper_sulfate', 'Đồng sulfat', 'Copper sulfate', 'Copper Sulfate', ['active'], 'water', 0.01, 0.1, 'mineral', notes='Khoáng đồng kháng khuẩn nhẹ; dùng nồng độ rất thấp.'),
    v13('ing_oxothiazolidine', 'Oxothiazolidine', 'Oxothiazolidine', 'Oxothiazolidine', ['antioxidant'], 'water', 0.1, 1, 'synthetic', notes='Chống oxy hoá.'),
    v13('ing_quaternium_95', 'Quaternium-95', 'Quaternium-95', 'Quaternium-95', ['conditioning'], 'water', 0.2, 2, 'synthetic', notes='Dưỡng tóc.'),
    v13('ing_undeceth_5', 'Undeceth-5', 'Undeceth-5', 'Undeceth-5', ['surfactant'], 'water', 0.5, 3, 'synthetic', notes='Làm ướt.'),
    v13('ing_vanillyl_butyl_ether', 'Vanillyl butyl ether (tạo ấm)', 'Vanillyl butyl ether', 'Vanillyl Butyl Ether', ['active'], 'cool_down', 0.05, 0.5, 'synthetic', notes='Tạo cảm giác ấm; tránh mắt.'),
    v13('ing_taro_root_extract', 'Chiết xuất củ khoai môn', 'Taro root extract', 'Colocasia Antiquorum Root Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Giữ ẩm.'),
    v13('ing_embelia_extract', 'Chiết xuất quả chua ngút', 'Embelia fruit extract', 'Embelia Ribes Fruit Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Chiết xuất.'),
    v13('ing_lauryl_methyl_gluceth10_hpdc', 'Glucoside cation giữ ẩm', 'Lauryl methyl gluceth-10 hydroxypropyldimonium chloride', 'Lauryl Methyl Gluceth-10 Hydroxypropyldimonium Chloride', ['conditioning', 'humectant'], 'water', 0.5, 3, 'synthetic', notes='Giữ ẩm cation.'),
    v13('ing_manganese_sulfate', 'Mangan sulfat', 'Manganese sulfate', 'Manganese Sulfate', ['active'], 'water', 0.01, 0.1, 'mineral', notes='Khoáng chất vi lượng.'),
    v13('ing_pg2_oleyl_ether', 'Polyglyceryl-2 oleyl ether', 'Polyglyceryl-2 oleyl ether', 'Polyglyceryl-2 Oleyl Ether', ['emulsifier'], 'oil', 1, 4, 'plant_derived_modified', notes='Nhũ hoá.'),
    v13('ing_pg4_oleyl_ether', 'Polyglyceryl-4 oleyl ether', 'Polyglyceryl-4 oleyl ether', 'Polyglyceryl-4 Oleyl Ether', ['emulsifier'], 'oil', 1, 4, 'plant_derived_modified', notes='Hoà tan.'),
    v13('ing_polyurethane_33', 'Polyurethane-33', 'Polyurethane-33', 'Polyurethane-33', ['thickener'], 'water', 0.5, 3, 'synthetic', notes='Polymer tạo màng.'),
    v13('ing_silicone_quaternium_18', 'Silicone quaternium-18', 'Silicone quaternium-18', 'Silicone Quaternium-18', ['conditioning'], 'water', 0.2, 2, 'synthetic', notes='Silicone cation.'),
    v13('ing_sodium_cholate', 'Natri cholat', 'Sodium cholate', 'Sodium Cholate', ['surfactant'], 'water', 0.05, 0.5, 'animal', notes='Muối mật tăng thấm.'),
    v13('ing_triethoxysilylethyl_dimethicone', 'Silicone xử lý bột (triethoxysilylethyl)', 'Triethoxysilylethyl polydimethylsiloxyethyl dimethicone', 'Triethoxysilylethyl Polydimethylsiloxyethyl Dimethicone', ['thickener'], 'solid', 0.5, 3, 'synthetic', notes='Xử lý bề mặt bột.'),
    v13('ing_sodium_dtpmp', 'Natri DTPMP', 'Sodium diethylenetriamine pentamethylene phosphonate', 'Sodium Diethylenetriamine Pentamethylene Phosphonate', ['preservative_booster'], 'water', 0.05, 0.3, 'synthetic', notes='Tạo phức mạnh.'),
    v13('ing_sodium_polyitaconate', 'Natri polyitaconat', 'Sodium polyitaconate', 'Sodium Polyitaconate', ['preservative_booster'], 'water', 0.05, 0.5, 'plant_derived_modified', notes='Tạo phức phân huỷ sinh học.'),
    v13('ing_sorbitan_oleate_decylglucoside_crosspolymer', 'Sorbitan oleat decylglucosid crosspolymer', 'Sorbitan oleate decylglucoside crosspolymer', 'Sorbitan Oleate Decylglucoside Crosspolymer', ['thickener', 'emulsifier'], 'water', 0.5, 3, 'plant_derived_modified', notes='Làm đặc hệ rửa.'),
    v13('ing_disodium_ricinoleamido_mea_sulfosuccinate', 'Dinatri ricinoleamido MEA-sulfosuccinat', 'Disodium ricinoleamido MEA-sulfosuccinate', 'Disodium Ricinoleamido MEA-Sulfosuccinate', ['surfactant'], 'water', 2, 10, 'plant_derived_modified', notes='Chất làm sạch dịu.'),
    v13('ing_polyvinylcaprolactam', 'Polyvinylcaprolactam', 'Polyvinylcaprolactam', 'Polyvinylcaprolactam', ['conditioning'], 'water', 1, 5, 'synthetic', notes='Polymer tạo nếp tóc.'),
    v13('ing_american_palm_kernel_oil', 'Dầu nhân cọ Mỹ', 'American oil palm kernel oil', 'Elaeis Oleifera Kernel Oil', ['emollient'], 'oil', 1, 15, 'plant', notes='Dưỡng tóc.'),
    v13('ing_isocetyl_stearoyl_stearate', 'Isocetyl stearoyl stearat', 'Isocetyl stearoyl stearate', 'Isocetyl Stearoyl Stearate', ['emollient'], 'oil', 1, 10, 'synthetic', notes='Làm mềm đặc.'),
    v13('ing_hydrogenated_polycyclopentadiene', 'Polycyclopentadien hydro hoá', 'Hydrogenated polycyclopentadiene', 'Hydrogenated Polycyclopentadiene', ['thickener'], 'oil', 1, 10, 'synthetic', notes='Nhựa tạo màng, độ bóng.'),
    v13('ing_glycol_montanate', 'Glycol montanat', 'Glycol montanate', 'Glycol Montanate', ['wax'], 'oil', 0.5, 3, 'synthetic', notes='Sáp ổn định.'),
    v13('ing_c12_13_pareth_3', 'C12-13 pareth-3', 'C12-13 pareth-3', 'C12-13 Pareth-3', ['emulsifier'], 'oil', 1, 5, 'synthetic', notes='Nhũ hoá.'),
    v13('ing_ceteareth_7', 'Ceteareth-7', 'Ceteareth-7', 'Ceteareth-7', ['emulsifier'], 'oil', 1, 4, 'plant_derived_modified', notes='Nhũ hoá.'),
    v13('ing_peg10_soy_sterol', 'PEG-10 sterol đậu nành', 'PEG-10 soy sterol', 'PEG-10 Soy Sterol', ['emulsifier'], 'oil', 1, 4, 'plant_derived_modified', notes='Nhũ hoá.'),
    v13('ing_peg60_glyceryl_isostearate', 'PEG-60 glyceryl isostearat', 'PEG-60 glyceryl isostearate', 'PEG-60 Glyceryl Isostearate', ['emulsifier'], 'water', 1, 5, 'synthetic', notes='Hoà tan.'),
    v13('ing_peg30_glyceryl_cocoate', 'PEG-30 glyceryl cocoat', 'PEG-30 glyceryl cocoate', 'PEG-30 Glyceryl Cocoate', ['emulsifier', 'emollient'], 'water', 1, 5, 'plant_derived_modified', notes='Làm mềm tan nước.'),
    v13('ing_sorbeth230_tetraoleate', 'Sorbeth-230 tetraoleat', 'Sorbeth-230 tetraoleate', 'Sorbeth-230 Tetraoleate', ['thickener'], 'water', 0.5, 3, 'synthetic', notes='Làm đặc chất tẩy rửa.'),
    v13('ing_myreth3_myristate', 'Myreth-3 myristat', 'Myreth-3 myristate', 'Myreth-3 Myristate', ['emollient'], 'oil', 1, 5, 'synthetic', notes='Làm mềm.'),
    v13('ing_lauryl_pg3_pdms_dimethicone', 'Silicone nhũ hoá W/O (lauryl polyglyceryl-3)', 'Lauryl polyglyceryl-3 polydimethylsiloxyethyl dimethicone', 'Lauryl Polyglyceryl-3 Polydimethylsiloxyethyl Dimethicone', ['emulsifier'], 'oil', 1, 4, 'synthetic', notes='Nhũ hoá W/O.'),
    v13('ing_sodium_cocoaspartamide', 'Natri diethylaminopropyl cocoaspartamid', 'Sodium diethylaminopropyl cocoaspartamide', 'Sodium Diethylaminopropyl Cocoaspartamide', ['surfactant', 'conditioning'], 'water', 1, 5, 'plant_derived_modified', notes='Làm sạch dịu, dưỡng tóc.'),
    v13('ing_isostearamide_mipa', 'Isostearamide MIPA', 'Isostearamide MIPA', 'Isostearamide MIPA', ['surfactant', 'thickener'], 'water', 1, 4, 'plant_derived_modified', notes='Tăng bọt.'),
    v13('ing_peg15_cocopolyamine', 'PEG-15 cocopolyamine', 'PEG-15 cocopolyamine', 'PEG-15 Cocopolyamine', ['emulsifier', 'conditioning'], 'water', 0.5, 3, 'plant_derived_modified', notes='Chống tĩnh điện tóc.'),
    v13('ing_c10_40_isoalkylamidopropyl_ethosulfate', 'Chất dưỡng tóc cation C10-40', 'C10-40 isoalkylamidopropylethyldimonium ethosulfate', 'C10-40 Isoalkylamidopropylethyldimonium Ethosulfate', ['conditioning'], 'water', 0.5, 3, 'synthetic', notes='Dưỡng tóc cation.'),
    v13('ing_n_hydroxysuccinimide', 'N-hydroxysuccinimid', 'N-hydroxysuccinimide', 'N-Hydroxysuccinimide', ['active'], 'water', 0.1, 0.5, 'synthetic', notes='Quảng bá giảm thâm quầng mắt.'),
    v13('ing_strawberry_juice', 'Nước ép dâu tây', 'Strawberry juice', 'Fragaria Ananassa Fruit Juice', ['botanical_extract'], 'water', 0.5, 5, 'plant', notes='Dễ hỏng.'),
    v13('ing_wheat_sprout_extract', 'Chiết xuất mầm lúa mì', 'Wheat sprout extract', 'Triticum Vulgare Sprout Extract', ['botanical_extract'], 'water', 0.1, 3, 'plant', notes='Có gluten.', allergens=['gluten']),
    v13('ing_dimethyl_mea', 'Dimethyl MEA (DMAE)', 'Dimethyl MEA', 'Dimethyl MEA', ['ph_adjuster', 'active'], 'water', 0.1, 1, 'synthetic', notes='Chất đệm; quảng bá săn chắc tức thì.'),
    v13('ing_ethyl_stearate', 'Ethyl stearat', 'Ethyl stearate', 'Ethyl Stearate', ['emollient'], 'oil', 1, 10, 'plant_derived_modified', notes='Làm mềm.'),
    v13('ing_deceth_8', 'Deceth-8', 'Deceth-8', 'Deceth-8', ['surfactant'], 'water', 0.5, 5, 'synthetic', notes='Làm ướt.'),
    v13('ing_trideceth_8', 'Trideceth-8', 'Trideceth-8', 'Trideceth-8', ['emulsifier'], 'water', 0.5, 5, 'synthetic', notes='Nhũ hoá.'),
    v13('ing_c20_40_pareth_10', 'C20-40 pareth-10', 'C20-40 pareth-10', 'C20-40 Pareth-10', ['emulsifier'], 'oil', 1, 4, 'synthetic', notes='Nhũ hoá sáp.'),
    v13('ing_c9_11_pareth_8', 'C9-11 pareth-8', 'C9-11 pareth-8', 'C9-11 Pareth-8', ['surfactant'], 'water', 0.5, 5, 'synthetic', notes='Làm ướt, làm sạch.'),
    v13('ing_c12_20_acid_peg8_ester', 'C12-20 acid PEG-8 ester', 'C12-20 acid PEG-8 ester', 'C12-20 Acid PEG-8 Ester', ['emulsifier'], 'oil', 1, 5, 'synthetic', notes='Nhũ hoá.'),
    v13('ing_polyquaternium_70', 'Polyquaternium-70', 'Polyquaternium-70', 'Polyquaternium-70', ['conditioning'], 'water', 0.1, 1, 'synthetic', notes='Polymer cation.'),
]
ingredients += V32
ING.update({i["id"]: i for i in V32})
warnings += [
    w("wrn_i_hexyl_nicotinate", "ingredient", "ing_hexyl_nicotinate", "warning", "dosage",
      "Hexyl nicotinat: gây nóng đỏ mạnh; không quá 0,1%, tránh mắt, da tổn thương, không dùng cho trẻ em.", ["src_opencosmetic_editorial"]),
    w("wrn_i_aluminum_chloride", "ingredient", "ing_aluminum_chloride", "warning", "usage",
      "Nhôm clorua: rất axit, dễ gây rát; chỉ bôi lên da khô, nguyên vẹn vào buổi tối; không dùng sau khi cạo, tẩy lông; tránh dính vải (có thể làm hỏng sợi).",
      ["src_opencosmetic_editorial"]),
]
# v3.3: long não (camphor) kèm cảnh báo.
V33 = [
    v13('ing_camphor', 'Long não (camphor)', 'Camphor', 'Camphor', ['active', 'fragrance'], 'oil', 0.1, 3, 'plant_or_synthetic', notes='Tạo cảm giác mát rồi ấm, giảm ngứa; hoà tan trong pha dầu hoặc cồn. Độc khi nuốt; không dùng cho trẻ nhỏ, không bôi lên da tổn thương hay gần mũi trẻ em.'),
]
for _i, _s in zip(V33, [['src_cosing']]):
    _i['source_ids'] = _s
ingredients += V33
ING.update({i["id"]: i for i in V33})
warnings += [
    w("wrn_i_camphor", "ingredient", "ing_camphor", "danger", "usage",
      "Long não: độc khi nuốt và có thể gây co giật ở trẻ nhỏ; không dùng cho trẻ dưới 2 tuổi, không bôi gần mũi trẻ em hoặc lên da tổn thương; giữ dưới 3% trong sản phẩm tự làm.",
      ["src_opencosmetic_editorial"]),
]








ORIGIN_V12 = {"ing_sodium_hyaluronate": "fermented", "ing_propanediol": "fermented", "ing_butylene_glycol": "synthetic",
              "ing_sodium_pca": "plant_or_synthetic", "ing_urea": "synthetic", "ing_allantoin": "synthetic", "ing_betaine": "plant",
              "ing_squalane": "plant_derived_modified", "ing_cct": "plant_derived_modified", "ing_ipm": "plant_derived_modified",
              "ing_coco_caprylate": "plant_derived_modified", "ing_dimethicone": "synthetic", "ing_cetyl_alcohol": "plant_derived_modified",
              "ing_stearic_acid": "plant", "ing_glyceryl_stearate": "plant_derived_modified", "ing_glyceryl_stearate_citrate": "plant_derived_modified",
              "ing_montanov68_blend": "plant_derived_modified", "ing_polysorbate20": "plant_derived_modified", "ing_hec": "plant_derived_modified",
              "ing_carbomer": "synthetic", "ing_sclerotium": "fermented", "ing_kaolin": "mineral", "ing_sci": "plant_derived_modified",
              "ing_coco_glucoside": "plant_derived_modified", "ing_lauryl_glucoside": "plant_derived_modified", "ing_sodium_chloride": "mineral",
              "ing_lactic_acid": "fermented", "ing_sodium_hydroxide": "mineral", "ing_disodium_edta": "synthetic", "ing_sodium_phytate": "plant",
              "ing_benzyl_alcohol": "synthetic", "ing_dehydroacetic_acid": "synthetic", "ing_chlorphenesin": "synthetic",
              "ing_caprylyl_glycol": "plant_or_synthetic", "ing_hexanediol": "synthetic", "ing_gluconolactone": "fermented",
              "ing_ascorbic_acid": "synthetic", "ing_salicylic_acid": "synthetic", "ing_alpha_arbutin": "synthetic", "ing_arbutin": "synthetic",
              "ing_adenosine": "synthetic", "ing_retinol": "synthetic"}

def _lim(id, ing_id, jur, ref, pt, mx, src, basis="as_is", factor=1.0, cond=None, note=None):
    return {"id": id, "ingredient_id": ing_id, "jurisdiction": jur, "ref": ref, "product_type": pt, "max_pct": mx,
            "basis": basis, "acid_factor": factor, "conditions": cond, "source_id": src, "note": note}
ASEAN_NOTE = "Theo ACD (cùng mức với EU cho chất này); kiểm tra bản sửa đổi mới nhất của ASEAN trước khi duyệt."
for jur, src, pre in (("EU", "src_eu_annex_v", "Annex V"), ("ASEAN", "src_asean_annex_vi", "Annex VI")):
    sfx = "" if jur == "EU" else "_asean"
    note = None if jur == "EU" else ASEAN_NOTE
    regulatory_limits += [
        _lim("lim_benzyl_alcohol" + sfx, "ing_benzyl_alcohol", jur, pre + "/34" if jur == "EU" else pre, "all", 1.0, src, note=note),
        _lim("lim_dha" + sfx, "ing_dehydroacetic_acid", jur, pre + "/13" if jur == "EU" else pre, "all", 0.6, src,
             cond="Không dùng trong bình xịt (aerosol).", note=note),
        _lim("lim_chlorphenesin" + sfx, "ing_chlorphenesin", jur, pre + "/50" if jur == "EU" else pre, "all", 0.3, src, note=note),
    ]
regulatory_limits += [
    _lim("lim_salicylic", "ing_salicylic_acid", "EU", "Annex III/98", "all", 2.0, "src_eu_annex_iii",
         cond="3,0% với sản phẩm tóc rửa trôi; 0,5% nếu dùng làm chất bảo quản (Annex V/3). Không dùng cho trẻ dưới 3 tuổi trừ dầu gội."),
    _lim("lim_salicylic_asean", "ing_salicylic_acid", "ASEAN", "Annex III", "all", 2.0, "src_asean_annex_vi",
         cond="3,0% với sản phẩm tóc rửa trôi.", note=ASEAN_NOTE),
    _lim("lim_retinol", "ing_retinol", "EU", "Annex III (Reg. 2024/996)", "all", 0.3, "src_eu_2024_996",
         cond="Tính theo retinol tương đương; 0,05% với sữa dưỡng thể."),
    _lim("lim_alpha_arbutin", "ing_alpha_arbutin", "EU", "Annex III (Reg. 2024/996)", "leave_on", 2.0, "src_eu_2024_996",
         cond="2% với kem mặt; 0,5% với sữa dưỡng thể."),
]
# v1.7: giới hạn chất bảo quản mới (EU Phụ lục V, ASEAN Phụ lục VI cùng mức). acid_factor quy muối/este về axit.
for jur, src, pre in (("EU", "src_eu_annex_v", "Annex V"), ("ASEAN", "src_asean_annex_vi", "Annex VI")):
    sfx = "" if jur == "EU" else "_asean"
    note = None if jur == "EU" else ASEAN_NOTE
    r = (lambda n: pre + "/" + n) if jur == "EU" else (lambda n: pre)
    regulatory_limits += [
        _lim("lim_benzoic_acid_rinse" + sfx, "ing_benzoic_acid", jur, r("1"), "rinse_off", 2.5, src, "as_acid", 1.0,
             cond="1,7% với sản phẩm răng miệng.", note=note),
        _lim("lim_benzoic_acid_leave" + sfx, "ing_benzoic_acid", jur, r("1"), "leave_on", 0.5, src, "as_acid", 1.0, note=note),
        _lim("lim_sorbic_acid" + sfx, "ing_sorbic_acid", jur, r("4"), "all", 0.6, src, "as_acid", 1.0, note=note),
        _lim("lim_potassium_benzoate" + sfx, "ing_potassium_benzoate", jur, r("1a"), "all", 0.5, src, "as_acid", round(122.12 / 160.21, 3),
             cond="Cộng dồn với các benzoat khác.", note=note),
        _lim("lim_sodium_dehydroacetate" + sfx, "ing_sodium_dehydroacetate", jur, r("13"), "all", 0.6, src, "as_acid", round(168.15 / 190.13, 3),
             cond="Không dùng trong bình xịt (aerosol).", note=note),
        _lim("lim_methylparaben" + sfx, "ing_methylparaben", jur, r("12"), "all", 0.4, src, "as_acid", round(138.12 / 152.15, 3),
             cond="Tổng các paraben tối đa 0,8% (tính theo axit).", note=note),
        _lim("lim_ethylparaben" + sfx, "ing_ethylparaben", jur, r("12"), "all", 0.4, src, "as_acid", round(138.12 / 166.17, 3),
             cond="Tổng các paraben tối đa 0,8% (tính theo axit).", note=note),
    ]
# v1.8: giới hạn chất dưỡng tóc cation (Phụ lục III), chất bảo quản và chống gàu (Phụ lục V); ASEAN cùng mức.
for jur, src, pre, src3, pre3 in (("EU", "src_eu_annex_v", "Annex V", "src_eu_annex_iii", "Annex III"),
                                  ("ASEAN", "src_asean_annex_vi", "Annex VI", "src_asean_annex_vi", "Annex III")):
    sfx = "" if jur == "EU" else "_asean"
    note = None if jur == "EU" else ASEAN_NOTE
    r = (lambda n: pre + "/" + n) if jur == "EU" else (lambda n: pre)
    r3 = (lambda n: pre3 + "/" + n) if jur == "EU" else (lambda n: pre3)
    regulatory_limits += [
        _lim("lim_ctac_rinse" + sfx, "ing_cetrimonium_chloride", jur, r3("286"), "rinse_off", 2.5, src3,
             cond="Sản phẩm tóc rửa trôi; cộng dồn với steartrimonium clorua. Khi làm chất bảo quản: 0,1% (Phụ lục V/44).", note=note),
        _lim("lim_ctac_leave" + sfx, "ing_cetrimonium_chloride", jur, r3("286"), "leave_on", 1.0, src3,
             cond="Sản phẩm lưu trên tóc 1%, lưu trên mặt 0,5%; cộng dồn với steartrimonium clorua.", note=note),
        _lim("lim_btac_rinse" + sfx, "ing_behentrimonium_chloride", jur, r3("287"), "rinse_off", 5.0, src3,
             cond="Sản phẩm tóc rửa trôi; cộng dồn với cetrimonium, steartrimonium clorua.", note=note),
        _lim("lim_btac_leave" + sfx, "ing_behentrimonium_chloride", jur, r3("287"), "leave_on", 3.0, src3,
             cond="Sản phẩm lưu trên tóc hoặc mặt; cộng dồn với cetrimonium, steartrimonium clorua.", note=note),
        _lim("lim_sodium_salicylate" + sfx, "ing_sodium_salicylate", jur, r("3"), "all", 0.5, src, "as_acid", round(138.12 / 160.10, 3),
             cond="Không dùng cho trẻ dưới 3 tuổi (trừ dầu gội), sản phẩm răng miệng, dạng xịt.", note=note),
        _lim("lim_propylparaben" + sfx, "ing_propylparaben", jur, r("12a"), "all", 0.14, src, "as_acid", round(138.12 / 180.20, 3),
             cond="Cộng với butylparaben; tổng các paraben 0,8%. Không dùng cho sản phẩm lưu trên vùng quấn tã trẻ dưới 3 tuổi.", note=note),
        _lim("lim_piroctone_rinse" + sfx, "ing_piroctone_olamine", jur, r("35"), "rinse_off", 1.0, src, note=note),
        _lim("lim_piroctone_leave" + sfx, "ing_piroctone_olamine", jur, r("35"), "leave_on", 0.5, src, note=note),
        _lim("lim_climbazole_rinse" + sfx, "ing_climbazole", jur, r("32"), "rinse_off", 0.5, src, cond="Dầu gội rửa trôi.", note=note),
        _lim("lim_climbazole_leave" + sfx, "ing_climbazole", jur, r("32"), "leave_on", 0.2, src, cond="Lotion tóc, kem mặt, sản phẩm chân.", note=note),
        _lim("lim_o_cymen_5_ol" + sfx, "ing_o_cymen_5_ol", jur, r("38"), "all", 0.1, src, note=note),
        _lim("lim_lae" + sfx, "ing_ethyl_lauroyl_arginate", jur, r("58"), "all", 0.4, src,
             cond="Nước súc miệng 0,15%. Không dùng cho trẻ dưới 10 tuổi, son môi, sản phẩm răng miệng khác, dạng xịt.", note=note),
    ]
# v2.1: amin trung hoà (Phụ lục III/62), chất bảo quản (Phụ lục V), retinyl palmitat (2024/996), chất lọc UV (Phụ lục VI, chỉ EU).
regulatory_limits += [
    _lim("lim_retinyl_palmitate", "ing_retinyl_palmitate", "EU", "Annex III (Reg. 2024/996)", "all", 0.3, "src_eu_2024_996", "as_acid", round(286.45 / 524.86, 3),
         cond="Tính theo retinol tương đương; lotion cơ thể 0,05%."),
]
for jur, src, pre, src3, pre3 in (("EU", "src_eu_annex_v", "Annex V", "src_eu_annex_iii", "Annex III"),
                                  ("ASEAN", "src_asean_annex_vi", "Annex VI", "src_asean_annex_vi", "Annex III")):
    sfx = "" if jur == "EU" else "_asean"
    note = None if jur == "EU" else ASEAN_NOTE
    r = (lambda n: pre + "/" + n) if jur == "EU" else (lambda n: pre)
    r3 = (lambda n: pre3 + "/" + n) if jur == "EU" else (lambda n: pre3)
    regulatory_limits += [
        _lim("lim_tea_leave" + sfx, "ing_triethanolamine", jur, r3("62"), "leave_on", 2.5, src3,
             cond="Không dùng với chất tạo nitrosamin; độ tinh khiết tối thiểu 99%, amin bậc hai tối đa 0,5%.", note=note),
        _lim("lim_butylparaben" + sfx, "ing_butylparaben", jur, r("12"), "all", 0.14, src, "as_acid", round(138.12 / 194.23, 3),
             cond="Cộng với propylparaben; tổng các paraben 0,8%. Không dùng cho sản phẩm lưu trên vùng quấn tã trẻ dưới 3 tuổi.", note=note),
        _lim("lim_ipbc_rinse" + sfx, "ing_ipbc", jur, r("56"), "rinse_off", 0.02, src,
             cond="Không dùng cho trẻ dưới 3 tuổi trừ sữa tắm, dầu gội.", note=note),
        _lim("lim_ipbc_leave" + sfx, "ing_ipbc", jur, r("56"), "leave_on", 0.01, src,
             cond="Lăn khử mùi 0,0075%; không dùng cho lotion, kem dưỡng thể, sản phẩm môi và răng miệng.", note=note),
        _lim("lim_mi_rinse" + sfx, "ing_methylisothiazolinone", jur, r("57"), "rinse_off", 0.0015, src,
             cond="Chỉ sản phẩm rửa trôi.", note=note),
        _lim("lim_chlorhexidine" + sfx, "ing_chlorhexidine_digluconate", jur, r("42"), "all", 0.3, src, "as_acid", round(505.45 / 897.76, 3),
             cond="Tính theo chlorhexidine.", note=note),
    ]
regulatory_limits += [
    _lim("lim_" + _id[4:], _id, "EU", "Annex VI/" + _ref, "all", _mx, "src_eu_annex_vi", cond=_cond)
    for _id, _ref, _mx, _cond in [
        ("ing_avobenzone", "8", 5.0, None),
        ("ing_octocrylene", "10", 10.0, "Xịt có khí đẩy 9%."),
        ("ing_ethylhexyl_salicylate", "20", 5.0, None),
        ("ing_homosalate", "3", 7.34, "Chỉ sản phẩm bôi mặt, trừ dạng xịt có khí đẩy."),
        ("ing_octinoxate", "12", 10.0, None),
        ("ing_ethylhexyl_triazone", "15", 5.0, None),
        ("ing_bemotrizinol", "25", 10.0, None),
        ("ing_dhhb", "28", 10.0, None),
        ("ing_iscotrizinol", "17", 10.0, None),
        ("ing_ensulizole", "6", 8.0, "Tính theo axit."),
        ("ing_benzophenone_4", "22", 5.0, "Tính theo axit."),
        ("ing_titanium_dioxide", "27", 25.0, "Dạng nano theo VI/27a; không dùng cho sản phẩm có thể hít vào phổi."),
        ("ing_zinc_oxide", "30", 25.0, "Không dùng cho sản phẩm có thể hít vào phổi."),
    ]
]
# v2.3: chất bảo quản Phụ lục V (EU, ASEAN) và chất lọc UV Phụ lục VI (EU).
for jur, src, pre in (("EU", "src_eu_annex_v", "Annex V"), ("ASEAN", "src_asean_annex_vi", "Annex VI")):
    sfx = "" if jur == "EU" else "_asean"
    note = None if jur == "EU" else ASEAN_NOTE
    r = (lambda n: pre + "/" + n) if jur == "EU" else (lambda n: pre)
    regulatory_limits += [
        _lim("lim_sodium_metabisulfite" + sfx, "ing_sodium_metabisulfite", jur, r("9"), "all", 0.2, src, "as_acid", round(2 * 64.07 / 190.11, 3),
             cond="Tính theo SO2 tự do.", note=note),
        _lim("lim_bac_leave" + sfx, "ing_benzalkonium_chloride", jur, r("54"), "leave_on", 0.1, src, note=note),
        _lim("lim_bac_rinse" + sfx, "ing_benzalkonium_chloride", jur, r("54") if jur == "ASEAN" else "Annex III/65", "rinse_off", 3.0,
             src if jur == "ASEAN" else "src_eu_annex_iii", cond="Dầu gội, dầu xả rửa trôi; sản phẩm rửa trôi khác 0,1% (chất bảo quản).", note=note),
        _lim("lim_formic_acid" + sfx, "ing_formic_acid", jur, r("14"), "all", 0.5, src, cond="Tính theo axit.", note=note),
        _lim("lim_sodium_methylparaben" + sfx, "ing_sodium_methylparaben", jur, r("12"), "all", 0.4, src, "as_acid", round(138.12 / 174.13, 3),
             cond="Một ester; tổng các paraben 0,8%.", note=note),
    ]
regulatory_limits += [
    _lim("lim_oxybenzone", "ing_oxybenzone", "EU", "Annex VI/4", "all", 6.0, "src_eu_annex_vi",
         cond="Sản phẩm mặt, tay, môi (trừ xịt); sản phẩm cơ thể 2,2%; 0,5% khi chỉ để bảo vệ sản phẩm."),
    _lim("lim_drometrizole_trisiloxane", "ing_drometrizole_trisiloxane", "EU", "Annex VI/16", "all", 15.0, "src_eu_annex_vi"),
]
# v2.5: chất bảo quản Phụ lục V (EU, ASEAN) và ecamsule (Phụ lục VI, EU).
for jur, src, pre in (("EU", "src_eu_annex_v", "Annex V"), ("ASEAN", "src_asean_annex_vi", "Annex VI")):
    sfx = "" if jur == "EU" else "_asean"
    note = None if jur == "EU" else ASEAN_NOTE
    r = (lambda n: pre + "/" + n) if jur == "EU" else (lambda n: pre)
    regulatory_limits += [
        _lim("lim_benzethonium" + sfx, "ing_benzethonium_chloride", jur, r("53"), "all", 0.1, src, cond="Không dùng cho sản phẩm răng miệng.", note=note),
        _lim("lim_calcium_sorbate" + sfx, "ing_calcium_sorbate", jur, r("4"), "all", 0.6, src, "as_acid", round(2 * 112.13 / 262.32, 3),
             cond="Tính theo axit sorbic.", note=note),
        _lim("lim_calcium_propionate" + sfx, "ing_calcium_propionate", jur, r("2"), "all", 2.0, src, "as_acid", round(2 * 74.08 / 186.22, 3),
             cond="Tính theo axit propionic.", note=note),
    ]
regulatory_limits += [
    _lim("lim_ecamsule", "ing_ecamsule", "EU", "Annex VI/7", "all", 10.0, "src_eu_annex_vi", cond="Tính theo axit."),
]
# v2.7: Quy định (EU) 2024/996 (chỉ EU).
regulatory_limits += [
    _lim("lim_retinyl_acetate", "ing_retinyl_acetate", "EU", "Annex III (Reg. 2024/996)", "all", 0.3, "src_eu_2024_996", "as_acid", round(286.45 / 328.49, 3),
         cond="Tính theo retinol tương đương; lotion cơ thể 0,05%."),
    _lim("lim_kojic_acid", "ing_kojic_acid", "EU", "Annex III (Reg. 2024/996)", "all", 1.0, "src_eu_2024_996", cond="Chỉ sản phẩm bôi mặt, tay."),
    _lim("lim_genistein", "ing_genistein", "EU", "Annex III (Reg. 2024/996)", "all", 0.007, "src_eu_2024_996"),
    _lim("lim_daidzein", "ing_daidzein", "EU", "Annex III (Reg. 2024/996)", "all", 0.02, "src_eu_2024_996"),
]
CHECKED_JURISDICTIONS = ("EU", "ASEAN")

ORIGIN = {"ing_beeswax": "animal", "ing_aqua": "mineral", "ing_citric_acid": "fermented",
          "ing_phenoxyethanol": "synthetic", "ing_ehg": "synthetic", "ing_sodium_benzoate": "synthetic",
          "ing_potassium_sorbate": "synthetic", "ing_panthenol": "synthetic", "ing_niacinamide": "synthetic",
          "ing_btms50_blend": "plant_derived_modified", "ing_capb": "plant_derived_modified",
          "ing_decyl_glucoside": "plant_derived_modified", "ing_olivate_blend": "plant_derived_modified",
          "ing_cetearyl_alcohol": "plant_derived_modified", "ing_xanthan": "fermented", "ing_tocopherol": "plant_or_synthetic"}
ORIGIN.update(ORIGIN_V12)
ORIGIN.update({i['id']: i.pop('_origin') for i in V13})
ORIGIN.update({i['id']: i.pop('_origin') for i in V14})
ORIGIN.update({i['id']: i.pop('_origin') for i in V15})
ORIGIN.update({i['id']: i.pop('_origin') for i in V16})
ORIGIN.update({i['id']: i.pop('_origin') for i in V17})
ORIGIN.update({i['id']: i.pop('_origin') for i in V18})
ORIGIN.update({i['id']: i.pop('_origin') for i in V19})
ORIGIN.update({i['id']: i.pop('_origin') for i in V20})
ORIGIN.update({i['id']: i.pop('_origin') for i in V21})
ORIGIN.update({i['id']: i.pop('_origin') for i in V22})
ORIGIN.update({i['id']: i.pop('_origin') for i in V23})
ORIGIN.update({i['id']: i.pop('_origin') for i in V24})
ORIGIN.update({i['id']: i.pop('_origin') for i in V25})
ORIGIN.update({i['id']: i.pop('_origin') for i in V26})
ORIGIN.update({i['id']: i.pop('_origin') for i in V27})
ORIGIN.update({i['id']: i.pop('_origin') for i in V28})
ORIGIN.update({i['id']: i.pop('_origin') for i in V29})
ORIGIN.update({i['id']: i.pop('_origin') for i in V30})
ORIGIN.update({i['id']: i.pop('_origin') for i in V31})
ORIGIN.update({i['id']: i.pop('_origin') for i in V32})
ORIGIN.update({i['id']: i.pop('_origin') for i in V33})
for i in ingredients:
    i["origin"] = ORIGIN.get(i["id"], "plant")
    i["is_vegan"] = i["origin"] != "animal"

TAGS = [
    {"id": "anhydrous", "label_vi": "Không chứa nước", "group": "format"},
    {"id": "emulsion", "label_vi": "Nhũ tương", "group": "format"},
    {"id": "gel", "label_vi": "Gel", "group": "format"},
    {"id": "toner", "label_vi": "Nước cân bằng", "group": "format"},
    {"id": "surfactant", "label_vi": "Có chất làm sạch", "group": "format"},
    {"id": "hair", "label_vi": "Tóc", "group": "area"},
    {"id": "body_only", "label_vi": "Chỉ dùng cho cơ thể", "group": "area"},
    {"id": "beginner", "label_vi": "Cho người mới", "group": "level"},
    {"id": "contains_water", "label_vi": "Có nước", "group": "safety"},
    {"id": "preserved", "label_vi": "Có chất bảo quản", "group": "safety"},
    {"id": "no_preservative_needed", "label_vi": "Không cần chất bảo quản", "group": "safety"},
    {"id": "cold_process", "label_vi": "Không cần đun", "group": "process"},
    {"id": "vegan", "label_vi": "Thuần chay", "group": "diet"},
    {"id": "nut_free", "label_vi": "Không có hạt cây", "group": "allergy"},
    {"id": "fragrance_free", "label_vi": "Không hương liệu", "group": "allergy"},
]
TAG_IDS = {t["id"] for t in TAGS}
META = {  # skin types, active time (minutes), relative cost tier, storage
    "rcp_lip_balm": (["all"], 20, "low", "Nơi khô mát, tránh nắng"),
    "rcp_whipped_body_butter": (["dry", "normal"], 40, "medium", "Dưới 25 °C, dễ chảy khi nóng"),
    "rcp_body_lotion": (["dry", "normal"], 60, "medium", "Nơi mát, chai bơm kín"),
    "rcp_aloe_gel": (["all", "sensitive"], 20, "low", "Ngăn mát tủ lạnh"),
    "rcp_niacinamide_toner": (["oily", "combination", "normal"], 15, "low", "Nơi mát, tránh nắng"),
    "rcp_gentle_body_wash": (["all", "sensitive"], 25, "medium", "Nhiệt độ phòng, đậy kín"),
    "rcp_hair_conditioner": (["hair_all"], 50, "medium", "Nhiệt độ phòng, đậy kín"),
    "rcp_sugar_scrub": (["normal", "dry"], 10, "low", "Giữ khô, đậy kín"),
}

def inci_label(r):
    """INCI list for the label: >1% descending, then <=1%, then q.s. pH adjusters.
    Blend components inherit the blend % (approximate: check supplier composition).
    A component that appears in several lines is summed (same rule as refresh_recipe_derived in SQL)."""
    agg = {}
    for ph in r["phases"]:
        for it in ph["items"]:
            for comp in ING[it["ingredient_id"]]["inci_components"]:
                agg[comp] = agg.get(comp, 0) + (it["percentage"] or 0)
    above = sorted([(p, c) for c, p in agg.items() if p > 1], key=lambda x: -x[0])
    below = [(p, c) for c, p in agg.items() if 0 < p <= 1]
    qs0 = [(p, c) for c, p in agg.items() if p == 0]
    return [c for _, c in above + below + qs0]

for r in recipes:
    items = [it for ph in r["phases"] for it in ph["items"]]
    ings = [ING[it["ingredient_id"]] for it in items]
    r["skin_types"], r["active_time_min"], r["cost_tier"], r["storage_vi"] = META[r["id"]]
    r["inci_label"] = inci_label(r)
    r["allergen_flags"] = sorted({a for i in ings for a in i["allergens"]})
    r["is_vegan"] = all(i["is_vegan"] for i in ings)
    r["requires_heating"] = any((ph.get("temperature_c") or {}).get("min") for ph in r["phases"])
    r["preservative_system"] = [i["inci_name"] for i in ings if {"preservative", "preservative_booster"} & set(i["functions"])]
    # Reg. 2023/1545 – conservative: compare the whole fragrance % with the threshold
    thr = 0.01 if r["product_type"] == "rinse_off" else 0.001
    r["requires_allergen_labelling"] = any("fragrance" in ING[it["ingredient_id"]]["functions"] and it["percentage"] > thr for it in items)
    auto = set()
    if r["is_vegan"]: auto.add("vegan")
    if "tree_nut" not in r["allergen_flags"]: auto.add("nut_free")
    if not any("fragrance" in i["functions"] for i in ings): auto.add("fragrance_free")
    r["tags"] = sorted(set(r["tags"]) | auto)
    r["search_text"] = " ".join([r["title_vi"], r["title_en"], r["description_vi"]] + [i["name_vi"] for i in ings] + r["inci_label"]).lower()
    ids = {r["id"]} | {i["id"] for i in ings}
    r["publish_blockers"] = sorted({x["id"] for x in warnings if x["severity"] == "danger" and x["target_id"] in ids and x["status"] != "approved"})

# ---------------------------------------------------------------- validation
errors, checks = [], []
for r in recipes:
    total = 0.0
    for ph in r["phases"]:
        for it in ph["items"]:
            if it["ingredient_id"] not in ING:
                errors.append(f"{r['id']}: unknown ingredient {it['ingredient_id']}")
            total += it["percentage"] or 0
    if abs(total - 100) > 0.001:
        errors.append(f"{r['id']}: total {total:.3f}% != 100")
    for e in r["equipment_ids"]:
        if e not in {x['id'] for x in equipment}:
            errors.append(f"{r['id']}: unknown equipment {e}")
    has_pres = any(ING[it["ingredient_id"]]["functions"].count("preservative") for ph in r["phases"] for it in ph["items"])
    if r["contains_water"] and not has_pres:
        errors.append(f"{r['id']}: water-containing recipe without preservative")
    if r["contains_water"] and not r["target_ph"]:
        errors.append(f"{r['id']}: water-containing recipe without target pH")
    # benzoate/sorbate need pH <= 5.5
    uses_acid_pres = any(it["ingredient_id"] in ("ing_sodium_benzoate", "ing_potassium_sorbate") for ph in r["phases"] for it in ph["items"])
    if uses_acid_pres and r["target_ph"]["max"] > 5.5:
        errors.append(f"{r['id']}: benzoate/sorbate with target pH max > 5.5")
    # regulatory limits
    for ph in r["phases"]:
        for it in ph["items"]:
            for lim in regulatory_limits:
                if lim["jurisdiction"] not in CHECKED_JURISDICTIONS: continue
                if lim["ingredient_id"] != it["ingredient_id"]: continue
                if lim["product_type"] not in ("all", r["product_type"]): continue
                eff = it["percentage"] * lim["acid_factor"]
                ok = eff <= lim["max_pct"]
                checks.append(f"{r['id']}: {it['ingredient_id']} {it['percentage']}% -> {eff:.3f}% {lim['basis']} (max {lim['max_pct']}%) {'OK' if ok else 'FAIL'}")
                if not ok: errors.append(checks[-1])
    # the same ingredient in several lines: limits apply to the total
    totals = {}
    for ph in r["phases"]:
        for it in ph["items"]:
            totals[it["ingredient_id"]] = totals.get(it["ingredient_id"], 0) + it["percentage"]
    for ing_id, total in totals.items():
        for lim in regulatory_limits:
            if lim["jurisdiction"] in CHECKED_JURISDICTIONS and lim["ingredient_id"] == ing_id and lim["product_type"] in ("all", r["product_type"]) \
               and total * lim["acid_factor"] > lim["max_pct"]:
                errors.append(f"{r['id']}: {ing_id} total {total}% exceeds {lim['jurisdiction']} {lim['ref']}")
for wr in warnings:
    if wr["status"] != "pending_review": errors.append(f"{wr['id']} not pending")
    tgt = {"ingredient": ING, "recipe": {r["id"]: r for r in recipes}}.get(wr["scope"])
    if tgt is not None and wr["target_id"] not in tgt: errors.append(f"{wr['id']}: bad target")
src_ids = {s["id"] for s in sources}
for obj in ingredients + warnings + recipes:
    for s in obj["source_ids"]:
        if s not in src_ids: errors.append(f"{obj['id']}: unknown source {s}")

# v1.1 checks
notices = []
for r in recipes:
    if r["contains_water"] and not any(x["target_id"] == r["id"] and x["category"] == "preservation" and x["severity"] == "danger" for x in warnings):
        errors.append(f"{r['id']}: water recipe needs a danger-level preservation warning")
for r in recipes:
    for t in r["tags"]:
        if t not in TAG_IDS: errors.append(f"{r['id']}: tag '{t}' not in taxonomy")
    for ph in r["phases"]:
        hot = (ph.get("temperature_c") or {}).get("min") or 0
        for it in ph["items"]:
            i = ING[it["ingredient_id"]]
            rng = i["typical_use_pct"]
            if rng and not it["is_qs"] and not (rng["min"] <= it["percentage"] <= rng["max"]):
                notices.append(f"{r['id']}: {i['id']} {it['percentage']}% ngoài khoảng thường dùng {rng}")
            if hot >= 60 and i["phase_hint"] == "cool_down":
                errors.append(f"{r['id']}: heat-sensitive {i['id']} placed in heated phase {ph['code']}")
            if it["is_optional"] and not any(x["is_qs"] and x["ingredient_id"] == "ing_aqua" for p in r["phases"] for x in p["items"]):
                errors.append(f"{r['id']}: optional {i['id']} but no q.s. water to compensate")
    lims = [l for l in regulatory_limits if l["jurisdiction"] == "ASEAN"]
    for it in [x for p in r["phases"] for x in p["items"]]:
        for l in lims:
            if l["ingredient_id"] == it["ingredient_id"] and l["product_type"] in ("all", r["product_type"]) \
               and it["percentage"] * l["acid_factor"] > l["max_pct"]:
                errors.append(f"{r['id']}: exceeds ASEAN {l['ref']}")
checks.append(f"ASEAN Annex VI: {sum(1 for l in regulatory_limits if l['jurisdiction']=='ASEAN')} giới hạn đã đối chiếu")
checks += [f"NOTICE {n}" for n in notices]

print("\n".join(checks))
if errors:
    print("ERRORS:\n" + "\n".join(errors)); sys.exit(1)
print(f"OK: {len(recipes)} recipes, {len(ingredients)} ingredients, {len(warnings)} warnings (all pending_review)")

# ---------------------------------------------------------------- write
os.makedirs(f"{OUT}/json", exist_ok=True); os.makedirs(f"{OUT}/csv", exist_ok=True)
data = {"sources": sources, "ingredients": ingredients, "regulatory_limits": regulatory_limits, "equipment": equipment,
        "recipes": recipes, "safety_warnings": warnings, "roles": roles, "users": users, "moderation_events": moderation_events, "tags": TAGS}
for k, v in data.items():
    with open(f"{OUT}/json/{k}.json", "w", encoding="utf-8") as f:
        json.dump(v, f, ensure_ascii=False, indent=2)
with open(f"{OUT}/json/seed_all.json", "w", encoding="utf-8") as f:
    json.dump({"schema_version": "1.1.0", "generated_at": NOW, **data}, f, ensure_ascii=False, indent=2)

def wcsv(name, rows, cols):
    with open(f"{OUT}/csv/{name}.csv", "w", encoding="utf-8-sig", newline="") as f:
        wr_ = csv.DictWriter(f, fieldnames=cols, extrasaction="ignore"); wr_.writeheader()
        for r in rows: wr_.writerow(r)

wcsv("ingredients", [{**i, "inci_components": " | ".join(i["inci_components"]), "functions": " | ".join(i["functions"]),
                      "typical_min_pct": (i["typical_use_pct"] or {}).get("min"), "typical_max_pct": (i["typical_use_pct"] or {}).get("max"),
                      "allergens": " | ".join(i["allergens"]), "source_ids": " | ".join(i["source_ids"])} for i in ingredients],
     ["id", "name_vi", "name_en", "inci_name", "is_blend", "inci_components", "functions", "phase_hint", "typical_min_pct", "typical_max_pct", "allergens", "origin", "is_vegan", "notes", "source_ids"])
wcsv("recipes", [{**r, "ph_min": (r["target_ph"] or {}).get("min"), "ph_max": (r["target_ph"] or {}).get("max"),
                  "tags": " | ".join(r["tags"]), "equipment_ids": " | ".join(r["equipment_ids"]),
                  "skin_types": " | ".join(r["skin_types"]), "allergen_flags": " | ".join(r["allergen_flags"]),
                  "inci_label": ", ".join(r["inci_label"]), "preservative_system": " | ".join(r["preservative_system"]),
                  "publish_blockers": " | ".join(r["publish_blockers"])} for r in recipes],
     ["id", "slug", "title_vi", "title_en", "category", "product_type", "contains_water", "difficulty", "default_batch_g", "ph_min", "ph_max",
      "estimated_shelf_life_months", "active_time_min", "cost_tier", "skin_types", "is_vegan", "requires_heating",
      "allergen_flags", "requires_allergen_labelling", "preservative_system", "storage_vi", "license", "status", "publish_blockers",
      "tags", "equipment_ids", "inci_label", "description_vi"])
rows = []
for r in recipes:
    for ph in r["phases"]:
        for n, it in enumerate(ph["items"], 1):
            rows.append({"recipe_id": r["id"], "phase": ph["code"], "phase_name_vi": ph["name_vi"], "position": n,
                         "ingredient_id": it["ingredient_id"], "inci_name": ING[it["ingredient_id"]]["inci_name"],
                         "percentage": it["percentage"], "grams_for_default_batch": round(it["percentage"] * r["default_batch_g"] / 100, 2),
                         "is_qs": it["is_qs"], "is_optional": it["is_optional"], "note": it["note"]})
wcsv("recipe_items", rows, list(rows[0].keys()))
rows = [{"recipe_id": r["id"], "step_no": i, "text_vi": s} for r in recipes for i, s in enumerate(r["steps"], 1)]
wcsv("recipe_steps", rows, ["recipe_id", "step_no", "text_vi"])
wcsv("equipment", equipment, ["id", "name_vi", "name_en", "category", "note"])
wcsv("safety_warnings", [{**x, "source_ids": " | ".join(x["source_ids"])} for x in warnings],
     ["id", "scope", "target_id", "severity", "category", "text_vi", "status", "reviewed_by", "reviewed_at", "source_ids"])
wcsv("regulatory_limits", regulatory_limits, ["id", "ingredient_id", "jurisdiction", "ref", "product_type", "max_pct", "basis", "acid_factor", "conditions", "source_id", "note"])
wcsv("sources", sources, ["id", "title", "publisher", "url", "type", "accessed", "note"])
wcsv("tags", TAGS, ["id", "label_vi", "group"])

# ---------------------------------------------------------------- JSON Schema validation
import jsonschema
SCHEMA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "schema")
if len(sys.argv) > 2: SCHEMA_DIR = sys.argv[2]
for name in ("ingredient", "recipe", "safety_warning"):
    sch = json.load(open(os.path.join(SCHEMA_DIR, f"{name}.schema.json"), encoding="utf-8"))
    coll = {"ingredient": ingredients, "recipe": recipes, "safety_warning": warnings}[name]
    for obj in coll:
        jsonschema.validate(obj, sch)
    print(f"JSON Schema OK: {name} x{len(coll)}")
