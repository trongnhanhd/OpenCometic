/**
 * Công thức dịu nhẹ trong thư viện công thức ở trang chủ: đổi sang nhóm, độ khó, tính chất của thư viện, lọc và chấm hợp da cùng cách
 * với công thức trong cơ sở dữ liệu (lib/lab.ts chép lại cách chấm của SQL), rồi trộn vào danh sách theo đúng thứ tự đang xếp.
 * Chỉ gồm bản mở; bản dịu nhẹ của Công thức Pro nằm ở trang riêng. Kiểm thử: scripts/check-gentle-formulas.mts.
 */
import type { TemplateCategory } from './formula-templates.ts'
import type { GentleFormula } from './gentle-formulas.ts'
import { OPEN_GENTLE, baseTemplate, gentleRows } from './gentle-list.ts'
import { mergeRows, skinScores, traitsOf, type LabData, type Merged, type SkinType } from './lab.ts'
import type { LibraryFilters } from './library-filters.ts'
import { calculateLiveFormulaSkinMatch } from './live-skin-match.ts'
import { foldVi, plainPatterns } from './search.ts'
import { NO_SKIN_SCORE, type SkinMatch } from './skin.ts'
import type { ProfileInput } from './skin-research.ts'

const CATEGORY_OF: Record<TemplateCategory, string> = {
  'duong-mat': 'face_care', 'lam-sach': 'face_care', 'trang-diem-nen': 'face_care', 'trang-diem-mat': 'face_care', moi: 'lip_care', toc: 'hair_care',
  'duong-the': 'body_care', 'bao-ve': 'skin_care', massage: 'body_care', khac: 'other', 'thu-thuat': 'other',
}
export const gentleCategory = (g: GentleFormula) => CATEGORY_OF[g.category]

const LEVEL = { 'Dễ': 'beginner', 'Trung bình': 'intermediate', 'Nâng cao': 'advanced' } as const
/** Phải đun: bỏ qua "không đun" và lời dặn chờ nguội dưới một mức nhiệt */
export const needsHeat = (g: GentleFormula) => /đun|°C/i.test(g.steps.join(' ').replace(/không (cần )?đun|dưới \d+ °C/gi, ''))
/** Theo mẫu gốc; món không có mẫu gốc thì phải đun là Trung bình, chỉ khuấy là Dễ */
export const gentleDifficulty = (g: GentleFormula) => {
  const base = baseTemplate(g)
  return base ? LEVEL[base.level] : needsHeat(g) ? 'intermediate' : 'beginner'
}

/** Tính chất như bảng tags, suy ra từ thành phần và các bước. Khu vực pháp lý không suy ra: lọc theo khu vực thì không có bản dịu nhẹ nào. */
export function gentleTags(g: GentleFormula, items: Merged[]): string[] {
  const has = (f: string) => items.some((x) => x.ing.functions.includes(f))
  const allergen = (...a: string[]) => items.some((x) => x.ing.allergens.some((y) => a.includes(y)))
  const wet = !!g.ph, name = foldVi(g.name), category = gentleCategory(g)
  const tags: Record<string, boolean> = {
    fragrance_free: !allergen('fragrance') && !items.some((x) => traitsOf(x.ing).some((t) => t === 'fragrance' || t === 'essential_oil')),
    nut_free: !allergen('tree_nut', 'peanut'),
    vegan: items.every((x) => x.ing.is_vegan),
    contains_water: wet, anhydrous: !wet, preserved: has('preservative'), no_preservative_needed: !wet,
    beginner: gentleDifficulty(g) === 'beginner', cold_process: !needsHeat(g),
    hair: category === 'hair_care', body_only: category === 'body_care',
    surfactant: has('surfactant'), emulsion: wet && has('emulsifier') && needsHeat(g),
    gel: /\bgel\b/.test(name), toner: /^nuoc (duong|can bang|cap am)/.test(name),
  }
  return Object.keys(tags).filter((t) => tags[t])
}

export type GentleHit = { gentle: GentleFormula; /** Điểm theo loại da đang lọc hoặc làn da của người xem */ match: SkinMatch | null }

/**
 * Bản dịu nhẹ khớp bộ lọc của thư viện, xếp như thư viện. `data` rỗng (không đọc được nguyên liệu) thì vẫn tìm theo tên,
 * còn bộ lọc cần thành phần sẽ không cho ra bản nào thay vì đoán.
 */
export function filterGentleLibrary(f: LibraryFilters, data: LabData, viewer?: ProfileInput): GentleHit[] {
  if (f.kv.length) return []
  const words = plainPatterns(f.q).map((p) => p.replaceAll('%', '').split(' ').filter(Boolean))
  const known = data.ingredients.length > 0
  if (!known && (f.da || f.tag.length)) return []
  const out: GentleHit[] = []
  for (const g of OPEN_GENTLE) {
    const category = gentleCategory(g)
    if ((f.category && f.category !== category) || (f.difficulty && f.difficulty !== gentleDifficulty(g))) continue
    const items = known ? mergeRows(gentleRows(g).map((r) => ({ key: r.id, ...r })), data) : []
    const text = foldVi([g.name, g.summary, ...items.flatMap((x) => [x.ing.name_vi, x.ing.name_en ?? '', x.ing.inci])].join(' '))
    if (f.q && !words.some((w) => w.every((x) => text.includes(x)))) continue
    if (f.tag.length) {
      const tags = gentleTags(g, items)
      if (!f.tag.every((t) => tags.includes(t))) continue
    }
    const ph = g.ph ? (g.ph[0] + g.ph[1]) / 2 : null
    let match: SkinMatch | null = null
    if (f.da) {
      const s = NO_SKIN_SCORE.includes(category) ? undefined : skinScores(items, data, g.productType, ph).find((x) => x.skin_type === (f.da as SkinType))
      if (!s || s.score < 50) continue
      match = { score: s.score, warning: null }
    }
    if (viewer && known) {
      const m = calculateLiveFormulaSkinMatch(items, viewer, { data, productType: g.productType, ph, category })
      match = { score: m.score, warning: m.warning }
    }
    out.push({ gentle: g, match })
  }
  const byName = (a: GentleHit, b: GentleHit) => a.gentle.name.localeCompare(b.gentle.name, 'vi')
  return out.sort(sortsBySkin(f) ? (a, b) => (b.match?.score ?? -1) - (a.match?.score ?? -1) || byName(a, b) : byName)
}

/** Danh sách đang xếp theo điểm hợp da: chọn xếp theo da, hoặc đang lọc một loại da mà không chọn xếp theo ★ */
export const sortsBySkin = (f: LibraryFilters) => f.sort === 'da' || (!!f.da && f.sort !== 'diem')

/** Trộn hai danh sách đã xếp sẵn, giữ nguyên thứ tự trong từng danh sách. `before`: phần tử của `b` đứng trước phần tử của `a` */
export function mergeSorted<A, B>(a: A[], b: B[], before: (b: B, a: A) => boolean): (A | B)[] {
  const out: (A | B)[] = []
  let j = 0
  for (const x of a) {
    while (j < b.length && before(b[j], x)) out.push(b[j++])
    out.push(x)
  }
  return [...out, ...b.slice(j)]
}
