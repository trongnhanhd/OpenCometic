/**
 * Điền đủ 100% cho bảng thành phần của Phòng pha chế. Hàm thuần; kiểm thử: scripts/check-lab-fill.mts
 *
 * Chất đã chọn mà còn trống tỷ lệ thì lấy mức giữa khoảng khuyên dùng. Phần thiếu hoặc thừa dồn vào chất nền: nước nếu công thức có nước,
 * dầu nền nếu là sản phẩm khan. Chất nền không còn gì để bớt thì chia lại mọi chất theo cùng tỷ lệ.
 */
import { EO_BY_ID } from './essential-oils.ts'
import { isWaterBase } from './ingredients.ts'
import type { LabIngredient } from './lab.ts'
import { ACTIVES } from './skin-research.ts'
import { WAX_BY_ID } from './waxes.ts'

export type FillRow = { id: string; pct: number }
type Known = { get(id: string): LabIngredient | undefined }

const r3 = (x: number) => Math.round(x * 1000) / 1000
/** Lượng dễ cân: 0,01 với liều dưới 1%, 0,1 với liều dưới 10%, 0,5 từ 10% trở lên */
export const tidy = (x: number) => { const step = x >= 10 ? 0.5 : x >= 1 ? 0.1 : x >= 0.05 ? 0.01 : 0.001; return r3(Math.round(x / step) * step) }
const number = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3 })

/** Chất nền gánh phần bù: nước, hoặc dầu nền ít bít tắc nhất trong sản phẩm khan */
export function baseOf(rows: FillRow[], byId: Known): { anhydrous: boolean; filler: string } {
  const list = rows.flatMap((r) => { const i = byId.get(r.id); return i ? [{ i, pct: r.pct }] : [] }).sort((a, b) => b.pct - a.pct)
  const total = list.reduce((s, x) => s + x.pct, 0)
  const dry = list.reduce((s, x) => s + (x.i.phase_hint === 'oil' || x.i.phase_hint === 'solid' ? x.pct : 0), 0)
  const water = list.filter((x) => isWaterBase(x.i))
  if (water.length || dry <= total / 2) return { anhydrous: false, filler: 'ing_aqua' }
  const first = (ok: (i: LabIngredient) => boolean) => list.find(({ i }) => ok(i) && !EO_BY_ID[i.id] && !WAX_BY_ID[i.id])?.i.id
  const has = (i: LabIngredient, f: string) => i.functions.includes(f)
  return {
    anhydrous: true,
    filler: first((i) => has(i, 'emollient') && !has(i, 'butter') && i.comedogenic < 3) ?? first((i) => has(i, 'emollient') || has(i, 'butter')) ?? first((i) => !ACTIVES[i.id]) ?? list[0].i.id,
  }
}

/** null: đã đủ 100% và không còn ô trống, hoặc chưa có gì để điền. Dòng chưa chọn nguyên liệu giữ nguyên */
export function fillTo100<T extends FillRow>(rows: T[], byId: Known): { rows: (T | FillRow)[]; note: string } | null {
  const live = rows.filter((r) => byId.get(r.id))
  if (!live.length) return null
  const { anhydrous, filler } = baseOf(live.map((r) => ({ id: r.id, pct: r.pct > 0 ? r.pct : 1 })), byId)
  const base: T | undefined = live.find((r) => r.id === filler) ?? (anhydrous ? undefined : live.filter((r) => isWaterBase(byId.get(r.id)!)).sort((a, b) => b.pct - a.pct)[0])
  const pct = new Map<T | FillRow, number>(live.map((r) => [r, r.pct > 0 ? r3(r.pct) : 0]))

  // Ô trống: giữa khoảng khuyên dùng. Dầu, bơ nền có khoảng rộng tới 100% nên trong kem lấy 5%, trong sản phẩm khan thì chia đều phần còn lại
  const filled: string[] = []
  const share: T[] = []
  for (const r of live) {
    if (r === base || r.pct > 0) continue
    const i = byId.get(r.id)!, a = anhydrous && i.functions.some((f) => f === 'emollient' || f === 'butter') ? undefined : ACTIVES[r.id]
    const lo = a?.min ?? i.typical_min ?? 0, hi = Math.min(a?.max ?? i.typical_max ?? 0, EO_BY_ID[r.id]?.maxSkin ?? 100)
    if (hi <= 0) continue
    if (hi > 30 && anhydrous) { share.push(r); continue }
    pct.set(r, tidy(hi > 30 ? Math.max(lo, 5) : (Math.min(lo, hi) + hi) / 2))
    filled.push(`${i.name_vi} ${number.format(pct.get(r)!)}%`)
  }
  const sum = () => [...pct.values()].reduce((s, x) => s + x, 0)
  if (share.length) {
    const each = tidy(Math.max(0, 100 - sum()) / (share.length + (base && !(base.pct > 0) ? 1 : 0)))
    for (const r of share) { pct.set(r, each); if (each) filled.push(`${byId.get(r.id)!.name_vi} ${number.format(each)}%`) }
  }

  const gap = r3(100 - sum())
  if (Math.abs(gap) < 0.001 && !filled.length) return null
  const start = base ? pct.get(base)! : 0
  const rest = r3(start + gap)
  let note = ''
  let added: FillRow | null = null
  if (rest > 0) {
    const name = base ? byId.get(base.id)!.name_vi : 'nước'
    if (base) pct.set(base, rest)
    else pct.set(added = { id: filler, pct: rest }, rest)
    const move = r3(rest - start)
    if (move) note = `Đã ${move > 0 ? 'thêm' : 'bớt'} ${number.format(Math.abs(move))}% ${name} cho đủ 100%.`
  } else {
    // Bớt hết chất nền vẫn chưa đủ: chia lại theo tỷ lệ, phần lẻ do làm tròn dồn vào chất nhiều nhất
    const k = 100 / sum()
    for (const [r, x] of pct) pct.set(r, Math.round(x * k * 100) / 100)
    const top = [...pct].sort((a, b) => b[1] - a[1])[0][0]
    pct.set(top, r3(pct.get(top)! + 100 - sum()))
    note = `Bớt ${base ? byId.get(base.id)!.name_vi.toLowerCase() : 'nước'} không đủ nên đã chia lại mọi chất theo cùng tỷ lệ cho vừa 100%.`
  }
  if (filled.length) note = `Đã điền mức khuyên dùng: ${filled.join(', ')}. ${note}`.trim()
  const next = rows.map((r) => (pct.has(r) ? { ...r, pct: pct.get(r)! } : r))
  return { rows: added ? [added, ...next] : next, note }
}
