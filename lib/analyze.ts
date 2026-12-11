/**
 * "Pháp lý và chức năng": phân tích một công thức nhập theo tên INCI.
 * Hàm thuần (không gọi mạng) để trang máy chủ truyền dữ liệu vào và hiển thị kết quả.
 */
import type { LegalRegion } from './legal'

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

export type ParsedLine = { raw: string; name: string; pct: number | null }

export const MAX_LINES = 60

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
    if (m && m[1].trim()) {
      const pct = Number(m[2].replace(',', '.'))
      out.push({ raw: rawLine, name: cleanName(m[1]), pct: Number.isFinite(pct) && pct <= 100 ? pct : null })
    } else if (line.includes(',') && !/[0-9]%/.test(line)) {
      // Nhãn INCI dạng "Aqua, Glycerin, …" không có tỉ lệ
      for (const part of line.split(',')) if (part.trim()) out.push({ raw: part, name: cleanName(part), pct: null })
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

/** Bảng tra tên chuẩn hoá → id nguyên liệu (INCI, tên tiếng Anh, tên tiếng Việt, bí danh). */
export function buildIndex(ings: AnalyzeIngredient[]) {
  const idx = new Map<string, string>()
  for (const [k, v] of Object.entries(ALIASES)) if (ings.some((i) => i.id === v)) idx.set(k, v)
  for (const i of ings) {
    for (const n of [i.name_vi, i.name_en, i.inci_name]) if (n) idx.set(normalize(n), i.id)
    // "Aqua (Water)", "Aqua/Water"
    for (const part of i.inci_name.split(/[/()]/)) if (part.trim().length > 2 && !i.is_blend) idx.set(normalize(part), i.id)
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

export type FormulaCheck = { level: 'ok' | 'warn' | 'fail' | 'info'; text: string }

export type AnalysisResult = {
  items: AnalyzedItem[]
  unknown: ParsedLine[]
  checks: FormulaCheck[]
  phWindow: { min: number; max: number } | null
  hasWater: boolean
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
    if (Math.abs(total - 100) <= 0.5) checks.push({ level: 'ok', text: `Tổng tỉ lệ ${total}%.` })
    else checks.push({ level: 'warn', text: `Tổng tỉ lệ là ${total}%, chưa bằng 100%. Kiểm tra lại hoặc điều chỉnh phần nước.` })
  } else if (withPct.length === 0) {
    checks.push({ level: 'info', text: 'Chưa có tỉ lệ %: chỉ hiển thị giới hạn và khoảng đề xuất, chưa đánh giá đạt hay không.' })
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
    else checks.push({ level: 'ok', text: 'Hệ bảo quản phủ cả vi khuẩn và nấm (cần xác nhận bằng thử thách vi sinh).' })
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

  if (unknown.length) checks.push({ level: 'warn', text: `${unknown.length} tên INCI chưa có trong thư viện, chưa được đánh giá.` })

  return { items, unknown, checks, phWindow, hasWater }
}

export const fmtPct = (n: number | null | undefined) => (n === null || n === undefined ? '–' : `${String(round(Number(n))).replace('.', ',')}%`)
