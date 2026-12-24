"""Danh mục nguyên liệu và quy định đã lập chỉ mục sẵn, kèm cache để không hỏi lại Supabase ở mỗi lần phân tích."""

from __future__ import annotations

import json
import logging
import re
import threading
import time
import unicodedata
import zlib
from collections import defaultdict
from dataclasses import dataclass, field
from functools import lru_cache
from typing import Any

from .source import TABLES, Row, Source, Tables

log = logging.getLogger(__name__)

ALIASES = {
    "water": "ing_aqua", "aquawater": "ing_aqua", "wateraqua": "ing_aqua", "eau": "ing_aqua",
    "vitamine": "ing_tocopherol", "vitaminb3": "ing_niacinamide", "vitaminb5": "ing_panthenol", "dpanthenol": "ing_panthenol",
    "provitaminb5": "ing_panthenol", "glycerol": "ing_glycerin", "glycerine": "ing_glycerin",
}  # fmt: skip
CATALOG_ALIASES = {"water": "aqua", "eau": "aqua", "fragrance": "parfum", "perfume": "parfum", "aroma": "parfum"}

_AND = re.compile(r"\(and\)|&")
_NOT_KEY = re.compile(r"[^a-z0-9]+")
_NAME_PARTS = re.compile(r"[/()]")
_ALT_NAME = re.compile(r"^(.+?)\s+\(([^()]+)\)$")


@lru_cache(maxsize=32_768)
def normalize(name: str) -> str:
    """Khoá so tên: chữ thường, bỏ dấu, bỏ mọi ký tự không phải chữ và số. Cùng cách với normalize() trong lib/analyze.ts."""
    s = "".join(c for c in unicodedata.normalize("NFD", name.lower()) if not "\u0300" <= c <= "\u036f").replace("đ", "d")
    return _NOT_KEY.sub("", _AND.sub(" and ", s))


#: Đặc tính với da suy từ chức năng, khi nguyên liệu chưa khai báo riêng (như skin_default_traits trong SQL)
_DEFAULT_TRAITS = {
    "humectant": "humectant", "emollient": "light_emollient", "butter": "rich_emollient", "wax": "occlusive",
    "fragrance": "fragrance", "exfoliant": "exfoliant_acid", "surfactant": "mild_surfactant", "antioxidant": "antioxidant",
}  # fmt: skip


@dataclass(frozen=True, slots=True)
class Ingredient:
    id: str
    name_vi: str
    inci_name: str
    functions: tuple[str, ...]
    phase_hint: str | None
    use_min: float | None
    use_max: float | None
    traits: frozenset[str]
    full_pct: float | None
    comedogenic: int
    annex_refs: tuple[str, ...]
    allergens: tuple[str, ...] = ()
    synonyms: tuple[str, ...] = ()
    #: Hầu như luôn dùng không quá 1%: các chất ghi sau nó trên nhãn cũng không quá 1%
    one_percent_marker: bool = False

    @property
    def banned(self) -> bool:
        """Thư viện ghi liều tối đa bằng 0 cho chất cấm hoặc không được tự pha."""
        return self.use_max == 0

    @property
    def preservative(self) -> bool:
        return "preservative" in self.functions


@dataclass(frozen=True, slots=True)
class Limit:
    jurisdiction: str
    product_type: str
    #: % nguyên liệu tối đa, đã quy đổi khi luật tính theo axit
    max_as_is: float
    ref: str | None
    #: Như ghi trong luật: tính theo nguyên liệu (as_is) hoặc theo axit (as_acid)
    max_pct: float = 0.0
    basis: str = "as_is"
    acid_factor: float = 1.0
    #: Mức riêng khi sản phẩm lưu trên da là loại dưỡng thể hoặc cho môi
    max_body: float | None = None
    max_lip: float | None = None
    #: Không dùng cho sản phẩm có thể hít vào phổi
    no_inhalation: bool = False


@dataclass(frozen=True, slots=True)
class CatalogEntry:
    """Chất chưa có trong thư viện nhưng có trong danh mục INCI tham chiếu (CosIng)."""

    key: str
    inci_name: str
    functions: tuple[str, ...]
    annex_refs: tuple[str, ...]
    rules: tuple[Row, ...]
    use: tuple[float, float] | None
    #: Chất gây dị ứng hương liệu mà EU bắt ghi tên trên nhãn
    fragrance_allergen: bool = False


