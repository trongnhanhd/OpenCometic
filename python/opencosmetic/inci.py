"""Phân tích một bảng thành phần (INCI): nhận tên, ước lượng %, cảnh báo pháp lý, chấm điểm theo loại da.

    store = CatalogStore(source_from_env())
    result = analyze(store.get(), "Aqua, Glycerin, Niacinamide, Phenoxyethanol")

% là ước lượng từ thứ tự trên nhãn, nên cảnh báo tách hai mức: "exceeds" khi cả mức thấp nhất có thể đã vượt luật,
"may_exceed" khi chỉ mức ước lượng vượt. Kết quả để tham khảo, không thay cho hồ sơ công bố.
"""

from __future__ import annotations

import math
import re
from collections.abc import Sequence
from dataclasses import asdict, dataclass, field
from typing import Any, Literal

from .catalog import Catalog, CatalogEntry, Ingredient, normalize
from .decode import LabelItem, decode_label, round_half_up

ProductType = Literal["leave_on", "rinse_off"]
SKIN_TYPES = ("dry", "oily", "combination", "normal", "sensitive")
DEFAULT_REGIONS = ("VN", "ASEAN", "EU")
MAX_LINES = 100
MAX_TEXT = 20_000

# ---------------------------------------------------------------- tách văn bản

_PREFIX = re.compile(r"^(ingredients|thành phần|inci)\s*:\s*", re.IGNORECASE)
_CSV_HEAD = re.compile(r"^(inci|tên|name)[^0-9]*[;,\t|]\s*(%|pct|percent|tỉ lệ|tỷ lệ)", re.IGNORECASE)
_WITH_PCT = re.compile(r"^(.*?)[\s;:\t|,=]+([0-9]{1,3}(?:[.,][0-9]+)?)\s*%?\s*$")
_BARE_NUMBER = re.compile(r"[^\s;:|,=]\s+[0-9.,]+$")
_LIST_MARK = re.compile(r"[;\t|=]")
_TRIM = re.compile(r"^[\"'\s;,|-]+|[\"'\s;,|:=-]+$")
_DIGIT = frozenset("0123456789")


def _clean(name: str) -> str:
    return re.sub(r"\s+", " ", _TRIM.sub("", name))[:160]


def split_label(line: str) -> list[str]:
    """Tách theo dấu phẩy, giữ dấu phẩy giữa hai chữ số (1,2-Hexanediol) và trong ngoặc (Parfum (Limonene, Linalool))."""
    parts, depth, start = [], 0, 0
    for i, c in enumerate(line):
        if c in "([":
            depth += 1
        elif c in ")]":
            depth = max(0, depth - 1)
        elif c == "," and depth == 0 and not (line[i - 1 : i] in _DIGIT and line[i + 1 : i + 2] in _DIGIT):
            parts.append(line[start:i])
            start = i + 1
    parts.append(line[start:])
    return [p for p in (re.sub(r"\.$", "", p).strip() for p in parts) if p]


def parse(text: str) -> list[tuple[str, float | None]]:
    """Nhận nhãn dán liền ("Aqua, Glycerin, …") hoặc mỗi dòng một chất kèm % ("Glycerin ; 5")."""
    out: list[tuple[str, float | None]] = []
    for raw in text[:MAX_TEXT].replace("\r", "").split("\n"):
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        line = _PREFIX.sub("", line)
        if _CSV_HEAD.match(line):
            continue
        m = _WITH_PCT.match(line)
        # "Aqua, Glycerin, Polysorbate 20": số ở cuối là tên chất cuối cùng, không phải tỷ lệ của cả dòng
        name_ends_in_number = _BARE_NUMBER.search(line) and not _LIST_MARK.search(line) and len(split_label(line)) > 1
        if m and m[1].strip() and not name_ends_in_number:
            pct = float(m[2].replace(",", "."))
            out.append((_clean(m[1]), pct if pct <= 100 else None))
        elif "," in line and not re.search(r"[0-9]%", line):
            out += [(_clean(p), None) for p in split_label(line)]
        else:
            out.append((_clean(re.sub(r"[0-9.,]*\s*%\s*$", "", line)), None))
        if len(out) >= MAX_LINES:
            break
    return [x for x in out[:MAX_LINES] if x[0]]


