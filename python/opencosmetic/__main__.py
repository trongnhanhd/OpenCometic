"""Phân tích một nhãn từ dòng lệnh: python -m opencosmetic "Aqua, Glycerin, …" (hoặc đưa văn bản vào stdin)."""

import argparse
import json
import sys

from . import CatalogStore, analyze, source_from_env
from .affiliate import Affiliate
from .inci import DEFAULT_REGIONS

p = argparse.ArgumentParser(prog="python -m opencosmetic", description=__doc__)
p.add_argument("text", nargs="?", help="bảng thành phần; bỏ trống thì đọc stdin")
p.add_argument("--rinse-off", action="store_true", help="sản phẩm rửa trôi")
p.add_argument("--regions", default=",".join(DEFAULT_REGIONS), help="mặc định VN,ASEAN,EU")
p.add_argument("--ph", type=float)
a = p.parse_args()

source = source_from_env()
store = CatalogStore(source)
result = analyze(store.get(), a.text or sys.stdin.read(), "rinse_off" if a.rinse_off else "leave_on", tuple(a.regions.split(",")), a.ph)
print(json.dumps(Affiliate(source, store).attach_analysis(result.to_dict()), ensure_ascii=False, indent=2))
