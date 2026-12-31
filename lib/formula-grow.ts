/**
 * Nút "Gợi ý công thức" ở Phòng pha chế: từ hồ sơ da đang chấm suy ra dạng sản phẩm, hoạt chất, mùi hương, cách dùng,
 * dựng cả bảng thành phần rồi tự chấm lại và sửa từng vòng (bằng máy sửa của lib/lab-fix.ts) tới khi không còn gì để sửa.
 * Chỗ nào hồ sơ da chưa nói được nên chọn gì thì bốc ngẫu nhiên trong nhóm chất có điểm hợp da cao.
 * Chạy trong trình duyệt, chỉ tải khi cần. Viết dạng generator để trang hiện được từng vòng.
 * Kiểm thử: node scripts/check-formula-grow.mts
 */
import { DAILY, activeFit, rankBases, type BaseForm } from './bases.ts'
import { ESSENTIAL_OILS } from './essential-oils.ts'
import { checkHazards } from './hazards.ts'
import { mergeRows, profileFit, skinScores, traitsOf, type LabData, type LabIngredient, type ProductType, type Severity, type Warning } from './lab.ts'
import { createFixer, describeFix, TECH_FIX, type FixLevel, type FixPlan, type FixProblem } from './lab-fix.ts'
import { tidy } from './lab-fill.ts'
import { CONCERN, SKIN_TYPE, label } from './labels.ts'
import { bestSlot, bestTimes } from './routine.ts'
import { NO_SKIN_SCORE } from './skin.ts'
import { FATTY_IDS, isFatty, pickEmulsifiers } from './emulsifiers.ts'
import { HUM_BY_ID } from './humectants.ts'
import { OIL_BY_ID } from './carrier-oils.ts'
import { BUTTER_BY_ID, WAX_BY_ID } from './waxes.ts'
import { pickThickeners, THICKENER_BY_ID } from './thickeners.ts'
import { SURFACTANTS, SURFACTANT_BY_ID } from './surfactants.ts'
import { ACTIVES, CONCERN_ACTIVES, CONFLICTS, judgeActive, type Active, type ProfileInput } from './skin-research.ts'
import { seeded } from './top-picks.ts'

export type Row = { id: string; pct: number }
/** Loại sản phẩm, nhóm và dạng xịt: ba ô chọn ở mục Công thức */
export type Kind = { pt: ProductType; category: string; airborne: boolean }
export type GrowInput = {
  profile: ProfileInput
  data: LabData
  rules: FixProblem['rules']
  /** Người dùng tự chọn loại và nhóm, hoặc đang mở một công thức có sẵn: chỉ gợi ý trong loại ấy. null: suy ra hết từ hồ sơ da */
  within: Kind | null
  /** Dạng người dùng chọn ở ô Dạng sản phẩm; không có thì chọn theo hồ sơ da */
  form?: string
  /** 0: các chất đứng đầu. Từ 1 trở đi: bốc ngẫu nhiên trong nhóm điểm cao */
  variant: number
  /** Mầm ngẫu nhiên: cùng mầm thì cùng công thức */
  seed: string
  /** `data` chỉ gồm những chất người dùng đang có (lib/pantry-grow.ts): ô nào thiếu chất quen thuộc thì lấy chất cùng việc trong đó */
  stock?: boolean
}

export type GrownActive = { id: string; name: string; pct: number; why: string }
/** Một vòng đánh giá: thấy gì, đã sửa gì, điểm hợp da trước và sau */
export type GrowRound = { found: string[]; did: string; from: number | null; to: number | null }
export type Grown = Kind & {
  form: { id: string; name: string; why: string[] }
  /** Các dạng khác hợp với loại sản phẩm này, hợp da hơn đứng trước */
  forms: { id: string; name: string }[]
  ph: number | null
  actives: GrownActive[]
  /** Hoạt chất được bốc ngẫu nhiên vì hồ sơ chưa ghi vấn đề da nào có hoạt chất hợp */
  random: boolean
  scent: { id: string; name: string; pct: number } | null
  scentWhy: string
  usage: { label: string; text: string }[]
  rows: Row[]
  score: number | null
  rounds: GrowRound[]
  /** Đánh giá cấu trúc ở vòng cuối */
  checks: { ok: boolean; text: string }[]
  /** Còn lại sau vòng cuối: lỗi chưa sửa được và gợi ý nhẹ */
  left: string[]
  /** Phần trong `left` nặng tới mức không nên làm: nguy hiểm, nên sửa, hoặc bảo quản chưa đủ */
  heavy: string[]
}

// ---------------------------------------------------------------------------
// Dạng sản phẩm
// ---------------------------------------------------------------------------
const HAIR = 'scalp_dandruff'
const RINSE = ['rua-troi', 'dau-tay-trang']
const problems = (p: ProfileInput) => p.concerns.filter((c) => c !== 'other')

/** Hồ sơ da nói tới loại nào: chỉ ghi gàu, ngứa da đầu thì là dầu gội, còn lại là sản phẩm lưu trên da mặt */
export const kindOf = (p: ProfileInput): Kind => {
  const list = problems(p)
  return list.length && list.every((c) => c === HAIR) ? { pt: 'rinse_off', category: 'hair_care', airborne: false } : { pt: 'leave_on', category: 'face_care', airborne: false }
}

/** Dạng làm được cho một loại sản phẩm. `auto`: chỉ những dạng máy tự chọn; người dùng còn chọn thêm được dạng rửa trôi */
function formIds(k: Kind, free: boolean, auto: boolean): string[] {
  if (k.airborne) return ['nuoc']
  if (k.category === 'lip_care') return ['sap', 'dau']
  if (k.category === 'hair_care') return k.pt === 'rinse_off' ? ['rua-troi'] : ['dau', 'gel']
  if (k.category === 'body_care') return k.pt === 'rinse_off' ? ['rua-troi'] : ['lotion', 'kem', 'kem-giau', 'gel-kem', 'gel', 'dau', 'bo']
  if (k.pt === 'rinse_off') return RINSE
  return free && !auto ? [...DAILY, ...RINSE] : DAILY
}