# ---------------------------------------------------------------- kết quả


@dataclass(slots=True)
class Pct:
    lo: float
    hi: float
    est: float
    #: exact khi người dùng ghi sẵn %; còn lại là độ tin cậy của ước lượng
    confidence: str
    below_one: bool = False


@dataclass(slots=True)
class RegionLimit:
    region: str
    #: ok, exceeds, may_exceed, no_pct, not_listed, unverified, no_limit
    status: str
    max_pct: float | None = None
    ref: str | None = None


@dataclass(slots=True)
class Item:
    index: int
    name: str
    #: library: thư viện nguyên liệu; catalog: danh mục CosIng; unknown: chưa nhận ra
    source: str
    id: str | None
    inci_name: str | None
    name_vi: str | None
    functions: list[str]
    pct: Pct | None
    limits: list[RegionLimit] = field(default_factory=list)


@dataclass(slots=True)
class Finding:
    #: red: bị cấm hoặc chắc chắn vượt mức; yellow: cần xem lại
    level: str
    code: str
    message: str
    names: list[str]
    regions: list[str]
    ref: str | None = None


@dataclass(slots=True)
class SkinScore:
    skin_type: str
    score: int
    verdict: str
    pros: list[dict[str, Any]]
    cons: list[dict[str, Any]]


@dataclass(slots=True)
class Analysis:
    items: list[Item]
    warnings: list[Finding]
    skin: list[SkinScore]
    #: phần khối lượng (0-1) thuộc các chất có dữ liệu với da; thấp thì điểm da kém chắc chắn
    skin_coverage: float
    #: True khi % là ước lượng từ thứ tự trên nhãn
    estimated: bool
    unknown: list[str]

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


# ---------------------------------------------------------------- pháp lý


def _vn(n: float) -> str:
    return f"{round(n, 3):g}".replace(".", ",") + "%"


def _judge(lo: float | None, est: float | None, cap: float) -> str:
    if lo is None or est is None:
        return "no_pct"
    return "exceeds" if lo > cap + 1e-9 else "may_exceed" if est > cap + 1e-9 else "ok"


def _library_limits(cat: Catalog, ing: Ingredient, lo: float | None, est: float | None, kind: str, regions: tuple[str, ...]) -> list[RegionLimit]:
    known = cat.limits.get(ing.id, ())
    if not known and not ing.preservative:
        return []
    out = []
    for code in regions:
        region = cat.regions[code]
        # limits đã xếp tăng dần nên mức đầu tiên khớp là mức chặt nhất
        lim = next((x for x in known if x.jurisdiction in region.jurisdictions and x.product_type in ("all", kind)), None)
        if lim:
            cap = math.floor(lim.max_as_is * 1000 + 1e-6) / 1000
            out.append(RegionLimit(code, _judge(lo, est, lim.max_as_is), cap, lim.ref))
        elif region.status == "no_positive_list":
            out.append(RegionLimit(code, "no_limit"))
        else:
            out.append(RegionLimit(code, "not_listed" if region.status == "verified" and ing.preservative else "unverified"))
    return out


_CONDITIONAL_BAN = re.compile(
    r"exception|except|unless|other than|provided|purity|impurit|trace|content of|when |if |containing more than|in concentrations? (above|exceeding)",
    re.IGNORECASE,
)