@dataclass(frozen=True, slots=True)
class Region:
    code: str
    name: str
    jurisdictions: frozenset[str]
    status: str


@dataclass(frozen=True)
class Catalog:
    ingredients: dict[str, Ingredient]
    by_name: dict[str, str]
    limits: dict[str, tuple[Limit, ...]]
    regions: dict[str, Region]
    entries: dict[str, CatalogEntry]
    traits: tuple[Row, ...]
    weights: dict[tuple[str, str], float]
    combo_rules: dict[str, Row]
    name_sets: dict[str, frozenset[str]]
    sum_rules: tuple[Row, ...]
    #: (loại, mã) -> link mua đang bật; loại là ingredient hoặc equipment
    links: dict[tuple[str, str], tuple[Row, ...]] = field(default_factory=dict)

    def match(self, name: str) -> Ingredient | None:
        """Tìm trong thư viện theo tên INCI, tên Anh, tên Việt hoặc bí danh; "Aqua (Water)" thì thử cả từng phần."""
        found = self.by_name.get(normalize(name))
        if not found:
            keys = (normalize(p) for p in _NAME_PARTS.split(name))
            found = next((self.by_name[k] for k in keys if len(k) > 2 and k in self.by_name), None)
        return self.ingredients[found] if found else None

    def match_entry(self, name: str) -> CatalogEntry | None:
        for part in (name, *_NAME_PARTS.split(name)):
            key = normalize(part)
            if entry := self.entries.get(CATALOG_ALIASES.get(key, key)):
                return entry
        return None


#: Khoảng dùng thường gặp theo chức năng CosIng, theo thứ tự ưu tiên. Trùng FUNCTION_GUIDES trong lib/analyze.ts.
FUNCTION_USE: tuple[tuple[str, float, float], ...] = (
    ("uv-filter", 1, 10), ("preservative", 0.1, 1), ("hair-dyeing", 0.1, 2), ("cosmetic-colorant", 0.01, 5), ("surfactant", 2, 15),
    ("cleansing", 2, 15), ("emulsifying", 1, 5), ("chelating", 0.05, 0.2), ("buffering", 0.01, 1), ("antioxidant", 0.01, 1),
    ("humectant", 1, 10), ("moisturising", 0.5, 5), ("emollient", 1, 20), ("viscosity-controlling", 0.2, 3), ("gel-forming", 0.2, 2),
    ("film-forming", 0.5, 5), ("hair-conditioning", 0.5, 5), ("skin-protecting", 1, 10), ("soothing", 0.1, 2), ("skin-conditioning", 0.1, 5),
    ("opacifying", 0.5, 3), ("abrasive", 1, 10), ("absorbent", 1, 10), ("bulking", 1, 20), ("perfuming", 0.01, 1), ("solvent", 1, 20),
    ("antistatic", 0.5, 3), ("antimicrobial", 0.1, 2), ("deodorant", 0.1, 2), ("uv-absorber", 0.05, 1), ("hydrotrope", 0.5, 3),
    ("astringent", 0.5, 5), ("oral-care", 0.1, 5), ("masking", 0.01, 1),
)  # fmt: skip