const FORM_NAME: Record<string, Partial<Record<string, string>>> = {
  hair_care: { 'rua-troi': 'Dầu gội', dau: 'Dầu dưỡng tóc', gel: 'Gel dưỡng da đầu' },
  body_care: { 'rua-troi': 'Sữa tắm', dau: 'Dầu dưỡng thể' },
  lip_care: { sap: 'Son dưỡng dạng sáp', dau: 'Dầu dưỡng môi' },
}
export const formName = (b: BaseForm, category: string) => FORM_NAME[category]?.[b.id] ?? (b.id === 'rua-troi' ? 'Gel rửa mặt' : b.id === 'nuoc' ? 'Nước dưỡng (toner, xịt)' : b.name)

// ---------------------------------------------------------------------------
// Chấm một chất theo hồ sơ da
// ---------------------------------------------------------------------------
type Ctx = { p: ProfileInput; data: LabData; byId: Map<string, LabIngredient>; next: () => number; variant: number; stock?: boolean }

/** Điểm hợp da của riêng một chất, cùng thang với thanh chỉ số */
function soloScore(c: Ctx, id: string, pct: number, pt: ProductType) {
  const items = mergeRows([{ key: id, id, pct }], c.data)
  return profileFit(items, skinScores(items, c.data, pt, null), c.data, c.p)?.score ?? 0
}
/** Có trong thư viện, được phép dùng, không trùng dị ứng, chất cần tránh hay ưu tiên của hồ sơ */
function allowed(c: Ctx, id: string) {
  const i = c.byId.get(id)
  if (!i || i.typical_max === 0) return false
  const items = mergeRows([{ key: id, id, pct: 1 }], c.data)
  return !profileFit(items, skinScores(items, c.data, 'leave_on', null), c.data, c.p)?.conflicts.length
}
const shuffle = <T>(c: Ctx, list: T[]) => list.map((x) => ({ x, r: c.next() })).sort((a, b) => a.r - b.r).map((d) => d.x)
/** Lần đầu lấy chất đứng đầu; các lần sau bốc trong những chất dùng thay được cho nhau */
const choose = (c: Ctx, ids: string[]) => { const ok = ids.filter((id) => allowed(c, id)); return (c.variant ? shuffle(c, ok) : ok)[0] }

// ---------------------------------------------------------------------------
// Hoạt chất
// ---------------------------------------------------------------------------
const MAX_ACTIVES = 3
/** Đã nằm trong khung (chất giữ ẩm chính, dầu nền), không tính là hoạt chất */
const FRAME = new Set(['ing_glycerin'])
const GRADE = { strong: 3, moderate: 2, emerging: 0 } as const
const clash = (a: string, b: string) => CONFLICTS.some(([x, y]) => (x === a && y === b) || (x === b && y === a))
const isFat = (i: LabIngredient) => i.functions.some((f) => f === 'emollient' || f === 'butter')
const window = (list: Active[], base: BaseForm): [number, number] | null => {
  if (!base.ph) return null
  return [Math.max(base.ph[0], ...list.flatMap((a) => a.phMin ?? [])), Math.min(base.ph[1], ...list.flatMap((a) => a.phMax ?? []))]
}
/** Khoảng pH chung phải còn chỗ cho sai số khi đo */
const fits = (list: Active[], base: BaseForm) => { const w = window(list, base); return !w || w[1] - w[0] >= 0.3 }

/** Axit tẩy da chết và retinoid: da bắt nắng hơn, phải dùng thưa rồi mới tăng */
const sunny = (i: LabIngredient) => traitsOf(i).some((t) => t === 'exfoliant_acid' || t === 'gentle_exfoliant' || t === 'retinoid')

const forSkin = (concern: string) => `Vấn đề da: ${label(CONCERN, concern).toLowerCase()}`
type Choice = { a: Active; pct: number; why: string }

function dose(c: Ctx, a: Active, status: string) {
  const i = c.byId.get(a.id)!
  return tidy(Math.min(status === 'caution' ? a.min : (a.min + a.max) / 2, i.typical_max ?? Infinity))
}

/** Hoạt chất dùng được cho hồ sơ này. `strict`: chỉ chất dịu, cho môi, tóc và khi bốc ngẫu nhiên */
function usable(c: Ctx, id: string, strict = false) {
  const a = ACTIVES[id], i = c.byId.get(id)
  if (!a || !i || FRAME.has(id) || isFat(i) || a.phase === 'none' || !allowed(c, id)) return null
  const j = judgeActive(a, c.p)
  if (j.status === 'excluded' || (strict && (a.irritancy > 0 || a.pregnancy || a.drying || sunny(i) || j.status !== 'ok'))) return null
  return { a, pct: dose(c, a, j.status), status: j.status }
}

/** Hoạt chất cho một vấn đề da, chất nên thử trước đứng đầu: bằng chứng, thứ tự ưu tiên của bảng, đúng đặc tính cần, giúp thêm vấn đề khác, dễ mua và dễ chịu */
function rankFor(c: Ctx, concern: string) {
  const others = problems(c.p).filter((x) => x !== concern), aim = c.data.concernTraits[concern] ?? []
  return (CONCERN_ACTIVES[concern]?.ids ?? []).flatMap((id, k) => {
    const u = usable(c, id)
    if (!u) return []
    const help = others.filter((x) => CONCERN_ACTIVES[x]?.ids.includes(id)).length
    return [{ ...u, rank: GRADE[u.a.evidence] - 0.25 * k + help + (traitsOf(c.byId.get(id)!).some((t) => aim.includes(t)) ? 1 : 0) + (c.byId.get(id)!.used ? 0.75 : 0) - (u.status === 'caution' ? 1 : 0) }]
  }).sort((x, y) => y.rank - x.rank)
}

