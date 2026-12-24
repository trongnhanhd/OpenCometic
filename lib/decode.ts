/**
 * Phân tích thành phần mỹ phẩm: ước lượng khoảng % của từng thành phần chỉ từ thứ tự trên nhãn.
 *
 * Cơ sở: trên nhãn mỹ phẩm (EU 1223/2009 điều 19, ASEAN, Việt Nam), các thành phần trên 1% ghi theo thứ tự
 * giảm dần; các thành phần từ 1% trở xuống ghi sau, theo thứ tự bất kỳ. Từ đó:
 *  1. Mỗi dòng có khoảng % thường dùng (thư viện nguyên liệu, danh mục INCI theo chức năng, hoặc chưa biết).
 *  2. Tìm "vạch 1%": chất đánh dấu đầu tiên (hầu như luôn dùng không quá 1%); không có thì lấy dòng đầu tiên mà mức
 *     thường dùng tối đa không quá 1%. Mọi dòng sau vạch bị chặn trên ở 1%.
 *  3. Lan truyền ràng buộc giảm dần trước vạch: trần của dòng i không vượt trần dòng i-1 và không vượt 100/(i+1);
 *     sàn của dòng i không thấp hơn sàn dòng i+1.
 *  4. Ràng buộc tổng 100%: trần mỗi dòng ≤ 100 − tổng sàn các dòng khác; sàn ≥ 100 − tổng trần các dòng khác.
 *  5. Ước lượng điểm: giữa khoảng, ép giảm dần bằng PAVA (gộp các cặp kề nhau vi phạm), rồi cân tổng 100%
 *     (nước lấy phần còn lại; công thức khan thì co giãn theo tỷ lệ).
 * Chất màu ghi sau vạch thì không ước lượng: luật cho ghi chất màu ở cuối nhãn, bất kể tỷ lệ.
 * Kết quả là ước lượng, không phải công thức thật. Độ tin cậy cho biết khoảng hẹp hay rộng.
 *
 * File này không import gì để kiểm thử chạy thẳng bằng Node (scripts/check-label.mts).
 */

export type DecodeInput = {
  name: string
  /** khoảng % thường dùng nếu biết */
  min: number | null
  max: number | null
  /** nước, dịch chiết dạng nước: dung môi chính */
  solvent?: boolean
  /** chất chỉnh pH (citric acid, NaOH…): đủ lượng, thường dưới 0,5% */
  phAdjuster?: boolean
  /** ingredients.is_one_percent_marker */
  marker?: boolean
  colorant?: boolean
}

export type Confidence = 'high' | 'medium' | 'low'

export type DecodeRow = {
  index: number
  name: string
  lo: number
  hi: number
  /** null: chất màu ghi cuối nhãn, không suy ra được từ thứ tự */
  est: number | null
  /** dòng nằm sau vạch 1% */
  belowOne: boolean
  confidence: Confidence
  /** không có dữ liệu liều dùng: khoảng chỉ từ thứ tự trên nhãn */
  unknown: boolean
  /** thứ tự trên nhãn mâu thuẫn với liều thường dùng */
  conflict: boolean
}

export type DecodeResult = {
  rows: DecodeRow[]
  /** chỉ số dòng đầu tiên sau vạch 1% (rows.length nếu không thấy) */
  oneLine: number
  /** vạch đặt theo chất đánh dấu, hay suy từ liều thường dùng; null khi không thấy vạch */
  basis: 'marker' | 'typical' | null
  hasSolvent: boolean
}

const r2 = (n: number) => Math.round(n * 100) / 100
const WATER_RANGE: [number, number] = [1, 99]
const PH_RANGE: [number, number] = [0, 0.5]

/** PAVA cho dãy không tăng (trọng số bằng nhau): gộp các khối kề nhau vi phạm thứ tự thành trung bình. */
export function pavaDesc(xs: number[]): number[] {
  const blocks: { sum: number; n: number }[] = []
  for (const x of xs) {
    blocks.push({ sum: x, n: 1 })
    while (blocks.length > 1) {
      const b = blocks[blocks.length - 1]
      const a = blocks[blocks.length - 2]
      if (a.sum / a.n >= b.sum / b.n) break
      blocks.splice(blocks.length - 2, 2, { sum: a.sum + b.sum, n: a.n + b.n })
    }
  }
  return blocks.flatMap((b) => Array<number>(b.n).fill(b.sum / b.n))
}

