"""Bản Python phải cho cùng kết quả với bản đang chạy trên trang (TypeScript) và trong CSDL (SQL)."""

import json
import random
import shutil
import subprocess
from pathlib import Path

import psycopg2
import pytest

from opencosmetic.catalog import build_catalog, normalize
from opencosmetic.decode import LabelItem, decode_label
from opencosmetic.inci import analyze, label_item, parse, skin_scores
from opencosmetic.inci_analyzer import Match, Token, clean_text, estimate, key_ingredients

HERE = Path(__file__).parent
REGIONS = ("VN", "ASEAN", "EU")

LABELS = [
    "Aqua, Glycerin, Niacinamide, Phenoxyethanol, Ethylhexylglycerin.",
    "Ingredients: Aqua (Water), Caprylic/Capric Triglyceride, 1,2-Hexanediol, Parfum (Limonene, Linalool), Chất Lạ 123",
    "Glycerin ; 5\nNiacinamide\t4,5%\nAqua = 80\nVitamin E 0.5",
    "WATER, TEA-LAURYL SULFATE, SODIUM NITRITE, BRONOPOL, HYDROQUINONE",
    "Aqua ; 90\nPhenoxyethanol ; 1,5\nSodium Benzoate ; 0,5\nPotassium Sorbate ; 0,9\nAscorbic Acid ; 5",
    "Aqua ; 95\nAlpha-Arbutin ; 2\nLactic Acid ; 3",
    "Aqua, Methylparaben, Propylparaben, DMDM Hydantoin, Cocamide DEA, Formaldehyde",
    "Aqua ; 90\nMethylparaben ; 0,6\nPropylparaben ; 0,4\nCetrimonium Chloride ; 3",
    "Eau, Glycerol, D-Panthenol, Fragrance, Perfume, Aroma",
    "Glycerin ; 3\nGlycerin ; 4\nEau ; 93",
    "Aqua, Glycerin, Polysorbate 20",
    "Water, Mica, Red 40",
    "Glycerin, 5",
    "INCI; %\nNước hoa hồng ; 50\n# ghi chú\nDầu hạnh nhân ; 10",
]


def cases(catalog):
    rng = random.Random(7)
    names = [i.inci_name for i in catalog.ingredients.values()] + [e.inci_name for e in catalog.entries.values()]
    texts = LABELS + [", ".join(rng.sample(names, 25)) for _ in range(60)]
    texts += ["\n".join(f"{n} ; {rng.choice([0.05, 0.3, 0.9, 2, 8])}" for n in rng.sample(names, 25)) for _ in range(60)]
    # Mỗi chất của danh mục CosIng đứng riêng một dòng, ở mức cao và thấp, để chạm mọi mục phụ lục
    entries = [e.inci_name for e in catalog.entries.values()]
    texts += ["\n".join(f"{n} ; {pct}" for n in entries[i : i + 80]) for pct in (0.05, 6) for i in range(0, len(entries), 80)]
    return [{"text": t, "productType": rng.choice(["leave_on", "rinse_off"]), "ph": rng.choice([None, 3.5, 5.5])} for t in texts]


def random_labels(n=400):
    rng = random.Random(3)
    ranges = [(0.1, 1), (1, 5), (2, 10), (0.01, 0.5), (5, 30), (0.5, 20), None]
    out = []
    for _ in range(n):
        items = [{"min": None, "max": None, "solvent": rng.random() < 0.8}] if rng.random() < 0.9 else []
        for _ in range(rng.randint(0, 40)):
            r = rng.choice(ranges)
            items.append({"min": r and r[0], "max": r and r[1], "solvent": False, "phAdjuster": rng.random() < 0.05})
        out.append([{"name": "x", "phAdjuster": False, **i} for i in items])
    return out


RAW_LABELS = [
    "Thành phần: Aqua, Glycerin*\n*Từ nông nghiệp hữu cơ\nHDSD: thoa đều",
    "Kem dưỡng, 50 ml. Ingredients: Aqua, Glycerin, Niacinamide™. Made in Vietnam",
    "* Aqua\n* Glycerin\n* Panthenol",
    "INCI (US): Water\u200b, Gly\u00adcerin、Panthenol¹",
    "Aqua, Glycerin\nLưu ý: tránh mắt\nHSD: 2027",
    "Active Ingredients: Zinc Oxide 10%\nInactive ingredients: Aqua, Mica",
    "Aqua, Cảnh báo Extract, Glycerin", "HDSD: thoa đều", "", "  \r\n ",
]