def _entry_limits(entry: CatalogEntry, lo: float | None, est: float | None, kind: str) -> tuple[RegionLimit | None, str | None]:
    """Đối chiếu một chất của danh mục CosIng với các phụ lục EU. Trả về (mức EU chặt nhất, 'banned' | 'conditional' | None)."""
    rules = entry.rules
    bans = [r for r in rules if r["annex"] == "II"]
    others = [r for r in rules if r["annex"] != "II"]
    ban = None
    if bans:
        conditional = others or any(_CONDITIONAL_BAN.search(f"{r['substance'] or ''} {r['other_text'] or ''}") for r in bans)
        ban = "conditional" if conditional else "banned"
    # Phụ lục V chỉ áp khi dùng làm chất bảo quản: chất có cả mục III hoặc VI thì mức V là theo mục đích dùng
    restricted = any(r["annex"] in ("III", "VI") for r in rules)
    best: RegionLimit | None = None
    for r in others:
        if r["annex"] == "V" and restricted:
            continue
        same = {x["scope"] for x in rules if (x["annex"], x["ref"]) == (r["annex"], r["ref"])}
        ref = f"EU Phụ lục {r['annex']}/{r['ref']}"
        applies = r["scope"] in ("all", kind) or (r["scope"] == "other" and kind not in same)
        if not applies and r["annex"] in ("V", "VI") and same <= {"leave_on", "rinse_off"} and kind not in same:
            return RegionLimit("EU", "exceeds", 0.0, ref), ban
        # Mức tính theo axit hay theo đại lượng khác không so được với % nguyên liệu, vì danh mục không có hệ số quy đổi
        if applies and r["max_pct"] is not None and r["basis"] == "as_is" and (best is None or r["max_pct"] < best.max_pct):
            best = RegionLimit("EU", _judge(lo, est, r["max_pct"]), r["max_pct"], ref)
    return best, ban


def _limit_warnings(cat: Catalog, item: Item, limits: list[RegionLimit]) -> list[Finding]:
    name = item.name_vi or item.inci_name or item.name
    out = []
    for status, level, code in (
        ("exceeds", "red", "over_limit"), ("may_exceed", "yellow", "may_exceed"),
        ("not_listed", "yellow", "not_listed"), ("unverified", "yellow", "unverified"),
    ):  # fmt: skip
        hits = [x for x in limits if x.status == status]
        if not hits:
            continue
        at = ", ".join(cat.regions[x.region].name for x in hits)
        strict = min(hits, key=lambda x: math.inf if x.max_pct is None else x.max_pct)
        if status in ("exceeds", "may_exceed"):
            if strict.max_pct == 0:
                text = f"{name} không được dùng cho loại sản phẩm này ({at})."
            elif status == "exceeds":
                text = f"{name} vượt mức tối đa {_vn(strict.max_pct)} ({at})."
            else:
                text = f"{name} ước khoảng {_vn(item.pct.est)}, có thể vượt mức tối đa {_vn(strict.max_pct)} ({at}). Cần biết tỷ lệ thật để kết luận."
        elif status == "not_listed":
            text = f"Chưa thấy {name} trong danh mục chất bảo quản được phép ({at}). Cần đối chiếu văn bản gốc."
        else:
            text = f"Chưa có giới hạn đã đối chiếu của {name} ở {at}."
        out.append(Finding(level, code, text, [name], [x.region for x in hits], strict.ref))
    return out


# ---------------------------------------------------------------- phối hợp chất

_AMINE_PREFIX = re.compile(r"(^|[\s/])(DI-)?(TEA|MEA|MIPA|TIPA|DEA|DIPA)-|[\s/-](DEA|DIPA|MEA|MIPA|TEA|TIPA)$")
_AMINE_NAME = re.compile(r"(TRI|DI)?ETHANOLAMINE|(TRI|DI)?ISOPROPANOLAMINE|AMINOMETHYL PROPAN|DIMETHYL MEA")
_AMINE_TERTIARY = re.compile(r"(DIMETHYL|METHYL|DI|TRI)[A-Z ]*AMINE( OXIDE)?\b")
_SECONDARY = re.compile(r"(^|[^A-Z])(DEA|DIPA)([^A-Z]|$)|DIETHANOLAMINE")
_BLEND = re.compile(r"\s*\(and\)\s*|\s*&\s*", re.IGNORECASE)


