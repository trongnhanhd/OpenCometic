"""Phân tích INCI nâng cao: nhận nhãn dán tự do, khớp tên gần đúng, tìm vạch 1%, trả một báo cáo JSON.

    analyzer = InciAnalyzer(source_from_env())
    analyzer.warm_up()                              # đọc danh mục vào RAM, gọi một lần khi máy chủ khởi động
    report = analyzer.analyze("Aqua (Water), Glycerin, Niacinamide, Xanthan Gum, Phenoxyethanol")

    python -m opencosmetic.inci_analyzer "Aqua (Water), Glycerin, ..."

Kết luận pháp lý và điểm da dùng chung với inci.py. Module này thêm phần đọc nhãn, khớp tên, vạch 1% theo chất đánh dấu
(ingredients.is_one_percent_marker), gom theo khu vực, dị ứng và công thức tương tự (match_similar_recipes trong CSDL).
% là ước lượng từ thứ tự ghi nhãn; kết quả để tham khảo, không thay cho hồ sơ công bố.
"""

from __future__ import annotations

import argparse
import json
import logging
import re
import sys
import threading
import time
import unicodedata
from collections import OrderedDict, defaultdict
from collections.abc import Callable, Iterator, Sequence
from dataclasses import asdict, dataclass, replace
from functools import lru_cache
from typing import Any, Literal

from rapidfuzz import process
from rapidfuzz.distance import OSA

from .catalog import CATALOG_ALIASES, Catalog, CatalogEntry, CatalogStore, Ingredient, normalize
from .decode import LabelItem, decode_label, one_percent_line
from .inci import DEFAULT_REGIONS, MAX_LINES, MAX_TEXT, Analysis, Finding, Item, Pct, ProductType, assess, check_options, label_item
from .source import Row, Source, source_from_env

log = logging.getLogger(__name__)

# ---------------------------------------------------------------- đọc nhãn

_INVISIBLE = re.compile("[\u00ad\u200b-\u200f\u2060\ufeff]")
#: Bỏ trước khi chuẩn hoá NFKC, kẻo "™" thành "TM" và chỉ số chú thích "¹" thành "1"
_MARKS = re.compile("[®™©℠*†‡§¹²³⁰⁴-⁹]")
_FOOTNOTE = re.compile("^\\s*[*†‡¹²³]")
_HEADER = re.compile(
    r"(?:^|(?<=[\n.;:]))\s*(?:(?:full|active|inactive|other|key)\s+)?(?:ingredients?(?:\s+list)?|bảng thành phần|thành phần(?:\s+đầy đủ)?|inci|composition)"
    r"\s*(?:\([^()\n]{0,40}\))?\s*:",
    re.IGNORECASE,
)
#: Phần chữ khác trên bao bì, nằm sau bảng thành phần
_FOOTER = re.compile(
    r"[\n.]\s*(?:hướng dẫn sử dụng|hdsd|cách dùng|công dụng|cách bảo quản|bảo quản|lưu ý|cảnh báo|hsd|nsx|hạn sử dụng|ngày sản xuất|xuất xứ|số lô|"
    r"directions?|how to use|warnings?|cautions?|made in|manufactured|storage)\b[^,\n]{0,40}(?::|$)",
    re.IGNORECASE | re.MULTILINE,
)
_MAY_CONTAIN = re.compile(r"[\[(]?\s*(?:\+\s*/\s*-|±|may contain|có thể chứa)\s*[\])]?\s*(?:\(?\s*(?:\+\s*/\s*-|±)\s*\)?)?\s*:?", re.IGNORECASE)
_CSV_HEAD = re.compile(r"^(inci|tên|name)[^0-9]*[;,\t|]\s*(%|pct|percent|tỉ lệ|tỷ lệ)", re.IGNORECASE)
_NUMBER = r"([0-9]{1,3}(?:[.,][0-9]+)?)"
_PCT_IN_PARENS = re.compile(rf"\s*\(\s*{_NUMBER}\s*%\s*\)")
_PCT_FIRST = re.compile(rf"^{_NUMBER}\s*%\s+(.+)$")
_PCT_LAST = re.compile(rf"^(.+?)[\s;:\t|=]*(?<![0-9.,]){_NUMBER}\s*%$")
_NUMBER_AFTER_MARK = re.compile(rf"^(.+?)\s*[;:\t|=]\s*{_NUMBER}$")
_NUMBER_AFTER_SPACE = re.compile(rf"^(.+?)\s+{_NUMBER}$")
_VAGUE_PCT = re.compile(r"\s*\(?\s*(?:[<>≤≥~≈]\s*[0-9.,]+\s*%?|[0-9.,]+\s*[-–]\s*[0-9.,]+\s*%|q\.?\s?s\.?|vừa đủ)\s*\)?\s*$", re.IGNORECASE)
_EDGE = re.compile(r"^[\"'“”‘’\s;,|•·.:_-]+|[\"'“”‘’\s;,|•·:=_-]+$")
_LEADING_AND = re.compile(r"^(?:and|và|&)\s+", re.IGNORECASE)
_JOINER = re.compile(r"\s*\(\s*and\s*\)\s*|\s+(?:and|và)\s+|\s*&\s*", re.IGNORECASE)
_GROUP = re.compile(r"[(\[]([^()\[\]]*)[)\]]")
_QUALIFIER = re.compile(
    r"\b(?:certified|organic|natural|naturally derived|vegan|nano|pure|cosmetic grade|hữu cơ|tự nhiên|nguyên chất|thiên nhiên)\b", re.IGNORECASE
)
#: Không có dấu phẩy nào thì thử các dấu ngăn khác, theo thứ tự này
_OTHER_SEPARATORS = (" / ", ". ", " - ")