def build_catalog(t: Tables) -> Catalog:
    skin = {r["ingredient_id"]: r for r in t["ingredient_skin_traits"]}
    refs = {r["inci_key"]: tuple((r["eu_annex_refs"] or "").split()) for r in t["inci_catalog"]}

    ingredients: dict[str, Ingredient] = {}
    for r in t["ingredients"]:
        s = skin.get(r["id"])
        if s:
            traits = set(s["traits"] or ())
        else:
            traits = {_DEFAULT_TRAITS[f] for f in r["functions"] if f in _DEFAULT_TRAITS} | ({"fragrance"} & set(r["allergens"]))
        ingredients[r["id"]] = Ingredient(
            id=r["id"], name_vi=r["name_vi"], inci_name=r["inci_name"], functions=tuple(r["functions"]), phase_hint=r["phase_hint"],
            use_min=r["typical_use_min"], use_max=r["typical_use_max"], traits=frozenset(traits),
            full_pct=s["full_pct"] if s else None, comedogenic=(s and s["comedogenic"]) or 0,
            annex_refs=refs.get(normalize(r["inci_name"]), ()), allergens=tuple(r["allergens"]), synonyms=tuple(r["synonyms"]),
            one_percent_marker=r["is_one_percent_marker"],
        )  # fmt: skip

    limits: defaultdict[str, list[Limit]] = defaultdict(list)
    for r in t["regulatory_limits"]:
        limits[r["ingredient_id"]].append(
            Limit(
                r["jurisdiction"], r["product_type"], r["max_pct"] / r["acid_factor"], r["ref"], r["max_pct"], r["basis"], r["acid_factor"],
                r["max_pct_body"], r["max_pct_lip"], r["no_inhalation"],
            )
        )  # fmt: skip

    links: dict[tuple[str, str], tuple[Row, ...]] = {}
    for kind, table in (("ingredient", "ingredients"), ("equipment", "equipment")):
        for r in t[table]:
            if active := tuple(x for x in r["affiliate_links"] or () if x.get("active", True)):
                links[kind, r["id"]] = active

    sets: defaultdict[str, set[str]] = defaultdict(set)
    for r in t["hazard_name_sets"]:
        sets[r["set_id"]].add(r["inci_key"])
    members: defaultdict[str, dict[str, float]] = defaultdict(dict)
    for r in t["hazard_sum_members"]:
        members[r["rule_id"]][r["inci_key"]] = r["factor"]

    return Catalog(
        ingredients=ingredients,
        by_name=_name_index(t["ingredients"]),
        limits={k: tuple(sorted(v, key=lambda x: x.max_as_is)) for k, v in limits.items()},
        regions={r["code"]: Region(r["code"], r["name_vi"], frozenset(r["limit_jurisdictions"]), r["limits_status"]) for r in t["legal_regions"]},
        entries=_entries(t, refs),
        traits=tuple(t["skin_traits"]),
        weights={(r["trait"], r["skin_type"]): r["weight"] for r in t["skin_trait_weights"]},
        combo_rules={r["id"]: r for r in t["hazard_combo_rules"]},
        name_sets={k: frozenset(v) for k, v in sets.items()},
        sum_rules=tuple({**r, "members": members[r["id"]]} for r in t["hazard_sum_rules"]),
        links=links,
    )


def _name_index(rows: list[Row]) -> dict[str, str]:
    ids = {r["id"] for r in rows}
    index = {k: v for k, v in ALIASES.items() if v in ids}
    for r in rows:
        for name in (r["name_vi"], r["name_en"], r["inci_name"]):
            if name:
                index[normalize(name)] = r["id"]
    # Tên phụ trong ngoặc ở cuối, "Aqua (Water)", không ghi đè tên chính của chất khác
    for r in rows:
        m = None if r["is_blend"] else _ALT_NAME.match(r["inci_name"].strip())
        if m and m[2].strip().lower() != "and":
            for part in m.groups():
                if len(part.strip()) > 2:
                    index.setdefault(normalize(part), r["id"])
    for r in rows:
        for name in r["synonyms"]:
            index.setdefault(normalize(name), r["id"])
    return index


def _entries(t: Tables, refs: dict[str, tuple[str, ...]]) -> dict[str, CatalogEntry]:
    annex: defaultdict[tuple[str, str], list[Row]] = defaultdict(list)
    for r in t["inci_eu_annex_entries"]:
        annex[r["annex"], r["ref"]].append(r)
    rules: defaultdict[str, list[Row]] = defaultdict(list)
    for r in t["inci_catalog_eu_links"]:
        rules[r["inci_key"]] += annex[r["annex"], r["ref"]]
    guides = {r["inci_key"]: (r["use_min"], r["use_max"]) for r in t["inci_catalog_guides"]}

    out = {}
    for r in t["inci_catalog"]:
        key, functions = r["inci_key"], tuple(r["functions"])
        use = guides.get(key) or next(((lo, hi) for f, lo, hi in FUNCTION_USE if f in functions), None)
        if use:
            # Khoảng thường dùng không vượt mức EU áp cho mọi sản phẩm (mục V của chất đã có mục III, VI chỉ áp khi dùng để bảo quản)
            restricted = any(x["annex"] in ("III", "VI") for x in rules[key])
            caps = [
                x["max_pct"]
                for x in rules[key]
                if x["annex"] != "II"
                and not (x["annex"] == "V" and restricted)
                and x["scope"] == "all"
                and x["basis"] == "as_is"
                and x["max_pct"] is not None
            ]
            hi = min([use[1], *caps])
            use = (min(use[0], hi), hi)
        out[key] = CatalogEntry(key, r["inci_name"], functions, refs[key], tuple(rules[key]), use, r["is_fragrance_allergen"])
    return out


