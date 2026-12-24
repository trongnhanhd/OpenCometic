"""Quét tuân thủ một công thức cộng đồng: đối chiếu tỷ lệ thật của từng chất với giới hạn Việt Nam, ASEAN, EU.

Kết luận pháp lý trùng với recipe_safety_audit() trong CSDL (tests/test_audit.py so từng công thức). Bản này xét thêm phần phối hợp chất
(nitrosamin, benzen, hydroquinon, formaldehyd, giới hạn cộng dồn) mà CSDL chưa có.

Báo cáo không ghi tỷ lệ của từng chất: cột safety_audit_log của công thức Pro đang đăng thì khách cũng đọc được.
"""

from __future__ import annotations

import re
from collections import defaultdict
from typing import Any

from .catalog import Catalog, Limit, Region, normalize
from .inci import DEFAULT_REGIONS, _combinations, _Substance

EPS = 1e-9
_AIRBORNE = re.compile(r"(xịt|spray|mist|phấn|bột)", re.IGNORECASE)
_LABELS = {"body": "sản phẩm dưỡng thể", "lip": "sản phẩm môi"}


def _num(n: float) -> str:
    return f"{round(n, 3):g}".replace(".", ",") + "%"


def _form(recipe: dict[str, Any]) -> str | None:
    if recipe["product_type"] != "leave_on":
        return None
    return {"body_care": "body", "lip_care": "lip"}.get(recipe["category"])


def _cap(lim: Limit, form: str | None) -> float:
    special = {"body": lim.max_body, "lip": lim.max_lip}.get(form) if form else None
    return lim.max_pct if special is None else min(lim.max_pct, special)


def _check(cat: Catalog, item: dict[str, Any], region: Region, recipe: dict[str, Any]) -> tuple[str, float | None, Limit | None]:
    """Trả về (kết luận, mức tối đa theo cách tính của luật, giới hạn chặt nhất)."""
    known = cat.limits.get(item["id"], ())
    preservative = "preservative" in item["functions"]
    form = _form(recipe)
    rules = [x for x in known if x.jurisdiction in region.jurisdictions and x.product_type in ("all", recipe["product_type"])]
    if rules:
        lim = min(rules, key=lambda x: _cap(x, form) / x.acid_factor)
        cap = _cap(lim, form)
        if item["pct"] * lim.acid_factor > cap + EPS:
            return "over_limit", cap, lim
        if any(x.no_inhalation for x in rules) and _AIRBORNE.search(recipe["title"]):
            return "inhalation", cap, lim
        return "ok", cap, lim
    if (known or preservative) and region.status != "no_positive_list":
        return "not_listed" if region.status == "verified" and preservative else "unverified", None, None
    return "ok", None, None


def _message(code: str, cap: float | None, lim: Limit | None, form: str | None) -> str:
    if code == "not_listed":
        return "Chưa thấy trong danh mục chất bảo quản được phép của khu vực. Cần đối chiếu văn bản gốc."
    if code == "unverified":
        return "Chưa có giới hạn đã đối chiếu cho khu vực này. Cần đối chiếu văn bản gốc."
    if code == "inhalation":
        return "Không dùng cho sản phẩm có thể hít vào phổi. Cần xác nhận dạng xịt hoặc bột này không tạo hạt mịn hít vào được."
    where = f" với {_LABELS[form]}" if form and (cap < lim.max_pct or cap == 0) else ""
    if cap == 0:
        return f"Không được dùng{where.replace(' với', ' trong') or ' cho loại sản phẩm này'}."
    acid = f", tính theo axit (tức {_num(cap / lim.acid_factor)} nguyên liệu)" if lim.basis == "as_acid" else ""
    return f"Vượt giới hạn: tối đa {_num(cap)}{where}{acid}."


def _finding(level: str, code: str, message: str, regions: list[str] | None = None, **more: Any) -> dict[str, Any]:
    return {"level": level, "code": code, "regions": regions or [], "message": message, **{k: v for k, v in more.items() if v is not None}}


def audit(cat: Catalog, recipe: dict[str, Any]) -> dict[str, Any]:
    """recipe là một phần tử của recipes_for_audit(). Trả về báo cáo để ghi vào recipes.safety_audit_log."""
    items = recipe["items"]
    codes = [c for c in cat.regions if c in DEFAULT_REGIONS or c in recipe["target_regions"]]
    form = _form(recipe)
    found: list[dict[str, Any]] = []

    total = sum(i["pct"] for i in items)
    if abs(total - 100) > 0.001 + EPS:
        found.append(_finding("red", "total", "Tổng tỷ lệ chưa bằng 100%."))
    preservatives = sorted(i["inci_name"] for i in items if "preservative" in i["functions"])
    if recipe["has_water"] and not preservatives:
        found.append(_finding("red", "no_preservative", "Công thức có nước nhưng không có chất bảo quản."))

    for item in items:
        who = {"ingredient_id": item["id"], "name": item["name_vi"]}
        if item["use_max"] == 0:
            found.append(_finding("red", "banned", "Bị cấm trong mỹ phẩm hoặc không được tự pha.", **who))
        if item["status"] in ("draft", "rejected"):
            found.append(_finding("yellow", "custom_ingredient", "Nguyên liệu tự nhập, chưa đối chiếu được quy định nào.", **who))
        # Các khu vực có cùng mức thì gộp một dòng
        groups: defaultdict[tuple[str, float | None, Limit | None], list[str]] = defaultdict(list)
        for code in codes:
            key = _check(cat, item, cat.regions[code], recipe)
            if key[0] != "ok":
                groups[key].append(code)
        for (code, cap, lim), regions in groups.items():
            level = "red" if code == "over_limit" else "yellow"
            limit = {"limit_pct": cap, "basis": lim.basis, "ref": lim.ref} if lim else {}
            found.append(_finding(level, code, _message(code, cap, lim, form), regions, **who, **limit))

    for code in codes:
        if cat.regions[code].status != "verified":
            text = "Hệ thống chưa có đủ dữ liệu để tự kết luận cho khu vực này."
            found.append(_finding("yellow", "region_unverified", text, [code], name=cat.regions[code].name))

    substances = [
        _Substance(
            i["inci_name"], normalize(i["inci_name"]), i["pct"], i["pct"], cat.ingredients[i["id"]].annex_refs if i["id"] in cat.ingredients else ()
        )
        for i in items
        if i["pct"] > 0
    ]
    for w in _combinations(cat, substances, recipe["product_type"], recipe["ph"]):
        found.append(_finding(w.level, w.code, w.message, [r for r in w.regions if r in codes], ref=w.ref))

    combos = {*cat.combo_rules, *(r["id"] for r in cat.sum_rules)}

    def state(code: str) -> str:
        if any(f["level"] == "red" and (not f["regions"] or code in f["regions"]) for f in found):
            return "fail"
        # Phối hợp chất mức vàng là điều cần xem, không phải giới hạn của khu vực
        held = any(code in f["regions"] and f["code"] not in combos or f["code"] == "custom_ingredient" for f in found)
        return "review" if held else "pass"

    states = {c: state(c) for c in codes}
    found.sort(key=lambda f: (f["level"], f["code"], f.get("name", "")))
    return {
        "level": found[0]["level"] if found else "green",
        "compliant_regions": [c for c in codes if states[c] == "pass"],
        "regions": [{"code": c, "state": s} for c, s in states.items()],
        "checks": {"total_pct": round(total, 3), "has_water": recipe["has_water"], "preservatives": preservatives, "allergens": recipe["allergens"]},
        "findings": found,
    }