@dataclass(frozen=True, slots=True)
class Token:
    name: str
    pct: float | None = None
    #: Tên chất đứng ngoài ngoặc, khi chất này nằm trong ngoặc: Parfum (Linalool, Limonene)
    inside: str | None = None
    #: Sau dòng "Có thể chứa (+/-)": chất màu dùng cho một số tông màu
    may_contain: bool = False


def clean_text(text: str) -> str:
    """Bỏ ký tự thừa, chữ khác trên bao bì trước và sau bảng thành phần."""
    s = _INVISIBLE.sub("", text[:MAX_TEXT]).replace("\r\n", "\n").replace("\r", "\n").replace("、", ",")
    lines = s.split("\n")
    notes = [x for x in lines if _FOOTNOTE.match(x)]
    if len(notes) * 2 <= len(lines):  # "*Từ nông nghiệp hữu cơ"; dòng nào cũng có dấu thì là gạch đầu dòng
        s = "\n".join(x for x in lines if x not in notes)
    s = unicodedata.normalize("NFKC", _MARKS.sub("", s))
    if head := _HEADER.search(s):
        before, after = s[: head.start()], s[head.start() :]
        s = _HEADER.sub("\n", after if before.count(",") <= after.count(",") else s)
    if (foot := _FOOTER.search(s)) and s[: foot.start()].strip():
        s = s[: foot.start()]
    return s.strip()


def _paired(text: str) -> dict[int, int]:
    """Vị trí ngoặc mở -> ngoặc đóng. Ngoặc thiếu nửa kia thì bỏ qua, kẻo nuốt hết phần còn lại của nhãn."""
    pairs, stack = {}, []
    for i, c in enumerate(text):
        if c in "([":
            stack.append(i)
        elif c in ")]" and stack:
            pairs[stack.pop()] = i
    return pairs


def _split(text: str, marks: str) -> Iterator[str]:
    """Tách theo dấu, giữ dấu trong ngoặc và dấu phẩy giữa hai chữ số (1,2-Hexanediol; 5,5)."""
    pairs, start, i = _paired(text), 0, 0
    while i < len(text):
        if i in pairs:
            i = pairs[i]
        elif text[i] in marks and not (text[i] == "," and text[i - 1 : i].isdigit() and text[i + 1 : i + 2].isdigit()):
            yield text[start:i]
            start = i + 1
        i += 1
    yield text[start:]


def _number(s: str) -> float | None:
    n = float(s.replace(",", "."))
    return n if n <= 100 else None


def _read_pct(part: str, known: Callable[[str], bool]) -> tuple[str, float | None]:
    if m := _PCT_IN_PARENS.search(part):
        return part[: m.start()] + part[m.end() :], _number(m[1])
    part = _VAGUE_PCT.sub("", part)
    if m := _PCT_FIRST.match(part):
        return m[2], _number(m[1])
    if m := _PCT_LAST.match(part) or _NUMBER_AFTER_MARK.match(part):
        return m[1], _number(m[2])
    # "Vitamin E 0.5" là tỷ lệ, còn "Polysorbate 80", "Red 33" là tên
    if (m := _NUMBER_AFTER_SPACE.match(part)) and not known(part) and known(m[1]):
        return m[1], _number(m[2])
    return part, None


