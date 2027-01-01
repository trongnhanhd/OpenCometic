/**
 * Kiểm thử gợi ý cải tiến (lib/optimize-plan.ts): node scripts/check-optimize-sugg.mts
 *
 * Lời hứa của nút "Áp dụng": bấm vào thì công thức phải đổi. Gợi ý nào áp vào mà bảng y nguyên
 * (chất cần thêm đã có đủ tỷ lệ, hoặc không có trong danh mục) thì không được hiện ra, vì bấm cũng
 * không có gì xảy ra và gợi ý vẫn nằm đó. Gợi ý hạ pH là trường hợp riêng: không đổi bảng nhưng đổi pH mục tiêu.
 */
import { readFileSync } from 'node:fs'
import type { Ctx } from '../lib/optimize-ctx.ts'
import type { OptInput, OptItem } from '../lib/optimize.ts'
import { applyAll, changesTable, suggestions, type Catalog } from '../lib/optimize-plan.ts'

let failed = 0
const ok = (cond: boolean, msg: string, got?: unknown) => {
  if (!cond) failed++
  console.log(cond ? `  ✓ ${msg}` : `  ✗ ${msg}${got === undefined ? '' : `: được ${JSON.stringify(got)}`}`)
}

type Seed = { ingredients: { id: string; name_vi: string; functions: string[]; phase_hint: string | null; typical_use_pct: { min: number; max: number } | null }[] }
const seed = JSON.parse(readFileSync(new URL('../data/json/seed_all.json', import.meta.url), 'utf8')) as Seed
const cat: Catalog = new Map(seed.ingredients.map((i) => [i.id, {
  id: i.id, name: i.name_vi, functions: i.functions, phase_hint: i.phase_hint,
  typical_min: i.typical_use_pct?.min ?? null, typical_max: i.typical_use_pct?.max ?? null,
}]))

const item = (id: string, pct: number): OptItem => {
  const c = cat.get(id)
  if (!c) throw new Error(`Thiếu ${id} trong danh mục`)
  return { ...c, pct }
}
const formula = (items: Record<string, number>, over: Partial<OptInput> = {}): OptInput => ({
  items: Object.entries(items).map(([id, pct]) => item(id, pct)),
  product_type: 'leave_on', contains_water: true, ph: null, ...over,
})
const CTX: Ctx = { goal: 'balanced', climate: 'hot_humid', age: '30_44', habits: [] }
const ids = (inp: OptInput, ctx: Ctx = CTX) => suggestions(inp, ctx, cat).map((s) => s.id)

// --- Gợi ý hyaluronic hai kích thước ---
const serum = { ing_aqua: 89.1, ing_glycerin: 3, ing_sodium_hyaluronate: 0.1, ing_niacinamide: 4, ing_pentylene_glycol: 3, ing_sodium_phytate: 0.1, ing_phenoxyethanol: 0.7 }
console.log('Hyaluronic hai kích thước')
ok(ids(formula(serum)).includes('ha-mix'), 'chưa có phân tử nhỏ thì mời thêm')
ok(!ids(formula({ ...serum, ing_aqua: 89, ing_hydrolyzed_hyaluronic_acid: 0.1 })).includes('ha-mix'), 'đã có đủ 0,1% thì không mời nữa')
ok(!ids(formula({ ...serum, ing_aqua: 88.9, ing_hydrolyzed_hyaluronic_acid: 0.2 })).includes('ha-mix'), 'đã có nhiều hơn thì cũng không mời (áp vào sẽ hạ mất)')

// --- Chống ôi dầu: khí hậu nóng vẫn mời khi chưa đủ vitamin E, thôi mời khi đã đủ ---
const cream = { ing_aqua: 68.9, ing_sunflower: 12, ing_olivate_blend: 4, ing_cetearyl_alcohol: 2, ing_glycerin: 4, ing_sodium_phytate: 0.1, ing_phenoxyethanol: 1 }
console.log('Chống ôi dầu')
ok(ids(formula({ ...cream, ing_aqua: 72.9, ing_sunflower: 8 })).includes('antiox'), 'dầu không no mà chưa có vitamin E thì mời')
ok(!ids(formula({ ...cream, ing_aqua: 72.6, ing_sunflower: 8, ing_tocopherol: 0.3 })).includes('antiox'), 'đã có 0,3% vitamin E thì thôi')

