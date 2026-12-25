/**
 * "Pháp lý và chức năng": phân tích một công thức nhập theo tên INCI.
 * Hàm thuần (không gọi mạng) để trang máy chủ truyền dữ liệu vào và hiển thị kết quả.
 */
import type { LegalRegion } from './legal.ts'
import { checkHazards, type HazardHit } from './hazards.ts'
import { splitLabel } from './decode.ts'
import { isBanned } from './ingredients.ts'

export type AnalyzeIngredient = {
  id: string
  name_vi: string
  name_en: string | null
  inci_name: string
  is_blend: boolean
  functions: string[]
  phase_hint: string | null
  typical_use_min: number | null
  typical_use_max: number | null
  allergens: string[]
  /** Tên gọi khác: tên Mỹ, tên cũ, tên Việt, mã CI */
  synonyms?: string[]
  /** Hầu như luôn dùng không quá 1%: dấu mốc 1% trên nhãn */
  is_one_percent_marker?: boolean
}

export type AnalyzeLimit = {
  ingredient_id: string
  jurisdiction: string
  ref: string | null
  product_type: 'all' | 'leave_on' | 'rinse_off'
  max_pct: number
  basis: 'as_is' | 'as_acid'
  acid_factor: number
  note: string | null
}

export type IngredientGuide = {
  ingredient_id: string
  role_vi: string
  ph_min: number | null
  ph_max: number | null
  ph_note_vi: string | null
  add_phase_vi: string | null
  pairs_with: string[]
  pairs_note_vi: string | null
  avoid_vi: string | null
  protection_vi: string | null
  notes_vi: string | null
  source_urls: string[]
}

export type EffectRange = {
  ingredient_id: string
  effect_vi: string
  min_pct: number
  max_pct: number
  note_vi: string | null
  source_url: string | null
  position: number
}

export type Coverage = { ingredient_id: string; covers: ('bacteria' | 'fungi')[]; note: string | null }

export type KrCategory = 'uv' | 'whitening' | 'wrinkle' | 'acne' | 'hair_loss'
export type KrActive = {
  id: string
  category: KrCategory
  inci_name: string
  aliases: string[]
  name_ko: string
  name_vi: string
  min_value: number | null
  max_value: number | null
  unit: 'pct' | 'iu_g'
  exemption: 'exempt' | 'spec_only'
  product_forms_vi: string | null
  conditions_vi: string | null
  note_vi: string | null
  ingredient_id: string | null
  source_url: string | null
  position: number
}

export const KR_CATEGORIES: { code: KrCategory; name: string }[] = [
  { code: 'whitening', name: 'Làm trắng (미백)' },
  { code: 'wrinkle', name: 'Chống nhăn (주름 개선)' },
  { code: 'uv', name: 'Chống nắng (자외선 차단)' },
  { code: 'acne', name: 'Giảm mụn (여드름성 피부 완화)' },
  { code: 'hair_loss', name: 'Giảm rụng tóc (탈모 증상 완화)' },
]
export const KR_CATEGORY_CODES = KR_CATEGORIES.map((c) => c.code)

/** µg của 1 IU, để quy đổi IU/g ↔ % */
const IU_UG: Record<string, number> = { retinol: 0.3, retinylpalmitate: 0.55 }

export type KrHit = {
  active: KrActive
  name: string
  pct: number | null
  /** Giá trị cùng đơn vị với mức MFDS (% hoặc IU/g) */
  value: number | null
  status: 'ok' | 'below' | 'above' | 'exceeds_max' | 'review' | 'no_pct'
}
export type KrClaim = { category: KrCategory; status: 'exempt' | 'review' | 'missing' | 'not_allowed'; text: string }
export type KrResult = { hits: KrHit[]; claims: KrClaim[] }

export type ParsedLine = { raw: string; name: string; pct: number | null }

export const MAX_LINES = 100

/** Tách văn bản người dùng thành các dòng "tên INCI ; %". Chấp nhận ; tab , | : = và số thập phân dấu phẩy. */
export function parseFormula(text: string): ParsedLine[] {
  const out: ParsedLine[] = []
  for (const rawLine of text.replace(/\r/g, '').split('\n')) {
    let line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    line = line.replace(/^(ingredients|thành phần|inci)\s*:\s*/i, '')
    // Dòng tiêu đề CSV
    if (/^(inci|tên|name)[^0-9]*[;,\t|]\s*(%|pct|percent|tỉ lệ|tỷ lệ)/i.test(line)) continue
    const m = line.match(/^(.*?)[\s;:\t|,=]+([0-9]{1,3}(?:[.,][0-9]+)?)\s*%?\s*$/)
    // "Aqua, Glycerin, Polysorbate 20": số ở cuối là tên chất cuối cùng, không phải tỷ lệ của cả dòng
    const nameEndsInNumber = /[^\s;:|,=]\s+[0-9.,]+$/.test(line) && !/[;\t|=]/.test(line) && splitLabel(line).length > 1
    if (m && m[1].trim() && !nameEndsInNumber) {
      const pct = Number(m[2].replace(',', '.'))
      out.push({ raw: rawLine, name: cleanName(m[1]), pct: Number.isFinite(pct) && pct <= 100 ? pct : null })
    } else if (line.includes(',') && !/[0-9]%/.test(line)) {
      // Nhãn INCI dạng "Aqua, Glycerin, …" không có tỉ lệ
      for (const part of splitLabel(line)) {
        if (part.trim()) out.push({ raw: part, name: cleanName(part), pct: null })
        if (out.length >= MAX_LINES) break
      }
    } else {
      out.push({ raw: rawLine, name: cleanName(line.replace(/[0-9.,]*\s*%\s*$/, '')), pct: null })
    }
    if (out.length >= MAX_LINES) break
  }
  return out.filter((l) => l.name)
}

