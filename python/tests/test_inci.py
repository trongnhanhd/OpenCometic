import json

import pytest

from opencosmetic import analyze


def codes(r):
    return {(w.code, w.level) for w in r.warnings}


def test_nhan_khong_co_phan_tram(catalog):
    r = analyze(catalog, "Aqua, Glycerin, Niacinamide, Phenoxyethanol, Chất Lạ")
    assert r.estimated and r.unknown == ["Chất Lạ"]
    assert sum(i.pct.est for i in r.items) == pytest.approx(100, abs=0.5)
    assert [i.pct.below_one for i in r.items] == [False, False, False, True, True]
    assert all(i.pct.hi <= 1 for i in r.items[3:])
    assert {s.skin_type for s in r.skin} == {"dry", "oily", "combination", "normal", "sensitive"}
    json.dumps(r.to_dict())


def test_uoc_luong_khong_ket_luan_chac_la_vuot(catalog):
    """Phenoxyethanol đứng thứ hai trên nhãn: ước lượng cao, nhưng không đủ căn cứ nói là vượt 1%."""
    known = analyze(catalog, "Aqua ; 95\nPhenoxyethanol ; 5")
    assert ("over_limit", "red") in codes(known)
    assert {x.region for x in known.items[1].limits if x.status == "exceeds"} == {"VN", "ASEAN", "EU"}
    guess = analyze(catalog, "Aqua, Phenoxyethanol")
    assert not any(level == "red" for _, level in codes(guess))


def test_ghi_hai_lan_thi_cong_lai(catalog):
    r = analyze(catalog, "Aqua ; 98,6\nPhenoxyethanol ; 0,7\nPhenoxyethanol ; 0,7")
    assert [w.code for w in r.warnings if w.level == "red"] == ["over_limit"]


def test_chat_cam(catalog):
    banned = next(i for i in catalog.ingredients.values() if i.banned)
    r = analyze(catalog, f"Aqua, {banned.inci_name}")
    assert ("banned", "red") in codes(r)


def test_khu_vuc(catalog):
    r = analyze(catalog, "Aqua ; 95\nPhenoxyethanol ; 5", regions=("VN",))
    assert [x.region for x in r.items[1].limits] == ["VN"]


@pytest.mark.parametrize("bad", [{"product_type": "spray"}, {"regions": ("XX",)}, {"ph": 20}])
def test_tham_so_sai(catalog, bad):
    with pytest.raises(ValueError):
        analyze(catalog, "Aqua", **bad)


@pytest.mark.parametrize("text", ["", " \n ", ",,,", "%", "#", "a" * 100_000, "Aqua," * 5000, "(" * 3000, "1,2," * 3000])
def test_van_ban_la(catalog, text):
    analyze(catalog, text).to_dict()