def _keys(*names: str) -> frozenset[str]:
    return frozenset(map(normalize, names))


# Hai cặp này chưa có danh sách chất trong CSDL; trùng với lib/hazards.ts
_BENZOATES = _keys("BENZOIC ACID", "SODIUM BENZOATE", "POTASSIUM BENZOATE", "CALCIUM BENZOATE")
_ASCORBIC = _keys("ASCORBIC ACID", "SODIUM ASCORBATE", "CALCIUM ASCORBATE", "ERYTHORBIC ACID", "SODIUM ERYTHORBATE")
_ARBUTINS = _keys("ARBUTIN", "ALPHA-ARBUTIN", "BETA-ARBUTIN", "DEOXYARBUTIN")
_STRONG_ACIDS = _keys(
    "GLYCOLIC ACID", "LACTIC ACID", "SALICYLIC ACID", "MANDELIC ACID", "AZELAIC ACID", "CITRIC ACID", "MALIC ACID", "TARTARIC ACID"
)  # fmt: skip
_PEROXIDES = _keys(
    "HYDROGEN PEROXIDE", "CARBAMIDE PEROXIDE", "UREA PEROXIDE", "BENZOYL PEROXIDE", "SODIUM PERCARBONATE", "ZINC PEROXIDE"
)  # fmt: skip


def _nitrosatable(name: str, refs: tuple[str, ...]) -> bool:
    if any(r in ("III/60", "III/61", "III/62") for r in refs):
        return True
    up = name.upper().strip()
    if _AMINE_PREFIX.search(up) or _AMINE_NAME.search(up):
        return True
    return bool(_AMINE_TERTIARY.search(up)) and "BETAINE" not in up and "AMINO ACID" not in up


@dataclass(slots=True)
class _Substance:
    name: str
    key: str
    lo: float | None
    est: float | None
    refs: tuple[str, ...]