const cleanName = (s: string) => s.replace(/^["'\s;,|-]+|["'\s;,|:=-]+$/g, '').replace(/\s+/g, ' ').slice(0, 160)

export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/\(and\)|&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '')

const ALIASES: Record<string, string> = {
  water: 'ing_aqua',
  aquawater: 'ing_aqua',
  wateraqua: 'ing_aqua',
  eau: 'ing_aqua',
  vitamine: 'ing_tocopherol',
  vitaminb3: 'ing_niacinamide',
  vitaminb5: 'ing_panthenol',
  dpanthenol: 'ing_panthenol',
  provitaminb5: 'ing_panthenol',
  glycerol: 'ing_glycerin',
  glycerine: 'ing_glycerin',
}

/** Bảng tra tên chuẩn hoá → id nguyên liệu (INCI, tên tiếng Anh, tên tiếng Việt, tên gọi khác). Tên gọi khác không ghi đè tên chính. */
export function buildIndex(ings: AnalyzeIngredient[]) {
  const idx = new Map<string, string>()
  for (const [k, v] of Object.entries(ALIASES)) if (ings.some((i) => i.id === v)) idx.set(k, v)
  for (const i of ings) {
    for (const n of [i.name_vi, i.name_en, i.inci_name]) if (n) idx.set(normalize(n), i.id)
  }
  // Tên phụ trong ngoặc ở cuối: "Aqua (Water)". Không tách theo "/" vì INCI dùng "/" cho tên ghép
  // (Caprylic/Capric Triglyceride, Saccharomyces/Zinc/… Ferment): tách ra sẽ nhận nhầm "Zinc" thành dịch lên men.
  // Tên phụ không ghi đè tên chính của chất khác.
  for (const i of ings) {
    const m = i.is_blend ? null : /^(.+?)\s+\(([^()]+)\)$/.exec(i.inci_name.trim())
    if (!m || /^and$/i.test(m[2].trim())) continue
    for (const part of [m[1], m[2]]) {
      const k = normalize(part)
      if (part.trim().length > 2 && !idx.has(k)) idx.set(k, i.id)
    }
  }
  for (const i of ings) {
    for (const s of i.synonyms ?? []) if (!idx.has(normalize(s))) idx.set(normalize(s), i.id)
  }
  return idx
}

export function matchName(idx: Map<string, string>, name: string): string | null {
  const n = normalize(name)
  if (idx.has(n)) return idx.get(n)!
  // "Aqua (Water)" → thử từng phần
  for (const part of name.split(/[/()]/)) {
    const p = normalize(part)
    if (p.length > 2 && idx.has(p)) return idx.get(p)!
  }
  return null
}

export type RegionLimit = {
  region: string
  status: 'ok' | 'exceeds' | 'not_listed' | 'unverified' | 'no_limit'
  max_pct: number | null
  /** % nguyên liệu tối đa (đã quy đổi khi giới hạn tính theo axit) */
  max_as_is: number | null
  basis: 'as_is' | 'as_acid' | null
  ref: string | null
  note: string | null
}

export type AnalyzedItem = {
  line: ParsedLine
  ing: AnalyzeIngredient
  pct: number | null
  limits: RegionLimit[]
  /** Giới hạn chặt nhất trong các khu vực đã chọn (theo % nguyên liệu) */
  strictest: number | null
  typical: 'below' | 'in' | 'above' | null
  /** Khoảng đề xuất: khoảng dùng phổ biến, cắt theo giới hạn pháp lý chặt nhất */
  suggested: { min: number; max: number } | null
  effects: (EffectRange & { inRange: boolean | null })[]
  guide: IngredientGuide | null
  ph: 'ok' | 'outside' | null
  pairsPresent: string[]
  pairsMissing: string[]
  coverage: Coverage | null
  labelAllergens: string[]
}

/** Danh mục INCI tham chiếu (~1000 chất phổ biến, CosIng + tần suất Open Beauty Facts). */
export type CatalogEntry = {
  inci_key: string
  inci_name: string
  cas: string | null
  functions: string[]
  eu_annex_refs: string | null
  is_fragrance_allergen: boolean
  popularity_rank: number
  /** Các mục Phụ lục II–VI (EU 1223/2009) áp cho tên này */
  eu?: EuRule[]
}
export type EuRule = {
  annex: 'II' | 'III' | 'IV' | 'V' | 'VI'
  ref: string
  part: string
  substance: string | null
  product_types: string | null
  max_text: string | null
  max_pct: number | null
  scope: 'all' | 'leave_on' | 'rinse_off' | 'other' | 'specific' | 'prohibited'
  basis: 'as_is' | 'as_acid' | 'other' | null
  other_text: string | null
  warnings: string | null
  labelling_allergen: boolean
}
export type EuEval = { rule: EuRule; status: 'ok' | 'exceeds' | 'not_allowed' | 'info' | 'purpose' | 'prohibited' }
export type CatalogGuide = {
  inci_key: string
  role_vi: string
  use_min: number
  use_max: number
  use_note_vi: string | null
  ph_min: number | null
  ph_max: number | null
  add_phase_vi: string | null
  avoid_vi: string | null
  notes_vi: string | null
}
/** Hướng dẫn dùng cho chất trong danh mục: biên tập riêng, hoặc chung theo nhóm chức năng. */
export type CatalogUsage = {
  source: 'curated' | 'function'
  role: string
  min: number
  max: number
  /** max đã cắt theo mức tối đa EU áp dụng */
  cappedBy: string | null
  status: 'below' | 'in' | 'above' | null
  useNote: string | null
  ph: { min: number; max: number } | null
  phOk: boolean | null
  phase: string | null
  avoid: string | null
  notes: string | null
}
export type CatalogHit = { line: ParsedLine; entry: CatalogEntry; allergenLabel: boolean; eu: EuEval[]; usage: CatalogUsage | null }

type FnGuide = { role: string; min: number; max: number; phase: string; note?: string }
/** Hướng dẫn chung theo chức năng CosIng, xếp theo thứ tự ưu tiên khi một chất có nhiều chức năng. */
export const FUNCTION_GUIDES: [string, FnGuide][] = [
  ['uv-filter', { role: 'Chất lọc UV', min: 1, max: 10, phase: 'Pha dầu (chất tan trong dầu) hoặc pha nước (dạng muối tan).', note: 'Không vượt mức tối đa Phụ lục VI; SPF phải đo thực tế.' }],
  ['preservative', { role: 'Chất bảo quản', min: 0.1, max: 1, phase: 'Pha nguội, dưới khoảng 40 °C, trừ khi nhà cung cấp hướng dẫn khác.', note: 'Không vượt mức Phụ lục V; phối hợp để phủ cả vi khuẩn và nấm, xác nhận bằng thử hiệu lực bảo quản.' }],
  ['hair-dyeing', { role: 'Chất nhuộm tóc', min: 0.1, max: 2, phase: 'Theo hệ nhuộm (oxy hoá hoặc trực tiếp); nồng độ tính sau khi pha với chất oxy hoá.', note: 'Tuân thủ điều kiện và cảnh báo ghi nhãn ở Phụ lục III.' }],
  ['cosmetic-colorant', { role: 'Chất màu', min: 0.01, max: 5, phase: 'Phân tán trong pha phù hợp (bột màu) hoặc hoà tan (thuốc nhuộm).', note: 'Kiểm tra Phụ lục IV về vùng được dùng (mắt, môi, niêm mạc).' }],
  ['surfactant', { role: 'Chất hoạt động bề mặt', min: 2, max: 15, phase: 'Pha nước, khuấy chậm tránh bọt.', note: 'Tính theo chất hoạt động; sản phẩm lưu trên da dùng mức thấp hơn nhiều.' }],
  ['cleansing', { role: 'Chất làm sạch', min: 2, max: 15, phase: 'Pha nước.' }],
  ['emulsifying', { role: 'Chất nhũ hoá', min: 1, max: 5, phase: 'Thường ở pha dầu, đun cùng pha dầu 70–75 °C.' }],
  ['chelating', { role: 'Chất tạo phức', min: 0.05, max: 0.2, phase: 'Pha nước, đầu quy trình.' }],
  ['buffering', { role: 'Chất chỉnh pH', min: 0.01, max: 1, phase: 'Thêm cuối, từng ít một, đo pH.', note: 'Dùng vừa đủ đạt pH mục tiêu.' }],
  ['antioxidant', { role: 'Chất chống oxy hoá', min: 0.01, max: 1, phase: 'Pha dầu (tan trong dầu) hoặc pha nước; thêm khi dưới 60 °C.' }],
  ['humectant', { role: 'Chất giữ ẩm', min: 1, max: 10, phase: 'Pha nước.' }],
  ['moisturising', { role: 'Chất dưỡng ẩm', min: 0.5, max: 5, phase: 'Pha nước hoặc pha nguội.' }],
  ['emollient', { role: 'Chất làm mềm', min: 1, max: 20, phase: 'Pha dầu.' }],
  ['viscosity-controlling', { role: 'Chất điều chỉnh độ nhớt', min: 0.2, max: 3, phase: 'Phân tán trong pha phù hợp, khuấy đều.' }],
  ['gel-forming', { role: 'Chất tạo gel', min: 0.2, max: 2, phase: 'Pha nước.' }],
  ['film-forming', { role: 'Chất tạo màng', min: 0.5, max: 5, phase: 'Pha nước hoặc pha nguội.' }],
  ['hair-conditioning', { role: 'Chất dưỡng tóc', min: 0.5, max: 5, phase: 'Pha nước hoặc pha nguội.' }],
  ['skin-protecting', { role: 'Chất bảo vệ da', min: 1, max: 10, phase: 'Theo độ tan của chất.' }],
  ['soothing', { role: 'Chất làm dịu', min: 0.1, max: 2, phase: 'Pha nguội.' }],
  ['skin-conditioning', { role: 'Chất dưỡng da (chiết xuất, hoạt chất)', min: 0.1, max: 5, phase: 'Pha nguội, dưới 40 °C với chiết xuất.', note: 'Chiết xuất: theo hướng dẫn nhà cung cấp vì nồng độ hoạt chất khác nhau.' }],
  ['opacifying', { role: 'Chất làm đục', min: 0.5, max: 3, phase: 'Theo dạng nguyên liệu.' }],
  ['abrasive', { role: 'Chất mài mòn', min: 1, max: 10, phase: 'Phân tán cuối.' }],
  ['absorbent', { role: 'Chất thấm hút', min: 1, max: 10, phase: 'Trộn bột hoặc phân tán cuối.' }],
  ['bulking', { role: 'Chất độn', min: 1, max: 20, phase: 'Trộn bột hoặc pha nước.' }],
  ['perfuming', { role: 'Hương liệu', min: 0.01, max: 1, phase: 'Pha nguội, dưới 40 °C.', note: 'Kiểm tra ghi nhãn chất gây dị ứng và giới hạn IFRA của hương.' }],
  ['solvent', { role: 'Dung môi', min: 1, max: 20, phase: 'Theo vai trò hoà tan.' }],
  ['antistatic', { role: 'Chất chống tĩnh điện', min: 0.5, max: 3, phase: 'Pha nước.' }],
  ['antimicrobial', { role: 'Chất kháng khuẩn', min: 0.1, max: 2, phase: 'Pha nguội.' }],
  ['deodorant', { role: 'Chất khử mùi', min: 0.1, max: 2, phase: 'Pha nguội.' }],
  ['uv-absorber', { role: 'Chất hấp thụ UV (bảo vệ sản phẩm)', min: 0.05, max: 1, phase: 'Pha dầu hoặc pha nước.' }],
  ['hydrotrope', { role: 'Chất tăng tan', min: 0.5, max: 3, phase: 'Pha nước.' }],
  ['astringent', { role: 'Chất se khít', min: 0.5, max: 5, phase: 'Pha nước.' }],
  ['oral-care', { role: 'Thành phần chăm sóc răng miệng', min: 0.1, max: 5, phase: 'Pha nước.' }],
  ['masking', { role: 'Chất che mùi', min: 0.01, max: 1, phase: 'Pha nguội.' }],
]

export function catalogUsage(
  e: CatalogEntry,
  guide: CatalogGuide | undefined,
  eu: EuEval[],
  pct: number | null,
  ph: number | null,
): CatalogUsage | null {
  let u: Omit<CatalogUsage, 'cappedBy' | 'status' | 'phOk'>
  if (guide) {
    u = {
      source: 'curated',
      role: guide.role_vi,
      min: Number(guide.use_min),
      max: Number(guide.use_max),
      useNote: guide.use_note_vi,
      ph: guide.ph_min !== null && guide.ph_max !== null ? { min: Number(guide.ph_min), max: Number(guide.ph_max) } : null,
      phase: guide.add_phase_vi,
      avoid: guide.avoid_vi,
      notes: guide.notes_vi,
    }
  } else {
    const fg = FUNCTION_GUIDES.find(([f]) => e.functions.includes(f))?.[1]
    if (!fg) return null
    u = { source: 'function', role: fg.role, min: fg.min, max: fg.max, useNote: fg.note ?? null, ph: null, phase: fg.phase, avoid: null, notes: null }
  }
  // Cắt theo mức tối đa EU đang áp dụng (cùng cơ sở tính)
  let cappedBy: string | null = null
  for (const x of eu) {
    if ((x.status === 'ok' || x.status === 'exceeds' || x.status === 'info') && x.rule.max_pct !== null && x.rule.basis === 'as_is' &&
        (x.rule.scope === 'all' || x.status !== 'info') && Number(x.rule.max_pct) < u.max) {
      u.max = Number(x.rule.max_pct)
      if (u.min > u.max) u.min = u.max
      cappedBy = `Phụ lục ${x.rule.annex}/${x.rule.ref}${x.rule.part ? ` ${x.rule.part}` : ''}`
    }
  }
  const status = pct === null ? null : pct < u.min ? 'below' : pct > u.max + 1e-9 ? 'above' : 'in'
  const phOk = ph === null || !u.ph ? null : ph >= u.ph.min && ph <= u.ph.max
  return { ...u, cappedBy, status, phOk }
}

/** Đối chiếu % của một chất trong danh mục với các mục phụ lục EU. */
export function evalEu(rules: EuRule[], pct: number | null, productType: 'leave_on' | 'rinse_off'): EuEval[] {
  const restrictedElsewhere = rules.some((r) => r.annex === 'III' || r.annex === 'VI')
  return rules.map((rule) => {
    if (rule.annex === 'II') return { rule, status: 'prohibited' }
    // Phụ lục V chỉ áp khi dùng làm chất bảo quản; chất có cả mục III/VI thì giới hạn V là theo mục đích
    if (rule.annex === 'V' && restrictedElsewhere) return { rule, status: 'purpose' }
    const sameRef = rules.filter((r) => r.annex === rule.annex && r.ref === rule.ref)
    const applies =
      rule.scope === 'all' || rule.scope === productType || (rule.scope === 'other' && !sameRef.some((r) => r.scope === productType))
    // Phụ lục V, VI là danh mục cho phép: chỉ dùng được ở dạng sản phẩm đã nêu
    const positive = rule.annex === 'V' || rule.annex === 'VI'
    if (
      positive &&
      !applies &&
      sameRef.every((r) => r.scope === 'leave_on' || r.scope === 'rinse_off') &&
      !sameRef.some((r) => r.scope === productType)
    )
      return { rule, status: 'not_allowed' }
    if (!applies || rule.max_pct === null || pct === null) return { rule, status: 'info' }
    return { rule, status: pct > Number(rule.max_pct) + 1e-9 ? 'exceeds' : 'ok' }
  })
}

export const EU_SCOPE_VI: Record<EuRule['scope'], string> = {
  all: 'mọi sản phẩm',
  leave_on: 'sản phẩm lưu trên da',
  rinse_off: 'sản phẩm rửa trôi',
  other: 'các sản phẩm khác',
  specific: 'dạng sản phẩm riêng',
  prohibited: 'cấm',
}

/** Chức năng theo CosIng → tiếng Việt. */
export const CATALOG_FN_VI: Record<string, string> = {
  abrasive: 'tẩy tế bào chết', absorbent: 'hút dầu', anticaking: 'chống vón', anticorrosive: 'chống ăn mòn',
  antidandruff: 'trị gàu', antifoaming: 'chống tạo bọt', antimicrobial: 'kháng khuẩn', antioxidant: 'chống oxy hoá',
  antiperspirant: 'giảm tiết mồ hôi', antiplaque: 'chống mảng bám', antiseborrhoeic: 'giảm nhờn', antistatic: 'chống tĩnh điện',
  astringent: 'se khít', binding: 'kết dính', bleaching: 'tẩy màu', buffering: 'điều chỉnh pH', bulking: 'độn',
  chelating: 'tạo phức (chelat)', cleansing: 'làm sạch', 'cosmetic-colorant': 'chất màu', denaturant: 'biến tính',
  deodorant: 'khử mùi', depilatory: 'tẩy lông', emollient: 'làm mềm', emulsifying: 'nhũ hoá',
  'emulsion-stabilising': 'ổn định nhũ tương', 'film-forming': 'tạo màng', flavouring: 'tạo vị', 'foam-boosting': 'tăng bọt',
  foaming: 'tạo bọt', 'gel-forming': 'tạo gel', 'hair-conditioning': 'dưỡng tóc', 'hair-dyeing': 'nhuộm tóc',
  'hair-fixing': 'giữ nếp tóc', 'hair-waving-or-straightening': 'uốn, duỗi tóc', humectant: 'hút ẩm', hydrotrope: 'tăng tan',
  keratolytic: 'tiêu sừng', 'light-stabilizer': 'ổn định với ánh sáng', masking: 'che mùi', moisturising: 'dưỡng ẩm',
  'nail-conditioning': 'dưỡng móng', opacifying: 'làm đục', 'oral-care': 'chăm sóc răng miệng', oxidising: 'oxy hoá',
  perfuming: 'tạo hương', plasticiser: 'hoá dẻo', preservative: 'bảo quản', propellant: 'khí đẩy', reducing: 'khử',
  refatting: 'bổ sung lipid', refreshing: 'làm mát', 'skin-conditioning': 'dưỡng da', 'skin-protecting': 'bảo vệ da',
  smoothing: 'làm mịn', soothing: 'làm dịu', solvent: 'dung môi', stabilising: 'ổn định', surfactant: 'hoạt động bề mặt',
  tonic: 'làm săn', 'uv-absorber': 'hấp thụ UV', 'uv-filter': 'lọc UV', 'viscosity-controlling': 'điều chỉnh độ nhớt',
}

const CATALOG_ALIASES: Record<string, string> = { water: 'aqua', eau: 'aqua', fragrance: 'parfum', perfume: 'parfum', aroma: 'parfum' }

/** Các khoá cần tra trong danh mục cho một danh sách dòng (tên đầy đủ, từng phần trong "/" "()", bí danh). */
export function catalogKeys(lines: ParsedLine[]): string[] {
  const keys = new Set<string>()
  for (const l of lines) {
    for (const part of [l.name, ...l.name.split(/[/()]/)]) {
      const k = normalize(part)
      if (k.length > 1) keys.add(CATALOG_ALIASES[k] ?? k)
    }
  }
  return [...keys].slice(0, 400)
}

function matchCatalog(byKey: Map<string, CatalogEntry>, name: string): CatalogEntry | null {
  for (const part of [name, ...name.split(/[/()]/)]) {
    const k = normalize(part)
    const e = byKey.get(CATALOG_ALIASES[k] ?? k)
    if (e) return e
  }
  return null
}

export type FormulaCheck = { level: 'ok' | 'warn' | 'fail' | 'info'; text: string }

export type AnalysisResult = {
  items: AnalyzedItem[]
  unknown: ParsedLine[]
  catalog: CatalogHit[]
  checks: FormulaCheck[]
  phWindow: { min: number; max: number } | null
  hasWater: boolean
  kr: KrResult | null
  /** Chất cấm (Phụ lục II), phối hợp có thể tạo chất cấm, giới hạn cộng dồn */
  hazards: HazardHit[]
}

/** Mục Phụ lục II chỉ cấm khi kèm điều kiện (ngoại lệ, độ tinh khiết, tạp chất…) */
export const CONDITIONAL_BAN = /exception|except|unless|other than|provided|purity|impurit|trace|content of|when |if |containing more than|in concentrations? (above|exceeding)/i

/** Chất trong danh mục thuộc Phụ lục II: cấm tuyệt đối → fail; cấm có điều kiện → warn. */
export function annexIIHazards(catalog: CatalogHit[]): HazardHit[] {
  const out: HazardHit[] = []
  for (const c of catalog) {
    const bans = c.eu.filter((x) => x.status === 'prohibited').map((x) => x.rule)
    if (!bans.length) continue
    const otherRefs = c.eu.filter((x) => x.status !== 'prohibited').map((x) => `${x.rule.annex}/${x.rule.ref}`)
    const conditional = otherRefs.length > 0 || bans.some((b) => CONDITIONAL_BAN.test(`${b.substance ?? ''} ${b.other_text ?? ''}`))
    const refs = [...new Set(bans.map((b) => b.ref))].map((r) => `II/${r}`).join(', ')
    const sub = bans.map((b) => b.substance).filter(Boolean)[0] ?? ''
    out.push({
      id: `annex2-${c.entry.inci_key}`,
      level: conditional ? 'warn' : 'fail',
      title: `${c.entry.inci_name}: chất cấm (Phụ lục ${refs})`,
      names: [c.entry.inci_name],
      basis: `EU 1223/2009 Phụ lục ${refs}${otherRefs.length ? `; được phép có điều kiện ở ${[...new Set(otherRefs)].join(', ')}` : ''}`,
      text: conditional
        ? `Mục cấm có ngoại lệ hoặc điều kiện${sub ? ` (${sub.slice(0, 240)})` : ''}. Chỉ dùng khi đúng ngoại lệ đó, kiểm tra chứng nhận nguyên liệu; nếu không, bỏ chất này khỏi công thức.`
        : `Không được có trong mỹ phẩm bán tại EU${sub ? ` (${sub.slice(0, 240)})` : ''}. Bỏ chất này khỏi công thức; nhiều khu vực khác (ASEAN, Việt Nam) cũng cấm theo danh mục tương tự.`,
    })
  }
  return out
}

/** Chất thư viện ghi là cấm và đã đối chiếu có trong Phụ lục II của ASEAN: cấm ở mọi khu vực của trang */
const ASEAN_BANNED = new Set(['ing_cyclotetrasiloxane', 'ing_chloroacetamide', 'ing_chlorophene'])

/**
 * Chất trong thư viện ghi là cấm (liều tối đa bằng 0).
 * fail khi khu vực đang xét chắc chắn cấm. Còn lại (chỉ EU cấm, chỉ cấm theo mục đích dùng hay nguồn gốc) → warn, để không kết luận oan cho một nhãn.
 */
export function libraryBans(items: AnalyzedItem[], catalog: CatalogEntry[], productType: 'leave_on' | 'rinse_off', euBinding: boolean): HazardHit[] {
  const byKey = new Map(catalog.map((e) => [e.inci_key, e]))
  return items.filter((it) => isBanned(it.ing)).map((it) => {
    const who = { id: `library-${it.ing.id}`, names: [it.ing.inci_name] }
    if (ASEAN_BANNED.has(it.ing.id))
      return { ...who, level: 'fail', title: `${it.ing.name_vi}: chất cấm`, basis: 'Phụ lục II của ASEAN và EU 1223/2009', text: 'Không được có trong mỹ phẩm ở Việt Nam, ASEAN và EU. Bỏ chất này khỏi công thức; lý do ghi ở trang nguyên liệu.' }
    const entry = matchCatalog(byKey, it.ing.inci_name)
    const [hit] = entry ? annexIIHazards([{ line: it.line, entry, allergenLabel: false, eu: evalEu(entry.eu ?? [], it.pct, productType), usage: null }]) : []
    if (hit?.level === 'fail')
      return euBinding
        ? { ...hit, ...who }
        : { ...who, level: 'warn', title: `${it.ing.name_vi}: bị cấm ở EU`, basis: hit.basis, text: 'EU cấm chất này trong mỹ phẩm. Khu vực bạn chọn có thể quy định khác, hãy đối chiếu văn bản gốc; tự pha thì không nên dùng.' }
    return { ...who, level: 'warn', title: `${it.ing.name_vi}: cần xem lại`, basis: 'Thư viện nguyên liệu OpenCosmetic', text: 'Thư viện ghi chất này bị cấm trong một số trường hợp hoặc không được tự pha. Mở trang nguyên liệu để đọc lý do.' }
  })
}

const FOOD_ALLERGENS = new Set(['tree_nut', 'peanut', 'soy', 'gluten', 'milk', 'egg', 'fragrance'])
const round = (n: number) => Math.round(n * 1000) / 1000

export function analyzeFormula(input: {
  lines: ParsedLine[]
  ingredients: AnalyzeIngredient[]
  limits: AnalyzeLimit[]
  guides: IngredientGuide[]
  effects: EffectRange[]
  coverage: Coverage[]
  regions: LegalRegion[]
  productType: 'leave_on' | 'rinse_off'
  ph: number | null
  kr?: KrActive[]
  claims?: KrCategory[]
  catalog?: CatalogEntry[]
  catalogGuides?: CatalogGuide[]
}): AnalysisResult {
  const { lines, ingredients, limits, guides, effects, coverage, regions, productType, ph } = input
  const byId = new Map(ingredients.map((i) => [i.id, i]))
  const idx = buildIndex(ingredients)

  // Gộp các dòng trùng nguyên liệu
  const merged = new Map<string, { line: ParsedLine; pct: number | null }>()
  const unknown: ParsedLine[] = []
  for (const l of lines) {
    const id = matchName(idx, l.name)
    if (!id) {
      unknown.push(l)
      continue
    }
    const prev = merged.get(id)
    if (prev) prev.pct = prev.pct === null || l.pct === null ? (prev.pct ?? l.pct) : round(prev.pct + l.pct)
    else merged.set(id, { line: l, pct: l.pct })
  }
  const presentIds = new Set(merged.keys())

  const items: AnalyzedItem[] = []
  for (const [id, { line, pct }] of merged) {
    const ing = byId.get(id)!
    const isPreservative = ing.functions.includes('preservative')
    const ingLimits = limits.filter((l) => l.ingredient_id === id && (l.product_type === 'all' || l.product_type === productType))
    const hasAnyLimit = limits.some((l) => l.ingredient_id === id)

    const regionLimits: RegionLimit[] = []
    for (const reg of regions) {
      const cands = ingLimits
        .filter((l) => reg.limit_jurisdictions.includes(l.jurisdiction))
        .sort((a, b) => a.max_pct / a.acid_factor - b.max_pct / b.acid_factor)
      const lim = cands[0]
      if (lim) {
        const maxAsIs = round(lim.max_pct / lim.acid_factor)
        regionLimits.push({
          region: reg.code,
          status: pct !== null && pct * lim.acid_factor > lim.max_pct ? 'exceeds' : 'ok',
          max_pct: lim.max_pct,
          max_as_is: maxAsIs,
          basis: lim.basis,
          ref: lim.ref,
          note: lim.note,
        })
      } else if (isPreservative || hasAnyLimit) {
        regionLimits.push({
          region: reg.code,
          status: reg.limits_status === 'no_positive_list' ? 'no_limit' : reg.limits_status === 'verified' && isPreservative ? 'not_listed' : 'unverified',
          max_pct: null,
          max_as_is: null,
          basis: null,
          ref: null,
          note: null,
        })
      }
    }
    const capped = regionLimits.filter((r) => r.max_as_is !== null).map((r) => r.max_as_is!)
    const strictest = capped.length ? Math.min(...capped) : null

    const tmin = ing.typical_use_min !== null ? Number(ing.typical_use_min) : null
    const tmax = ing.typical_use_max !== null ? Number(ing.typical_use_max) : null
    let typical: AnalyzedItem['typical'] = null
    if (pct !== null && tmin !== null && tmax !== null) typical = pct < tmin ? 'below' : pct > tmax ? 'above' : 'in'
    let suggested: AnalyzedItem['suggested'] = null
    if (tmin !== null && tmax !== null) {
      const hi = strictest !== null ? Math.min(tmax, strictest) : tmax
      suggested = { min: Math.min(tmin, hi), max: hi }
    } else if (strictest !== null) suggested = { min: 0, max: strictest }

    const guide = guides.find((g) => g.ingredient_id === id) ?? null
    let phStatus: AnalyzedItem['ph'] = null
    if (guide && ph !== null && (guide.ph_min !== null || guide.ph_max !== null)) {
      phStatus = (guide.ph_min === null || ph >= Number(guide.ph_min)) && (guide.ph_max === null || ph <= Number(guide.ph_max)) ? 'ok' : 'outside'
    }
    const pairs = guide?.pairs_with ?? []

    items.push({
      line,
      ing,
      pct,
      limits: regionLimits,
      strictest,
      typical,
      suggested,
      effects: effects
        .filter((e) => e.ingredient_id === id)
        .sort((a, b) => a.position - b.position)
        .map((e) => ({ ...e, inRange: pct === null ? null : pct >= Number(e.min_pct) && pct <= Number(e.max_pct) })),
      guide,
      ph: phStatus,
      pairsPresent: pairs.filter((p) => presentIds.has(p)),
      pairsMissing: pairs.filter((p) => !presentIds.has(p)),
      coverage: coverage.find((c) => c.ingredient_id === id) ?? null,
      labelAllergens: ing.allergens.filter((a) => !FOOD_ALLERGENS.has(a)),
    })
  }

  // ---- Kiểm tra cấp công thức
  const checks: FormulaCheck[] = []
  const withPct = items.filter((i) => i.pct !== null)
  const allPct = lines.length > 0 && lines.every((l) => l.pct !== null)
  if (allPct) {
    const total = round(lines.reduce((s, l) => s + (l.pct ?? 0), 0))
    if (Math.abs(total - 100) <= 0.5) checks.push({ level: 'ok', text: `Tổng tỷ lệ ${fmtPct(total)}.` })
    else checks.push({ level: 'warn', text: `Tổng tỷ lệ là ${fmtPct(total)}, chưa bằng 100%. Kiểm tra lại hoặc điều chỉnh phần nước.` })
  } else if (withPct.length === 0) {
    checks.push({ level: 'info', text: 'Chưa có tỷ lệ %: chỉ hiển thị giới hạn và khoảng đề xuất, chưa đánh giá đạt hay không.' })
  }

  const hasWater = items.some((i) => i.ing.phase_hint === 'water' && i.ing.functions.includes('solvent'))
  const covered = new Set(items.flatMap((i) => i.coverage?.covers ?? []))
  const preservatives = items.filter((i) => i.ing.functions.includes('preservative'))
  if (hasWater) {
    if (preservatives.length === 0) checks.push({ level: 'fail', text: 'Công thức có nước nhưng chưa có chất bảo quản.' })
    else if (!covered.has('bacteria') || !covered.has('fungi'))
      checks.push({
        level: 'fail',
        text: `Hệ bảo quản chưa phủ đủ: thiếu chống ${!covered.has('bacteria') ? 'vi khuẩn' : 'nấm men / nấm mốc'}. Công thức có nước cần phủ cả hai.`,
      })
    else checks.push({ level: 'ok', text: 'Hệ bảo quản phủ cả vi khuẩn và nấm (cần xác nhận bằng thử hiệu lực bảo quản).' })
  } else if (preservatives.length === 0 && items.length > 0) {
    checks.push({ level: 'info', text: 'Không thấy pha nước: sản phẩm khan có thể không cần chất bảo quản nếu không tiếp xúc nước khi dùng.' })
  }

  let phWindow: AnalysisResult['phWindow'] = null
  const ranged = items.filter((i) => i.guide && (i.guide.ph_min !== null || i.guide.ph_max !== null))
  if (ranged.length) {
    const lo = Math.max(...ranged.map((i) => (i.guide!.ph_min !== null ? Number(i.guide!.ph_min) : 0)))
    const hi = Math.min(...ranged.map((i) => (i.guide!.ph_max !== null ? Number(i.guide!.ph_max) : 14)))
    if (lo <= hi) {
      phWindow = { min: lo, max: hi }
      if (ph === null) checks.push({ level: 'info', text: `Khoảng pH phù hợp với mọi thành phần có dữ liệu: ${lo}–${hi}.` })
    } else {
      checks.push({
        level: 'fail',
        text: `Các thành phần đòi khoảng pH không giao nhau (cần ≥ ${lo} nhưng ≤ ${hi}). Cân nhắc đổi chất bảo quản hoặc hoạt chất.`,
      })
    }
  }
  const phOut = items.filter((i) => i.ph === 'outside')
  if (ph !== null) {
    if (phOut.length) checks.push({ level: 'fail', text: `pH ${ph} nằm ngoài khoảng hiệu quả của: ${phOut.map((i) => i.ing.inci_name).join(', ')}.` })
    else if (ranged.length) checks.push({ level: 'ok', text: `pH ${ph} phù hợp với các thành phần có dữ liệu pH.` })
  }

  // ---- Mỹ phẩm chức năng Hàn Quốc
  let kr: KrResult | null = null
  if (input.kr) {
    const krIdx = new Map<string, KrActive[]>()
    const add = (n: string, a: KrActive) => {
      const k = normalize(n)
      krIdx.set(k, [...(krIdx.get(k) ?? []), a])
    }
    for (const a of input.kr) for (const n of [a.inci_name, ...a.aliases]) add(n, a)
    const hits: KrHit[] = []
    const consumed = new Set<ParsedLine>()
    const seen = new Set<string>()
    const pushHits = (name: string, pct: number | null, actives: KrActive[]) => {
      for (const a of actives) {
        if (seen.has(a.id)) continue
        seen.add(a.id)
        hits.push(krHit(a, name, pct, productType))
      }
    }
    for (const it of items) {
      const byIng = input.kr.filter((a) => a.ingredient_id === it.ing.id)
      const byName = krIdx.get(normalize(it.ing.inci_name)) ?? krIdx.get(normalize(it.line.name)) ?? []
      pushHits(it.ing.inci_name, it.pct, [...byIng, ...byName])
    }
    for (const u of unknown) {
      const m = krIdx.get(normalize(u.name))
      if (m) {
        consumed.add(u)
        pushHits(u.name, u.pct, m)
      }
    }
    if (consumed.size) unknown.splice(0, unknown.length, ...unknown.filter((u) => !consumed.has(u)))
    hits.sort((a, b) => KR_CATEGORY_CODES.indexOf(a.active.category) - KR_CATEGORY_CODES.indexOf(b.active.category) || a.active.position - b.active.position)
    kr = { hits, claims: (input.claims ?? []).map((c) => krClaim(c, hits.filter((h) => h.active.category === c), productType)) }
  }

  // Danh mục INCI tham chiếu: nhận diện tên còn lại (chức năng, phụ lục EU, chất gây dị ứng hương liệu)
  const catalog: CatalogHit[] = []
  if (input.catalog?.length && unknown.length) {
    const byKey = new Map(input.catalog.map((e) => [e.inci_key, e]))
    const threshold = productType === 'rinse_off' ? 0.01 : 0.001
    const rest: ParsedLine[] = []
    for (const u of unknown) {
      const e = matchCatalog(byKey, u.name)
      if (e)
        catalog.push({
          line: u,
          entry: e,
          allergenLabel: e.is_fragrance_allergen && (u.pct === null || u.pct > threshold),
          eu: evalEu(e.eu ?? [], u.pct, productType),
          usage: null,
        })
      else rest.push(u)
    }
    unknown.splice(0, unknown.length, ...rest)
    const gByKey = new Map((input.catalogGuides ?? []).map((g) => [g.inci_key, g]))
    for (const c of catalog) c.usage = catalogUsage(c.entry, gByKey.get(c.entry.inci_key), c.eu, c.line.pct, ph)
    // Chất bảo quản nhận diện qua danh mục: không còn là "chưa có chất bảo quản", nhưng chưa có dữ liệu phổ bảo quản
    const catPres = catalog.filter((c) => c.entry.functions.includes('preservative') && !c.eu.some((x) => x.status === 'prohibited' || x.status === 'not_allowed'))
    if (catPres.length) {
      const names = catPres.map((c) => c.entry.inci_name).join(', ')
      const i = checks.findIndex((c) => c.text === 'Công thức có nước nhưng chưa có chất bảo quản.')
      if (i >= 0) checks[i] = { level: 'warn', text: `Chất bảo quản nhận diện qua danh mục: ${names}. Chưa có dữ liệu phổ bảo quản (vi khuẩn, nấm) cho các chất này: kiểm tra tài liệu nhà cung cấp và thử hiệu lực bảo quản.` }
      else if (checks.some((c) => c.text.startsWith('Hệ bảo quản chưa phủ đủ')))
        checks.push({ level: 'info', text: `Ngoài thư viện còn có chất bảo quản trong danh mục: ${names}; phổ bảo quản của chúng chưa được tính vào đánh giá trên.` })
    }
    const phOff = catalog.filter((c) => c.usage?.phOk === false).map((c) => c.entry.inci_name)
    if (phOff.length) checks.push({ level: 'warn', text: `pH công thức nằm ngoài khoảng hiệu quả của: ${phOff.join(', ')}.` })
    if (catalog.length)
      checks.push({
        level: 'info',
        text: `${catalog.length} thành phần nhận diện qua danh mục INCI (CosIng): có chức năng, quy định EU theo các Phụ lục II–VI và khoảng dùng phổ biến; giới hạn của khu vực khác EU chưa có dữ liệu, hãy đối chiếu văn bản gốc.`,
      })
    const euBinding = regions.some((r) => r.limit_jurisdictions.includes('EU'))
    const pre = euBinding ? '' : 'Tham chiếu EU (khu vực bạn chọn chưa có dữ liệu riêng cho chất này): '
    const over = catalog.flatMap((c) =>
      c.eu.filter((x) => x.status === 'exceeds').map((x) => ({ c, x })),
    )
    if (over.length)
      checks.push({
        level: euBinding && over.some(({ x }) => x.rule.basis === 'as_is') ? 'fail' : 'warn',
        text: `${pre ? pre + 'vượt' : 'Vượt'} mức tối đa của EU: ${over
          .map(({ c, x }) => `${c.entry.inci_name} ${fmtPct(c.line.pct)} > ${fmtPct(Number(x.rule.max_pct))}${x.rule.basis === 'as_acid' ? ' (tính theo axit)' : ''} (Phụ lục ${x.rule.annex}/${x.rule.ref}${x.rule.part ? ` ${x.rule.part}` : ''})`)
          .join('; ')}.`,
      })
    const notAllowed = catalog.filter((c) => c.eu.some((x) => x.status === 'not_allowed')).map((c) => c.entry.inci_name)
    if (notAllowed.length)
      checks.push({
        level: euBinding ? 'fail' : 'warn',
        text: `${pre ? pre + 'không' : 'Không'} được phép dùng cho ${productType === 'rinse_off' ? 'sản phẩm rửa trôi' : 'sản phẩm lưu trên da'} theo Phụ lục V/VI của EU: ${notAllowed.join(', ')}.`,
      })
    const bannedHits = annexIIHazards(catalog)
    if (bannedHits.length)
      checks.push({
        level: bannedHits.some((h) => h.level === 'fail') ? 'fail' : 'warn',
        text: `${pre ? pre + 'có' : 'Có'} chất trong Phụ lục II (danh mục chất cấm) của EU: ${bannedHits.map((h) => h.names[0]).join(', ')}. Xem mục "Chất cấm và phối hợp tạo chất cấm".`,
      })
    const allergens = catalog.filter((c) => c.allergenLabel).map((c) => c.entry.inci_name)
    if (allergens.length)
      checks.push({
        level: 'warn',
        text: `Chất gây dị ứng hương liệu phải ghi tên trên nhãn tại EU khi vượt ${productType === 'rinse_off' ? '0,01' : '0,001'}%: ${allergens.join(', ')}.`,
      })
  }

  if (unknown.length) checks.push({ level: 'warn', text: `${unknown.length} tên INCI chưa có trong thư viện và danh mục, chưa được đánh giá.` })

  const combo = checkHazards(
    [
      ...items.map((it) => ({ name: it.ing.inci_name, pct: it.pct })),
      ...catalog.map((c) => ({ name: c.entry.inci_name, pct: c.line.pct, annexRefs: (c.entry.eu_annex_refs ?? '').split(/\s+/).filter(Boolean) })),
      ...unknown.map((u) => ({ name: u.name, pct: u.pct })),
    ],
    input.productType,
    ph,
  )
  // Hydroquinon, formaldehyd… đã có quy tắc riêng thì không báo thêm lần nữa
  const direct = new Set(combo.filter((h) => h.level === 'fail' && h.names.length === 1).flatMap((h) => h.names))
  const banned = libraryBans(items, input.catalog ?? [], productType, regions.some((r) => r.limit_jurisdictions.includes('EU'))).filter((h) => !direct.has(h.names[0]))
  const hazards = [...annexIIHazards(catalog), ...banned, ...combo].sort((a, b) => (a.level === b.level ? 0 : a.level === 'fail' ? -1 : 1))
  if (banned.length)
    checks.unshift({
      level: banned.some((h) => h.level === 'fail') ? 'fail' : 'warn',
      text: `Có chất bị cấm hoặc không được tự pha: ${banned.map((h) => h.names[0]).join(', ')}.`,
    })
  if (combo.length)
    checks.unshift({
      level: combo.some((h) => h.level === 'fail') ? 'fail' : 'warn',
      text: `Phát hiện ${combo.length} vấn đề phối hợp hoặc giới hạn cộng dồn: ${combo.map((h) => h.title).join('; ')}.`,
    })

  return { items, unknown, catalog, checks, phWindow, hasWater, kr, hazards }
}

export const fmtPct = (n: number | null | undefined) =>
  n === null || n === undefined ? '–' : `${String(Math.round(Number(n) * 10000) / 10000).replace('.', ',')}%`

function krHit(a: KrActive, name: string, pct: number | null, productType: 'leave_on' | 'rinse_off'): KrHit {
  if (a.exemption === 'spec_only') return { active: a, name, pct, value: pct, status: 'review' }
  if (pct === null) return { active: a, name, pct, value: null, status: 'no_pct' }
  const ug = IU_UG[normalize(a.inci_name)]
  const value = a.unit === 'iu_g' && ug ? Math.round((pct * 10000) / ug) : pct
  let status: KrHit['status'] = 'ok'
  const lo = a.min_value !== null ? Number(a.min_value) : null
  const hi = a.max_value !== null ? Number(a.max_value) : null
  const tol = a.unit === 'iu_g' ? 0.02 : 0 // làm tròn khi quy đổi IU
  if (a.category === 'uv') status = hi !== null && value > hi ? 'exceeds_max' : 'ok'
  else if (lo !== null && value < lo * (1 - tol)) status = 'below'
  else if (hi !== null && value > hi * (1 + tol)) status = 'above'
  if (status === 'ok' && a.category === 'acne' && productType !== 'rinse_off') status = 'review'
  return { active: a, name, pct, value, status }
}

function krClaim(c: KrCategory, hits: KrHit[], productType: 'leave_on' | 'rinse_off'): KrClaim {
  if (c === 'hair_loss')
    return {
      category: c,
      status: 'review',
      text: hits.length
        ? `Có ${hits.map((h) => h.active.name_vi).join(', ')} (nguyên liệu có tiêu chuẩn MFDS), nhưng công dụng giảm rụng tóc vẫn phải nộp hồ sơ thẩm định đầy đủ.`
        : 'Chưa có nguyên liệu giảm rụng tóc có tiêu chuẩn MFDS (dexpanthenol, biotin, L-menthol, zinc pyrithione). Công dụng này phải nộp hồ sơ thẩm định đầy đủ.',
    }
  if (!hits.length)
    return { category: c, status: 'missing', text: 'Chưa có hoạt chất nào trong danh mục miễn hồ sơ: muốn ghi công dụng này phải nộp hồ sơ thẩm định (dữ liệu an toàn và hiệu quả).' }
  if (c === 'uv') {
    const over = hits.filter((h) => h.status === 'exceeds_max')
    if (over.length) return { category: c, status: 'not_allowed', text: `Vượt nồng độ tối đa của Hàn Quốc: ${over.map((h) => h.active.inci_name).join(', ')}. Không được phép lưu hành.` }
    if (hits.some((h) => h.status === 'no_pct')) return { category: c, status: 'review', text: 'Cần nhập % của các chất lọc UV để đối chiếu mức tối đa.' }
    return { category: c, status: 'exempt', text: 'Các chất lọc UV đều trong mức tối đa của Phụ lục 4. Chỉ số SPF / PA ghi trên nhãn vẫn phải có kết quả đo; xác nhận yêu cầu hồ sơ với MFDS.' }
  }
  const ok = hits.filter((h) => h.status === 'ok')
  if (ok.length) {
    const formNote = productType === 'rinse_off' && c !== 'acne' ? ' Lưu ý: danh mục chỉ áp cho lotion, dung dịch, kem, mặt nạ giấy; sản phẩm rửa trôi phải thẩm định.' : ''
    return {
      category: c,
      status: formNote ? 'review' : 'exempt',
      text: `Đạt mức của Phụ lục 4 với ${ok.map((h) => h.active.inci_name).join(', ')}: có thể báo cáo thay vì nộp dữ liệu hiệu quả, nếu dạng sản phẩm và cách ghi công dụng đúng quy định.${formNote}`,
    }
  }
  if (hits.some((h) => h.status === 'no_pct')) return { category: c, status: 'review', text: 'Cần nhập % hoạt chất để đối chiếu mức của Phụ lục 4.' }
  if (c === 'acne' && hits.some((h) => h.status === 'review'))
    return { category: c, status: 'review', text: 'Axit salicylic 0,5% chỉ được miễn hồ sơ trong sản phẩm làm sạch rửa trôi; sản phẩm lưu trên da phải nộp hồ sơ thẩm định.' }
  const why = hits.map((h) => `${h.active.inci_name} ${h.status === 'below' ? 'dưới' : h.status === 'above' ? 'trên' : 'không đúng điều kiện của'} mức quy định`).join('; ')
  return { category: c, status: 'review', text: `${why}. Muốn ghi công dụng phải điều chỉnh về đúng mức hoặc nộp hồ sơ thẩm định.` }
}

export const fmtKr = (a: KrActive) => {
  const u = a.unit === 'iu_g' ? ' IU/g' : '%'
  const f = (n: number) => String(Number(n)).replace('.', ',')
  if (a.min_value === null && a.max_value === null) return 'Không có mức miễn hồ sơ'
  if (a.category === 'uv') return `Tối đa ${f(a.max_value!)}${u}`
  if (a.min_value !== null && a.max_value !== null && Number(a.min_value) !== Number(a.max_value)) return `${f(a.min_value)}–${f(a.max_value)}${u}`
  return `${f((a.min_value ?? a.max_value)!)}${u}`
}