/** Mỗi vấn đề da một hoạt chất, chung được pH và không kỵ nhau. `base` null: chưa chọn dạng, lấy chất muốn dùng trước */
function pickActives(c: Ctx, k: Kind, base: BaseForm | null): { picks: Choice[]; random: boolean } {
  const picks: Choice[] = []
  /** Cặp chất kỵ nhau theo đúng phép kiểm của mẻ (arbutin cùng axit, hai axit mạnh…) */
  const hazard = (a: Active) => checkHazards([...picks.map((x) => x.a), a].map((x) => ({ name: c.byId.get(x.id)!.inci, pct: x.min })), k.pt, base?.ph ? 5 : null).length > 0
  const works = (a: Active) => !picks.some((x) => x.a.id === a.id || clash(x.a.id, a.id)) && !(picks.length && hazard(a)) && (!base || (activeFit(base.id, a.id).ok && fits([...picks.map((x) => x.a), a], base)))
  const noSkin = NO_SKIN_SCORE.includes(k.category)
  const wanted = problems(c.p).filter((x) => (k.category === 'hair_care') === (x === HAIR) && k.category !== 'lip_care')
  for (const concern of wanted) {
    if (picks.length >= MAX_ACTIVES) break
    if (picks.some((x) => CONCERN_ACTIVES[concern]?.ids.includes(x.a.id))) continue
    const list = rankFor(c, concern).filter((x) => works(x.a))
    // Công thức khác: bốc trong những chất đứng gần đầu, không lấy chất xếp cuối
    const best = (c.variant ? shuffle(c, list.filter((x) => x.rank >= list[0].rank - 2).slice(0, 5)) : list)[0]
    if (best) picks.push({ a: best.a, pct: best.pct, why: forSkin(concern) })
  }
  // Chỉ một hoạt chất thì thêm chất đứng kế cho các vấn đề ấy, miễn làm được việc mà chất đầu chưa làm
  if (picks.length === 1) {
    const had = traitsOf(c.byId.get(picks[0].a.id)!)
    const more = wanted.flatMap((x) => rankFor(c, x).filter((y) => y.rank > 0 && works(y.a) && traitsOf(c.byId.get(y.a.id)!).some((t) => !had.includes(t))).map((y) => ({ ...y, x })))
    const best = (c.variant ? shuffle(c, more.slice(0, 5)) : more)[0]
    if (best) picks.push({ a: best.a, pct: best.pct, why: forSkin(best.x) })
  }
  if (picks.length) return { picks, random: false }

  // Hồ sơ chưa ghi vấn đề da, hoặc không hoạt chất nào hợp: bốc trong nhóm có điểm hợp da cao
  const scored = Object.keys(ACTIVES).flatMap((id) => { const u = usable(c, id, true); return u ? [{ ...u, score: noSkin ? 60 + 5 * GRADE[u.a.evidence] : soloScore(c, id, u.pct, k.pt) }] : [] })
    .filter((x) => (!base || activeFit(base.id, x.a.id).ok) && x.a.evidence !== 'emerging').sort((x, y) => y.score - x.score)
  const high = scored.filter((x) => x.score >= (scored[0]?.score ?? 0) - 12).slice(0, 12)
  for (const x of shuffle(c, high)) if (picks.length < 2 && works(x.a)) picks.push({ a: x.a, pct: x.pct, why: noSkin ? 'Chọn ngẫu nhiên trong nhóm chất dịu' : `Chọn ngẫu nhiên trong ${high.length} chất điểm cao, riêng chất này ${x.score}/100` })
  return { picks, random: picks.length > 0 }
}

// ---------------------------------------------------------------------------
// Khung của từng dạng: chất thay được cho nhau nằm chung một ô, dễ mua đứng trước
// ---------------------------------------------------------------------------
type Slot = [ids: string[], pct: number]
const HUMECTANT = ['ing_glycerin', 'ing_propanediol', 'ing_sorbitol']
const WATER_BIND = ['ing_betaine', 'ing_sodium_pca', 'ing_propanediol']
const SOOTHE = ['ing_panthenol', 'ing_allantoin', 'ing_beta_glucan']
const CHELATOR = ['ing_sodium_phytate', 'ing_disodium_edta']
const GUM = ['ing_xanthan', 'ing_sclerotium', 'ing_hec']
export const EMULSIFIER = ['ing_olivate_blend', 'ing_montanov68_blend', 'ing_glyceryl_stearate_citrate']
const FATTY = ['ing_cetearyl_alcohol', 'ing_cetyl_alcohol']
const LIGHT = ['ing_squalane', 'ing_coco_caprylate', 'ing_isoamyl_laurate', 'ing_jojoba', 'ing_cct']
const RICH = ['ing_sunflower', 'ing_jojoba', 'ing_camellia_oil', 'ing_almond', 'ing_argan']
const BUTTER = ['ing_shea', 'ing_mango_butter']
const SEAL = ['ing_candelilla_wax', 'ing_beeswax', 'ing_rice_bran_wax']
const VITAMIN_E: Slot = [['ing_tocopherol'], 0.3]
const PRESERVE: Slot[] = [[['ing_phenoxyethanol'], 0.9], [['ing_ehg', 'ing_caprylyl_glycol'], 0.1]]
const PRESERVE_ACID: Slot[] = [[['ing_sodium_benzoate'], 0.4], [['ing_potassium_sorbate'], 0.2]]
const FOAM = ['ing_coco_glucoside', 'ing_decyl_glucoside']