class CatalogStore:
    """Giữ danh mục trong bộ nhớ, đọc lại sau `ttl` giây.

    Có hai tầng: functools.lru_cache trong tiến trình, và Redis (nếu truyền vào) để nhiều tiến trình dùng chung một lần đọc.
    Supabase lỗi lúc đọc lại thì dùng tiếp bản cũ và thử lại sau 30 giây, thay vì làm hỏng mọi lượt phân tích.
    `background=True`: hết hạn thì vẫn trả ngay bản cũ và đọc lại ở luồng nền, nên chỉ lần gọi đầu tiên phải chờ Supabase.
    """

    RETRY = 30

    def __init__(self, source: Source, ttl: float = 600, redis: Any = None, redis_key: str = "opencosmetic:catalog", background: bool = False):
        self._source = source
        self._ttl = ttl
        self._redis = redis
        # Đổi cột cần đọc thì đổi khoá, để bản mã mới không đọc phải dữ liệu bản cũ ghi
        self._redis_key = f"{redis_key}:{zlib.crc32(repr(TABLES).encode()):08x}"
        self._lock = threading.Lock()
        self._load = lru_cache(maxsize=1)(self._read)
        self._last: Catalog | None = None
        self._retry_at = 0.0
        self._background = background
        #: Khoảng ttl của bản đang giữ; None thì lần gọi sau phải đọc ngay, kể cả khi background
        self._bucket: int | None = None
        self._refreshing = threading.Lock()

    def get(self) -> Catalog:
        last = self._last
        if self._background and last is not None and self._bucket is not None:
            now = time.monotonic()
            if self._bucket != int(now // self._ttl) and now >= self._retry_at and self._refreshing.acquire(blocking=False):
                threading.Thread(target=self._refresh, name="opencosmetic-catalog", daemon=True).start()
            return last
        return self._get()

    def _refresh(self) -> None:
        try:
            self._get()
        finally:
            self._refreshing.release()

    def _get(self) -> Catalog:
        # Cùng một khoảng ttl thì cùng khoá nên lru_cache trả bản đã có. Khoá để nhiều luồng không cùng đọc một lúc.
        with self._lock:
            now = time.monotonic()
            if self._last and now < self._retry_at:
                return self._last
            try:
                bucket = int(now // self._ttl)
                self._last = self._load(bucket)
                self._bucket = bucket
            except Exception:
                if self._last is None:
                    raise
                log.exception("Không đọc lại được danh mục, dùng tiếp bản cũ")
                self._retry_at = now + self.RETRY
            return self._last

    def clear(self) -> None:
        """Bỏ cache, dùng sau khi sửa nguyên liệu, quy định hoặc link mua."""
        with self._lock:
            self._load.cache_clear()
            self._bucket = None
            self._retry_at = 0.0
            if self._redis is not None:
                self._redis.delete(self._redis_key)

    def _read(self, _bucket: int) -> Catalog:
        if self._redis is None:
            return build_catalog(self._source.fetch_tables())
        try:
            if packed := self._redis.get(self._redis_key):
                return build_catalog(json.loads(zlib.decompress(packed)))
        except Exception:
            log.warning("Không đọc được Redis, đọc thẳng từ Supabase", exc_info=True)
        tables = self._source.fetch_tables()
        try:
            self._redis.set(self._redis_key, zlib.compress(json.dumps(tables).encode(), 1), ex=max(1, int(self._ttl)))
        except Exception:
            log.warning("Không ghi được Redis", exc_info=True)
        return build_catalog(tables)
