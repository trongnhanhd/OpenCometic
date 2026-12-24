"""Đọc, ghi dữ liệu trên Supabase: qua psycopg2 (chuỗi kết nối Postgres) hoặc supabase-py (REST).

Hai lớp có cùng các hàm nên phần phân tích không cần biết đang dùng đường nào. Các bảng tra cứu đều công khai, đọc được bằng
khoá publishable; đọc lượt bấm và sửa link mua cần chuỗi kết nối Postgres hoặc khoá secret, chỉ dùng ở máy chủ.
"""

from __future__ import annotations

import json
import os
from collections.abc import Iterator
from concurrent.futures import ThreadPoolExecutor
from contextlib import AbstractContextManager, closing, contextmanager
from dataclasses import dataclass
from decimal import Decimal
from typing import Any, Protocol

Row = dict[str, Any]
Tables = dict[str, list[Row]]


@dataclass(frozen=True)
class TableSpec:
    columns: tuple[str, ...]
    order: tuple[str, ...]
    where: tuple[str, str] | None = None


#: Bảng cần cho phân tích. Bảng hơn 1.000 dòng phải đọc theo trang khi qua REST, nên bảng nào cũng cần thứ tự cố định.
TABLES: dict[str, TableSpec] = {
    "ingredients": TableSpec(
        (
            "id",
            "name_vi",
            "name_en",
            "inci_name",
            "is_blend",
            "functions",
            "phase_hint",
            "typical_use_min",
            "typical_use_max",
            "allergens",
            "affiliate_links",
            "synonyms",
            "is_one_percent_marker",
        ),
        ("id",),
        ("status", "approved"),
    ),
    "equipment": TableSpec(("id", "name_vi", "affiliate_links"), ("id",)),
    "legal_regions": TableSpec(("code", "name_vi", "limit_jurisdictions", "limits_status", "position"), ("position", "code")),
    "regulatory_limits": TableSpec(
        ("ingredient_id", "jurisdiction", "ref", "product_type", "max_pct", "acid_factor", "basis", "max_pct_body", "max_pct_lip", "no_inhalation"),
        ("id",),
    ),
    "inci_catalog": TableSpec(("inci_key", "inci_name", "functions", "eu_annex_refs", "is_fragrance_allergen"), ("inci_key",)),
    "inci_catalog_eu_links": TableSpec(("inci_key", "annex", "ref"), ("inci_key", "annex", "ref")),
    "inci_eu_annex_entries": TableSpec(("annex", "ref", "part", "substance", "max_pct", "scope", "basis", "other_text"), ("annex", "ref", "part")),
    "inci_catalog_guides": TableSpec(("inci_key", "use_min", "use_max"), ("inci_key",)),
    "ingredient_skin_traits": TableSpec(("ingredient_id", "traits", "full_pct", "comedogenic"), ("ingredient_id",)),
    "skin_traits": TableSpec(("code", "name_vi", "ref_pct", "rinse_off_full"), ("code",)),
    "skin_trait_weights": TableSpec(("trait", "skin_type", "weight"), ("trait", "skin_type")),
    "hazard_combo_rules": TableSpec(("id", "level", "title_vi", "basis"), ("id",)),
    "hazard_name_sets": TableSpec(("set_id", "inci_key"), ("set_id", "inci_key")),
    "hazard_sum_rules": TableSpec(
        ("id", "title_vi", "unit_vi", "fail_leave_on", "fail_rinse_off", "single_counts", "soft_only", "limit_text_vi", "basis"), ("id",)
    ),
    "hazard_sum_members": TableSpec(("rule_id", "inci_key", "factor"), ("rule_id", "inci_key")),
}

CLICK_COLUMNS = ("day", "item_kind", "item_id", "platform", "seller", "source", "clicks")
ITEM_TABLE = {"ingredient": "ingredients", "equipment": "equipment"}