// --- Hạ pH: không đổi bảng nhưng đổi pH mục tiêu, nên vẫn được giữ ---
console.log('Hạ pH')
const bha = formula({ ing_aqua: 91.3, ing_salicylic_acid: 2, ing_pentylene_glycol: 5, ing_sodium_phytate: 0.1, ing_phenoxyethanol: 0.6 }, { ph: [5.5, 6] })
const lowPh = suggestions(bha, CTX, cat).find((s) => s.id === 'lower-ph')
ok(!!lowPh, 'pH cao thì mời hạ pH')
ok(!!lowPh?.ph && lowPh.ph[0] < 5.5, 'kèm khoảng pH mục tiêu để nút Áp dụng điền được', lowPh?.ph)
ok(!changesTable(bha, { ...bha, items: lowPh?.items ?? [] }), 'và không đụng vào bảng thành phần')
ok(!suggestions({ ...bha, ph: [2.5, 3] }, CTX, cat).some((s) => s.id === 'lower-ph'), 'pH đã thấp thì thôi mời')

// --- Lời hứa chung: mọi gợi ý hiện ra đều phải đổi được công thức ---
console.log('Mọi gợi ý đều đổi được công thức')
const CTXS: Ctx[] = [
  CTX,
  { goal: 'light', climate: 'cold_dry', age: '60_plus', habits: ['sun', 'makeup'] },
  { goal: 'rich', climate: 'air_conditioned', age: 'under_18', habits: ['sweat', 'mask'] },
  { goal: 'balanced', climate: 'hot_dry', age: '45_59', habits: ['night', 'sun'] },
]
const CASES: Record<string, OptInput> = {
  'serum niacinamide': formula(serum),
  'kem dưỡng': formula(cream),
  'kem dưỡng đã đủ chất chống oxy hoá': formula({ ...cream, ing_aqua: 68.4, ing_tocopherol: 0.5 }),
  'gel nước nhiều glycerin': formula({ ing_aqua: 78.1, ing_glycerin: 15, ing_xanthan: 1, ing_sodium_phytate: 0.1, ing_phenoxyethanol: 0.8, ing_retinol: 0.3, ing_panthenol: 2, ing_betaine: 2.7 }),
  'dầu dưỡng không nước': formula({ ing_squalane: 50, ing_cct: 30, ing_sunflower: 19.5, ing_tocopherol: 0.5 }, { contains_water: false }),
  'sữa rửa mặt': formula({ ing_aqua: 80.2, ing_coco_glucoside: 12, ing_glycerin: 5, ing_sodium_phytate: 0.1, ing_phenoxyethanol: 0.7, ing_salicylic_acid: 2 }, { product_type: 'rinse_off', ph: [5, 5.5] }),
  'serum axit cho tuổi teen': formula({ ing_aqua: 88.4, ing_lactic_acid: 5, ing_glycerin: 5, ing_sodium_phytate: 0.1, ing_phenoxyethanol: 0.8, ing_sodium_hyaluronate: 0.1, ing_hydrolyzed_hyaluronic_acid: 0.1, ing_panthenol: 0.5 }, { ph: [3.8, 4.2] }),
}
let n = 0
for (const [label, inp] of Object.entries(CASES)) {
  for (const ctx of CTXS) {
    for (const s of suggestions(inp, ctx, cat)) {
      n++
      const moved = changesTable(inp, { ...inp, items: s.items.map((i) => ({ ...item(i.id, i.pct) })) })
      if (!(moved || s.ph)) ok(false, `${label} · ${ctx.climate}/${ctx.age}: “${s.title}” (${s.id}) áp vào mà bảng không đổi`)
      const total = s.items.reduce((t, i) => t + i.pct, 0)
      if (Math.round(total) !== Math.round(inp.items.reduce((t, i) => t + i.pct, 0))) ok(false, `${label}: “${s.id}” làm tổng lệch`, total)
    }
  }
}
ok(n > 40, `đã soát ${n} gợi ý trên ${Object.keys(CASES).length} công thức × ${CTXS.length} điều kiện`)

