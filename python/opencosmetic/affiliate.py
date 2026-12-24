"""Gắn link mua (Shopee, Lazada) vào kết quả phân tích INCI và Phòng pha chế, đếm lượt bấm.

    shop = Affiliate(source, store, click_url="https://example.com/mua")
    result = shop.attach_analysis(analyze(store.get(), text).to_dict())
    batch = shop.attach_lab(batch)                    # JSON của phép tính mẻ trong Phòng pha chế
    url = shop.click("ing_glycerin", "shopee", "Tên nhà bán", "lab")   # đếm rồi chuyển hướng tới url

Các hàm attach_* trả bản mới, không sửa dữ liệu truyền vào. Có link thì kết quả kèm câu nói rõ trang được hưởng hoa hồng;
nơi hiển thị phải in câu này ra cạnh link.
"""

from __future__ import annotations

import logging
from collections import defaultdict
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import Any
from urllib.parse import urlencode

from .catalog import CatalogStore
from .source import ITEM_TABLE, Row, Source

log = logging.getLogger(__name__)

DISCLOSURE = "Liên kết tiếp thị: OpenCosmetic có thể nhận hoa hồng khi bạn mua qua các link này, giá bạn trả không đổi."
VN_TIME = timezone(timedelta(hours=7))


@dataclass(frozen=True)
class RevenueGuess:
    """Giả định để ước doanh thu từ lượt bấm. Số thật chỉ có ở báo cáo đối soát của Shopee, Lazada."""

    #: tỷ lệ lượt bấm thành đơn, ví dụ 0.02
    conversion: float
    #: giá trị đơn trung bình, đồng
    order_vnd: float
    #: hoa hồng trên giá trị đơn, ví dụ 0.05
    commission: float

    def vnd(self, clicks: int) -> int:
        return round(clicks * self.conversion * self.order_vnd * self.commission)


class Affiliate:
    def __init__(self, source: Source, store: CatalogStore, click_url: str | None = None):
        """click_url: địa chỉ trên trang của bạn gọi click() rồi chuyển hướng. Để trống thì trả link thẳng của sàn, và không đếm được lượt bấm."""
        self._source = source
        self._store = store
        self._click_url = click_url

    def links(self, item_id: str, source: str, kind: str = "ingredient") -> list[Row]:
        out = []
        for x in self._store.get().links.get((kind, item_id), ()):
            url = x["url"]
            if self._click_url:
                url = f"{self._click_url}?{urlencode({'loai': kind, 'ma': item_id, 'san': x['platform'], 'shop': x['seller'], 'tu': source})}"
            out.append({"platform": x["platform"], "seller": x["seller"], "url": url, "rel": "sponsored nofollow noopener"})
        return out

    def _attach(self, rows: list[Row], source: str, skip: set[str] | frozenset[str] = frozenset(), kind: str = "ingredient") -> list[Row]:
        return [{**r, "buy_links": self.links(r["id"], source, kind) if r.get("id") and r["id"] not in skip else []} for r in rows]

    @staticmethod
    def _disclose(result: Row, *groups: list[Row]) -> Row:
        shown = any(r["buy_links"] for rows in groups for r in rows)
        return {**result, "affiliate_disclosure": DISCLOSURE if shown else None}

    def attach_analysis(self, result: Row) -> Row:
        """Kết quả Analysis.to_dict(). Không mời mua chất bị cấm."""
        library = self._store.get().ingredients
        banned = {i["id"] for i in result["items"] if i["id"] in library and library[i["id"]].banned}
        items = self._attach(result["items"], "inci", banned)
        return self._disclose({**result, "items": items}, items)

    def attach_lab(self, batch: Row, equipment: list[Row] | None = None) -> Row:
        """Kết quả tính mẻ (BatchResult trong lib/lab-batch.ts): gắn vào phần cân theo pha và phần bộ kit, trừ chất bị cấm và
        chất người dùng đã có. equipment: dụng cụ cần cho mẻ, mỗi dòng có "id"."""
        skip = {i for w in batch["warnings"] if w["code"] == "banned" for i in w["ingredientIds"]}
        skip |= {i["id"] for i in batch["kit"]["items"] if i["status"] == "owned"}
        phases = [{**p, "items": self._attach(p["items"], "lab", skip)} for p in batch["phases"]]
        kit = self._attach(batch["kit"]["items"], "lab", skip)
        out = {**batch, "phases": phases, "kit": {**batch["kit"], "items": kit}}
        tools = self._attach(equipment or [], "lab", kind="equipment")
        if equipment is not None:
            out["equipment"] = tools
        return self._disclose(out, kit, tools, *(p["items"] for p in phases))

    def click(self, item_id: str, platform: str, seller: str, source: str = "other", kind: str = "ingredient") -> str | None:
        """Cộng một lượt bấm vào affiliate_clicks và trả link để chuyển hướng; None khi link không còn.

        Link lấy từ dữ liệu của mình, không nhận từ người gọi, nên địa chỉ này không bị lợi dụng để chuyển hướng đi nơi khác.
        """
        if kind not in ITEM_TABLE:
            return None
        try:
            return self._source.affiliate_go(kind, item_id, platform, seller, source)
        except Exception:
            # Không đếm được thì người mua vẫn phải tới được cửa hàng
            log.exception("Không ghi được lượt bấm")
            known = self._store.get().links.get((kind, item_id), ())
            return next((x["url"] for x in known if x["platform"] == platform and x["seller"].lower() == seller.lower()), None)

    def set_links(self, item_id: str, links: list[Row], kind: str = "ingredient") -> None:
        """Thay toàn bộ link của một nguyên liệu hoặc dụng cụ. CSDL kiểm link phải thuộc đúng sàn."""
        if not self._source.set_links(kind, item_id, links):
            raise LookupError(f"Không sửa được link của {item_id}: mã không có, hoặc khoá đang dùng không có quyền ghi")
        self._store.clear()

    def report(self, days: int = 30, by: str = "item_id", guess: RevenueGuess | None = None) -> list[Row]:
        """Lượt bấm trong `days` ngày gần nhất, gộp theo item_id, seller, platform, source hoặc day; nhiều nhất xếp trước."""
        first = (datetime.now(VN_TIME).date() - timedelta(days=days - 1)).isoformat()
        totals: defaultdict[Any, int] = defaultdict(int)
        for r in self._source.clicks_since(first):
            totals[r[by]] += r["clicks"]
        rows = [{by: key, "clicks": n} for key, n in sorted(totals.items(), key=lambda x: (-x[1], x[0]))]
        return [{**r, "estimated_vnd": guess.vnd(r["clicks"])} for r in rows] if guess else rows