/** Mọi thành phần trừ phần bù (nước, hoặc dầu nền ở sản phẩm khan) */
function frame(form: string, k: Kind, p: ProfileInput): { slots: Slot[]; filler: string[] } {
  const water = ['ing_aqua']
  const oily = p.skin_type === 'oily' || p.skin_type === 'combination' || p.concerns.some((c) => c === 'acne' || c === 'oiliness' || c === 'blackheads')
  const calm = p.sensitivity !== 'low' || p.skin_type === 'sensitive' || p.concerns.includes('redness')
  const soft: Slot[] = calm ? [[SOOTHE, 1]] : []
  const oilA = oily ? LIGHT : RICH, oilB = LIGHT
  const cream = (emul: number, fat: number, oils: Slot[], gum = 0.2): Slot[] =>
    [[HUMECTANT, form === 'gel-kem' ? 3 : 4], [CHELATOR, 0.1], [GUM, gum], [EMULSIFIER, emul], [FATTY, fat], ...oils, VITAMIN_E, ...soft, ...PRESERVE]
  switch (form) {
    case 'nuoc': return { slots: [[HUMECTANT, 3], [WATER_BIND, 1.5], [CHELATOR, 0.1], [SOOTHE, 0.5], ...PRESERVE], filler: water }
    case 'gel': return { slots: [[HUMECTANT, 4], [WATER_BIND, 1.5], [CHELATOR, 0.1], [GUM, 0.6], ...soft, ...PRESERVE], filler: water }
    case 'serum': return { slots: [[HUMECTANT, 4], [WATER_BIND, 2], [['ing_sodium_hyaluronate'], 0.1], [CHELATOR, 0.1], [GUM, 0.3], ...soft, ...PRESERVE], filler: water }
    case 'gel-kem': return { slots: cream(2.5, 0.5, [[oilB, 3], [oilB, 2]], 0.4), filler: water }
    case 'lotion': return { slots: cream(3, 1.5, [[oilA, 4], [oilB, 3], [['ing_cct', 'ing_coco_caprylate'], 3]]), filler: water }
    case 'kem': return { slots: cream(4.5, 2, [...(oily ? [] : [[BUTTER, 4] as Slot]), [oilA, 5], [oilB, 4], [['ing_cct', 'ing_coco_caprylate'], 3]]), filler: water }
    case 'kem-giau': return { slots: cream(6, 3, [[BUTTER, 8], [oilA, 7], [oilB, 5], [['ing_cct', 'ing_coco_caprylate'], 4], [SEAL, 1]]), filler: water }
    case 'dau': return k.category === 'hair_care'
      ? { slots: [[['ing_coco_caprylate', 'ing_isoamyl_laurate'], 15], [['ing_squalane', 'ing_cct'], 15], [['ing_camellia_oil', 'ing_argan'], 15], [['ing_tocopherol'], 0.5]], filler: ['ing_jojoba', 'ing_sunflower'] }
      : { slots: [[LIGHT, 20], [['ing_cct', 'ing_coco_caprylate', 'ing_isoamyl_laurate'], 15], [['ing_rosehip', 'ing_camellia_oil', 'ing_argan'], 10], [['ing_tocopherol'], 0.5]], filler: oily ? ['ing_jojoba', 'ing_sunflower'] : ['ing_sunflower', 'ing_jojoba'] }
    case 'bo': return { slots: [[BUTTER, 45], [['ing_mango_butter', 'ing_shea'], 20], [LIGHT, 10], [['ing_tocopherol'], 0.5]], filler: ['ing_sunflower', 'ing_almond', 'ing_jojoba'] }
    case 'sap': return { slots: [[['ing_beeswax', 'ing_candelilla_wax', 'ing_rice_bran_wax'], 22], [BUTTER, 22], [LIGHT, 15], [['ing_tocopherol'], 0.5]], filler: ['ing_sunflower', 'ing_almond', 'ing_jojoba'] }
    case 'dau-tay-trang': return { slots: [[['ing_cct', 'ing_squalane'], 20], [['ing_coco_caprylate', 'ing_isoamyl_laurate'], 15], [['ing_peg20_glyceryl_triisostearate', 'ing_polysorbate80'], 12], [['ing_tocopherol'], 0.5]], filler: ['ing_sunflower', 'ing_jojoba'] }
    default: return k.category === 'hair_care'
      ? { slots: [[HUMECTANT, 2], [CHELATOR, 0.1], [['ing_polyquaternium_10'], 0.3], [FOAM, 14], [['ing_capb'], 12], [['ing_sodium_cocoyl_glutamate'], 6], [SOOTHE, 1], ...PRESERVE_ACID], filler: water }
      : { slots: [[HUMECTANT, 4], [CHELATOR, 0.1], [GUM, 0.7], [oily ? FOAM : ['ing_sodium_cocoyl_glutamate', ...FOAM], 9], [['ing_capb'], 8], [SOOTHE, 1], ...PRESERVE_ACID], filler: water }
  }
}

const SOLUBILISER = ['ing_peg20_glyceryl_triisostearate', 'ing_polysorbate80']
const LIQUID = Object.values(OIL_BY_ID).filter((o) => o.kind === 'dầu').map((o) => o.id)
/** Chất nhũ hoá dầu trong nước dùng được một mình */
const singleEmulsifiers = () => pickEmulsifiers({ kind: 'dầu trong nước' }).filter((e) => e.ids.length === 1 || /_blend$/.test(e.ids[0]))
/** Các chất làm cùng việc với một ô của khung, lấy từ các bảng đã đối chiếu nên không vướng chất lạ. Bảo quản không có ở đây: máy sửa tự chọn cả hệ */
export function sameJob(ids: string[]): string[] {
  const id = ids[0]
  if (ids.some((x) => SOLUBILISER.includes(x)) || ids === CHELATOR || ids === SOOTHE) return []
  if (isFatty(id)) return FATTY_IDS
  if (ids === EMULSIFIER) return singleEmulsifiers().map((e) => e.ids[0])
  if (WAX_BY_ID[id]) return Object.keys(WAX_BY_ID)
  if (BUTTER_BY_ID[id]) return Object.keys(BUTTER_BY_ID)
  const wash = SURFACTANT_BY_ID[id]
  if (wash) return SURFACTANTS.filter((s) => s.role === wash.role && s.charge !== 'xà phòng').map((s) => s.id)
  if (THICKENER_BY_ID[id]?.phase === 'nước') return pickThickeners({ phase: 'nước' }).map((x) => x.t.id)
  if (HUM_BY_ID[id]) return Object.keys(HUM_BY_ID).filter((x) => !ACTIVES[x] || !(ACTIVES[x].irritancy || ACTIVES[x].drying))
  return OIL_BY_ID[id] || LIGHT.includes(id) ? [...LIGHT, ...LIQUID] : []
}
/** Liều của chất thay: theo khoảng của chính nó, không theo liều của chất bị thay */
function doseIn(id: string, pct: number) {
  const r = singleEmulsifiers().find((e) => e.ids[0] === id) ?? THICKENER_BY_ID[id]
  return r ? Math.min(r.max, Math.max(r.min, pct)) : pct
}

