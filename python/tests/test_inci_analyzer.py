import dataclasses
import json
import time

import pytest

from opencosmetic import CatalogStore
from opencosmetic.catalog import build_catalog
from opencosmetic.inci_analyzer import InciAnalyzer, key_ingredients, split_ingredients


@pytest.fixture(scope="module")
def analyzer(source):
    a = InciAnalyzer(source)
    a.warm_up()
    return a


def run(analyzer, text, *args, **kw):
    return analyzer.analyze(text, *args, **{"similar": False, **kw})


def names(report):
    return [i["name"] for i in report["ingredients"]]


def ids(report):
    return [i["id"] for i in report["ingredients"]]


def group(report, name):
    return next(i["group"] for i in report["ingredients"] if i["name"] == name)


# ---------------------------------------------------------------- đọc nhãn


@pytest.mark.parametrize(
    ("text", "want"),
    [
        ("Aqua (Water), 1,2-Hexanediol, Glycerin.", ["Aqua (Water)", "1,2-Hexanediol", "Glycerin"]),
        ("Công dụng: dưỡng ẩm.\nThành phần: Aqua, Glycerin®, Betaine.\nCách dùng: thoa đều, ngày 2 lần.", ["Aqua", "Glycerin", "Betaine"]),
        ("Aqua, Glycerin*, Betaine¹.\n*Từ nông nghiệp hữu cơ", ["Aqua", "Glycerin", "Betaine"]),
        ("* Aqua\n* Glycerin\n* Betaine", ["Aqua", "Glycerin", "Betaine"]),
        ("Aqua • Glycerin • Betaine", ["Aqua", "Glycerin", "Betaine"]),
        ("Aqua; Glycerin; Betaine", ["Aqua", "Glycerin", "Betaine"]),
        ("Aqua，Glycerin、Betaine", ["Aqua", "Glycerin", "Betaine"]),
        ("Aqua. Glycerin. Betaine", ["Aqua", "Glycerin", "Betaine"]),
        ("Aqua, Glycerin, and Alcohol Denat.", ["Aqua", "Glycerin", "Alcohol Denat."]),
        ("Aqua, Sodium\nHyaluronate, Capry-\nlyl Glycol", ["Aqua", "Sodium Hyaluronate", "Capry-lyl Glycol"]),
        ("Aqua, Glycerin\nBetaine, Panthenol", ["Aqua", "Glycerin", "Betaine", "Panthenol"]),
    ],
)
def test_tach_nhan(analyzer, text, want):
    assert [t.name for t in split_ingredients(text, analyzer.matcher().known)] == want


def test_doc_ty_le(analyzer):
    tokens = split_ingredients("Polysorbate 80\nVitamin E 0.5\nAqua 90%\nGlycerin ; 5,5\n10% Niacinamide\nBetaine (2%)", analyzer.matcher().known)
    assert [(t.name, t.pct) for t in tokens] == [
        ("Polysorbate 80", None), ("Vitamin E", 0.5), ("Aqua", 90), ("Glycerin", 5.5), ("Niacinamide", 10), ("Betaine", 2),
    ]  # fmt: skip


@pytest.mark.parametrize("text", ["", " \n ", ",,,", "%", "((((", "))))", "a" * 100_000, "Aqua," * 5000, "(" * 3000, "[+/-", "(a," * 3000, "1,2," * 3000])
def test_van_ban_la(analyzer, text):
    json.dumps(run(analyzer, text))


# ---------------------------------------------------------------- khớp tên


@pytest.mark.parametrize(
    ("name", "want", "method"),
    [
        ("Glycerin", "ing_glycerin", "exact"),
        ("Water", "ing_aqua", "synonym"),
        ("nha đam", "ing_aloe", "synonym"),
        ("CI 77947", "ing_zinc_oxide", "synonym"),
        ("Butyrospermum Parkii (Shea) Butter", "ing_shea", "synonym"),
        ("Aqua/Water/Eau", "ing_aqua", "parenthesis"),
        ("Mentha Piperita (Peppermint) Oil", "ing_peppermint_oil", "parenthesis"),
        ("Glycerin (organic)", "ing_glycerin", "parenthesis"),
        ("Phenoxyetanol", "ing_phenoxyethanol", "fuzzy"),
        ("Niacinamid", "ing_niacinamide", "fuzzy"),
    ],
)
def test_khop_ten(analyzer, name, want, method):
    m = analyzer.matcher().match(name)
    assert m.method == method
    if want != "ing_peppermint_oil":
        assert m.key == want
    else:
        assert m.inci_name == "Mentha Piperita Oil"


@pytest.mark.parametrize("name", ["PEG-41 Stearate", "Polysorbate 81", "Ceramide 77", "Chất Lạ", "Vibranium Butter"])
def test_khong_doan_bua(analyzer, name):
    assert not analyzer.matcher().match(name)