def _combinations(cat: Catalog, subs: list[_Substance], kind: str, ph: float | None) -> list[Finding]:
    rows = []
    for s in subs:
        rows.append(s)
        parts = [p.strip() for p in _BLEND.split(s.name) if p.strip()]
        if len(parts) > 1:  # hỗn hợp "A (and) B": xét thêm từng chất, không rõ %
            rows += [_Substance(p, normalize(p), None, None, s.refs) for p in parts]

    def has(keys: frozenset[str]) -> list[_Substance]:
        return [r for r in rows if r.key in keys]

    out: list[Finding] = []

    def add(rule_id: str, found: list[_Substance], advice: str, level: str | None = None) -> None:
        rule = cat.combo_rules[rule_id]
        red = (level or rule["level"]) == "fail"
        names = list(dict.fromkeys(r.name for r in found))
        out.append(Finding("red" if red else "yellow", rule_id, f"{rule['title_vi']}: {', '.join(names)}. {advice}", names, [], rule["basis"]))

    nitrosating = has(cat.name_sets["nitrosating"])
    amines = [r for r in rows if r.key not in cat.name_sets["nitrosating"] and _nitrosatable(r.name, r.refs)]
    if nitrosating and amines:
        add("nitrosamine", amines + nitrosating, "Hai nhóm này có thể tạo nitrosamin, chất gây ung thư bị cấm.")
    benzoates, ascorbic = has(_BENZOATES), has(_ASCORBIC)
    if benzoates and ascorbic:
        add("benzene", benzoates + ascorbic, "Có thể tạo benzen khi gặp vết kim loại, nhiệt hoặc ánh sáng.")
    if found := has(cat.name_sets["hydroquinone"]):
        add("hydroquinone_direct", found, "Chất này bị cấm trong mỹ phẩm dùng trên da.")
    if arbutins := has(_ARBUTINS):
        partners = [r for r in has(_STRONG_ACIDS) if r.est is None or r.est >= 1] + has(_PEROXIDES)
        if partners or (ph is not None and ph < 4):
            add("hydroquinone", arbutins + partners, "Arbutin có thể giải phóng hydroquinon trong môi trường này.")
    if found := has(cat.name_sets["formaldehyde"]):
        add("formaldehyde_free", found, "Chất gây ung thư, không được dùng làm thành phần.")
    if found := has(cat.name_sets.get("antifungal", frozenset())):
        add("antifungal_drug", found, "Đây là hoạt chất thuốc, không được có trong mỹ phẩm.")
    if releasers := has(cat.name_sets["formaldehyde_releaser"]):
        secondary = [r for r in rows if _SECONDARY.search(r.name.upper())]
        add(
            "formaldehyde",
            releasers + secondary,
            "Phải ghi cảnh báo trên nhãn tại EU khi formaldehyd giải phóng từ 0,001%.",
            "fail" if secondary else None,
        )

    for rule in cat.sum_rules:
        cap, members = rule[f"fail_{kind}"], rule["members"]
        found = [r for r in rows if r.key in members]
        known = [r for r in found if r.est is not None]
        if cap is None or not known or (len(found) < 2 and not rule["single_counts"]):
            continue
        verdict = _judge(sum(r.lo * members[r.key] for r in known), sum(r.est * members[r.key] for r in known), cap)
        if verdict != "ok":
            sure = verdict == "exceeds" and not rule["soft_only"]
            names = [r.name for r in found]
            text = f"{rule['title_vi']} {'vượt' if sure else 'có thể vượt'} mức cho phép: {', '.join(names)}. Quy định: {rule['limit_text_vi']}."
            out.append(Finding("red" if sure else "yellow", rule["id"], text, names, ["EU"], rule["basis"]))
    return out


# ---------------------------------------------------------------- điểm loại da

_COMEDO = {"oily": 1, "combination": 0.7, "normal": 0.3, "sensitive": 0.2, "dry": 0}
_LOW_PH = {"sensitive": -10, "dry": -4}


def _round1(x: float) -> float:
    return math.copysign(round_half_up(abs(x), 1), x) if x else 0.0


def skin_scores(cat: Catalog, parts: dict[str, float], kind: ProductType = "leave_on", ph: float | None = None) -> list[SkinScore]:
    """Điểm 5-98 cho năm loại da, cùng công thức với skin_compat_core trong CSDL. parts: mã nguyên liệu -> %."""
    items = sorted(((cat.ingredients[i], p) for i, p in parts.items() if p > 0 and i in cat.ingredients), key=lambda x: -x[1])
    if not items:
        return []
    doses: list[tuple[str, str, float, str]] = []
    for t in cat.traits:
        carriers = [(ing, p) for ing, p in items if t["code"] in ing.traits]
        if carriers:
            factor = 0.35 if kind == "rinse_off" and not t["rinse_off_full"] else 1
            dose = min(1.0, sum(min(1.0, p / (ing.full_pct or t["ref_pct"])) * factor for ing, p in carriers))
            doses.append((t["code"], t["name_vi"], dose, ", ".join(ing.name_vi for ing, _ in carriers)))
    clogging = [(ing, p) for ing, p in items if ing.comedogenic >= 3] if kind == "leave_on" else []
    load = sum(p * (ing.comedogenic - 2) for ing, p in clogging)

    out = []
    for skin in SKIN_TYPES:
        reasons = [
            {"label": label, "names": names, "pts": _round1(cat.weights[code, skin] * dose)}
            for code, label, dose, names in doses
            if (code, skin) in cat.weights
        ]
        if load:
            names = ", ".join(ing.name_vi for ing, _ in clogging)
            reasons.append({"label": "Dầu, bơ dễ gây bít tắc lỗ chân lông", "names": names, "pts": -_round1(min(20, load * 0.8) * _COMEDO[skin])})
        if kind == "leave_on" and ph is not None and ph < 4:
            reasons.append({"label": "pH thấp (dưới 4)", "names": "", "pts": _LOW_PH.get(skin, 0)})
        score = int(max(5, min(98, round_half_up(60 + round(sum(r["pts"] for r in reasons), 1), 0))))
        verdict = "Rất phù hợp" if score >= 80 else "Phù hợp" if score >= 65 else "Cân nhắc" if score >= 50 else "Không khuyến nghị"
        reasons.sort(key=lambda r: -r["pts"])
        pros = [r for r in reasons if r["pts"] >= 1.5]
        cons = [r for r in reversed(reasons) if r["pts"] <= -1.5]
        out.append(SkinScore(skin, score, verdict, pros, cons))
    return out