/** Khung cộng hoạt chất, phần bù để máy tính cho đủ 100% */
function build(c: Ctx, base: BaseForm, k: Kind, picks: Choice[]): Row[] {
  const { slots, filler } = frame(base.id, k, c.p)
  const rows: Row[] = []
  const has = (id: string) => rows.some((r) => r.id === id) || picks.some((x) => x.a.id === id)
  for (const [ids, pct] of slots) {
    // Hoạt chất đã làm luôn việc của ô này (panthenol, betaine…) thì không thêm chất thứ hai cùng loại
    if (ids === SOOTHE && picks.some((x) => traitsOf(c.byId.get(x.a.id)!).includes('soothing'))) continue
    const usual = choose(c, ids.filter((x) => !has(x)))
    const id = usual ?? (c.stock ? choose(c, sameJob(ids).filter((x) => !has(x))) : undefined)
    if (id) rows.push({ id, pct: tidy(Math.min(usual ? pct : doseIn(id, pct), c.byId.get(id)!.typical_max ?? pct)) })
  }
  // Axit salicylic và các chất khó tan phải hoà trong propanediol trước
  const solvent = picks.filter((x) => x.a.phase === 'solvent').reduce((s, x) => s + x.pct, 0)
  if (solvent) {
    const old = rows.find((r) => r.id === 'ing_propanediol'), need = tidy(Math.min(10, Math.max(3, solvent * 4)))
    if (old) old.pct = Math.max(old.pct, need)
    else if (allowed(c, 'ing_propanediol')) rows.push({ id: 'ing_propanediol', pct: need })
  }
  rows.push(...picks.map((x) => ({ id: x.a.id, pct: x.pct })))
  const oils = c.stock && filler[0] !== 'ing_aqua' ? sameJob(filler).filter((id) => allowed(c, id)) : []
  // Tủ chỉ có vài loại dầu thì loại đã nằm trong khung làm luôn phần bù
  const fill = filler.find((id) => id === 'ing_aqua' || (!has(id) && allowed(c, id))) ?? oils.find((id) => !has(id)) ?? filler.find((id) => allowed(c, id)) ?? oils[0] ?? filler[0]
  const same = rows.findIndex((r) => r.id === fill)
  if (same >= 0) rows.splice(same, 1)
  return topUp([{ id: fill, pct: 0 }, ...rows], fill)
}
const r3 = (x: number) => Math.round(x * 1000) / 1000
const topUp = (rows: Row[], fill: string) => { const rest = r3(100 - rows.reduce((s, r) => s + (r.id === fill ? 0 : r.pct), 0)); return rows.map((r) => (r.id === fill ? { ...r, pct: rest } : r)) }

// ---------------------------------------------------------------------------
// Mùi hương
// ---------------------------------------------------------------------------
const HYDROSOL = ['ing_rose_water', 'ing_german_chamomile_water', 'ing_neroli_water']
/** Không bắt nắng, không kỵ trẻ nhỏ, không mau oxy hoá */
const CALM_OILS = ESSENTIAL_OILS.filter((e) => e.photo == null && e.kids === 2 && e.oxid >= 1).map((e) => e.id).sort((a, b) => Number(b === 'ing_lavender_oil') - Number(a === 'ing_lavender_oil'))

/** Vì sao không nên thêm mùi; null: thêm được */
function noScent(p: ProfileInput, k: Kind): string | null {
  const avoid = p.avoid_ingredients ?? []
  if (p.preferences.includes('fragrance_free') || avoid.includes('fragrance')) return 'Hồ sơ ghi không dùng hương liệu.'
  if (k.airborne) return 'Dạng xịt dễ hít vào phổi nên không thêm hương.'
  if (k.category === 'lip_care') return 'Sản phẩm cho môi dễ nuốt phải nên không thêm hương.'
  if (p.pregnant_or_nursing) return 'Đang mang thai hoặc cho con bú nên không thêm hương.'
  if (p.sensitivity === 'high' || p.skin_type === 'sensitive') return 'Da dễ kích ứng nên để không mùi.'
  if (p.concerns.includes('eczema_prone') || p.concerns.includes('redness')) return 'Da đang ửng đỏ hoặc có cơ địa chàm nên để không mùi.'
  return null
}
function scentIds(c: Ctx, k: Kind, base: BaseForm): { ids: string[]; pct: number; why: string } | { ids: null; why: string } {
  const no = noScent(c.p, k)
  if (no) return { ids: null, why: no }
  const mild = c.p.sensitivity !== 'low' || c.p.preferences.includes('essential_oil_free') || (c.p.avoid_ingredients ?? []).includes('essential_oil')
  const list = (ids: string[]) => { const ok = ids.filter((id) => allowed(c, id)); return c.variant ? shuffle(c, ok) : ok }
  if (!mild) {
    const pct = k.pt === 'rinse_off' ? 0.3 : k.category === 'body_care' || k.category === 'hair_care' ? 0.3 : 0.1
    return { ids: list(CALM_OILS).slice(0, 4), pct, why: k.pt === 'rinse_off' ? 'Tinh dầu liều thấp, rửa trôi ngay.' : 'Tinh dầu liều thấp, không làm da bắt nắng.' }
  }
  if (base.water && k.pt === 'leave_on') return { ids: list(HYDROSOL), pct: 10, why: 'Da thỉnh thoảng kích ứng nên lấy mùi từ nước cất hoa, dịu hơn tinh dầu.' }
  return { ids: null, why: 'Da thỉnh thoảng kích ứng, dạng này chỉ thêm được tinh dầu nên để không mùi.' }
}

