import type { SupabaseClient } from '@supabase/supabase-js'
import { CATALOG_FN_VI, normalize, parseFormula } from './analyze'
import { loadAnalysis } from './analyze-load'
import { checkClaims, type ClaimItem, type ClaimRule } from './claims'
import { cleanLabel } from './clean-label'
import { decodeLabel, type DecodeInput, type DecodeResult, type DecodeRow } from './decode'
import { ING_FUNCTION } from './ingredients'
import { mergeRows, skinScores, skinVerdict, type LabData } from './lab'
import { labelInput, libraryCoverage, type LabelLine } from './label-optimize'
import { labelFlags, safetyScore, type CompareRow, type LabelReport } from './label-report'
import { regionName, type LegalRegion } from './legal'
import { keyIngredients } from './similar-recipes'
import { suggestProcess } from './suggest-process'
import { TRAY_MAX, trayString } from './tray'

export type ProductKind = 'leave_on' | 'rinse_off'

/** Một chất trong bảng giải mã */
export type ViewRow = {
  /** Thứ tự trên nhãn, tính từ 1 */
  pos: number
  /** Tên như ghi trên nhãn */
  name: string
  nameVi: string | null
  role: string
  source: 'library' | 'catalog' | 'unknown'
  /** Bảng thông tin của chất: thư viện → /ingredients/id, chỉ có trong danh mục → /giai-ma-nhan/inci/khoá */
  href: string | null
  ingId: string | null
  /** Tỷ lệ ghi sẵn trong bảng */
  stated: number | null
  /** Khoảng ước lượng từ thứ tự ghi nhãn; null khi bảng đã ghi sẵn tỷ lệ */
  est: DecodeRow | null
  belowOne: boolean
  /** Cảnh báo có nêu tên chất này */
  flags: LabelReport['flags']
}
export type OneLine = { at: number; text: string } | null
export type LabelView = Awaited<ReturnType<typeof buildView>>

const num = (v: unknown) => (v === null || v === undefined || v === '' ? null : Number(v))

