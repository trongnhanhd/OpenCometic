"""Ước lượng khoảng % của từng thành phần chỉ từ thứ tự trên nhãn. Bản Python của lib/decode.ts, kết quả phải trùng nhau
(tests/test_parity.py so trực tiếp hai bản); đổi thuật toán thì đổi cả hai.

Trên nhãn, chất trên 1% ghi giảm dần, chất từ 1% trở xuống ghi sau theo thứ tự bất kỳ. Cách tính:
 1. Mỗi dòng bắt đầu bằng khoảng % thường dùng.
 2. "Vạch 1%" là dòng đầu tiên có mức thường dùng tối đa không quá 1%; mọi dòng sau vạch bị chặn trên ở 1%.
 3. Trước vạch: trần dòng i không vượt trần dòng i-1 và 100/(i+1); sàn dòng i không thấp hơn sàn dòng i+1.
 4. Tổng 100%: trần mỗi dòng <= 100 - tổng sàn các dòng khác; sàn >= 100 - tổng trần các dòng khác.
 5. Điểm ước lượng: giữa khoảng, ép giảm dần (PAVA) rồi cân tổng 100%.
"""

from __future__ import annotations

import math
from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class LabelItem:
    min: float | None = None
    max: float | None = None
    #: nước, dịch chiết dạng nước
    solvent: bool = False
    #: chất chỉnh pH: dùng vừa đủ, thường dưới 0,5%
    ph_adjuster: bool = False


@dataclass(frozen=True, slots=True)
class Estimate:
    lo: float
    hi: float
    est: float
    below_one: bool
    #: high, medium, low: khoảng hẹp hay rộng
    confidence: str
    #: không có dữ liệu liều dùng, khoảng chỉ suy từ thứ tự
    unknown: bool
    #: thứ tự trên nhãn mâu thuẫn với liều thường dùng
    conflict: bool


def round_half_up(x: float, digits: int) -> float:
    k = 10**digits
    return math.floor(x * k + 0.5) / k


def pava_desc(xs: list[float]) -> list[float]:
    """Dãy không tăng gần nhất: gộp các khối kề nhau sai thứ tự thành trung bình của chúng."""
    blocks: list[tuple[float, int]] = []
    for x in xs:
        total, n = x, 1
        while blocks and blocks[-1][0] / blocks[-1][1] < total / n:
            prev, m = blocks.pop()
            total, n = prev + total, m + n
        blocks.append((total, n))
    return [total / n for total, n in blocks for _ in range(n)]


def _base(it: LabelItem) -> tuple[float, float, bool]:
    if it.min is not None and it.max is not None and it.max > 0:
        return max(0.0, min(it.min, it.max)), min(100.0, max(it.min, it.max)), False
    if it.solvent:
        return 1.0, 99.0, False
    if it.ph_adjuster:
        return 0.0, 0.5, False
    return 0.0, 100.0, True


def _propagate(lo: list[float], hi: list[float], one: int) -> None:
    n = len(lo)
    for i in range(one, n):
        hi[i] = min(hi[i], 1.0)
    for _ in range(20):
        before = (lo.copy(), hi.copy())
        for i in range(one):
            hi[i] = min(hi[i], 100 / (i + 1), hi[i - 1] if i else 100.0)
        for i in range(one - 2, -1, -1):
            lo[i] = max(lo[i], lo[i + 1])
        if one:
            for i in range(one, n):
                hi[i] = min(hi[i], hi[one - 1])
        sum_lo, sum_hi = sum(lo), sum(hi)
        for i in range(n):
            hi[i] = max(0.0, min(hi[i], 100 - (sum_lo - lo[i])))
            lo[i] = max(lo[i], 100 - (sum_hi - hi[i]))
        if all(abs(a - b) <= 1e-9 for old, new in zip(before, (lo, hi)) for a, b in zip(old, new)):
            break


def _estimate(lo: list[float], hi: list[float], one: int, mids: list[float], solvent: int) -> list[float]:
    def clamp(v: float, i: int) -> float:
        return min(hi[i], max(lo[i], v))

    est = [clamp(m, i) for i, m in enumerate(mids)]
    for _ in range(8):
        est = [clamp(v, i) for i, v in enumerate(pava_desc(est[:one]) + est[one:])]
        if solvent >= 0:
            est[solvent] = clamp(100 - (sum(est) - est[solvent]), solvent)
        total = sum(est)
        if abs(total - 100) < 0.01 or total <= 0:
            break
        # Co giãn những dòng còn chỗ theo hướng cần đi
        up = total < 100
        free = [i != solvent and (v < hi[i] - 1e-9 if up else v > lo[i] + 1e-9) for i, v in enumerate(est)]
        free_sum = sum(v for v, f in zip(est, free) if f)
        if free_sum <= 0:
            break
        k = (free_sum + 100 - total) / free_sum
        est = [clamp(v * k, i) if f else v for i, (v, f) in enumerate(zip(est, free))]
    return est


def _confidence(lo: float, hi: float, est: float, unknown: bool) -> str:
    width = hi - lo
    if unknown and width > 2:
        return "low"
    if width <= max(0.5, est * 0.3):
        return "high"
    return "medium" if width <= max(2, est * 1.2) else "low"


def one_percent_line(items: list[LabelItem]) -> int:
    """Vị trí vạch 1% suy từ liều thường dùng; bằng len(items) khi không có chất nào cho biết."""
    base = [_base(it) for it in items]
    return next((i for i in range(1, len(items)) if not base[i][2] and base[i][1] <= 1 and not items[i].ph_adjuster), len(items))


def decode_label(items: list[LabelItem], one: int | None = None) -> list[Estimate]:
    """items theo đúng thứ tự trên nhãn. one: vị trí vạch 1% khi đã biết chắc hơn, bỏ trống thì suy từ liều thường dùng."""
    n = len(items)
    base = [_base(it) for it in items]
    one = one_percent_line(items) if one is None else one
    lo, hi = [b[0] for b in base], [b[1] for b in base]
    _propagate(lo, hi, one)
    conflict = [a > b + 1e-9 for a, b in zip(lo, hi)]
    lo, hi = [min(a, b) if c else a for a, b, c in zip(lo, hi, conflict)], [max(a, b) if c else b for a, b, c in zip(lo, hi, conflict)]
    # Sau vạch thì vị trí trên nhãn thắng liều thường dùng: không vượt 1%
    lo, hi = [min(v, 1.0) if i >= one else v for i, v in enumerate(lo)], [min(v, 1.0) if i >= one else v for i, v in enumerate(hi)]
    solvent = next((i for i, it in enumerate(items[:2]) if it.solvent and i < max(one, 1)), -1)

    mids = []
    for i, (bl, bh, unknown) in enumerate(base):
        if unknown:
            mids.append(math.sqrt(max(lo[i], 0.01) * max(hi[i], 0.01)))
        else:
            a, b = max(bl, lo[i]), min(bh, hi[i])
            mids.append((a + b) / 2 if a <= b else (lo[i] + hi[i]) / 2)
    est = _estimate(lo, hi, one, mids, solvent)
    return [
        Estimate(
            lo=round_half_up(lo[i], 2),
            hi=round_half_up(hi[i], 2),
            est=round_half_up(est[i], 2),
            below_one=i >= one,
            confidence=_confidence(lo[i], hi[i], est[i], base[i][2]),
            unknown=base[i][2],
            conflict=conflict[i],
        )
        for i in range(n)
    ]