/** Khoảng ban đầu của từng dòng trước khi áp ràng buộc nhãn. */
function baseRange(it: DecodeInput): { lo: number; hi: number; unknown: boolean } {
  if (it.min != null && it.max != null && Number.isFinite(it.min) && Number.isFinite(it.max) && it.max > 0)
    return { lo: Math.max(0, Math.min(it.min, it.max)), hi: Math.min(100, Math.max(it.min, it.max)), unknown: false }
  if (it.solvent) return { lo: WATER_RANGE[0], hi: WATER_RANGE[1], unknown: false }
  if (it.phAdjuster) return { lo: PH_RANGE[0], hi: PH_RANGE[1], unknown: false }
  return { lo: 0, hi: 100, unknown: true }
}

/** Lan truyền ràng buộc giảm dần và tổng 100% cho tới khi ổn định. */
export function propagate(lo: number[], hi: number[], oneLine: number): { lo: number[]; hi: number[] } {
  const n = lo.length
  const L = [...lo]
  const H = [...hi]
  for (let i = oneLine; i < n; i++) H[i] = Math.min(H[i], 1)
  for (let pass = 0; pass < 20; pass++) {
    let changed = false
    const set = (arr: number[], i: number, v: number) => {
      if (Math.abs(arr[i] - v) > 1e-9) {
        arr[i] = v
        changed = true
      }
    }
    // giảm dần trước vạch: trần theo dòng trước, theo 100/(i+1); sàn theo dòng sau
    for (let i = 0; i < Math.min(oneLine, n); i++) {
      let h = Math.min(H[i], 100 / (i + 1))
      if (i > 0) h = Math.min(h, H[i - 1])
      set(H, i, h)
    }
    for (let i = Math.min(oneLine, n) - 2; i >= 0; i--) set(L, i, Math.max(L[i], L[i + 1]))
    // các dòng sau vạch không lớn hơn dòng cuối trước vạch
    if (oneLine > 0) for (let i = oneLine; i < n; i++) set(H, i, Math.min(H[i], H[oneLine - 1]))
    // tổng 100%
    const sumL = L.reduce((a, b) => a + b, 0)
    const sumH = H.reduce((a, b) => a + b, 0)
    for (let i = 0; i < n; i++) {
      set(H, i, Math.max(0, Math.min(H[i], 100 - (sumL - L[i]))))
      set(L, i, Math.max(L[i], 100 - (sumH - H[i])))
    }
    if (!changed) break
  }
  return { lo: L, hi: H }
}

/** Ước lượng điểm trong khoảng, giữ giảm dần trước vạch và tổng 100%. */
export function estimate(lo: number[], hi: number[], oneLine: number, mids: number[], solventIdx: number): number[] {
  const clamp = (v: number, i: number) => Math.min(hi[i], Math.max(lo[i], v))
  let est = mids.map((m, i) => clamp(m, i))
  for (let round = 0; round < 8; round++) {
    // giảm dần trước vạch
    const head = pavaDesc(est.slice(0, oneLine))
    est = [...head, ...est.slice(oneLine)].map((v, i) => clamp(v, i))
    // tổng 100%
    if (solventIdx >= 0) {
      const others = est.reduce((a, b, i) => (i === solventIdx ? a : a + b), 0)
      est[solventIdx] = clamp(100 - others, solventIdx)
    }
    const total = est.reduce((a, b) => a + b, 0)
    if (Math.abs(total - 100) < 0.01 || total <= 0) break
    // co giãn phần còn có thể co giãn (không chạm biên theo hướng cần đi)
    const up = total < 100
    const free = est.map((v, i) => (up ? v < hi[i] - 1e-9 : v > lo[i] + 1e-9) && i !== solventIdx)
    const freeSum = est.reduce((a, v, i) => (free[i] ? a + v : a), 0)
    if (freeSum <= 0) break
    const k = (freeSum + (100 - total)) / freeSum
    est = est.map((v, i) => (free[i] ? clamp(v * k, i) : v))
  }
  return est
}

function confidenceOf(lo: number, hi: number, est: number, unknown: boolean): Confidence {
  const w = hi - lo
  if (unknown && w > 2) return 'low'
  if (w <= Math.max(0.5, est * 0.3)) return 'high'
  if (w <= Math.max(2, est * 1.2)) return 'medium'
  return 'low'
}