/** Đọc một bảng thành phần, đối chiếu thư viện và danh mục, rồi dựng mọi phần của báo cáo. */
export async function buildView(
  supabase: SupabaseClient,
  lab: LabData,
  { text, productType, ph, regions, claim = '', rules = [] }: { text: string; productType: ProductKind; ph: number | null; regions: LegalRegion[]; claim?: string; rules?: ClaimRule[] },
) {
  const lines = parseFormula(cleanLabel(text))
  const { result, ingredients } = await loadAnalysis(supabase, lines, regions, productType, ph)
  const itemByLine = new Map(result.items.map((i) => [i.line, i]))
  // Chất ghi hai lần trên nhãn: dòng sau dùng chung kết quả với dòng đầu
  const itemByName = new Map(result.items.map((i) => [normalize(i.line.name), i]))
  const itemOf = (l: (typeof lines)[number]) => itemByLine.get(l) ?? itemByName.get(normalize(l.name))
  const catByLine = new Map(result.catalog.map((c) => [c.line, c]))

  // Vài chất ghi % ở giữa một nhãn thường ("Niacinamide 5%") thì vẫn là nhãn; đa số có % hoặc % không giảm dần thì là công thức
  const stated = lines.flatMap((l) => (l.pct === null ? [] : [l.pct]))
  const isFormula = stated.length > 0 && (stated.length * 2 > lines.length || stated.some((p, i) => i > 0 && p > stated[i - 1]))
  let decode: DecodeResult | null = null
  if (!isFormula && lines.length) {
    const input: DecodeInput[] = lines.map((l) => {
      const it = itemOf(l)
      const c = catByLine.get(l)
      const range = l.pct ? { min: l.pct, max: l.pct } : null
      if (it) {
        const max = num(it.ing.typical_use_max)
        return {
          name: l.name, min: num(it.ing.typical_use_min), max, ...range,
          solvent: it.ing.functions.includes('solvent') && max === null, phAdjuster: it.ing.functions.includes('ph_adjuster'),
          marker: it.ing.is_one_percent_marker, colorant: it.ing.functions.includes('colorant'),
        }
      }
      if (c)
        return {
          name: l.name, min: c.usage?.min ?? null, max: c.usage?.max ?? null, ...range,
          solvent: c.entry.inci_key === 'aqua', phAdjuster: !c.usage && c.entry.functions.includes('buffering'), colorant: c.entry.functions.includes('cosmetic-colorant'),
        }
      return { name: l.name, min: null, max: null, ...range }
    })
    decode = decodeLabel(input, lines.findLastIndex((l) => l.pct !== null && l.pct > 1))
  }
  const pctOf = (i: number) => lines[i].pct ?? decode?.rows[i].est ?? null

  const flags = labelFlags(result, regions[0]?.name_vi ?? regionName('VN'))
  let rows: ViewRow[] = lines.map((l, i) => {
    const it = itemOf(l)
    const c = catByLine.get(l)
    const names = new Set([it?.ing.inci_name, it?.ing.name_vi, c?.entry.inci_name, l.name])
    const p = pctOf(i)
    return {
      pos: i + 1,
      name: l.name,
      nameVi: it?.ing.name_vi ?? null,
      role: it
        ? it.ing.functions.map((f) => ING_FUNCTION[f] ?? f).slice(0, 2).join(', ')
        : c ? c.usage?.role ?? c.entry.functions.map((f) => CATALOG_FN_VI[f] ?? f).slice(0, 2).join(', ') : '',
      source: it ? 'library' : c ? 'catalog' : 'unknown',
      href: it ? `/ingredients/${it.ing.id}` : c ? `/giai-ma-nhan/inci/${c.entry.inci_key}` : null,
      ingId: it?.ing.id ?? null,
      stated: l.pct,
      est: decode?.rows[i] ?? null,
      belowOne: decode ? i >= decode.oneLine : p !== null && p <= 1,
      flags: flags.filter((f) => f.names.some((n) => names.has(n))),
    }
  })
  let oneLine: OneLine = null
  if (decode) {
    if (decode.basis)
      oneLine = {
        at: decode.oneLine,
        text: decode.basis === 'marker'
          ? `${rows[decode.oneLine].name} hầu như luôn dùng không quá 1%, nên các chất ghi sau nó cũng không quá 1% và có thể theo thứ tự bất kỳ.`
          : 'Suy từ liều thường dùng: các chất bên dưới thường không quá 1% và có thể ghi theo thứ tự bất kỳ.',
      }
  } else {
    // Công thức có sẵn tỷ lệ: xếp từ cao xuống thấp, chất không ghi tỷ lệ để cuối
    rows = rows.sort((a, b) => (b.stated ?? -1) - (a.stated ?? -1))
    const at = rows.findIndex((r) => r.stated === null || r.stated <= 1)
    if (at > 0 && rows[at].stated !== null) oneLine = { at, text: 'Theo tỷ lệ ghi trong bảng: các chất bên dưới từ 1% trở xuống.' }
  }

  const claimItems: ClaimItem[] = lines.map((l, i) => {
    const it = itemOf(l)
    const c = catByLine.get(l)
    return {
      name: it?.ing.inci_name ?? c?.entry.inci_name ?? l.name,
      aliases: it ? [it.ing.name_vi, it.ing.name_en ?? ''].filter(Boolean) : [],
      pct: pctOf(i),
      functions: it?.ing.functions ?? c?.entry.functions ?? [],
      ingredientId: it?.ing.id ?? null,
      typicalMin: it ? num(it.ing.typical_use_min) : c?.usage?.min ?? null,
    }
  })
  const claims = claim.trim() ? checkClaims(claim, rules, claimItems) : []

  const known = lines.flatMap((l, i) => {
    const it = itemOf(l)
    const p = pctOf(i)
    return it && p !== null && p > 0 ? [{ key: String(i), id: it.ing.id, pct: p }] : []
  })
  const q = new URLSearchParams({ src: 'decode', f: known.map((k) => `${k.id.replace(/^ing_/, '')}:${Math.round(k.pct * 100) / 100}`).join(','), pt: productType })
  if (ph !== null) q.set('ph', String(ph))

  // Cùng dữ liệu với phòng pha chế, để vẽ cấu trúc, kết cấu và tương tác
  const labelLines: LabelLine[] = lines.map((l, i) => {
    const it = itemOf(l)
    const c = catByLine.get(l)
    return {
      ingId: it?.ing.id ?? null,
      inciKey: c?.entry.inci_key ?? null,
      name: it?.ing.name_vi ?? c?.entry.inci_name ?? l.name,
      pct: pctOf(i),
      functions: it?.ing.functions ?? c?.entry.functions ?? [],
      phase_hint: it?.ing.phase_hint ?? null,
      typical_min: it ? num(it.ing.typical_use_min) : c?.usage?.min ?? null,
      typical_max: it ? num(it.ing.typical_use_max) : c?.usage?.max ?? null,
    }
  })

  // Cách làm gợi ý từ các chất trên nhãn và tỷ lệ (thật hoặc ước lượng)
  const process = lines.length
    ? suggestProcess({
        items: lines.map((l, i) => {
          const it = itemOf(l)
          const c = catByLine.get(l)
          return { name: it?.ing.inci_name ?? c?.entry.inci_name ?? l.name, label: l.name, pct: pctOf(i), phase: it?.ing.phase_hint ?? null, functions: it?.ing.functions ?? c?.entry.functions ?? [] }
        }),
        productType,
        phMin: ph,
        phMax: ph,
      })
    : null

  const inLibrary = [...new Map(lines.flatMap((l) => itemOf(l)?.ing ?? []).map((i) => [i.id, i])).values()]
  const report: LabelReport = {
    flags,
    safety: safetyScore(result, flags),
    skin: skinScores(mergeRows(known, lab), lab, productType, ph).map((s) => ({
      skin_type: s.skin_type,
      score: s.score,
      verdict: skinVerdict(s.score),
      pros: s.contributions.filter((c) => c.pts >= 1.5),
      cons: s.contributions.filter((c) => c.pts <= -1.5).reverse(),
    })),
  }

  return {
    result,
    report,
    rows,
    oneLine,
    estimated: decode !== null,
    optInput: labelInput(labelLines, productType, ph),
    coverage: libraryCoverage(labelLines),
    process,
    processNames: lines.map((l) => l.name),
    processPcts: lines.map((_, i) => pctOf(i)),
    keyIds: keyIngredients(inLibrary),
    nameById: Object.fromEntries(inLibrary.map((i) => [i.id, i.name_vi])) as Record<string, string>,
    claims,
    labRows: known.length,
    banned: result.hazards.some((h) => h.level === 'fail'),
    labHref: `/lab?${q.toString()}`,
    // Khay chỉ lấy tên chất (không lấy tỷ lệ ước lượng) để người dùng tự dựng lại từ liều khởi điểm
    trayHref: `/ingredients?tray=${trayString(inLibrary.map((i) => i.id).filter((id) => id !== 'ing_aqua').slice(0, TRAY_MAX))}#khay`,
    inciById: Object.fromEntries(ingredients.map((i) => [i.id, i.inci_name])),
  }
}

/** Các chất của một nhãn, để ghép với nhãn khác */
export const compareRows = (v: LabelView): CompareRow[] =>
  [...v.rows].sort((a, b) => a.pos - b.pos).map((r) => ({ key: r.ingId ?? r.href ?? normalize(r.name), name: r.name, nameVi: r.nameVi, pct: r.stated ?? r.est?.est ?? null, stated: r.stated !== null }))