// ---------------------------------------------------------------------------
// Cách dùng
// ---------------------------------------------------------------------------
const HOW: Record<string, { amount: string; step: string }> = {
  nuoc: { amount: 'Khoảng 2–3 ml, vỗ nhẹ lên da bằng tay sạch.', step: 'Ngay sau khi rửa mặt, trước serum và kem.' },
  gel: { amount: 'Một lượng bằng hạt đậu, thoa mỏng đều.', step: 'Sau nước cân bằng, trước kem dưỡng.' },
  serum: { amount: 'Khoảng 3–4 giọt cho cả mặt.', step: 'Sau nước cân bằng, trước kem dưỡng.' },
  'gel-kem': { amount: 'Một lượng bằng hạt đậu (khoảng 0,5 g) cho cả mặt.', step: 'Bước dưỡng cuối, trước kem chống nắng.' },
  lotion: { amount: 'Một lượng bằng hạt đậu (khoảng 0,5 g) cho cả mặt.', step: 'Bước dưỡng cuối, trước kem chống nắng.' },
  kem: { amount: 'Một lượng bằng hạt đậu (khoảng 0,5 g) cho cả mặt.', step: 'Bước dưỡng cuối, trước kem chống nắng.' },
  'kem-giau': { amount: 'Một lượng bằng hạt đậu (khoảng 0,5 g), ấn nhẹ cho thấm.', step: 'Bước cuối buổi tối.' },
  dau: { amount: 'Khoảng 2–3 giọt, làm ấm trong lòng bàn tay rồi ấn lên da còn ẩm.', step: 'Bước cuối, sau kem dưỡng.' },
  'rua-troi': { amount: 'Làm ướt mặt, tạo bọt trong tay, xoa 30–60 giây rồi rửa sạch.', step: 'Bước làm sạch, trước mọi bước dưỡng.' },
  'dau-tay-trang': { amount: 'Tay và mặt khô, xoa khoảng 1 phút, thêm chút nước cho hoá sữa rồi rửa sạch.', step: 'Trước sữa rửa mặt.' },
  sap: { amount: 'Thoa một lớp mỏng khi môi khô.', step: 'Buổi tối thoa dày hơn trước khi ngủ.' },
}
const HOW_FOR: Record<string, (form: string) => { amount: string; step: string }> = {
  body_care: (f) => (f === 'rua-troi' ? { amount: 'Tạo bọt với bông tắm, xoa nhẹ rồi xả sạch.', step: 'Khi tắm, trước bước dưỡng thể.' } : { amount: 'Khoảng 10–15 ml cho cả thân.', step: 'Ngay sau khi tắm, lúc da còn ẩm.' }),
  hair_care: (f) => (f === 'rua-troi' ? { amount: 'Làm ướt tóc, xoa da đầu 1–2 phút rồi xả sạch.', step: 'Trước dầu xả.' } : f === 'dau' ? { amount: 'Khoảng 2–4 giọt, vuốt từ giữa thân tóc tới ngọn.', step: 'Khi tóc còn ẩm.' } : { amount: 'Rẽ tóc, thoa một lớp mỏng lên da đầu.', step: 'Sau khi gội, lúc da đầu đã khô.' }),
  lip_care: (f) => (f === 'dau' ? { amount: 'Một giọt, thoa mỏng khắp môi.', step: 'Khi môi khô và trước khi ngủ.' } : HOW.sap),
}
function usageOf(c: Ctx, base: BaseForm, k: Kind, ids: string[]): Grown['usage'] {
  const list = ids.filter((id) => ACTIVES[id])
  const how = HOW_FOR[k.category]?.(base.id) ?? HOW[base.id]
  const strong = ids.some((id) => sunny(c.byId.get(id)!))
  const slots = list.map(bestSlot)
  const times = Math.min(strong ? 3 : 7, ...list.map((id) => bestTimes(id, c.p.sensitivity)))
  const when = k.category === 'hair_care' ? (k.pt === 'rinse_off' ? '2–3 lần mỗi tuần.' : 'Hằng ngày hoặc khi thấy khô.')
    : k.category === 'lip_care' ? 'Bất cứ lúc nào thấy môi khô.'
      : k.pt === 'rinse_off' ? (base.id === 'dau-tay-trang' ? 'Buổi tối, khi có chống nắng hoặc trang điểm.' : k.category === 'body_care' ? 'Mỗi ngày một lần.' : 'Sáng và tối, không quá hai lần mỗi ngày.')
        : times < 7 ? `Buổi tối, bắt đầu ${times} lần mỗi tuần. Sau 2–4 tuần da không rát thì tăng dần.`
          : slots.includes('evening') || base.id === 'kem-giau' ? 'Buổi tối, hằng ngày.' : 'Sáng và tối, hằng ngày.'
  const sun = k.pt === 'leave_on' && k.category !== 'lip_care' && k.category !== 'hair_care' && (c.p.sun_exposure === 'high' || strong)
  return [
    { label: 'Khi nào', text: when },
    { label: 'Lượng', text: how.amount },
    { label: 'Thứ tự', text: how.step },
    { label: 'Lưu ý', text: `Thử ở mặt trong cánh tay 24–48 giờ trước.${sun ? ' Ban ngày dùng kem chống nắng từ SPF 30.' : ''}` },
    { label: 'Bảo quản', text: base.keep },
  ]
}

// ---------------------------------------------------------------------------
// Đánh giá rồi sửa từng vòng
// ---------------------------------------------------------------------------
const MAX_ROUNDS = 8
/** Thêm tối đa hai chất điểm cao sau khi công thức đã sạch lỗi */
const MAX_EXTRA = 2
const WEIGHT: Record<Severity, number> = { critical: 400, serious: 100, warning: 20, info: 4 }
type Point = { rows: Row[]; ph: number | null }
type Judge = { warnings: Warning[]; score: number | null; missing: string[] }
const real = (list: Warning[]) => list.filter((w) => !w.advice)
const pain = (list: Warning[]) => real(list).reduce((s, w) => s + WEIGHT[w.severity], 0)

/**
 * Chấm công thức, chọn cách sửa tốt nhất, áp dụng rồi chấm lại; hết lỗi thì thử thêm chất nâng điểm hợp da.
 * Dừng khi không còn lỗi và không cách nào làm tốt hơn. Trả về từng vòng để trang hiện dần.
 */
export function* develop(problem: FixProblem, o: { variant: number; seed: string }): Generator<GrowRound, Point & { score: number | null; left: Warning[]; added: string[]; missing: string[] }> {
  let at: Point = { rows: problem.rows, ph: problem.ph }
  const added: string[] = []
  const c: Ctx = { p: problem.profile, data: problem.data, byId: new Map(problem.data.ingredients.map((i) => [i.id, i])), next: seeded(`${o.seed}:them`), variant: o.variant }
  const look = () => createFixer({ ...problem, ...at })
  let fixer = look()
  for (let round = 0; round < MAX_ROUNDS; round++) {
    const all = [...fixer.warnings, ...fixer.tech], now = pain(all)
    const found = real(all).map((w) => w.title)
    let step: { to: Point; did: string } | null = null
    if (now) {
      const tries: { level: FixLevel; only?: string }[] = [...(real(fixer.tech).length ? [{ level: 'vua' as const, only: TECH_FIX }] : []), ...(real(fixer.warnings).length ? [{ level: 'vua' as const }, { level: 'ky' as const }] : [])]
      let best: { x: FixPlan; next: ReturnType<typeof look>; cost: number } | null = null
      for (const t of tries) {
        const x = fixer.plan(t)
        if (!x) continue
        const next = createFixer({ ...problem, rows: x.rows, ph: x.ph })
        const cost = pain([...next.warnings, ...next.tech]) + next.missing.filter((f) => !fixer.missing.includes(f)).length * 100 + x.changes.length * 0.5
        if (cost < now && (!best || cost < best.cost)) best = { x, next, cost }
      }
      if (best) step = { to: { rows: best.x.rows, ph: best.x.ph }, did: describeFix(best.x) }
    }
    if (!step && added.length < MAX_EXTRA) {
      const x = boost(c, problem, at, fixer, now)
      if (x) { added.push(x.id); step = { to: x.to, did: `thêm ${c.byId.get(x.id)!.name_vi} ${vn(x.pct)}%` } }
    }
    if (!step) break
    const from = fixer.score
    at = step.to
    fixer = look()
    yield { found, did: step.did, from, to: fixer.score }
  }
  return { ...at, score: fixer.score, left: real([...fixer.warnings, ...fixer.tech]), added, missing: fixer.missing }
}

