import copy

import psycopg2
import pytest

from opencosmetic import Affiliate, CatalogStore, RevenueGuess, analyze

LINKS = [
    {"platform": "shopee", "seller": "Shop A", "url": "https://s.shopee.vn/abc"},
    {"platform": "lazada", "seller": "Shop B", "url": "https://www.lazada.vn/b", "active": False},
]


@pytest.fixture
def shop(source, dsn, catalog):
    shop = Affiliate(source, CatalogStore(source))
    shop.set_links("ing_glycerin", LINKS)
    yield shop
    shop.set_links("ing_glycerin", [])
    with psycopg2.connect(dsn) as conn, conn.cursor() as cur:
        cur.execute("delete from affiliate_clicks")


def test_gan_vao_ket_qua_phan_tich(shop, catalog):
    result = analyze(catalog, "Aqua, Glycerin, Chất Lạ").to_dict()
    before = copy.deepcopy(result)
    out = shop.attach_analysis(result)
    assert result == before
    assert [len(i["buy_links"]) for i in out["items"]] == [0, 1, 0]
    assert out["items"][1]["buy_links"][0] == {
        "platform": "shopee", "seller": "Shop A", "url": "https://s.shopee.vn/abc", "rel": "sponsored nofollow noopener",
    }  # fmt: skip
    assert "hoa hồng" in out["affiliate_disclosure"]
    assert shop.attach_analysis(analyze(catalog, "Aqua").to_dict())["affiliate_disclosure"] is None


def test_khong_moi_mua_chat_cam(shop, source, catalog):
    banned = next(i for i in catalog.ingredients.values() if i.banned)
    shop.set_links(banned.id, LINKS)
    try:
        out = shop.attach_analysis(analyze(catalog, f"Aqua, {banned.inci_name}").to_dict())
        assert out["items"][1]["buy_links"] == []
    finally:
        shop.set_links(banned.id, [])


def batch(status="buy", warnings=()):
    row = {"id": "ing_glycerin", "name": "Glycerin"}
    return {
        "phases": [{"code": "water", "items": [row, {"id": "ing_aqua"}]}],
        "kit": {"sets": 1, "items": [{**row, "status": status}]},
        "warnings": list(warnings),
    }


def test_gan_vao_phong_pha_che(shop, source, catalog):
    out = shop.attach_lab(batch())
    assert len(out["phases"][0]["items"][0]["buy_links"]) == len(out["kit"]["items"][0]["buy_links"]) == 1
    assert out["affiliate_disclosure"] and out["kit"]["sets"] == 1 and "equipment" not in out
    assert shop.attach_lab(batch(status="owned"))["affiliate_disclosure"] is None
    assert shop.attach_lab(batch(warnings=[{"code": "banned", "ingredientIds": ["ing_glycerin"]}]))["affiliate_disclosure"] is None


def test_link_qua_trang_de_dem(shop, source):
    via = Affiliate(source, CatalogStore(source), click_url="https://example.com/mua")
    assert via.links("ing_glycerin", "lab")[0]["url"] == "https://example.com/mua?loai=ingredient&ma=ing_glycerin&san=shopee&shop=Shop+A&tu=lab"


def test_dem_va_bao_cao(shop):
    for source in ("lab", "lab", "inci"):
        assert shop.click("ing_glycerin", "shopee", "shop a", source) == "https://s.shopee.vn/abc"
    assert shop.click("ing_glycerin", "lazada", "Shop B", "lab") is None
    assert shop.click("ing_glycerin", "shopee", "Shop A", "lab", kind="recipes") is None
    assert shop.report(by="source") == [{"source": "lab", "clicks": 2}, {"source": "inci", "clicks": 1}]
    guess = RevenueGuess(conversion=0.5, order_vnd=200_000, commission=0.05)
    assert shop.report(days=1, guess=guess) == [{"item_id": "ing_glycerin", "clicks": 3, "estimated_vnd": 15_000}]


def test_csdl_loi_thi_van_toi_cua_hang(shop, monkeypatch):
    shop.links("ing_glycerin", "lab")  # đã có cache

    def broken(*_):
        raise ConnectionError

    monkeypatch.setattr(shop._source, "affiliate_go", broken)
    assert shop.click("ing_glycerin", "shopee", "Shop A", "lab") == "https://s.shopee.vn/abc"


def test_link_la_bi_csdl_tu_choi(shop):
    with pytest.raises(psycopg2.errors.CheckViolation):
        shop.set_links("ing_glycerin", [{"platform": "shopee", "seller": "Shop A", "url": "https://evil.com/a"}])
    with pytest.raises(LookupError):
        shop.set_links("ing_khong_co", LINKS)