def library_labels(catalog, n=200):
    """Nhãn ghép từ thư viện, có chất đánh dấu và chất màu ở nhiều vị trí, để so vạch 1% và công thức tương tự."""
    rng = random.Random(11)
    ings = [i for i in catalog.ingredients.values() if i.use_max != 0]
    special = [i for i in ings if i.one_percent_marker or "colorant" in i.functions]
    return [[*rng.sample(ings, rng.randint(1, 15)), *rng.sample(special, rng.randint(0, min(6, len(special))))] for _ in range(n)]


def page_item(ing):
    x = label_item(ing, None)
    flags = {"marker": ing.one_percent_marker, "colorant": "colorant" in ing.functions}
    return {"name": ing.inci_name, "min": x.min, "max": x.max, "solvent": x.solvent, "phAdjuster": x.ph_adjuster, **flags}


@pytest.fixture(scope="module", params=["đủ thư viện", "chỉ danh mục CosIng"])
def pair(request, dsn, tables):
    # Thư viện phủ gần hết danh mục CosIng, nên phải bỏ bớt thư viện mới chạm tới phần đối chiếu phụ lục EU của danh mục
    if request.param != "đủ thư viện":
        keys = {r["inci_key"] for r in tables["inci_catalog"]}
        tables = {**tables, "ingredients": [r for r in tables["ingredients"] if normalize(r["inci_name"]) not in keys]}
    catalog = build_catalog(tables)
    if not shutil.which("node"):
        pytest.skip("Cần Node 22 để chạy bản TypeScript")
    with psycopg2.connect(dsn) as conn, conn.cursor() as cur:

        def rows(sql):
            cur.execute(f"select coalesce(json_agg(x), '[]') from ({sql}) x")
            return cur.fetchone()[0]

        guides = rows("select * from inci_catalog_guides")
        regions = rows("select * from legal_regions where code in ('VN', 'ASEAN', 'EU') order by array_position(array['VN','ASEAN','EU'], code)")
        limits = rows("select * from regulatory_limits order by id")
        entries = rows("select * from inci_catalog")
        rules = rows("select l.inci_key, e.* from inci_catalog_eu_links l join inci_eu_annex_entries e using (annex, ref)")
    by_key = {}
    for r in rules:
        by_key.setdefault(r["inci_key"], []).append(r)
    given = cases(catalog)
    labels = random_labels()
    library = library_labels(catalog)
    payload = {
        "nhan": [{"items": [page_item(i) for i in x], "library": [{"id": i.id, "functions": i.functions} for i in x]} for x in library],
        "vanban": RAW_LABELS, "cases": given, "ingredients": tables["ingredients"], "limits": limits, "regions": regions, "catalogGuides": guides, "decode": labels,
        "catalog": [{**e, "eu": by_key.get(e["inci_key"], [])} for e in entries],
    }  # fmt: skip
    cmd = ["node", "--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", "--experimental-strip-types", str(HERE / "parity.mts")]
    run = subprocess.run(cmd, input=json.dumps(payload), capture_output=True, text=True, timeout=120, check=False)
    assert run.returncode == 0, run.stderr[-2000:]
    return catalog, given, (labels, library), json.loads(run.stdout)


def test_lam_sach_van_ban(pair):
    *_, out = pair
    assert [clean_text(x) for x in RAW_LABELS] == out["sach"]


def test_doc_va_nhan_ten(pair):
    catalog, given, _, out = pair
    for case, ts in zip(given, out["cases"]):
        lines = parse(case["text"])
        assert [list(x) for x in lines] == ts["lines"], case["text"][:200]
        found = [catalog.match(n) for n, _ in lines]
        assert [i and i.id for i in found] == ts["ids"], case["text"][:200]
        entries = [None if i else catalog.match_entry(n) for i, (n, _) in zip(found, lines)]
        assert [e and e.key for e in entries] == ts["entries"], case["text"][:200]