def _tidy(name: str) -> str:
    pairs = _paired(name)
    paired = {*pairs, *pairs.values()}
    name = "".join(c for i, c in enumerate(name) if c not in ")]" or i in paired)
    if (cut := next((i for i, c in enumerate(name) if c in "([" and i not in pairs), None)) is not None and len(name) - cut > 2:
        name += ")"  # Parfum (Linalool, … thiếu ngoặc đóng
    s = _LEADING_AND.sub("", _EDGE.sub("", re.sub(r"\s+", " ", name)))
    return s.removesuffix(".").strip()[:160] if not s.lower().endswith("denat.") else s[:160]


def split_ingredients(text: str, known: Callable[[str], bool] = lambda _: False) -> list[Token]:
    """Tách bảng thành phần thành từng chất, theo đúng thứ tự trên nhãn.

    Nhận nhãn dán liền, nhãn bị xuống dòng giữa tên, hoặc mỗi dòng một chất kèm %. known(tên) cho biết tên có trong danh mục,
    dùng ở những chỗ chỉ nhìn chữ thì không phân biệt được: "Sodium⏎Hyaluronate" hay hai chất, "Polysorbate 80" hay 80%.
    """
    s = clean_text(text)
    if not s:
        return []
    m = _MAY_CONTAIN.search(s)
    fixed, optional = (s[: m.start()], s[m.end() :]) if m else (s, "")
    out: list[Token] = []
    for block, may_contain in ((fixed, False), (optional, True)):
        for part in _parts(block, known):
            name, pct = _read_pct(_EDGE.sub("", part), known)
            if name := _tidy(name):
                out.append(Token(name, pct, None, may_contain))
                if len(out) >= MAX_LINES:
                    return out
    return out


def _parts(block: str, known: Callable[[str], bool]) -> Iterator[str]:
    lines = [x.strip() for x in block.split("\n")]
    lines = [x for x in lines if x and not x.startswith("#") and not _CSV_HEAD.match(x)]
    if not lines:
        return
    commas = sum(len(list(_split(x, ",•·"))) - 1 for x in lines)
    if len(lines) > 1 and commas < len(lines) - 1:  # mỗi dòng một chất
        for line in lines:
            yield from _split(line, ",•·")
        return
    joined = "\n".join(lines)
    if not commas and not re.search(r"[;|\t]", joined):
        mark = next((m for m in _OTHER_SEPARATORS if joined.count(m) >= 2 and not known(joined)), None)
        yield from joined.split(mark) if mark else [joined]
        return
    # Dấu chấm phẩy ngăn hai chất, trừ khi sau nó chỉ là một con số: "Glycerin ; 5"
    joined = re.sub(rf"[;|\t](?!\s*{_NUMBER}\s*%?\s*(?:$|[,;|\n]))", ",", joined)
    for part in _split(joined, ",•·"):
        yield from _unwrap(part, known)


def _unwrap(part: str, known: Callable[[str], bool]) -> Iterator[str]:
    """Xuống dòng nằm giữa hai dấu phẩy: thường là một tên bị ngắt, đôi khi là hai chất thiếu dấu phẩy."""
    pieces = [x.strip() for x in part.strip().split("\n") if x.strip()]
    if len(pieces) < 2:
        yield part
        return
    for whole in ("\n".join(pieces).replace("-\n", "-").replace("\n", " "), "".join(pieces)):
        if known(_tidy(whole)):
            yield whole
            return
    if all(known(_tidy(_read_pct(x, known)[0])) for x in pieces):
        yield from pieces
    else:
        yield " ".join(pieces)


# ---------------------------------------------------------------- khớp tên

Method = Literal["exact", "synonym", "parenthesis", "fuzzy", "none"]


@dataclass(frozen=True, slots=True)
class Match:
    ingredient: Ingredient | None = None
    entry: CatalogEntry | None = None
    #: exact: đúng tên INCI; synonym: tên khác đã biết; parenthesis: bỏ hoặc đổi phần trong ngoặc; fuzzy: gần đúng, cần người xem xác nhận
    method: Method = "none"
    #: 100 là trùng khít
    score: int = 0

    def __bool__(self) -> bool:
        return self.method != "none"

    @property
    def key(self) -> str | None:
        return self.ingredient.id if self.ingredient else self.entry.key if self.entry else None

    @property
    def inci_name(self) -> str | None:
        found = self.ingredient or self.entry
        return found.inci_name if found else None


