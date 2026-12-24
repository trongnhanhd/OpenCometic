#!/usr/bin/env python3
"""Sinh supabase/seed.sql từ opencosmetic-data/json/seed_all.json.

Cách dùng:
    python3 scripts/generate_seed_sql.py <seed_all.json> <seed.sql>

- Không tạo tài khoản người dùng (mật khẩu không bao giờ nằm trong seed).
  Tác giả mẫu được ghi bằng tên trong cột author_name / created_by_name.
- Giữ nguyên trạng thái từ dữ liệu: công thức và cảnh báo đều ở pending_review.
- Có thể chạy lại nhiều lần: mỗi lệnh insert dùng ON CONFLICT DO NOTHING.
"""
import json
import sys


def q(v):
    if v is None:
        return "null"
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, (int, float)):
        return repr(v)
    return "'" + str(v).replace("'", "''") + "'"


def arr(values):
    values = values or []
    if not values:
        return "'{}'::text[]"
    return "array[" + ", ".join(q(x) for x in values) + "]::text[]"


def insert(table, cols, rows, conflict="do nothing"):
    if not rows:
        return ""
    out = [f"insert into public.{table} ({', '.join(cols)}) values"]
    out.append(",\n".join("  (" + ", ".join(r) + ")" for r in rows))
    out.append(f"on conflict {conflict};\n")
    return "\n".join(out)