class Source(Protocol):
    def session(self) -> AbstractContextManager[None]: ...
    def fetch_tables(self) -> Tables: ...
    def affiliate_go(self, kind: str, item_id: str, platform: str, seller: str, source: str) -> str | None: ...
    def set_links(self, kind: str, item_id: str, links: list[Row]) -> bool: ...
    def clicks_since(self, day: str) -> list[Row]: ...
    def similar_recipes(self, ingredient_ids: list[str], product_type: str | None = None) -> list[Row]: ...
    def recipes_for_audit(self, scope: str, ids: list[str] | None = None) -> list[Row]: ...
    def save_audit(self, recipe_id: str, fingerprint: str, log: Row) -> bool: ...


def _plain(value: Any) -> Any:
    return float(value) if isinstance(value, Decimal) else value


class PostgresSource:
    """Kết nối thẳng bằng psycopg2. Mỗi lần gọi mở một kết nối rồi đóng: danh mục đã có cache nên hiếm khi phải đọc,
    và không giữ kết nối rảnh trên Supabase. Nên dùng chuỗi kết nối "pooler" của Supabase.

    Công việc gọi nhiều lần liên tiếp thì bọc trong `with source.session():` để dùng chung một kết nối."""

    def __init__(self, dsn: str, connect_timeout: int = 10):
        self._dsn = dsn
        self._timeout = connect_timeout
        self._shared: Any = None

    def _connect(self) -> Any:
        import psycopg2

        return psycopg2.connect(self._dsn, connect_timeout=self._timeout)

    @contextmanager
    def session(self) -> Iterator[None]:
        self._shared = self._connect()
        try:
            yield
        finally:
            self._shared.close()
            self._shared = None

    def _run(self, work, readonly: bool = True):
        if self._shared is None:
            with closing(self._connect()) as conn:
                return self._work(conn, work, readonly)
        if self._shared.closed:
            self._shared = self._connect()  # máy chủ cắt giữa chừng: các công thức sau vẫn quét tiếp
        return self._work(self._shared, work, readonly)

    @staticmethod
    def _work(conn: Any, work, readonly: bool):
        # Đọc trong một ảnh chụp duy nhất để các bảng khớp nhau, kể cả khi có người đang sửa dữ liệu
        conn.set_session(isolation_level="REPEATABLE READ" if readonly else "DEFAULT", readonly=readonly)
        with conn, conn.cursor() as cur:
            return work(cur)

    def fetch_tables(self) -> Tables:
        def work(cur) -> Tables:
            out: Tables = {}
            for table, spec in TABLES.items():
                where = f"where {spec.where[0]} = %s" if spec.where else ""
                cur.execute(
                    f"select {', '.join(spec.columns)} from public.{table} {where} order by {', '.join(spec.order)}",
                    (spec.where[1],) if spec.where else None,
                )
                out[table] = [dict(zip(spec.columns, map(_plain, row))) for row in cur]
            return out

        return self._run(work)

    def affiliate_go(self, kind: str, item_id: str, platform: str, seller: str, source: str) -> str | None:
        def work(cur):
            cur.execute("select public.affiliate_go(%s, %s, %s, %s, %s)", (item_id, platform, seller, source, kind))
            return cur.fetchone()[0]

        return self._run(work, readonly=False)

    def set_links(self, kind: str, item_id: str, links: list[Row]) -> bool:
        def work(cur):
            cur.execute(f"update public.{ITEM_TABLE[kind]} set affiliate_links = %s::jsonb where id = %s", (json.dumps(links), item_id))
            return cur.rowcount == 1

        return self._run(work, readonly=False)

    def clicks_since(self, day: str) -> list[Row]:
        def work(cur):
            cur.execute(f"select {', '.join(CLICK_COLUMNS)} from public.affiliate_clicks where day >= %s order by day", (day,))
            return [dict(zip(CLICK_COLUMNS, (r[0].isoformat(), *r[1:]))) for r in cur]

        return self._run(work)

    def similar_recipes(self, ingredient_ids: list[str], product_type: str | None = None) -> list[Row]:
        def work(cur):
            cur.execute("select * from public.match_similar_recipes(%s::text[], %s)", (ingredient_ids, product_type))
            return [dict(zip((c.name for c in cur.description), row)) for row in cur]

        return self._run(work)

    def recipes_for_audit(self, scope: str, ids: list[str] | None = None) -> list[Row]:
        def work(cur):
            cur.execute("select public.recipes_for_audit(%s, %s)", (scope, ids))
            return cur.fetchone()[0]

        return self._run(work)

    def save_audit(self, recipe_id: str, fingerprint: str, log: Row) -> bool:
        def work(cur):
            cur.execute("select public.save_recipe_audit(%s, %s, %s::jsonb)", (recipe_id, fingerprint, json.dumps(log)))
            return cur.fetchone()[0]

        return self._run(work, readonly=False)


