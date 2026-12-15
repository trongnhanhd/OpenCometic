/**
 * Hệ nhũ hoá theo HLB (Griffin) và liều chất bảo quản khi có pha dầu.
 *
 *  - rHLB (HLB cần cho nhũ tương dầu trong nước) của pha dầu = trung bình rHLB các chất béo, trọng số theo %.
 *  - HLB của hỗn hợp chất nhũ hoá = trung bình HLB, trọng số theo %.
 *  - Một cặp chất nhũ hoá thấp / cao đạt HLB mục tiêu khi phần chất cao = (mục tiêu − thấp) / (cao − thấp).
 *  - Chất nhũ hoá tinh thể lỏng (olivate, glucoside) và cation (BTMS) không tính theo HLB: chỉ báo, không gợi ý cặp.
 *  - Chất bảo quản tan một phần sang pha dầu theo hệ số phân bố K (dầu/nước): nồng độ còn lại trong pha nước
 *    Cw = C / (φnước + K·φdầu). Ở đây K lấy theo octanol/nước, nên là ước lượng bất lợi nhất.
 * File này không import gì để kiểm thử chạy thẳng bằng Node (scripts/check-hlb.mts).
 */

export type HlbKind = 'oil' | 'nonionic' | 'anionic' | 'lc' | 'cationic' | 'preservative'
export type HlbInfo = { hlb: number | null; required_hlb: number | null; kind: HlbKind; partition_k: number | null; source_url: string | null; note: string | null }
export type HlbItem = { id: string; name: string; pct: number; functions: string[]; phase_hint: string | null; info: HlbInfo | null }

const r1 = (x: number) => Math.round(x * 10) / 10
const r2 = (x: number) => Math.round(x * 100) / 100

const isEmulsifier = (i: HlbItem) => i.functions.includes('emulsifier')
/** Chất béo của pha dầu: dầu, bơ, sáp, rượu béo, silicone (không tính chất nhũ hoá chính và hoạt chất) */
const isOilPhase = (i: HlbItem) =>
  !isEmulsifier(i) && !i.functions.includes('active') && !i.functions.includes('preservative') && i.info?.kind !== 'preservative' &&
  (i.phase_hint === 'oil' || i.info?.kind === 'oil')

/** rHLB của pha dầu. coverage: phần % dầu có dữ liệu rHLB (0–1). */
export function requiredHlb(items: HlbItem[]): { value: number | null; oilPct: number; coverage: number; missing: string[] } {
  const oils = items.filter(isOilPhase)
  const oilPct = oils.reduce((s, i) => s + i.pct, 0)
  const known = oils.filter((i) => i.info?.required_hlb != null)
  const knownPct = known.reduce((s, i) => s + i.pct, 0)
  const value = knownPct > 0 ? known.reduce((s, i) => s + i.pct * i.info!.required_hlb!, 0) / knownPct : null
  return { value: value === null ? null : r1(value), oilPct: r2(oilPct), coverage: oilPct > 0 ? knownPct / oilPct : 0, missing: oils.filter((i) => i.info?.required_hlb == null).map((i) => i.name) }
}

/** HLB của hỗn hợp chất nhũ hoá tính được theo HLB (không gồm tinh thể lỏng, cation). */
export function blendHlb(items: HlbItem[]): { value: number | null; pct: number; nonHlb: HlbItem[] } {
  const em = items.filter(isEmulsifier)
  const nonHlb = em.filter((i) => !i.info || i.info.hlb == null || i.info.kind === 'lc' || i.info.kind === 'cationic')
  const calc = em.filter((i) => !nonHlb.includes(i))
  const pct = calc.reduce((s, i) => s + i.pct, 0)
  return { value: pct > 0 ? r1(calc.reduce((s, i) => s + i.pct * i.info!.hlb!, 0) / pct) : null, pct: r2(pct), nonHlb }
}

/** Phần (0–1) của chất HLB cao trong cặp để đạt mục tiêu; null nếu mục tiêu nằm ngoài khoảng của cặp. */
export function pairRatio(target: number, low: number, high: number): number | null {
  if (!(high > low) || target < low || target > high) return null
  return (target - low) / (high - low)
}

export type PairSuggestion = { low: { id: string; name: string; hlb: number; pct: number }; high: { id: string; name: string; hlb: number; pct: number }; hlb: number }

/**
 * Gợi ý tối đa `limit` cặp chất nhũ hoá (thấp + cao) từ thư viện để đạt rHLB, tổng lượng `total` %.
 * Ưu tiên cặp có khoảng HLB hẹp (dễ ổn định hơn) và đã có trong công thức.
 */
export function suggestPairs(
  target: number,
  total: number,
  library: { id: string; name: string; info: HlbInfo }[],
  present: string[] = [],
  limit = 3,
): PairSuggestion[] {
  const usable = library.filter((x) => x.info.hlb != null && (x.info.kind === 'nonionic' || x.info.kind === 'anionic'))
  const lows = usable.filter((x) => x.info.hlb! < target)
  const highs = usable.filter((x) => x.info.hlb! > target)
  const out: (PairSuggestion & { score: number })[] = []
  for (const l of lows)
    for (const h of highs) {
      const f = pairRatio(target, l.info.hlb!, h.info.hlb!)
      if (f === null) continue
      const hp = r2(total * f)
      const lp = r2(total - hp)
      if (hp < 0.1 || lp < 0.1) continue
      const score = (h.info.hlb! - l.info.hlb!) - (present.includes(l.id) ? 3 : 0) - (present.includes(h.id) ? 3 : 0)
      out.push({ low: { id: l.id, name: l.name, hlb: l.info.hlb!, pct: lp }, high: { id: h.id, name: h.name, hlb: h.info.hlb!, pct: hp }, hlb: r1(target), score })
    }
  return out.sort((a, b) => a.score - b.score).slice(0, limit).map(({ score: _s, ...p }) => p)
}

/**
 * Liều chất bảo quản khi có pha dầu. oilFrac, waterFrac: tỷ lệ hai pha (chuẩn hoá về tổng 1).
 * inWater: nồng độ trong pha nước khi dùng `pct` (so với `pct` khi không có dầu).
 * lostShare: phần trăm lượng chất đi sang pha dầu. needed: liều để pha nước vẫn đạt `pct`.
 */
export function preservativeDose(pct: number, k: number, oilFrac: number, waterFrac: number, maxPct: number | null) {
  const sum = oilFrac + waterFrac
  if (!(waterFrac > 0) || !(k > 0) || !(pct > 0)) return null
  const o = oilFrac / sum
  const w = waterFrac / sum
  const denom = w + k * o
  const needed = pct * denom
  return {
    inWater: r2(pct / denom),
    lostShare: Math.round(((k * o) / denom) * 100),
    needed: r2(needed),
    capped: r2(maxPct !== null ? Math.min(needed, maxPct) : needed),
    atCap: maxPct !== null && needed > maxPct + 1e-9,
  }
}

export const KIND_VI: Record<HlbKind, string> = {
  oil: 'Chất béo', nonionic: 'Không ion', anionic: 'Anion', lc: 'Tinh thể lỏng', cationic: 'Cation', preservative: 'Chất bảo quản',
}