// --- Bấm Áp dụng liên tiếp thì phải hết gợi ý, không quay vòng ---
console.log('Bấm tới khi không còn nút nào')
const MAX_BAM = 12
const state = (inp: OptInput) => inp.items.filter((i) => i.pct > 0).map((i) => `${i.id}:${i.pct}`).sort().join(',') + `|${inp.ph?.join('-') ?? 'x'}`
let worst = 0
for (const [label, start] of Object.entries(CASES)) {
  for (const ctx of CTXS) {
    // Người dùng bấm gợi ý đầu danh sách, và người dùng bấm gợi ý cuối danh sách (chỗ nhan báo lỗi)
    for (const pick of ['đầu', 'cuối'] as const) {
      let inp = start
      const seen = new Set([state(inp)])
      const path: string[] = []
      let step = 0
      for (; step <= MAX_BAM; step++) {
        const list = suggestions(inp, ctx, cat)
        if (!list.length) break
        if (step === MAX_BAM) { ok(false, `${label} · ${ctx.climate}/${ctx.age} · bấm gợi ý ${pick}: quá ${MAX_BAM} lần bấm vẫn còn ${list.length} gợi ý`, path); break }
        const s = pick === 'đầu' ? list[0] : list[list.length - 1]
        path.push(s.id)
        inp = { ...inp, items: s.items.map((i) => item(i.id, i.pct)), ph: s.ph ?? inp.ph }
        const k = state(inp)
        if (seen.has(k)) { ok(false, `${label} · ${ctx.climate}/${ctx.age} · bấm gợi ý ${pick}: quay về công thức cũ, “${s.id}” bấm mãi không hết`, path); break }
        seen.add(k)
      }
      worst = Math.max(worst, step)
    }
  }
}
ok(worst <= MAX_BAM, `nhiều nhất ${worst} lần bấm là hết gợi ý, không lần nào quay vòng`)

// --- Nút "Áp dụng tất cả": một lần bấm là không còn gì để bấm nữa ---
console.log('Áp dụng tất cả')
let most = 0
let bad = 0
for (const [label, start] of Object.entries(CASES)) {
  for (const ctx of CTXS) {
    const where = `${label} · ${ctx.climate}/${ctx.age}`
    const plan = applyAll(start, ctx, cat)
    const after: OptInput = { ...start, items: plan.items.map((i) => item(i.id, i.pct)), ph: plan.ph ?? start.ph }
    const left = suggestions(after, ctx, cat)
    if (plan.left !== 0 || left.length !== 0) { bad++; ok(false, `${where}: áp hết rồi mà còn ${left.length} gợi ý (${left.map((x) => x.id).join(', ')})`) }
    const total = after.items.reduce((t, i) => t + i.pct, 0)
    if (Math.round(total) !== Math.round(start.items.reduce((t, i) => t + i.pct, 0))) { bad++; ok(false, `${where}: tổng lệch sau khi áp hết`, total) }
    most = Math.max(most, plan.steps.length)
  }
}
ok(bad === 0, `một lần bấm là hết gợi ý trên ${Object.keys(CASES).length * CTXS.length} công thức × điều kiện, tổng vẫn đủ`)
ok(most > 0, `nhiều nhất ${most} bước trong một lần bấm "Áp dụng tất cả"`)

console.log(failed ? `check-optimize-sugg: hỏng ${failed}` : 'check-optimize-sugg: đạt')
process.exit(failed ? 1 : 0)
