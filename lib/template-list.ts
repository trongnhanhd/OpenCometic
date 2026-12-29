import { FORMULA_TEMPLATES, TEMPLATE_CATEGORIES, type FormulaTemplate, type TemplateCategory } from './formula-templates.ts'
import { TEMPLATE_LEVELS, type TemplateFilters } from './template-filters.ts'

export const TEMPLATE_CATEGORY_KEYS = Object.keys(TEMPLATE_CATEGORIES) as TemplateCategory[]

/** Công thức ý tưởng dành cho gói Pro, nằm ở tab Công thức Pro của trang công thức */
export const isProTemplate = (t: FormulaTemplate) => !!t.idea && !t.notRecommended
export const PRO_TEMPLATES = FORMULA_TEMPLATES.filter(isProTemplate)
/** Mẫu mở và cảnh báo, nằm ở trang Mẫu công thức */
export const OPEN_TEMPLATES = FORMULA_TEMPLATES.filter((t) => !isProTemplate(t))

/** Bỏ dấu tiếng Việt để tìm "kem nen" vẫn ra "kem nền" */
const fold = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase()

/** Tìm theo tên và tóm tắt, không dấu. Khớp nguyên cụm trước ("kem nền"); không có mẫu nào thì mới khớp từng từ. */
export function searchTemplates<T extends { name: string; summary: string }>(list: T[], q: string): T[] {
  const needle = fold(q.trim()).replace(/\s+/g, ' ')
  if (!needle) return list
  const hay = (t: T) => fold(`${t.name} ${t.summary}`)
  const exact = list.filter((t) => hay(t).includes(needle))
  if (exact.length) return exact
  const words = needle.split(' ')
  return list.filter((t) => words.every((w) => hay(t).includes(w)))
}

/** Các mẫu khớp bộ lọc. Mẫu làm được đứng trước, loại không nên tự làm đứng sau. */
export function filterTemplates(list: FormulaTemplate[], f: TemplateFilters) {
  const found = searchTemplates(list.filter((t) => (!f.loai || t.category === f.loai)
    && (!f.muc || (!t.notRecommended && t.level === TEMPLATE_LEVELS[f.muc]))
    && (!f.xem || !!t.notRecommended === (f.xem === 'canh-bao'))), f.q)
  return [...found.filter((t) => !t.notRecommended), ...found.filter((t) => t.notRecommended)]
}