def test_sai_mot_chu_khong_thanh_chat_khac(analyzer):
    """Tên bị thiếu một chữ thì hoặc nhận đúng, hoặc báo chưa nhận ra."""
    m = analyzer.matcher()
    wrong = []
    for ing in list(m.catalog.ingredients.values())[::7]:
        name = ing.inci_name
        if len(name) < 10 or any(c.isdigit() for c in name):
            continue
        k = len(name) // 2
        hit = m.match(name[:k] + name[k + 1 :])
        if hit and hit.key != ing.id:
            wrong.append((name, hit.inci_name))
    assert len(wrong) <= 3, wrong


def test_ten_goi_khac_khong_de_ten_chinh(tables):
    """Tên chính của mọi nguyên liệu vẫn về đúng như khi chưa có cột synonyms."""
    before = build_catalog({**tables, "ingredients": [{**r, "synonyms": []} for r in tables["ingredients"]]}).by_name
    after = build_catalog(tables).by_name
    assert len(after) > len(before) + 500
    assert {k: after[k] for k in before} == before


def test_hon_hop_va_huong_lieu(analyzer):
    r = run(analyzer, "Aqua, Phenoxyethanol (and) Ethylhexylglycerin, Parfum (Limonene, Linalool), Fragrance (Parfum)")
    assert names(r) == ["Aqua", "Phenoxyethanol", "Ethylhexylglycerin", "Parfum", "Limonene", "Linalool", "Fragrance (Parfum)"]
    inside = {i["name"]: (i["inside"], i["pct"]) for i in r["ingredients"]}
    assert inside["Limonene"] == ("Parfum", None) and inside["Parfum"][0] is None


# ---------------------------------------------------------------- vạch 1%


def test_vach_mot_phan_tram(analyzer):
    r = run(analyzer, "Aqua, Glycerin, Niacinamide, Xanthan Gum, Panthenol, Phenoxyethanol, CI 19140")
    line = r["one_percent_line"]
    assert (line["position"], line["marker"], line["basis"]) == (4, "Xanthan Gum", "marker")
    assert line["main"] == ["Aqua", "Glycerin", "Niacinamide"]
    assert line["up_to_1"] == ["Xanthan Gum", "Panthenol", "Phenoxyethanol"]
    assert line["colorants"] == ["CI 19140"], "chất màu ghi cuối nhãn bất kể tỷ lệ"
    assert all(i["pct"]["hi"] <= 1 for i in r["ingredients"][3:6]) and r["ingredients"][6]["pct"] is None


def test_khong_co_chat_danh_dau(analyzer):
    assert run(analyzer, "Aqua, Glycerin, Betaine")["one_percent_line"]["basis"] == "none"
    r = run(analyzer, "Aqua, Glycerin, Tocopherol, Betaine")["one_percent_line"]
    assert (r["marker"], r["basis"]) == ("Tocopherol", "typical_use")


def test_ty_le_ghi_tren_nhan(analyzer):
    """Niacinamide ghi 5% nên các chất đứng trước, kể cả chất đánh dấu, phải trên 1%."""
    r = run(analyzer, "Aqua, Sodium Hyaluronate, Niacinamide (5%), Glycerin, Phenoxyethanol")
    assert r["one_percent_line"]["marker"] == "Phenoxyethanol"
    assert r["ingredients"][2]["pct"]["confidence"] == "exact"
    full = run(analyzer, "Phenoxyethanol ; 0,9\nAqua ; 94,1\nGlycerin ; 5")
    assert full["one_percent_line"]["basis"] == "stated" and not full["estimated"]
    assert group(full, "Phenoxyethanol") == "up_to_1" and group(full, "Glycerin") == "main"


# ---------------------------------------------------------------- báo cáo


def test_bao_cao_an_toan(analyzer):
    r = run(analyzer, "Aqua, Glycerin, Niacinamide, Xanthan Gum, Phenoxyethanol")
    assert {k: v["status"] for k, v in r["regions"].items()} == {"VN": "pass", "ASEAN": "pass", "EU": "pass"}
    assert set(r["skin"]) == {"oily", "dry", "combination", "normal", "sensitive"}
    json.dumps(r)

    over = run(analyzer, "Aqua ; 95\nPhenoxyethanol ; 5")["regions"]
    assert all(v["status"] == "fail" and v["restricted"][0]["code"] == "over_limit" for v in over.values())

    banned = next(i for i in analyzer.matcher().catalog.ingredients.values() if i.banned)
    r = run(analyzer, f"Aqua, {banned.inci_name}", regions=("VN",))
    assert set(r["regions"]) == {"VN"} and r["regions"]["VN"]["status"] == "fail" and r["regions"]["VN"]["banned"]

    assert run(analyzer, "Aqua, Glycerin, Chất Lạ")["regions"]["EU"]["status"] == "incomplete"


def test_ten_gan_dung_khong_bao_do(analyzer):
    r = run(analyzer, "Aqua ; 95\nPhenoxyetanol ; 5")
    assert r["needs_confirmation"][0]["matched"] == "Phenoxyethanol"
    assert r["regions"]["EU"]["status"] == "review"
    assert {w["level"] for w in r["regions"]["EU"]["restricted"]} == {"yellow"}