const vn = (x: number) => x.toLocaleString('vi-VN', { maximumFractionDigits: 3 })

/** Chất làm điểm hợp da tăng nhiều mà không sinh thêm lời nhắc nào. Nhiều chất ngang nhau thì bốc ngẫu nhiên ở các lần gợi ý sau */
function boost(c: Ctx, problem: FixProblem, at: Point, fixer: ReturnType<typeof createFixer>, now: number) {
  if (fixer.score == null || fixer.score >= 95) return null
  const water = at.rows.find((r) => r.id === 'ing_aqua')
  const have = new Set(at.rows.map((r) => r.id))
  const list = Object.keys(ACTIVES).flatMap((id) => {
    const u = have.has(id) ? null : usable(c, id, true)
    if (!u || u.a.evidence === 'emerging' || at.rows.some((r) => clash(r.id, id))) return []
    if (at.ph != null && ((u.a.phMin ?? 0) > at.ph || (u.a.phMax ?? 14) < at.ph)) return []
    // Chất tan trong nước cần có nước, chất tan trong dầu cần có dầu
    if (u.a.phase === 'oil' ? !at.rows.some((r) => isFat(c.byId.get(r.id)!)) : !water || u.a.phase === 'solvent') return []
    const base = water ?? at.rows.reduce((a, b) => (b.pct > a.pct ? b : a))
    if (base.pct <= u.pct) return []
    const rows = [...at.rows.map((r) => (r === base ? { ...r, pct: r3(r.pct - u.pct) } : r)), { id, pct: u.pct }]
    const j: Judge = fixer.judge({ pct: Object.fromEntries(rows.map((r) => [r.id, r.pct])), ph: at.ph })
    const gain = (j.score ?? 0) - fixer.score!
    return gain >= 3 && pain(j.warnings) <= now ? [{ id, pct: u.pct, to: { rows, ph: at.ph }, gain: gain + (c.byId.get(id)!.used ? 1 : 0) }] : []
  }).sort((a, b) => b.gain - a.gain)
  return (c.variant ? shuffle(c, list.slice(0, 5)) : list)[0] ?? null
}

// ---------------------------------------------------------------------------
// Gộp lại
// ---------------------------------------------------------------------------
const ROLE: [fn: string, name: string][] = [['surfactant', 'làm sạch'], ['humectant', 'giữ ẩm'], ['thickener', 'làm đặc'], ['emulsifier', 'nhũ hoá'], ['preservative', 'bảo quản'], ['antioxidant', 'chống ôi dầu']]
/** Bốn điều phải đạt của một công thức, đọc từ chính kết quả chấm vòng cuối */
function checksOf(c: Ctx, base: BaseForm, end: Point & { left: Warning[]; missing: string[] }, rules: boolean): Grown['checks'] {
  // Toner và chất làm sạch không cần thêm chất làm đặc
  const lacks = end.missing.filter((f) => !(f === 'thickener' && (base.id === 'nuoc' || base.id === 'rua-troi')))
  const name = (fns: string[]) => ROLE.filter(([f]) => fns.includes(f)).map(([, n]) => n).join(', ')
  const got = ROLE.filter(([f]) => end.rows.some((r) => c.byId.get(r.id)!.functions.includes(f))).map(([f]) => f)
  const has = (...keys: string[]) => end.left.some((w) => keys.some((k) => w.key.startsWith(k)))
  const emulsion = base.emulsifier && base.water
  return [
    { ok: !lacks.length, text: lacks.length ? `Còn thiếu chất ${name(lacks)}` : got.length ? `Đủ chất ${name(got)}` : 'Đủ thành phần cho dạng này' },
    ...(base.water ? [{ ok: !has('kt:', 'bao-quan', 'me:weak_preservative'), text: has('kt:', 'bao-quan', 'me:weak_preservative') ? `${emulsion ? 'Nhũ hoá hoặc bảo quản' : 'Bảo quản'} cần xem lại` : `${emulsion ? 'Nhũ hoá và bảo quản' : 'Bảo quản'} đủ mức` }]
      : [{ ok: true, text: 'Không có nước nên không cần chất bảo quản' }]),
    ...(rules ? [{ ok: !has('me:over_limit', 'me:banned', 'me:not_listed', 'me:inhalation'), text: has('me:over_limit', 'me:banned', 'me:not_listed', 'me:inhalation') ? 'Có chất vượt giới hạn cho phép' : 'Trong giới hạn của Việt Nam, ASEAN và EU' }] : []),
    ...(end.ph != null ? [{ ok: !end.left.some((w) => /pH \d/.test(w.title)), text: end.left.some((w) => /pH \d/.test(w.title)) ? `pH ${vn(end.ph)} chưa hợp mọi chất` : `pH ${vn(end.ph)} hợp với các chất trong bảng` }] : []),
  ]
}
const makeCtx = (o: Pick<GrowInput, 'profile' | 'data' | 'variant' | 'seed' | 'stock'>): Ctx => ({
  p: o.profile, data: o.data, byId: new Map(o.data.ingredients.map((i) => [i.id, i])), next: seeded(o.seed), variant: o.variant, stock: o.stock,
})

