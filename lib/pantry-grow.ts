/**
 * Gợi ý sản phẩm từ tủ nguyên liệu: với mỗi dạng sản phẩm, xem tủ có đủ chất tạo khung không, rồi dựng công thức chỉ bằng chất trong tủ
 * và hồ sơ da bằng đúng máy của nút Gợi ý công thức (lib/formula-grow.ts). Nước cất coi như lúc nào cũng có.
 * Chạy trên máy chủ (components/ingredients/PantryIdeas.tsx). Kiểm thử: node scripts/check-pantry-grow.mts
 */
import { DAILY, baseById, rankBases } from './bases.ts'
import { EMULSIFIER, firstActive, formName, growFormula, kindOf, sameJob, skinText, type Grown } from './formula-grow.ts'
import { encodeRows, type LabData, type LabIngredient } from './lab.ts'
import type { FixProblem } from './lab-fix.ts'
import { CONCERN, label } from './labels.ts'
import { CONCERN_ACTIVES, type ProfileInput } from './skin-research.ts'

/** `g`: lượng còn lại, null là không theo dõi */
export type Stock = { id: string; g: number | null }
export type PantryProduct = {
  form: string
  name: string
  score: number | null
  /** Vấn đề da mà công thức có hoạt chất hỗ trợ */
  helps: string[]
  actives: { name: string; pct: number }[]
  rows: { id: string; name: string; pct: number }[]
  usage: Grown['usage']
  /** Điều nhẹ cần xem thêm; lỗi nặng thì công thức đã bị loại */
  notes: string[]
  /** Lượng trong tủ đủ làm mấy gam; null: chưa ghi lượng còn lại của chất nào trong công thức */
  maxG: number | null
  /** Chất hết trước khi làm tới maxG */
  short: string | null
  /** Phần sau /lab? để mở công thức trong Phòng pha chế */
  query: string
}
export type PantryIdeas = {
  about: string
  /** Số chất trong tủ dùng được để tính */
  used: number
  products: PantryProduct[]
  /** Dạng chưa làm được vì thiếu một loại chất */
  lacks: { fn: string; name: string; forms: string[] }[]
  /** Vấn đề da mà tủ chưa có hoạt chất, kèm chất nên thử trước */
  wants: { concern: string; id: string; name: string }[]
}

type Need = { fn: string; name: string; any: string[] }
const need = (fn: string, name: string, ids: string[], more = true): Need => ({ fn, name, any: more ? [...ids, ...sameJob(ids)] : ids })
const OIL = need('emollient', 'dầu nền', ['ing_jojoba', 'ing_sunflower', 'ing_squalane', 'ing_cct', 'ing_coco_caprylate'])
const KEEP = need('preservative', 'chất bảo quản', ['ing_phenoxyethanol', 'ing_sodium_benzoate', 'ing_benzyl_alcohol'], false)
const HUMID = need('humectant', 'chất giữ ẩm', ['ing_glycerin'])
const GUM = need('thickener', 'chất làm đặc', ['ing_xanthan'])
/** Chất hoà tan tinh dầu và chất nhũ hoá kem là hai việc khác nhau */
const WASH_OFF = need('emulsifier', 'chất giúp dầu tan trong nước', ['ing_peg20_glyceryl_triisostearate', 'ing_polysorbate80'], false)
const WASH = need('surfactant', 'chất làm sạch', ['ing_coco_glucoside'])
const EMULSIFY = need('emulsifier', 'chất nhũ hoá', EMULSIFIER)

const NEEDS: Record<string, Need[]> = {
  nuoc: [KEEP, HUMID],
  gel: [KEEP, HUMID, GUM],
  serum: [KEEP, HUMID, GUM],
  ...Object.fromEntries(['gel-kem', 'lotion', 'kem', 'kem-giau'].map((f) => [f, [KEEP, HUMID, EMULSIFY, OIL]])),
  dau: [OIL],
  'rua-troi': [KEEP, WASH],
  'dau-tay-trang': [OIL, WASH_OFF],
}
const SHOWN = 3
const POOL = 3

/** Vấn đề da có hoạt chất nằm trong công thức */
const helped = (p: ProfileInput, ids: string[]) => p.concerns.filter((c) => CONCERN_ACTIVES[c]?.ids.some((id) => ids.includes(id)))