NO_MATCH = Match()
_DIGITS = re.compile(r"[0-9]+")
#: Đuôi hoá học khác nhau là chất khác nhau, dù chỉ lệch một chữ: sulfate, sulfite; stearate, stearic
_ENDING = re.compile(r"(?:ate|at|ite|it|ide|id|ene|en|ane|an|ol|al|ic|yl|one|on)$")
_SAME_ENDING = {"at": "ate", "it": "ite", "id": "ide", "en": "ene", "an": "ane", "on": "one"}  # cách viết tiếng Việt


def _ending(key: str) -> str:
    m = _ENDING.search(key)
    return _SAME_ENDING.get(m[0], m[0]) if m else ""


class NameMatcher:
    """Nhận tên trên một bản danh mục: tra bảng băm trước, không thấy mới so gần đúng. Kết quả giữ trong RAM."""

    #: Tên ngắn dễ trùng nhầm nên không so gần đúng
    MIN_FUZZY = 6

    def __init__(self, cat: Catalog):
        self.catalog = cat
        self._inci = {normalize(i.inci_name) for i in cat.ingredients.values()}
        names: dict[str, None] = dict.fromkeys((*cat.by_name, *cat.entries))
        # Lệch tối đa 2 chữ nên chỉ cần so với các tên dài gần bằng nhau
        self._by_length: defaultdict[int, list[str]] = defaultdict(list)
        for key in names:
            if len(key) >= self.MIN_FUZZY - 1:
                self._by_length[len(key)].append(key)
        self.match = lru_cache(maxsize=16_384)(self._match)

    def known(self, name: str) -> bool:
        return bool(self._exact(name) or self._parentheses(name))

    def _lookup(self, key: str) -> Match:
        if found := self.catalog.by_name.get(key):
            return Match(self.catalog.ingredients[found], None, "exact" if key in self._inci else "synonym", 100)
        entry = self.catalog.entries.get(key)
        if entry or (entry := self.catalog.entries.get(CATALOG_ALIASES.get(key, key))):
            return Match(None, entry, "exact" if entry.key == key else "synonym", 100)
        return NO_MATCH

    def _exact(self, name: str) -> Match:
        return self._lookup(normalize(name))

    def _parentheses(self, name: str) -> Match:
        """Butyrospermum Parkii (Shea) Butter -> bỏ ngoặc, rồi thay phần trước bằng phần trong ngoặc: Shea Butter."""
        groups = list(_GROUP.finditer(name))
        plain = _QUALIFIER.sub(" ", _GROUP.sub(" ", name))
        tries = [plain]
        for g in groups:
            tail = _GROUP.sub(" ", name[g.end() :]).strip()
            tries.append(f"{g[1]} {tail}")
        if not groups and "/" in name:  # Aqua/Water/Eau: chỉ nhận khi mọi phần cùng chỉ một chất
            hits = [self._exact(p) for p in name.split("/")]
            if len({h.key for h in hits}) == 1 and hits[0]:
                return replace(hits[0], method="parenthesis")
        for t in tries:
            if found := self._exact(t):
                return replace(found, method="parenthesis")
        return NO_MATCH

    def _fuzzy(self, name: str) -> Match:
        key = normalize(_QUALIFIER.sub(" ", _GROUP.sub(" ", name)))
        if len(key) < self.MIN_FUZZY:
            return NO_MATCH
        limit = 1 if len(key) < 10 else 2
        digits, ending = _DIGITS.findall(key), _ending(key)
        best: dict[str, tuple[int, Match]] = {}
        for size in range(len(key) - limit, len(key) + limit + 1):
            for other, distance, _ in process.extract(key, self._by_length.get(size, ()), scorer=OSA.distance, score_cutoff=limit, limit=8):
                # PEG-40 và PEG-60, Methylparaben và Ethylparaben, sulfate và sulfite chỉ lệch vài chữ nhưng là chất khác
                if other[0] != key[0] or _DIGITS.findall(other) != digits:
                    continue
                if ending and (other_ending := _ending(other)) and other_ending != ending:
                    continue
                hit = self._lookup(other)
                if hit.key not in best or distance < best[hit.key][0]:
                    best[hit.key] = (distance, hit)
        ranked = sorted(best.values(), key=lambda x: x[0])
        if not ranked or (len(ranked) > 1 and ranked[0][0] == ranked[1][0]):
            return NO_MATCH  # hai chất giống như nhau thì thà báo chưa nhận ra
        distance, hit = ranked[0]
        return replace(hit, method="fuzzy", score=round(100 * (1 - distance / len(key))))

    def _match(self, name: str) -> Match:
        return self._exact(name) or self._parentheses(name) or self._fuzzy(name)

    def resolve(self, tokens: Sequence[Token]) -> list[tuple[Token, Match]]:
        """Nhận tên từng chất; mở "A (and) B" và phần trong ngoặc của hương liệu thành từng dòng riêng."""
        out: list[tuple[Token, Match]] = []
        for t in tokens:
            exact = self._exact(t.name)
            pieces = [p for p in _JOINER.split(t.name) if p.strip()]
            if not exact and t.pct is None and len(pieces) > 1 and all(map(self.known, pieces)):
                out += [(replace(t, name=p), self.match(p)) for p in pieces]
                continue
            group = next((g for g in _GROUP.finditer(t.name) if re.search(r"[,;]", g[1])), None)
            children = [c for c in map(_tidy, re.split(r"[;]|,(?![0-9])", group[1])) if c] if group and not exact else []
            base = _tidy(t.name[: group.start()] + t.name[group.end() :]) if children else t.name
            found = exact or self.match(base)
            scented = found.key in ("ing_parfum", "ing_aroma", "parfum", "aroma") and not children
            # Parfum (Linalool) là hai chất, khác với Parfum (Fragrance)
            if scented and (g := _GROUP.search(t.name)) and (hit := self.match(g[1])) and hit.key != found.key:
                children, base = [g[1]], _tidy(_GROUP.sub(" ", t.name))
            out.append((replace(t, name=base), found))
            if not found:  # "Phức hợp ABC (Glycerin, Aqua)": tên ngoài không phải một chất, các chất trong ngoặc tính như ghi trên nhãn
                out += [(Token(c, None, None, t.may_contain), self.match(c)) for c in children]
                continue
            for child in children:
                hit = self.match(child)
                if hit.key != found.key or not hit:  # Aqua (Water, Eau) chỉ là một chất
                    out.append((Token(child, None, base, t.may_contain), hit))
        return out[:MAX_LINES]