function formFor(c: Ctx, o: Pick<GrowInput, 'within' | 'form'>) {
  const guess = o.within ?? kindOf(c.p)
  // Xếp dạng theo da và theo hoạt chất muốn dùng, rồi mới chọn hoạt chất chở được trong dạng ấy
  const want = pickActives({ ...c, variant: 0 }, guess, null)
  const ranked = rankBases(c.p, want.random ? [] : want.picks.map((x) => x.a.id))
  const pool = formIds(guess, !o.within, false), auto = formIds(guess, !o.within, true)
  const top = ranked.find((x) => x.base.id === o.form && pool.includes(x.base.id)) ?? (guess.category === 'lip_care' ? ranked.find((x) => x.base.id === auto[0]) : ranked.find((x) => auto.includes(x.base.id)))!
  const kind: Kind = o.within ? guess : { ...guess, pt: RINSE.includes(top.base.id) ? 'rinse_off' : guess.pt }
  return { base: top.base, kind, why: top.pros.filter((x) => !x.includes('hoạt chất bạn chọn')), forms: ranked.filter((x) => pool.includes(x.base.id)).map((x) => ({ id: x.base.id, name: formName(x.base, guess.category) })) }
}
const phFor = (picks: Choice[], base: BaseForm) => {
  const w = window(picks.map((x) => x.a), base)
  // Gần pH của da, chừa mỗi bên một chút vì pH hay trôi
  return w && Math.round(Math.min(Math.max(5.5, w[0] + 0.2), Math.max(w[0], w[1] - 0.2)) * 10) / 10
}

/** Ba ô chọn và pH ở mục Công thức, suy ra từ hồ sơ da khi bảng còn trống. Khớp với lần bấm Gợi ý công thức đầu tiên */
export function skinDefaults(profile: ProfileInput, data: LabData): Kind & { ph: number | null } {
  const c = makeCtx({ profile, data, variant: 0, seed: '' })
  const { base, kind } = formFor(c, { within: null })
  const { picks, random } = pickActives(c, kind, base)
  return { ...kind, ph: phFor(random ? [] : picks, base) }
}

export function* growFormula(o: GrowInput): Generator<GrowRound, Grown> {
  const c = makeCtx(o)
  const { base, kind, why, forms } = formFor(c, o)
  const { picks, random } = pickActives(c, kind, base)
  const problem: FixProblem = { rows: build(c, base, kind, picks), ph: phFor(picks, base), ...kind, profile: o.profile, data: o.data, rules: o.rules }

  // Mùi hương: thử từng loại, chỉ lấy loại không sinh thêm cảnh báo và không kéo điểm xuống nhiều
  const smell = scentIds(c, kind, base)
  let scent: string | null = null
  let scentWhy = smell.why
  if (smell.ids) {
    const f = createFixer(problem, smell.ids), start: Judge = f.judge({ pct: Object.fromEntries(problem.rows.map((r) => [r.id, r.pct])), ph: problem.ph })
    const fill = problem.rows[0]
    for (const id of smell.ids) {
      const rows = [{ ...fill, pct: r3(fill.pct - smell.pct) }, ...problem.rows.slice(1), { id, pct: smell.pct }]
      const j: Judge = f.judge({ pct: Object.fromEntries(rows.map((r) => [r.id, r.pct])), ph: problem.ph })
      if (rows[0].pct <= 0 || pain(j.warnings) > pain(start.warnings) || (j.score ?? 0) < (start.score ?? 0) - 6) continue
      scent = id
      problem.rows = rows
      break
    }
    if (!scent) scentWhy = o.stock && !smell.ids.length ? 'Chưa có mùi hương hợp trong tủ.' : 'Loại nào thêm vào cũng sinh cảnh báo với công thức này nên để không mùi.'
  }

  const rounds: GrowRound[] = []
  const it = develop(problem, o)
  let r = it.next()
  while (!r.done) { rounds.push(r.value); yield r.value; r = it.next() }
  const end = r.value
  const pctOf = (id: string) => end.rows.find((x) => x.id === id)?.pct ?? 0
  const name = (id: string) => c.byId.get(id)!.name_vi
  const first = new Set(problem.rows.map((x) => x.id))
  return {
    ...kind, form: { id: base.id, name: formName(base, kind.category), why }, forms, ph: end.ph, rows: end.rows, score: end.score, rounds, random,
    actives: [
      ...picks.filter((x) => pctOf(x.a.id)).map((x) => ({ id: x.a.id, name: name(x.a.id), pct: pctOf(x.a.id), why: x.why })),
      // Chất được thêm ở các vòng sau: máy sửa thêm theo gợi ý, hoặc thêm để nâng điểm
      ...end.rows.filter((x) => !first.has(x.id) && ACTIVES[x.id] && !isFat(c.byId.get(x.id)!) && !FRAME.has(x.id)).map((x) => ({ id: x.id, name: name(x.id), pct: x.pct, why: end.added.includes(x.id) ? 'Thêm khi đánh giá lại, vì điểm hợp da cao' : 'Thêm khi đánh giá lại' })),
    ],
    scent: scent && pctOf(scent) ? { id: scent, name: name(scent), pct: pctOf(scent) } : null,
    scentWhy: scent && !pctOf(scent) ? 'Đã bỏ khi đánh giá lại vì sinh cảnh báo.' : scentWhy,
    usage: usageOf(c, base, kind, end.rows.map((x) => x.id)),
    checks: checksOf(c, base, end, !!o.rules),
    // Môi và tóc không chấm theo da mặt nên lời nhắc về vấn đề da không áp dụng
    left: end.left.filter((w) => !(NO_SKIN_SCORE.includes(kind.category) && w.key.startsWith('van-de:'))).map((w) => w.title),
    heavy: end.left.filter((w) => w.severity === 'critical' || w.severity === 'serious' || /^(me:weak_preservative|bao-quan|kt:preservative)/.test(w.key)).map((w) => w.title),
  }
}

/** Hoạt chất nên thử trước cho một vấn đề da của hồ sơ này; null: chưa có chất nào hợp */
export const firstActive = (profile: ProfileInput, data: LabData, concern: string): string | null =>
  rankFor(makeCtx({ profile, data, variant: 0, seed: '' }), concern)[0]?.a.id ?? null

/** "da khô, thiếu nước, căng khô": để nói gợi ý này dựa vào đâu */
export const skinText = (p: ProfileInput) => [label(SKIN_TYPE, p.skin_type), ...problems(p).map((c) => label(CONCERN, c))].join(', ').toLowerCase()