class SupabaseSource:
    """Qua supabase-py. Nhận client tạo sẵn bằng supabase.create_client(url, key)."""

    PAGE = 1000  # Supabase trả tối đa 1.000 dòng mỗi lần

    def __init__(self, client: Any):
        self._db = client

    @contextmanager
    def session(self) -> Iterator[None]:
        yield  # gọi REST, không có kết nối để giữ

    def _pages(self, query) -> list[Row]:
        rows: list[Row] = []
        while True:
            page = query().range(len(rows), len(rows) + self.PAGE - 1).execute().data
            rows += page
            if len(page) < self.PAGE:
                return rows

    def fetch_tables(self) -> Tables:
        def query(table: str, spec: TableSpec):
            q = self._db.table(table).select(",".join(spec.columns))
            if spec.where:
                q = q.eq(*spec.where)
            for column in spec.order:
                q = q.order(column)
            return q

        # Mỗi trang là một lượt đi về; đọc các bảng cùng lúc để không phải chờ nối tiếp hơn hai mươi lượt
        with ThreadPoolExecutor(max_workers=6) as pool:
            jobs = {table: pool.submit(self._pages, lambda t=table, s=spec: query(t, s)) for table, spec in TABLES.items()}
            return {table: job.result() for table, job in jobs.items()}

    def affiliate_go(self, kind: str, item_id: str, platform: str, seller: str, source: str) -> str | None:
        args = {"p_item": item_id, "p_platform": platform, "p_seller": seller, "p_source": source, "p_kind": kind}
        return self._db.rpc("affiliate_go", args).execute().data

    def set_links(self, kind: str, item_id: str, links: list[Row]) -> bool:
        return bool(self._db.table(ITEM_TABLE[kind]).update({"affiliate_links": links}).eq("id", item_id).execute().data)

    def clicks_since(self, day: str) -> list[Row]:
        def query():
            q = self._db.table("affiliate_clicks").select(",".join(CLICK_COLUMNS)).gte("day", day)
            for column in CLICK_COLUMNS[:-1]:
                q = q.order(column)
            return q

        return self._pages(query)

    def similar_recipes(self, ingredient_ids: list[str], product_type: str | None = None) -> list[Row]:
        args = {"p_ingredient_ids": ingredient_ids, "p_product_type": product_type}
        return self._db.rpc("match_similar_recipes", args).execute().data

    def recipes_for_audit(self, scope: str, ids: list[str] | None = None) -> list[Row]:
        return self._db.rpc("recipes_for_audit", {"p_scope": scope, "p_ids": ids}).execute().data

    def save_audit(self, recipe_id: str, fingerprint: str, log: Row) -> bool:
        return self._db.rpc("save_recipe_audit", {"p_recipe_id": recipe_id, "p_fingerprint": fingerprint, "p_log": log}).execute().data


def source_from_env() -> Source:
    """DATABASE_URL thì dùng psycopg2; không có thì dùng supabase-py với SUPABASE_URL và SUPABASE_KEY."""
    if dsn := os.environ.get("DATABASE_URL"):
        return PostgresSource(dsn)
    url, key = os.environ.get("SUPABASE_URL"), os.environ.get("SUPABASE_KEY")
    if not (url and key):
        raise RuntimeError("Cần đặt DATABASE_URL, hoặc SUPABASE_URL và SUPABASE_KEY")
    from supabase import create_client

    return SupabaseSource(create_client(url, key))