# ---------------------------------------------------------------- vạch 1% và ước lượng %


@dataclass(frozen=True, slots=True)
class Boundary:
    #: Vị trí chất đầu tiên của nhóm không quá 1%; bằng số chất khi không xác định được
    index: int
    #: marker: có chất đánh dấu; typical_use: suy từ liều thường dùng; stated: đã ghi sẵn %; none: không xác định được
    basis: Literal["marker", "typical_use", "stated", "none"]


Group = Literal["main", "up_to_1", "colorant"]


def find_boundary(tokens: Sequence[Token], found: Sequence[Match], label: Sequence[LabelItem]) -> Boundary:
    n = len(found)
    # Chất ghi rõ trên 1% thì mọi chất trước nó cũng trên 1%, nên vạch chỉ có thể nằm sau
    first = max((i + 1 for i, t in enumerate(tokens) if t.pct is not None and t.pct > 1), default=1)
    marker = next((i for i in range(first, n) if (ing := found[i].ingredient) and ing.one_percent_marker), n)
    if marker < n:
        return Boundary(marker, "marker")
    line = max(one_percent_line(list(label)), first)
    return Boundary(line, "typical_use") if line < n else Boundary(n, "none")


def _is_colorant(m: Match) -> bool:
    return bool(m.ingredient and "colorant" in m.ingredient.functions or m.entry and "cosmetic-colorant" in m.entry.functions)


def estimate(tokens: Sequence[Token], found: Sequence[Match]) -> tuple[list[Pct | None], Boundary, list[Group]]:
    """% của từng chất, vạch 1% và nhóm của từng chất.

    Không ước lượng chất màu ghi cuối nhãn, vì luật cho ghi chất màu bất kể tỷ lệ; và chất nằm trong ngoặc, vì đã tính trong chất đứng ngoài.
    """
    n = len(tokens)
    out = [None if t.pct is None else Pct(t.pct, t.pct, t.pct, "exact", t.pct <= 1) for t in tokens]
    stated = [t.pct for t in tokens if t.pct is not None]
    if stated and (len(stated) * 2 > n or stated != sorted(stated, reverse=True)):
        # Một công thức có sẵn %, không phải nhãn: thứ tự không nói lên điều gì
        return out, Boundary(n, "stated"), ["up_to_1" if t.pct is not None and t.pct <= 1 else "main" for t in tokens]

    label = [LabelItem(t.pct, t.pct) if t.pct else label_item(m.ingredient, m.entry) for t, m in zip(tokens, found)]
    line = find_boundary(tokens, found, label)
    groups: list[Group] = [
        "colorant" if t.may_contain or (i >= line.index and _is_colorant(m)) else "up_to_1" if i >= line.index else "main"
        for i, (t, m) in enumerate(zip(tokens, found))
    ]
    use = [i for i in range(n) if groups[i] != "colorant" and tokens[i].inside is None]
    for i, e in zip(use, decode_label([label[i] for i in use], sum(i < line.index for i in use))):
        cap = 1.0 if e.below_one else 100.0
        out[i] = out[i] or Pct(min(e.lo, cap), min(e.hi, cap), min(e.est, cap), e.confidence, e.below_one)
    return out, line, groups


