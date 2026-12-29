import type { Absorption } from './optimize'

/**
 * Đặt tên cạnh các chấm trên biểu đồ sao cho không tên nào đè lên tên khác, lên chấm hay ra khỏi khung.
 * Hàm thuần, chạy cả trên máy chủ nên bề rộng chữ là ước lượng theo phông Be Vietnam Pro; kiểm thử ở scripts/check-chart-labels.mts.
 */

/** Bề rộng ký tự, phần nghìn cỡ chữ (nét 500) */
const WIDTHS: [string, number][] = [
  ['ijlI.,·', 300], [' ', 230], ['frt1', 420], ['()', 445], ['sz-', 560], ['/J', 520], ['ehkuvxy7+', 600],
  ['abcdgnopqđ', 665], ['TPSEFLZ23456890−', 680], ['BRKYXVUHDNA', 740], ['CGOQĐ%', 830], ['mwM↑↓', 895], ['W→', 1020],
]
const WIDTH = new Map(WIDTHS.flatMap(([cs, w]) => [...cs].map((c) => [c, w] as const)))
export const textWidth = (s: string, size: number) =>
  [...s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')].reduce((n, c) => n + (WIDTH.get(c) ?? 680), 0) * size / 1000

export type Box = { x: number; y: number; w: number; h: number }
/** Tâm chấm và tên của chấm */
export type Dot = { x: number; y: number; text: string }
/** Khung chữ, và vạch nối về chấm khi chữ phải đứng xa; null khi quanh đó hết chỗ */
export type Placed = { box: Box; line: Line | null } | null
type Line = [number, number, number, number]

const hit = (a: Box, b: Box, pad = 0) => a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad
/** Đoạn thẳng có đi qua khung không (cắt dần theo từng cạnh) */
const crosses = ([x1, y1, x2, y2]: Line, b: Box) => {
  let t0 = 0, t1 = 1
  for (const [d, lo, hi] of [[x2 - x1, b.x - x1, b.x + b.w - x1], [y2 - y1, b.y - y1, b.y + b.h - y1]]) {
    if (d === 0) { if (lo > 0 || hi < 0) return false; continue }
    t0 = Math.max(t0, Math.min(lo / d, hi / d))
    t1 = Math.min(t1, Math.max(lo / d, hi / d))
  }
  return t0 < t1
}

/** Hai đoạn thẳng cắt nhau */
const cuts = (a: Line, b: Line) => {
  const side = ([x1, y1, x2, y2]: Line, x: number, y: number) => Math.sign((x2 - x1) * (y - y1) - (y2 - y1) * (x - x1))
  return side(a, b[0], b[1]) !== side(a, b[2], b[3]) && side(b, a[0], a[1]) !== side(b, a[2], a[3])
}

/** Đặt sát chấm, hướng quen mắt đứng trước: phải, trái, trên, dưới rồi các góc. Số cuối là mức kém ưu tiên */
const NEAR: [number, number, number][] = [[1, 0, 0], [-1, 0, 3], [0, -1, 4], [0, 1, 4], [1, -1, 5], [1, 1, 5], [-1, -1, 7], [-1, 1, 7]]
/** Hết chỗ sát chấm thì dời ra xa và kẻ vạch nối: cách chấm bao nhiêu, lệch lên xuống mấy hàng chữ */
const FAR = [8, 18, 32, 50, 75, 105, 140].flatMap((gap) => [0, -1, 1, -2, 2, -3, 3, -4, 4, -5, 5].map((row) => [gap, row] as const))

/**
 * `r`: bán kính chấm, `size`: cỡ chữ, `frame`: khung được viết chữ, `taken`: chữ có sẵn trên hình.
 * Thử vài thứ tự đặt rồi lấy cách ít phải dời chữ nhất.
 */
export function placeLabels(dots: Dot[], { r, size, frame, taken = [] }: { r: number; size: number; frame: Box; taken?: Box[] }): Placed[] {
  const h = size * 1.25
  const marks = dots.map((d): Box => ({ x: d.x - r, y: d.y - r, w: r * 2, h: r * 2 }))
  const options = dots.map((d, i) => {
    const w = textWidth(d.text, size)
    // Trên hoặc dưới chấm mà sát mép khung thì trượt ngang vào trong
    const mid = Math.max(frame.x, Math.min(frame.x + frame.w - w, d.x - w / 2))
    const spots: { box: Box; line: Line | null; cost: number }[] = []
    for (const gap of [3, 7]) for (const [sx, sy, cost] of NEAR) spots.push({
      box: {
        x: sx > 0 ? d.x + r + gap : sx < 0 ? d.x - r - gap - w : mid,
        y: sy > 0 ? d.y + r + gap - (sx ? r : 0) : sy < 0 ? d.y - r - gap - h + (sx ? r : 0) : d.y - h / 2,
        w, h,
      }, line: null, cost: cost + gap,
    })
    for (const [gap, row] of FAR) for (const sx of [1, -1, 0]) {
      if (!sx && !row) continue
      const box = { x: sx > 0 ? d.x + r + gap : sx < 0 ? d.x - r - gap - w : mid, y: d.y - h / 2 + row * h * 1.2 + (sx ? 0 : Math.sign(row) * gap), w, h }
      const to: [number, number] = [Math.max(box.x, Math.min(box.x + w, d.x)), sx ? box.y + h / 2 : row < 0 ? box.y + h : box.y]
      spots.push({ box, line: [d.x, d.y, ...to], cost: 20 + Math.hypot(to[0] - d.x, to[1] - d.y) + (sx < 0 ? 3 : 0) })
    }
    return spots.filter(({ box, line }) =>
      box.x >= frame.x && box.y >= frame.y && box.x + w <= frame.x + frame.w && box.y + h <= frame.y + frame.h
      && !taken.some((t) => hit(box, t, 1) || (line && crosses(line, t)))
      // Vạch nối chỉ được đi qua chấm khác khi hai chấm gần như trùng nhau
      && !marks.some((m, j) => hit(box, m, j === i ? 0 : 1) || (j !== i && line && Math.hypot(dots[j].x - d.x, dots[j].y - d.y) > r && crosses(line, m))),
    ).sort((a, b) => a.cost - b.cost)
  })
  const ids = dots.map((_, i) => i)
  const orders = [
    [...ids].sort((a, b) => options[a].length - options[b].length || a - b),
    [...ids].sort((a, b) => dots[a].y - dots[b].y || dots[a].x - dots[b].x),
    [...ids].sort((a, b) => dots[b].y - dots[a].y || dots[b].x - dots[a].x),
    [...ids].sort((a, b) => dots[a].x - dots[b].x || dots[a].y - dots[b].y),
    [...ids].sort((a, b) => dots[b].x - dots[a].x || dots[b].y - dots[a].y),
  ]
  let best: { cost: number; out: Placed[] } | null = null
  // Tên nào chưa có chỗ thì cho đặt trước ở lượt sau
  for (let n = 0; n < orders.length && best?.cost !== 0; n++) {
    const order = orders[n]
    const out: Placed[] = dots.map(() => null)
    let cost = 0
    for (const i of order) {
      const pick = options[i].find(({ box, line }) => out.every((o) => !o || (
        !hit(box, o.box, 2) && !(line && crosses(line, o.box)) && !(o.line && crosses(o.line, box)) && !(line && o.line && cuts(line, o.line)))))
      if (pick) out[i] = { box: pick.box, line: pick.line }
      cost += pick ? pick.cost : 1000
    }
    if (!best || cost < best.cost) best = { cost, out }
    const left = order.filter((i) => !out[i])
    if (left.length && orders.length < 20) orders.push([...left, ...order.filter((i) => out[i])])
  }
  return best?.out ?? []
}

export const PERM = { H: 300, L: 44, R: 16, T: 12, B: 40, xMax: 1000, yMin: -3, yMax: 6, size: 11, r: 6, window: 'khoảng thấm tốt' } as const
const vn = (x: number, d = 1) => x.toLocaleString('vi-VN', { maximumFractionDigits: d })
/** Vị trí chấm, tên và chữ của biểu đồ thấm (khối lượng phân tử × logP) khi hình rộng W */
export function permeationLayout(shown: Pick<Absorption, 'name' | 'mw' | 'logp'>[], W: number) {
  const { H, L, R, T, B, xMax, yMin, yMax, size, r } = PERM
  const x = (mw: number) => L + (W - L - R) * Math.min(mw, xMax) / xMax
  const y = (lp: number) => T + (H - T - B) * (1 - (Math.max(yMin, Math.min(yMax, lp)) - yMin) / (yMax - yMin))
  // Hình hẹp thì bỏ phần trong ngoặc, trừ khi bỏ xong bị trùng tên; tên đủ vẫn có khi chạm vào chấm và ở bảng
  const bare = (s: string) => s.replace(/\s*\([^)]*\)\s*$/, '')
  const dots = shown.map((a) => {
    const name = W < 480 && !shown.some((b) => b !== a && bare(b.name) === bare(a.name)) ? bare(a.name) : a.name
    // Nằm ngoài thang thì chấm dừng ở mép, ghi thêm số thật
    const over = [
      ...(a.logp > yMax ? [`↑ ${vn(a.logp)}`] : a.logp < yMin ? [`↓ ${vn(a.logp)}`] : []),
      ...(a.mw > xMax ? [`→ ${vn(a.mw, 0)}`] : []),
    ].join(' ')
    return { x: x(a.mw), y: y(a.logp), name, over, text: over ? `${name} ${over}` : name }
  })
  // Chữ của vùng xanh nằm ở góc nào không có chấm
  const w = textWidth(PERM.window, size), h = size * 1.25
  const corners = [y(3) + 4, y(1) - 4 - h].flatMap((top) => [x(500) - 6 - w, x(0) + 6].map((left): Box => ({ x: left, y: top, w, h })))
  const zone = corners.find((c) => !dots.some((d) => hit(c, { x: d.x - r, y: d.y - r, w: r * 2, h: r * 2 }, 1))) ?? corners[0]
  const spots = placeLabels(dots, { r: r + 1, size, frame: { x: L + 1, y: 0, w: W - L - 1, h: H - B - 2 }, taken: [zone] })
  return { x, y, dots, spots, zone }
}