# ---------------------------------------------------------------- trọn gói


def label_item(ing: Ingredient | None, entry: CatalogEntry | None) -> LabelItem:
    if ing:
        return LabelItem(ing.use_min, ing.use_max, "solvent" in ing.functions and ing.use_max is None, "ph_adjuster" in ing.functions)
    if entry:
        lo, hi = entry.use or (None, None)
        return LabelItem(lo, hi, entry.key == "aqua", entry.use is None and "buffering" in entry.functions)
    return LabelItem()


def check_options(cat: Catalog, product_type: str, regions: tuple[str, ...], ph: float | None) -> None:
    if product_type not in ("leave_on", "rinse_off"):
        raise ValueError("product_type phải là leave_on hoặc rinse_off")
    if bad := [r for r in regions if r not in cat.regions]:
        raise ValueError(f"Khu vực không có trong dữ liệu: {', '.join(bad)}")
    if ph is not None and not 0 <= ph <= 14:
        raise ValueError("pH phải từ 0 đến 14")


Found = tuple[Ingredient | None, CatalogEntry | None]


def analyze(
    cat: Catalog, text: str, product_type: ProductType = "leave_on", regions: tuple[str, ...] = DEFAULT_REGIONS, ph: float | None = None
) -> Analysis:
    check_options(cat, product_type, regions, ph)
    lines = parse(text)
    found: list[Found] = []
    for name, _ in lines:
        ing = cat.match(name)
        found.append((ing, None if ing else cat.match_entry(name)))

    # Có ghi % ở bất kỳ dòng nào thì dùng đúng số đã ghi; chỉ ước lượng khi cả nhãn không có %
    estimated = bool(lines) and all(p is None for _, p in lines)
    if estimated:
        pcts = [Pct(e.lo, e.hi, e.est, e.confidence, e.below_one) for e in decode_label([label_item(*f) for f in found])]
    else:
        pcts = [None if p is None else Pct(p, p, p, "exact") for _, p in lines]
    return assess(cat, [name for name, _ in lines], found, pcts, estimated, product_type, regions, ph)


