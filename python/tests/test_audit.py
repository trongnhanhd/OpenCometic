"""Bản quét Python phải kết luận giống recipe_safety_audit() trong CSDL, trên công thức có sẵn và trên công thức tạo ngẫu nhiên."""

import random

import psycopg2
import psycopg2.extras
import pytest

from auto_audit_recipe import run
from opencosmetic.audit import audit

LEGAL = {"over_limit", "inhalation", "not_listed", "unverified", "banned", "custom_ingredient", "region_unverified", "total", "no_preservative"}


@pytest.fixture
def cur(dsn):
    """Mọi thay đổi trong một giao dịch rồi bỏ, không để lại gì trong CSDL kiểm thử."""
    conn = psycopg2.connect(dsn)
    try:
        with conn.cursor() as c:
            yield c
    finally:
        conn.rollback()
        conn.close()


class InTransaction:
    """Source dùng chung giao dịch của kiểm thử."""

    def __init__(self, cur, tables):
        self.cur, self.tables = cur, tables

    def _one(self, sql, args):
        self.cur.execute(sql, args)
        return self.cur.fetchone()[0]

    def fetch_tables(self):
        return self.tables

    def recipes_for_audit(self, scope, ids=None):
        return self._one("select public.recipes_for_audit(%s, %s)", (scope, ids))

    def save_audit(self, recipe_id, fingerprint, log):
        return self._one("select public.save_recipe_audit(%s, %s, %s)", (recipe_id, fingerprint, psycopg2.extras.Json(log)))


def add(cur, rid, items, **over):
    row = {"title": "Kem thử quét", "category": "face_care", "kind": "leave_on", "water": False, "regions": ["VN"], **over}
    cur.execute(
        """insert into recipes (id, slug, title_vi, category, product_type, contains_water, target_regions, author_id, status)
           values (%s, %s, %s, %s, %s, %s, %s, null, 'draft')""",
        (rid, rid.replace("_", "-"), row["title"], row["category"], row["kind"], row["water"], row["regions"]),
    )
    cur.execute("insert into recipe_phases (recipe_id, code, name_vi, position) values (%s, 'A', 'Pha A', 1)", (rid,))
    for n, (ing, pct) in enumerate(items, 1):
        cur.execute(
            "insert into recipe_items (recipe_id, phase_code, position, ingredient_id, percentage) values (%s, 'A', %s, %s, %s)", (rid, n, ing, pct)
        )


def compare(cur, catalog, ids):
    cur.execute("select public.recipes_for_audit('new', %s)", (ids,))
    recipes = cur.fetchone()[0]
    assert len(recipes) == len(ids)
    seen = set()
    for r in recipes:
        mine = audit(catalog, r)
        cur.execute("select public.recipe_safety_audit(%s)", (r["id"],))
        db = cur.fetchone()[0]

        def flat(log):
            # Căn cứ pháp lý không so: hai điều khoản cùng mức thì lấy điều nào cũng đúng
            return sorted(
                (f["level"], f["code"], f.get("ingredient_id", ""), region, float(f.get("limit_pct", -1)), f.get("basis", ""))
                for f in log["findings"]
                if f["code"] in LEGAL
                for region in f["regions"] or [""]
            )

        assert flat(mine) == flat(db), r["id"]
        assert mine["checks"] == {**db["checks"], "total_pct": pytest.approx(float(db["checks"]["total_pct"]), abs=1e-3)}, r["id"]
        reds = [f for f in mine["findings"] if f["code"] not in LEGAL and f["level"] == "red"]
        if not reds:
            assert mine["regions"] == db["regions"], r["id"]
            assert mine["compliant_regions"] == db["compliant_regions"], r["id"]
        seen |= {f["code"] for f in mine["findings"]}
    return seen


def test_khop_voi_csdl(cur, catalog):
    cur.execute("select array_agg(id) from recipes")
    compare(cur, catalog, cur.fetchone()[0])

    rng = random.Random(11)
    cur.execute("select array_agg(id order by id) from ingredients")
    every = cur.fetchone()[0]
    cur.execute("select array_agg(distinct ingredient_id order by ingredient_id) from regulatory_limits")
    limited = cur.fetchone()[0]
    ids = []
    for n in range(300):
        picked = list(dict.fromkeys(rng.sample(limited, 4) + rng.sample(every, 3)))
        items = [(i, rng.choice([0.01, 0.1, 0.3, 0.5, 1, 2, 5, 10])) for i in picked]
        if n % 5:
            items.append(("ing_cct", round(100 - sum(p for i, p in items), 3)) if "ing_cct" not in picked else ("ing_jojoba", 1))
        ids.append(f"rcp_audit_{n}")
        add(
            cur, ids[-1], items,
            title=rng.choice(["Kem thử", "Phấn thử", "Xịt thử"]) + f" quét {n}",
            category=rng.choice(["face_care", "body_care", "lip_care", "hair_care"]),
            kind=rng.choice(["leave_on", "rinse_off"]), water=rng.random() < 0.4,
            regions=rng.sample(["VN", "ASEAN", "EU", "US", "CN", "KR"], rng.randint(0, 4)),
        )  # fmt: skip
    seen = compare(cur, catalog, ids)
    assert {"over_limit", "inhalation", "not_listed", "unverified", "region_unverified", "total", "no_preservative"} <= seen


def test_khong_lo_ty_le(cur, catalog):
    # Axit salicylic 1,337% vượt mức 0,5% của sản phẩm dưỡng thể. Báo cáo không được lộ tỷ lệ của từng chất.
    add(cur, "rcp_audit_x", [("ing_cct", 98.663), ("ing_salicylic_acid", 1.337)], category="body_care")
    cur.execute("select public.recipes_for_audit('new', array['rcp_audit_x'])")
    report = audit(catalog, cur.fetchone()[0][0])
    assert report["level"] == "red" and "VN" not in report["compliant_regions"]
    assert "1.337" not in str(report) and "1,337" not in str(report)


def test_quet_va_ghi(cur, tables):
    source = InTransaction(cur, tables)
    add(cur, "rcp_audit_w", [("ing_cct", 100)])
    cur.execute("update recipes set updated_at = '2026-01-01', safety_audit_log = '{\"engine\": \"sql\"}' where id = 'rcp_audit_w'")
    cur.execute("select updated_at from recipes where id = 'rcp_audit_w'")
    before = cur.fetchone()
    assert run(source, ids=["rcp_audit_w"])["green"] == 1
    cur.execute("select safety_audit_log ->> 'engine', safety_audit_log -> 'compliant_regions' from recipes where id = 'rcp_audit_w'")
    assert cur.fetchone() == ("python", ["VN", "ASEAN", "EU"])
    cur.execute("select updated_at from recipes where id = 'rcp_audit_w'")
    assert cur.fetchone() == before, "quét lại không tính là sửa công thức"
    assert run(source, ids=["rcp_audit_w", "rcp_khong_co"])["failed"] == 1


def test_cong_thuc_doi_trong_luc_quet(cur, tables):
    source = InTransaction(cur, tables)
    add(cur, "rcp_audit_c", [("ing_cct", 100)])
    real = source.recipes_for_audit

    def then_edit(scope, ids=None):
        rows = real(scope, ids)
        cur.execute("update recipe_items set percentage = 60 where recipe_id = 'rcp_audit_c'")
        return rows

    source.recipes_for_audit = then_edit
    assert run(source, ids=["rcp_audit_c"])["changed"] == 1
    cur.execute("select safety_audit_log from recipes where id = 'rcp_audit_c'")
    assert cur.fetchone() == (None,)