export function pantryIdeas(o: { profile: ProfileInput; profileId?: string; data: LabData; rules: FixProblem['rules']; stock: Stock[] }): PantryIdeas {
  const { profile, data } = o
  const have = new Map(o.stock.filter((s) => s.g === null || s.g > 0).map((s) => [s.id, s.g]))
  const mine = data.ingredients.filter((i) => i.id === 'ing_aqua' || have.has(i.id))
  const only: LabData = { ...data, ingredients: mine, limits: data.limits.filter((l) => have.has(l.ingredient_id)) }
  const byId = new Map<string, LabIngredient>(mine.map((i) => [i.id, i]))
  const ready = (i?: LabIngredient) => !!i && i.typical_max !== 0
  const lacking = (form: string) => NEEDS[form].filter((n) => !n.any.some((id) => ready(byId.get(id))))

  const guess = kindOf(profile), hair = guess.category === 'hair_care'
  const forms = hair ? ['rua-troi'] : [...DAILY, 'rua-troi', 'dau-tay-trang']
  const order = rankBases(profile).filter((x) => forms.includes(x.base.id))
  const nameOf = (form: string) => formName(baseById(form)!, guess.category)

  const lacks = new Map<string, PantryIdeas['lacks'][number]>()
  for (const { base } of order) for (const n of lacking(base.id)) {
    const x = lacks.get(n.name) ?? { fn: n.fn, name: n.name, forms: [] }
    x.forms.push(nameOf(base.id))
    lacks.set(n.name, x)
  }

  // Mỗi họ (dạng nước, kem, dầu khan, rửa trôi) một sản phẩm để các gợi ý khác hẳn nhau. Dạng hợp da hơn được thử trước
  const best = new Map<string, { p: PantryProduct; rank: number }>()
  const tried = new Map<string, number>()
  for (const [k, { base }] of order.entries()) {
    const family = base.id === 'dau-tay-trang' ? 'rua-troi' : base.family
    if (lacking(base.id).length || (tried.get(family) ?? 0) >= POOL) continue
    tried.set(family, (tried.get(family) ?? 0) + 1)
    const it = growFormula({ profile, data: only, rules: o.rules, within: hair ? guess : null, form: base.id, variant: 0, seed: 'tu', stock: true })
    let r = it.next()
    while (!r.done) r = it.next()
    const g = r.value
    if (g.heavy.length || g.checks.some((c) => !c.ok) || g.rows.some((x) => !(x.pct > 0) || !byId.has(x.id))) continue
    const p = toProduct(g, o.profileId, profile, have, byId)
    // Hỗ trợ được vấn đề da nặng hơn vài điểm hợp da; dạng hợp da hơn chỉ phân định khi sát nhau
    const rank = (p.score ?? 60) + 6 * p.helps.length - 1.5 * k - 2 * p.notes.length - (p.maxG !== null && p.maxG < 20 ? 15 : 0)
    if (rank > (best.get(family)?.rank ?? -Infinity)) best.set(family, { p, rank })
  }
  const products = [...best.values()].sort((a, b) => b.rank - a.rank).slice(0, SHOWN).map((x) => x.p)

  const done = new Set(products.flatMap((p) => p.helps))
  const wants = profile.concerns.filter((c) => c !== 'other' && !done.has(label(CONCERN, c)) && !helped(profile, mine.map((i) => i.id)).includes(c)).flatMap((c) => {
    const id = firstActive(profile, data, c), i = id && data.ingredients.find((x) => x.id === id)
    return i ? [{ concern: label(CONCERN, c), id: i.id, name: i.name_vi }] : []
  })
  return { about: skinText(profile), used: mine.filter((i) => i.id !== 'ing_aqua' && ready(i)).length, products, lacks: [...lacks.values()], wants }
}

function toProduct(g: Grown, profileId: string | undefined, profile: ProfileInput, have: Map<string, number | null>, byId: Map<string, LabIngredient>): PantryProduct {
  const caps = g.rows.flatMap((r) => { const left = have.get(r.id); return left == null ? [] : [{ id: r.id, g: (left / r.pct) * 100 }] }).sort((a, b) => a.g - b.g)
  // Làm tròn xuống để không mời làm quá lượng đang có
  const maxG = caps.length ? Math.floor(caps[0].g) : null
  const q = new URLSearchParams({ f: encodeRows(g.rows.map((r) => ({ key: r.id, ...r }))), pt: g.pt, src: 'pantry' })
  if (g.ph !== null) q.set('ph', String(g.ph))
  if (g.category !== 'face_care') q.set('cat', g.category)
  if (maxG !== null && maxG >= 1 && maxG < 100) q.set('g', String(maxG))
  if (profileId) q.set('hs', profileId)
  const tuned = g.rows.some((r) => byId.get(r.id)!.functions.includes('ph_adjuster')) || [...byId.values()].some((i) => i.functions.includes('ph_adjuster'))
  // Phòng pha chế còn nhắc vấn đề nào chưa có chất hỗ trợ thì ở đây cũng không nhận là có
  const helps = helped(profile, g.rows.map((r) => r.id)).map((c) => label(CONCERN, c)).filter((x) => !g.left.some((l) => l.includes(`“${x}”`)))
  return {
    form: g.form.id, name: g.form.name, score: g.score, helps,
    actives: g.actives.map(({ name, pct }) => ({ name, pct })),
    rows: g.rows.map((r) => ({ ...r, name: byId.get(r.id)!.name_vi })), usage: g.usage,
    notes: [...g.left, ...(g.ph !== null && !tuned ? [`Công thức cần pH ${g.ph.toLocaleString('vi-VN')} mà tủ chưa có chất chỉnh pH`] : [])],
    maxG, short: caps.length && maxG! < 100 ? byId.get(caps[0].id)!.name_vi : null, query: q.toString(),
  }
}
