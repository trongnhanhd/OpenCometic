/**
 * Năm chất đưa lên đầu khi tìm nguyên liệu theo chức năng.
 * Điểm là điểm tương hợp với làn da của trang Nguyên liệu hợp da (rank_ingredients_for_skin, 0–100, 50 là trung tính).
 * Không gọi mạng nên kiểm thử chạy thẳng bằng Node (scripts/check-top-picks.mts).
 */
export const TOP_COUNT = 5
/** Trên mức này là điểm cao: có nhiều hơn TOP_COUNT chất thì lấy ngẫu nhiên */
export const HIGH_SCORE = 80
/** Bằng hoặc dưới mức trung tính thì không có gì để đề cao */
const NEUTRAL = 50

/**
 * Chức năng làm việc trên da, nên điểm hợp da nói được chất nào đáng thử trước. Chất nhũ hoá, bảo quản, màng lọc UV…
 * phải chọn theo việc nó làm: xếp màng lọc UV theo điểm hợp da thì dầu mù u lại đứng trên avobenzone.
 */
export const SKIN_FNS = new Set(['humectant', 'emollient', 'butter', 'active', 'antioxidant', 'exfoliant', 'conditioning', 'botanical_extract', 'skin_protecting', 'soothing', 'brightening', 'astringent'])

/** Nhu cầu da ứng với chức năng, để điểm tính cả việc người tìm đang cần */
export const FN_CONCERN: Record<string, string> = { humectant: 'dehydration', brightening: 'dark_spots', soothing: 'redness' }

/** Số ngẫu nhiên lặp lại được theo chuỗi mầm */
export function seeded(seed: string) {
  let h = 2166136261
  for (const c of seed) h = Math.imul(h ^ c.codePointAt(0)!, 16777619)
  return () => {
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export type Scored = { id: string; score: number }
/** `pool`: số chất điểm cao được bốc ngẫu nhiên, 0 khi lấy thẳng điểm cao nhất. Cùng mầm thì cùng kết quả, để lật trang không nhảy */
export function pickTop(list: Scored[], seed: string): { top: Scored[]; pool: number } {
  const ranked = list.filter((x) => x.score > NEUTRAL).sort((a, b) => b.score - a.score)
  const high = ranked.filter((x) => x.score > HIGH_SCORE)
  if (high.length <= TOP_COUNT) return { top: ranked.slice(0, TOP_COUNT), pool: 0 }
  const next = seeded(seed)
  const drawn = high.map((x) => ({ x, r: next() })).sort((a, b) => a.r - b.r).slice(0, TOP_COUNT).map((d) => d.x)
  return { top: drawn.sort((a, b) => b.score - a.score), pool: high.length }
}

/** Mầm đổi mỗi giờ */
export const hourSeed = (fn: string, now = Date.now()) => `${fn}:${Math.floor(now / 3600000)}`

/** Đưa các chất đã chọn lên đầu, phần còn lại giữ thứ tự */
export function pinTop<T extends { id: string }>(items: T[], top: Scored[]): T[] {
  const byId = new Map(items.map((i) => [i.id, i]))
  const first = top.flatMap((t) => byId.get(t.id) ?? [])
  const ids = new Set(first.map((i) => i.id))
  return [...first, ...items.filter((i) => !ids.has(i.id))]
}