def test_di_ung(analyzer):
    r = run(analyzer, "Aqua, Prunus Amygdalus Dulcis Oil, Parfum, Linalool", "rinse_off")
    found = {a["code"]: a for a in r["allergens"]}
    assert found["linalool"]["declared_on_label"] and found["linalool"]["eu_label_above_pct"] == 0.01
    assert found["tree_nut"]["name"] == "hạt cây" and found["tree_nut"]["eu_label_above_pct"] is None
    assert "fragrance" in found


def test_quy_dinh_eu_khong_tinh_cho_khu_vuc_khac(tables):
    """Chất chỉ có trong danh mục CosIng: EU kết luận, khu vực khác chỉ nêu tham khảo."""
    rows = [r for r in tables["ingredients"] if r["id"] in ("ing_aqua", "ing_glycerin")]
    a = InciAnalyzer(Fake({**tables, "ingredients": rows}))
    entries = a.matcher().catalog.entries.values()
    name = next(e.inci_name for e in entries if len(e.rules) == 1 and e.rules[0]["annex"] == "II" and "," not in e.inci_name)
    r = run(a, f"Aqua, {name}")["regions"]
    assert r["EU"]["banned"] and not r["VN"]["banned"]
    assert r["VN"]["status"] == "review" and r["VN"]["eu_reference"]


@pytest.mark.parametrize("bad", [{"product_type": "spray"}, {"regions": ("XX",)}, {"ph": 20}])
def test_tham_so_sai(analyzer, bad):
    with pytest.raises(ValueError):
        run(analyzer, "Aqua", **bad)


# ---------------------------------------------------------------- công thức tương tự, cache


class Fake:
    """Nguồn giả, đếm số lần bị hỏi."""

    def __init__(self, tables, fail=False):
        self.tables, self.fail, self.calls, self.reads = tables, fail, [], 0

    def fetch_tables(self):
        self.reads += 1
        return self.tables

    def similar_recipes(self, ids, product_type=None):
        self.calls.append((ids, product_type))
        if self.fail:
            raise OSError("mất mạng")
        return [{"id": "rcp_x"}]


def test_cong_thuc_tuong_tu(tables):
    src = Fake(tables)
    a = InciAnalyzer(src)
    text = "Aqua, Glycerin, Niacinamide, Xanthan Gum, Phenoxyethanol, Tocopherol, Parfum"
    assert a.analyze(text)["similar_recipes"] == [{"id": "rcp_x"}]
    assert src.calls == [(["ing_glycerin", "ing_niacinamide"], "leave_on")], "chỉ gửi hoạt chất và nền chính"
    a.analyze(text)
    assert len(src.calls) == 1 and src.reads == 1, "lần sau lấy từ RAM"
    a.analyze(text, "rinse_off")
    assert len(src.calls) == 2


def test_mat_csdl_van_phan_tich_duoc(tables):
    src = Fake(tables, fail=True)
    a = InciAnalyzer(src)
    r = a.analyze("Aqua, Glycerin")
    assert r["similar_recipes"] is None and len(r["ingredients"]) == 2
    a.analyze("Aqua, Glycerin")
    assert len(src.calls) == 2, "lần lỗi không được giữ lại"


def test_khong_co_hoat_chat_thi_dung_cac_chat_con_lai(analyzer):
    m = analyzer.matcher().match
    assert key_ingredients([m("Aqua"), m("Xanthan Gum"), m("Chất Lạ")]) == ["ing_xanthan"]


def test_goi_that_vao_csdl(source, dsn):
    a = InciAnalyzer(source)
    rows = a.analyze("Aqua, Glycerin, Panthenol, Phenoxyethanol")["similar_recipes"]
    assert isinstance(rows, list) and len(rows) <= 3
    json.dumps(rows)


def test_doc_lai_o_luong_nen(tables):
    src = Fake(tables)
    store = CatalogStore(src, ttl=3600, background=True)
    first = store.get()
    store._bucket -= 1  # như thể đã hết hạn
    store._load.cache_clear()
    assert store.get() is first, "hết hạn vẫn trả ngay bản cũ"
    for _ in range(200):
        if src.reads == 2 and store._last is not first:
            break
        time.sleep(0.05)
    assert src.reads == 2 and store.get() is not first
    store.clear()
    assert store.get() is not None and src.reads == 3, "clear() thì lần gọi sau đọc ngay"


def test_duoi_50_ms(analyzer):
    text = ", ".join(i.inci_name for i in list(analyzer.matcher().catalog.ingredients.values())[::90] if "," not in i.inci_name)
    analyzer.matcher().match.cache_clear()
    best = min(run(analyzer, text)["timing_ms"]["analysis"] for _ in range(3))
    assert best < 50


def test_du_lieu_bat_bien(analyzer):
    with pytest.raises(dataclasses.FrozenInstanceError):
        analyzer.matcher().match("Glycerin").score = 1