def main(src, dst):
    d = json.load(open(src, encoding="utf-8"))
    users = {u["id"]: u for u in d.get("users", [])}
    name_of = lambda uid: users.get(uid, {}).get("display_name") if uid else None

    parts = [
        "-- Sinh tự động bởi scripts/generate_seed_sql.py – đừng sửa tay.",
        f"-- Nguồn: opencosmetic-data schema_version={d.get('schema_version')} generated_at={d.get('generated_at')}",
        "-- Giấy phép dữ liệu: CC BY-SA 4.0",
        "begin;\n",
    ]

    parts.append(insert("sources", ["id", "title", "publisher", "url", "type", "accessed", "note"],
        [[q(s["id"]), q(s["title"]), q(s.get("publisher")), q(s.get("url")), q(s["type"]), q(s.get("accessed")), q(s.get("note"))]
         for s in d["sources"]]))

    parts.append(insert("ingredients",
        ["id", "name_vi", "name_en", "inci_name", "is_blend", "inci_components", "functions", "phase_hint",
         "typical_use_min", "typical_use_max", "allergens", "notes", "origin", "is_vegan", "status", "source_ids"],
        [[q(i["id"]), q(i["name_vi"]), q(i.get("name_en")), q(i["inci_name"]), q(i["is_blend"]), arr(i["inci_components"]),
          arr(i["functions"]), q(i.get("phase_hint")),
          q((i.get("typical_use_pct") or {}).get("min")), q((i.get("typical_use_pct") or {}).get("max")),
          arr(i.get("allergens")), q(i.get("notes")), q(i.get("origin")), q(i.get("is_vegan", True)), q(i["status"]),
          arr(i.get("source_ids"))] for i in d["ingredients"]]))

    # Thư viện trong migration đã có sẵn hai cột này; ở đây chỉ bổ sung cho các nguyên liệu do seed tạo.
    named = [i for i in d["ingredients"] if i.get("synonyms") or i.get("is_one_percent_marker")]
    if named:
        rows = ",\n".join(f"  ({q(i['id'])}, {arr(i.get('synonyms'))}, {q(i.get('is_one_percent_marker', False))})" for i in named)
        parts.append("update public.ingredients i set synonyms = v.synonyms, is_one_percent_marker = v.marker\n"
                     f"from (values\n{rows}\n) as v(id, synonyms, marker)\n"
                     "where i.id = v.id and i.synonyms = '{}' and not i.is_one_percent_marker;\n")

    parts.append(insert("regulatory_limits",
        ["id", "ingredient_id", "jurisdiction", "ref", "product_type", "max_pct", "basis", "acid_factor", "conditions", "source_id", "note"],
        [[q(x["id"]), q(x["ingredient_id"]), q(x["jurisdiction"]), q(x.get("ref")), q(x["product_type"]), q(x["max_pct"]),
          q(x.get("basis", "as_is")), q(x.get("acid_factor", 1)), q(x.get("conditions")), q(x.get("source_id")), q(x.get("note"))]
         for x in d["regulatory_limits"]]))

    parts.append(insert("equipment", ["id", "name_vi", "name_en", "category", "note"],
        [[q(e["id"]), q(e["name_vi"]), q(e.get("name_en")), q(e.get("category")), q(e.get("note"))] for e in d["equipment"]]))

    parts.append(insert("tags", ["id", "label_vi", '"group"'],
        [[q(t["id"]), q(t["label_vi"]), q(t["group"])] for t in d["tags"]]))

    rcols = ["id", "slug", "title_vi", "title_en", "description_vi", "category", "product_type", "contains_water", "difficulty",
             "default_batch_g", "ph_min", "ph_max", "estimated_shelf_life_months", "skin_types", "active_time_min", "cost_tier",
             "storage_vi", "license", "author_id", "author_name", "version", "status", "source_ids", "inci_label", "allergen_flags",
             "is_vegan", "requires_heating", "preservative_system", "requires_allergen_labelling", "search_text", "created_at", "updated_at", "target_regions"]
    rrows, phases, items, steps, equip, tags = [], [], [], [], [], []
    for r in d["recipes"]:
        if r["status"] == "published":
            # Không có cảnh báo nào đã duyệt trong seed, nên không nạp thẳng trạng thái published.
            r = {**r, "status": "pending_review"}
        ph = r.get("target_ph") or {}
        rrows.append([q(r["id"]), q(r["slug"]), q(r["title_vi"]), q(r.get("title_en")), q(r.get("description_vi")), q(r["category"]),
                      q(r["product_type"]), q(r["contains_water"]), q(r["difficulty"]), q(r["default_batch_g"]), q(ph.get("min")),
                      q(ph.get("max")), q(r.get("estimated_shelf_life_months")), arr(r.get("skin_types")), q(r.get("active_time_min")),
                      q(r.get("cost_tier")), q(r.get("storage_vi")), q(r["license"]), "null", q(name_of(r.get("author_id"))),
                      q(r["version"]), q(r["status"]), arr(r.get("source_ids")), arr(r.get("inci_label")), arr(r.get("allergen_flags")),
                      q(r.get("is_vegan")), q(r.get("requires_heating")), arr(r.get("preservative_system")),
                      q(r.get("requires_allergen_labelling")), q(r.get("search_text")), q(r.get("created_at")), q(r.get("updated_at")),
                      # Khu vực bắt buộc trước khi đăng; cả bộ mẫu đạt ba khu vực này (kiểm ở 10_moderation.test.sql)
                      arr(r.get("target_regions") or ["VN", "ASEAN", "EU"])])
        for pos, p in enumerate(r["phases"], 1):
            t = p.get("temperature_c") or {}
            phases.append([q(r["id"]), q(p["code"]), q(p["name_vi"]), q(t.get("min")), q(t.get("max")), q(pos)])
            for ipos, it in enumerate(p["items"], 1):
                items.append([q(r["id"]), q(p["code"]), q(ipos), q(it["ingredient_id"]), q(it["percentage"]), q(it["is_qs"]),
                              q(it["is_optional"]), q(it.get("note"))])
        for n, s in enumerate(r["steps"], 1):
            steps.append([q(r["id"]), q(n), q(s)])
        equip += [[q(r["id"]), q(e)] for e in r["equipment_ids"]]
        tags += [[q(r["id"]), q(t)] for t in r.get("tags", [])]

    parts.append(insert("recipes", rcols, rrows))
    parts.append(insert("recipe_phases", ["recipe_id", "code", "name_vi", "temp_min", "temp_max", "position"], phases))
    parts.append("-- recipe_items không có khoá tự nhiên: xoá và nạp lại để chạy lại được.")
    parts.append("delete from public.recipe_items where recipe_id in (" + ", ".join(q(r["id"]) for r in d["recipes"]) + ");")
    parts.append(insert("recipe_items", ["recipe_id", "phase_code", "position", "ingredient_id", "percentage", "is_qs", "is_optional", "note"],
                        items).replace("on conflict do nothing;", ";"))
    parts.append(insert("recipe_steps", ["recipe_id", "step_no", "text_vi"], steps))
    parts.append(insert("recipe_equipment", ["recipe_id", "equipment_id"], equip))
    parts.append(insert("recipe_tags", ["recipe_id", "tag_id"], tags))

    parts.append(insert("safety_warnings",
        ["id", "scope", "target_id", "severity", "category", "text_vi", "source_ids", "created_by", "created_by_name", "created_at", "review_note"],
        [[q(w["id"]), q(w["scope"]), q(w.get("target_id")), q(w["severity"]), q(w["category"]), q(w["text_vi"]), arr(w.get("source_ids")),
          "null", q(name_of(w.get("created_by"))), q(w.get("created_at")), q(w.get("review_note"))] for w in d["safety_warnings"]]))

    parts.append("commit;")
    open(dst, "w", encoding="utf-8").write("\n".join(p for p in parts if p) + "\n")
    print(f"Đã ghi {dst}: {len(d['recipes'])} công thức, {len(d['ingredients'])} nguyên liệu, {len(d['safety_warnings'])} cảnh báo")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