def test_khoang_thuong_dung_cua_danh_muc(pair):
    catalog, given, _, out = pair
    for case, ts in zip(given, out["cases"]):
        if parse(case["text"])[0][1] is None:  # có % thì trang còn cắt theo dạng sản phẩm
            for key, use in zip(ts["entries"], ts["use"]):
                assert not key or catalog.entries[key].use == (use and tuple(use)), key


def test_uoc_luong(pair):
    _, _, (labels, _), out = pair
    for items, ts in zip(labels, out["decode"]):
        py = decode_label([LabelItem(i["min"], i["max"], i["solvent"], i["phAdjuster"]) for i in items])
        for a, b in zip(py, ts, strict=True):
            assert (a.lo, a.hi, a.est) == pytest.approx((b["lo"], b["hi"], b["est"]), abs=0.011)
            assert (a.below_one, a.unknown, a.conflict) == (b["belowOne"], b["unknown"], b["conflict"])


def test_vach_mot_phan_tram_va_chat_chinh(pair):
    _, _, (_, library), out = pair
    for ings, ts in zip(library, out["labels"], strict=True):
        found = [Match(i, None, "exact", 100) for i in ings]
        pcts, line, _ = estimate([Token(i.inci_name) for i in ings], found)
        assert (line.index, {"marker": "marker", "typical_use": "typical", "none": None}[line.basis]) == (ts["oneLine"], ts["basis"])
        for p, row in zip(pcts, ts["rows"], strict=True):
            assert (p is None) == (row["est"] is None)
            if p:
                assert (p.lo, p.hi, p.est) == pytest.approx([row[k] for k in ("lo", "hi", "est")], abs=0.011)
        assert key_ingredients(found) == ts["key"]


def test_gioi_han_va_chat_cam(pair):
    """Khi người dùng ghi sẵn %, kết luận phải giống trang. Giới hạn cộng dồn chỉ so mức cấm (mức nhắc nhở chỉ có trên trang)."""
    catalog, given, _, out = pair
    for case, ts in zip(given, out["cases"]):
        lines = parse(case["text"])
        if any(p is None for _, p in lines):
            continue
        r = analyze(catalog, case["text"], case["productType"], REGIONS, case["ph"])
        first = {}
        for item, limits in zip(r.items, ts["limits"]):
            if item.id and item.id not in first and limits is not None and not catalog.ingredients[item.id].banned:
                first[item.id] = True
                assert [(x.region, x.status) for x in item.limits] == [(a, b) for a, b, _ in limits], item.id
                assert [x.max_pct for x in item.limits] == pytest.approx([c for *_, c in limits], abs=0.0011), item.id
        levels = {"red": "fail", "yellow": "warn"}
        entry_ids = {i.inci_name for i in r.items if i.source == "catalog"}
        banned = {(catalog.match_entry(w.names[0]).key, levels[w.level]) for w in r.warnings if w.code == "banned" and w.names[0] in entry_ids}
        assert banned == {tuple(x) for x in ts["banned"]}
        over = {catalog.match_entry(w.names[0]).key for w in r.warnings if w.code == "over_limit" and w.names[0] in entry_ids}
        assert over == set(ts["over"])
        sums = {x["id"] for x in catalog.sum_rules}
        mine = {(w.code, levels[w.level]) for w in r.warnings if w.code in catalog.combo_rules or w.code in sums}
        theirs = {tuple(x) for x in ts["hazards"] if x[1] == "fail" or x[0] not in sums}
        assert mine == theirs, case["text"][:300]


def test_diem_da_khop_voi_csdl(dsn, catalog):
    with psycopg2.connect(dsn) as conn, conn.cursor() as cur:
        cur.execute("""select r.id, r.product_type, coalesce(r.ph_min, r.ph_max)::float,
                              (select json_object_agg(id, pct) from (select ingredient_id id, sum(percentage) pct from recipe_items
                                where recipe_id = r.id and percentage > 0 group by 1) x),
                              (select json_object_agg(skin_type, score) from skin_compat_core(r.id))
                         from recipes r where r.category not in ('hair_care', 'lip_care')""")
        rows = cur.fetchall()
    assert len(rows) > 20
    for recipe, kind, ph, parts, scores in rows:
        if scores:
            assert {s.skin_type: s.score for s in skin_scores(catalog, parts, kind, ph)} == scores, recipe