# ---------------------------------------------------------------- báo cáo

SKIN_LABELS = {"oily": "Da dầu", "dry": "Da khô", "sensitive": "Da nhạy cảm"}
REGION_STATUS = {"fail": "Không đạt", "review": "Cần xem lại", "incomplete": "Chưa đủ dữ liệu", "pass": "Chưa thấy vấn đề"}
#: Ngưỡng phải ghi tên chất gây dị ứng hương liệu trên nhãn tại EU, % trong thành phẩm. Trùng LABEL_ALLERGEN_PCT trong lib/lab-batch.ts
LABEL_ALLERGEN_PCT = {"leave_on": 0.001, "rinse_off": 0.01}
#: Trùng ALLERGEN_NAME trong lib/lab-batch.ts
ALLERGEN_NAMES = {
    "tree_nut": "hạt cây", "peanut": "đậu phộng", "soy": "đậu nành", "gluten": "gluten", "wheat": "lúa mì", "milk": "sữa", "egg": "trứng",
    "fish": "cá", "sesame": "mè", "lupin": "đậu lupin", "lanolin": "lanolin", "propolis": "keo ong", "bee_venom": "nọc ong", "asteraceae": "họ cúc",
}  # fmt: skip
#: Có trong rất nhiều công thức hoặc chỉ giữ cho sản phẩm ổn định, nên không cho biết hai sản phẩm giống nhau
_SUPPORT = {"solvent", "preservative", "preservative_booster", "ph_adjuster", "thickener", "emulsifier", "co_emulsifier", "fragrance", "colorant", "antioxidant"}


def key_ingredients(found: Sequence[Match]) -> list[str]:
    """Hoạt chất và nền chính, để tìm công thức tương tự."""
    ings = list(dict.fromkeys(m.ingredient for m in found if m.ingredient))
    main = [i.id for i in ings if not set(i.functions) <= _SUPPORT]
    return main or [i.id for i in ings if i.id != "ing_aqua"]


def _allergens(cat: Catalog, result: Analysis, found: Sequence[Match], kind: str) -> list[dict[str, Any]]:
    sources: defaultdict[str, list[int]] = defaultdict(list)
    for i, m in enumerate(found):
        codes = [c for c in m.ingredient.allergens if c != "fragrance"] if m.ingredient else []
        if m.ingredient and not codes and "fragrance" in m.ingredient.allergens:
            codes = ["fragrance"]
        if m.entry and m.entry.fragrance_allergen:
            codes = [m.entry.key]
        for code in codes:
            sources[code].append(i)
    by_key = {normalize(m.inci_name or ""): i for i, m in enumerate(found) if m}
    cap = LABEL_ALLERGEN_PCT[kind]
    out = []
    for code, at in sources.items():
        entry = cat.entries.get(normalize(code))
        declare = bool(entry and entry.fragrance_allergen)
        names = [result.items[i].name_vi or result.items[i].inci_name or result.items[i].name for i in at]
        row = {
            "code": code,
            "name": "hương liệu" if code == "fragrance" else ALLERGEN_NAMES.get(code) or (entry.inci_name.capitalize() if entry else code.replace("_", " ")),
            "from": list(dict.fromkeys(names)),
            "declared_on_label": normalize(code) in by_key,
            "eu_label_above_pct": cap if declare else None,
        }
        if code == "fragrance":
            row["message"] = "Hương liệu có thể chứa chất gây dị ứng không ghi tên trên nhãn."
        elif declare:
            row["message"] = f"EU bắt ghi tên chất này trên nhãn khi vượt {str(cap).replace('.', ',')}% trong thành phẩm."
        else:
            row["message"] = "Người dị ứng với nhóm này nên tránh hoặc thử trước trên vùng da nhỏ."
        out.append(row)
    return sorted(out, key=lambda r: (not r["declared_on_label"], r["code"]))


def _plain(w: Finding) -> dict[str, Any]:
    return {"level": w.level, "code": w.code, "names": w.names, "message": w.message, "ref": w.ref}