/**
 * Giải mã một nhãn: items theo đúng thứ tự trên nhãn.
 * lastAbove: vị trí chất cuối cùng ghi rõ trên 1%; mọi chất trước nó cũng trên 1% nên vạch chỉ có thể nằm sau.
 */
export function decodeLabel(items: DecodeInput[], lastAbove = 0): DecodeResult {
  const from = Math.max(0, lastAbove)
  const at = items.findIndex((it, i) => i > from && it.marker)
  // không có chất đánh dấu: dòng đầu tiên (không phải dòng đầu) có trần thường dùng ≤ 1%, bỏ qua chất chỉnh pH đứng giữa
  const typical = at > 0 ? at : items.findIndex((it, i) => i > from && !it.phAdjuster && !baseRange(it).unknown && baseRange(it).hi <= 1)
  const oneLine = typical > 0 ? typical : items.length
  const isFree = (it: DecodeInput, i: number) => !!it.colorant && i >= oneLine
  const used = solve(items.filter((it, i) => !isFree(it, i)), oneLine)
  let k = 0
  return {
    oneLine,
    basis: at > 0 ? 'marker' : typical > 0 ? 'typical' : null,
    hasSolvent: used.hasSolvent,
    rows: items.map((it, i) =>
      isFree(it, i)
        ? { index: i, name: it.name, lo: 0, hi: 0, est: null, belowOne: true, confidence: 'low', unknown: true, conflict: false }
        : { ...used.rows[k++], index: i }),
  }
}

function solve(items: DecodeInput[], oneLine: number): Pick<DecodeResult, 'rows' | 'hasSolvent'> {
  const base = items.map(baseRange)
  const p = propagate(base.map((b) => b.lo), base.map((b) => b.hi), oneLine)
  const conflict = p.lo.map((l, i) => l > p.hi[i] + 1e-9)
  // mâu thuẫn: lấy cả hai biên; sau vạch thì vị trí trên nhãn thắng liều thường dùng, không vượt 1%
  const cap = (v: number, i: number) => (i >= oneLine ? Math.min(v, 1) : v)
  const lo = p.lo.map((l, i) => cap(conflict[i] ? Math.min(l, p.hi[i]) : l, i))
  const hi = p.hi.map((h, i) => cap(conflict[i] ? Math.max(h, p.lo[i]) : h, i))
  const solventIdx = items.findIndex((it, i) => it.solvent && i < Math.max(oneLine, 1) && i <= 1)
  const mids = items.map((it, i) => {
    if (base[i].unknown) return Math.sqrt(Math.max(lo[i], 0.01) * Math.max(hi[i], 0.01))
    const a = Math.max(base[i].lo, lo[i])
    const b = Math.min(base[i].hi, hi[i])
    return a <= b ? (a + b) / 2 : (lo[i] + hi[i]) / 2
  })
  const est = estimate(lo, hi, oneLine, mids, solventIdx)
  return {
    hasSolvent: solventIdx >= 0,
    rows: items.map((it, i) => ({
      index: i,
      name: it.name,
      lo: r2(lo[i]),
      hi: r2(hi[i]),
      est: r2(est[i]),
      belowOne: i >= oneLine,
      confidence: confidenceOf(lo[i], hi[i], est[i], base[i].unknown),
      unknown: base[i].unknown,
      conflict: conflict[i],
    })),
  }
}

/**
 * Tách nhãn INCI theo dấu phẩy, nhưng giữ dấu phẩy nằm giữa hai chữ số (1,2-Hexanediol)
 * hoặc trong ngoặc (Parfum (Fragrance, Linalool)).
 */
export function splitLabel(line: string): string[] {
  const parts: string[] = []
  let depth = 0
  let cur = ''
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (c === '(' || c === '[') depth++
    else if ((c === ')' || c === ']') && depth > 0) depth--
    if (c === ',' && depth === 0 && !(/[0-9]/.test(line[i - 1] ?? '') && /[0-9]/.test(line[i + 1] ?? ''))) {
      parts.push(cur)
      cur = ''
    } else cur += c
  }
  parts.push(cur)
  return parts.map((p) => p.replace(/\.$/, '').trim()).filter(Boolean)
}

export const CONFIDENCE_VI: Record<Confidence, string> = { high: 'Cao', medium: 'Vừa', low: 'Thấp' }