def assess(
    cat: Catalog,
    names: Sequence[str],
    found: Sequence[Found],
    pcts: Sequence[Pct | None],
    estimated: bool,
    product_type: ProductType,
    regions: tuple[str, ...],
    ph: float | None,
) -> Analysis:
    """Cảnh báo và điểm da cho một danh sách chất đã nhận tên và đã có %."""
    # Một chất ghi hai lần thì cộng lại rồi mới so với luật
    lo_sum: dict[str, float] = {}
    est_sum: dict[str, float] = {}
    for (ing, _), pct in zip(found, pcts):
        if ing and pct:
            lo_sum[ing.id] = lo_sum.get(ing.id, 0) + pct.lo
            est_sum[ing.id] = est_sum.get(ing.id, 0) + pct.est

    items: list[Item] = []
    warnings: list[Finding] = []
    seen: set[str] = set()
    substances: list[_Substance] = []
    for i, (name, (ing, entry), pct) in enumerate(zip(names, found, pcts)):
        lo, est = (pct.lo, pct.est) if pct else (None, None)
        if ing:
            item = Item(i, name, "library", ing.id, ing.inci_name, ing.name_vi, list(ing.functions), pct)
            lo, est = lo_sum.get(ing.id), est_sum.get(ing.id)
            item.limits = [] if ing.banned else _library_limits(cat, ing, lo, est, product_type, regions)
            if ing.id not in seen:
                seen.add(ing.id)
                substances.append(_Substance(ing.inci_name, normalize(ing.inci_name), lo, est, ing.annex_refs))
                if ing.banned:
                    text_ = f"{ing.name_vi} bị cấm trong mỹ phẩm hoặc không được tự pha."
                    warnings.append(Finding("red", "banned", text_, [ing.name_vi], list(regions)))
                warnings += _limit_warnings(cat, item, item.limits)
        elif entry:
            item = Item(i, name, "catalog", None, entry.inci_name, None, list(entry.functions), pct)
            substances.append(_Substance(entry.inci_name, entry.key, lo, est, entry.annex_refs))
            warnings += _entry_warnings(cat, item, entry, lo, est, product_type, regions)
        else:
            item = Item(i, name, "unknown", None, None, None, [], pct)
            substances.append(_Substance(name, normalize(name), lo, est, ()))
        items.append(item)
    warnings += _combinations(cat, substances, product_type, ph)
    warnings.sort(key=lambda w: w.level != "red")

    total = sum(p.est for p in pcts if p)
    return Analysis(
        items=items,
        warnings=warnings,
        skin=skin_scores(cat, est_sum, product_type, ph),
        skin_coverage=round(sum(est_sum.values()) / total, 2) if total else 0.0,
        estimated=estimated,
        unknown=[x.name for x in items if x.source == "unknown"],
    )


def _entry_warnings(
    cat: Catalog, item: Item, entry: CatalogEntry, lo: float | None, est: float | None, kind: str, regions: tuple[str, ...]
) -> list[Finding]:
    limit, ban = _entry_limits(entry, lo, est, kind)
    # Danh mục CosIng chỉ có quy định EU. Người dùng chỉ chọn Việt Nam hoặc ASEAN thì vẫn báo, nhưng để tham khảo
    binding = "EU" in regions
    note = "" if binding else " Đây là quy định EU, khu vực bạn chọn chưa có dữ liệu riêng cho chất này."
    out: list[Finding] = []
    if ban:
        refs = "EU Phụ lục " + ", ".join(dict.fromkeys(f"II/{r['ref']}" for r in entry.rules if r["annex"] == "II"))
        if ban == "banned":
            text = f"{entry.inci_name} thuộc danh mục chất cấm của EU.{note}"
        else:
            text = f"{entry.inci_name} bị EU cấm, trừ một số ngoại lệ hoặc điều kiện. Cần đối chiếu văn bản gốc.{note}"
        out.append(Finding("red" if ban == "banned" and binding else "yellow", "banned", text, [entry.inci_name], ["EU"], refs))
    if limit:
        item.limits = [limit]
        for w in _limit_warnings(cat, item, [limit]):
            if not binding:
                w.level, w.message = "yellow", w.message + note
            out.append(w)
    elif not ban and (refs := dict.fromkeys(f"{r['annex']}/{r['ref']}" for r in entry.rules if r["annex"] in ("III", "V", "VI"))):
        # Có quy định nhưng không quy về một con số % được: nói ra, thay vì để trống như thể không bị hạn chế
        text = f"EU có điều kiện riêng cho {entry.inci_name} theo dạng sản phẩm hoặc cách tính. Cần đối chiếu văn bản gốc.{note}"
        out.append(Finding("yellow", "restricted", text, [entry.inci_name], ["EU"], "EU Phụ lục " + ", ".join(refs)))
    return out