class InciAnalyzer:
    """Giữ danh mục và bảng tra tên trong RAM. Dùng một đối tượng cho cả tiến trình; gọi được từ nhiều luồng."""

    SIMILAR_TTL = 600
    SIMILAR_MAX = 1024

    def __init__(self, source: Source, store: CatalogStore | None = None):
        self._source = source
        self._store = store or CatalogStore(source, background=True)
        self._matcher: NameMatcher | None = None
        self._similar: OrderedDict[tuple[Any, ...], tuple[float, list[Row]]] = OrderedDict()
        self._lock = threading.Lock()

    def warm_up(self) -> None:
        self.matcher()

    def matcher(self) -> NameMatcher:
        cat, m = self._store.get(), self._matcher
        if m is None or m.catalog is not cat:
            m = self._matcher = NameMatcher(cat)
        return m

    def similar_recipes(self, ingredient_ids: list[str], product_type: str | None = None) -> list[Row] | None:
        """Gọi match_similar_recipes, giữ kết quả 10 phút. None khi không hỏi được CSDL: phần phân tích vẫn dùng được."""
        if not ingredient_ids:
            return []
        key = (product_type, *sorted(ingredient_ids))
        now = time.monotonic()
        with self._lock:
            hit = self._similar.get(key)
        if hit and now - hit[0] < self.SIMILAR_TTL:
            return hit[1]
        try:
            rows = self._source.similar_recipes(ingredient_ids, product_type)
        except Exception:
            log.exception("Không tìm được công thức tương tự")
            return None
        with self._lock:
            self._similar[key] = (now, rows)
            self._similar.move_to_end(key)
            while len(self._similar) > self.SIMILAR_MAX:
                self._similar.popitem(last=False)
        return rows

    def analyze(
        self,
        text: str,
        product_type: ProductType = "leave_on",
        regions: tuple[str, ...] = DEFAULT_REGIONS,
        ph: float | None = None,
        similar: bool = True,
    ) -> dict[str, Any]:
        """Trả báo cáo chỉ gồm kiểu JSON. similar=False thì không hỏi CSDL, toàn bộ chạy trong RAM."""
        matcher = self.matcher()
        cat = matcher.catalog
        check_options(cat, product_type, regions, ph)
        start = time.perf_counter()
        rows = matcher.resolve(split_ingredients(text, matcher.known))
        tokens, found = [t for t, _ in rows], [m for _, m in rows]
        pcts, line, groups = estimate(tokens, found)
        result = assess(
            cat, [t.name for t in tokens], [(m.ingredient, m.entry) for m in found], pcts, any(p and p.confidence != "exact" for p in pcts),
            product_type, regions, ph,
        )  # fmt: skip
        self._soften(result, found)
        report = self._report(cat, tokens, found, result, line, groups, product_type, regions, ph)
        report["timing_ms"] = {"analysis": round((time.perf_counter() - start) * 1000, 2)}
        if similar:
            start = time.perf_counter()
            report["similar_recipes"] = self.similar_recipes(key_ingredients(found), product_type)
            report["timing_ms"]["similar_recipes"] = round((time.perf_counter() - start) * 1000, 2)
        return report

    @staticmethod
    def _soften(result: Analysis, found: Sequence[Match]) -> None:
        """Tên nhận gần đúng thì không kết luận chắc chắn là vi phạm."""
        guessed = {n for item, m in zip(result.items, found) if m.method == "fuzzy" for n in (item.name_vi, item.inci_name) if n}
        for w in result.warnings:
            if guessed.intersection(w.names):
                w.level = "yellow"
                w.message += " Tên trên nhãn chỉ khớp gần đúng, cần xem lại chính tả."
        result.warnings.sort(key=lambda w: w.level != "red")

    @staticmethod
    def _report(
        cat: Catalog, tokens: Sequence[Token], found: Sequence[Match], result: Analysis, line: Boundary, groups: Sequence[Group],
        product_type: ProductType, regions: tuple[str, ...], ph: float | None,
    ) -> dict[str, Any]:  # fmt: skip
        combos = {*cat.combo_rules, *(r["id"] for r in cat.sum_rules)}
        findings = [w for w in result.warnings if w.code not in combos]
        interactions = [w for w in result.warnings if w.code in combos]
        unsure = [t.name for t, m in zip(tokens, found) if not m or m.method == "fuzzy"]

        def names(group: Group) -> list[str]:
            return [t.name for t, g in zip(tokens, groups) if g == group]

        def row(i: int, t: Token, m: Match, item: Item) -> dict[str, Any]:
            use_min = m.ingredient.use_min if m.ingredient else m.entry.use[0] if m.entry and m.entry.use else None
            return {
                "position": i + 1,
                "name": t.name,
                "inside": t.inside,
                "match": {"method": m.method, "score": m.score, "source": item.source},
                "id": item.id,
                "inci_name": item.inci_name,
                "name_vi": item.name_vi,
                "functions": item.functions,
                "group": groups[i],
                "one_percent_marker": bool(m.ingredient and m.ingredient.one_percent_marker),
                "pct": asdict(item.pct) if item.pct else None,
                # Có tên trên nhãn nhưng ít hơn liều thường có tác dụng
                "below_usual_dose": bool(item.pct and use_min and item.pct.hi < use_min),
                "limits": [asdict(x) for x in item.limits],
            }

        def region(code: str) -> dict[str, Any]:
            here = [w for w in findings if code in w.regions]
            # Danh mục CosIng chỉ có quy định EU. Khu vực khác thì nêu để tham khảo, không tính là vi phạm ở đó
            eu_only = [w for w in findings if code != "EU" and w.regions == ["EU"]]
            sums = [w for w in interactions if not w.regions or code in w.regions]
            if any(w.level == "red" for w in here + sums):
                status = "fail"
            elif here or eu_only or sums:
                status = "review"
            else:
                status = "incomplete" if unsure or not tokens else "pass"
            return {
                "name": cat.regions[code].name,
                "status": status,
                "status_vi": REGION_STATUS[status],
                "banned": [_plain(w) for w in here if w.code == "banned"],
                "restricted": [_plain(w) for w in here if w.code != "banned"],
                "eu_reference": [_plain(w) for w in eu_only],
            }

        marker = tokens[line.index].name if line.index < len(tokens) else None
        notes = {
            "marker": f"{marker} hầu như luôn dùng không quá 1%, nên các chất ghi sau nó cũng không quá 1%. Chất đứng trước vẫn có thể dưới 1%.",
            "typical_use": f"Nhãn không có chất đánh dấu. Vạch đặt ở {marker} theo liều thường dùng, kém chắc chắn hơn.",
            "stated": "Bảng đã ghi sẵn tỷ lệ nên chia nhóm theo đúng số đã ghi.",
            "none": "Không có chất nào cho biết vạch 1% nằm ở đâu.",
        }
        skin = {s.skin_type: s for s in result.skin}
        return {
            "product_type": product_type,
            "ph": ph,
            "estimated": result.estimated,
            "ingredients": [row(i, t, m, item) for i, (t, m, item) in enumerate(zip(tokens, found, result.items))],
            "one_percent_line": {
                "position": line.index + 1 if marker else None,
                "marker": marker,
                "basis": line.basis,
                "main": names("main"),
                "up_to_1": names("up_to_1"),
                "colorants": names("colorant"),
                "note": notes[line.basis],
            },
            "skin": {k: {"label": label, **{f: getattr(skin[k], f) for f in ("score", "verdict", "pros", "cons")}} for k, label in SKIN_LABELS.items() if k in skin},
            "skin_coverage": result.skin_coverage,
            "regions": {code: region(code) for code in regions},
            "interactions": [_plain(w) for w in interactions],
            "allergens": _allergens(cat, result, found, product_type),
            "unknown": result.unknown,
            "needs_confirmation": [{"name": t.name, "matched": m.inci_name, "score": m.score} for t, m in zip(tokens, found) if m.method == "fuzzy"],
        }


def main() -> None:
    p = argparse.ArgumentParser(prog="python -m opencosmetic.inci_analyzer", description="Phân tích một bảng thành phần, in báo cáo JSON.")
    p.add_argument("text", nargs="?", help="bảng thành phần; bỏ trống thì đọc stdin")
    p.add_argument("--rinse-off", action="store_true", help="sản phẩm rửa trôi")
    p.add_argument("--regions", default=",".join(DEFAULT_REGIONS), help="mặc định VN,ASEAN,EU")
    p.add_argument("--ph", type=float)
    p.add_argument("--no-similar", action="store_true", help="không tìm công thức tương tự")
    a = p.parse_args()
    analyzer = InciAnalyzer(source_from_env())
    kind: ProductType = "rinse_off" if a.rinse_off else "leave_on"
    report = analyzer.analyze(a.text or sys.stdin.read(), kind, tuple(a.regions.split(",")), a.ph, not a.no_similar)
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
