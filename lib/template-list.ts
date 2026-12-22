import { FORMULA_TEMPLATES, TEMPLATE_CATEGORIES, type FormulaTemplate, type TemplateCategory } from './formula-templates'

export const TEMPLATE_CATEGORY_KEYS = Object.keys(TEMPLATE_CATEGORIES) as TemplateCategory[]

/** Công thức ý tưởng dành cho gói Pro, nằm ở thẻ Công thức Pro của trang công thức */
export const isProTemplate = (t: FormulaTemplate) => !!t.idea && !t.notRecommended
export const PRO_TEMPLATES = FORMULA_TEMPLATES.filter(isProTemplate)
/** Mẫu mở và cảnh báo, nằm ở trang Mẫu công thức */
export const OPEN_TEMPLATES = FORMULA_TEMPLATES.filter((t) => !isProTemplate(t))

export const templateCategory = (v?: string) => (TEMPLATE_CATEGORY_KEYS.includes(v as TemplateCategory) ? (v as TemplateCategory) : null)

/** Bỏ dấu tiếng Việt để tìm "kem nen" vẫn ra "kem nền" */
const fold = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase()

/** Tìm theo tên và tóm tắt, không dấu. Khớp nguyên cụm trước ("kem nền"); không có mẫu nào thì mới khớp từng từ. */
export function searchTemplates(list: FormulaTemplate[], q: string) {
  const needle = fold(q.trim()).replace(/\s+/g, ' ')
  if (!needle) return list
  const hay = (t: FormulaTemplate) => fold(`${t.name} ${t.summary}`)
  const exact = list.filter((t) => hay(t).includes(needle))
  if (exact.length) return exact
  const words = needle.split(' ')
  return list.filter((t) => words.every((w) => hay(t).includes(w)))
}

/** Đường dẫn tới thẻ Công thức Pro, giữ loại sản phẩm và từ khoá đang xem */
export function proTemplatesHref(p: { loai?: string | null; q?: string } = {}) {
  const s = new URLSearchParams({ tab: 'pro' })
  if (p.loai) s.set('loai', p.loai)
  if (p.q) s.set('q', p.q)
  return `/?${s}#cong-thuc-pro`
}
