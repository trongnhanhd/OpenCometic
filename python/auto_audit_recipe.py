"""Quét tuân thủ tự động các công thức cộng đồng rồi ghi báo cáo vào recipes.safety_audit_log.

    python auto_audit_recipe.py                     # công thức chờ duyệt chưa quét
    python auto_audit_recipe.py --all               # mọi công thức chờ duyệt và đang đăng, dùng sau khi sửa bảng giới hạn
    python auto_audit_recipe.py rcp_abc --dry-run   # một công thức, chỉ in báo cáo

Cần DATABASE_URL, hoặc SUPABASE_URL và SUPABASE_KEY là khoá secret. Chỉ để ở máy chủ, không đưa vào mã.
Mã thoát: 0 quét xong (kể cả khi có cảnh báo), 1 có công thức không quét được.
"""

from __future__ import annotations

import argparse
import json
import logging
import sys

from opencosmetic.audit import audit
from opencosmetic.catalog import build_catalog
from opencosmetic.source import Source, source_from_env

log = logging.getLogger("auto_audit_recipe")
LEVEL = {"red": "ĐỎ", "yellow": "VÀNG", "green": "ĐẠT"}


def run(source: Source, scope: str = "new", ids: list[str] | None = None, dry_run: bool = False) -> dict[str, int]:
    """Quét và ghi. Một công thức lỗi không làm dừng các công thức còn lại."""
    count = {"red": 0, "yellow": 0, "green": 0, "changed": 0, "failed": 0}
    recipes = source.recipes_for_audit(scope, ids)
    if missing := set(ids or ()) - {r["id"] for r in recipes}:
        log.error("Không tìm thấy: %s", ", ".join(sorted(missing)))
        count["failed"] += len(missing)
    if not recipes:
        return count
    cat = build_catalog(source.fetch_tables())
    for r in recipes:
        try:
            report = audit(cat, r)
            if dry_run:
                print(json.dumps({"id": r["id"], **report}, ensure_ascii=False, indent=2))
            elif not source.save_audit(r["id"], r["fingerprint"], report):
                log.warning("%s vừa được sửa trong lúc quét, để lần sau", r["id"])
                count["changed"] += 1
                continue
        except Exception:
            log.exception("Không quét được %s", r["id"])
            count["failed"] += 1
            continue
        count[report["level"]] += 1
        log.info("%-4s %s, đạt %s, %d cảnh báo", LEVEL[report["level"]], r["id"], report["compliant_regions"], len(report["findings"]))
    return count


def main() -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("ids", nargs="*", help="mã công thức; bỏ trống thì quét theo hàng chờ")
    p.add_argument("--all", action="store_true", help="quét lại mọi công thức chờ duyệt và đang đăng")
    p.add_argument("--dry-run", action="store_true", help="chỉ in báo cáo, không ghi")
    a = p.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(message)s", stream=sys.stderr)
    source = source_from_env()
    with source.session():
        count = run(source, "all" if a.all else "new", a.ids or None, a.dry_run)
    log.info("Đỏ %(red)d, vàng %(yellow)d, đạt %(green)d, vừa đổi nên để lần sau %(changed)d, lỗi %(failed)d", count)
    return 1 if count["failed"] else 0


if __name__ == "__main__":
    sys.exit(main())
