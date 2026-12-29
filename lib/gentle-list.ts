import { templateBySlug, type FormulaTemplate, type TemplateCategory } from './formula-templates.ts'
import { ALREADY_GENTLE, GENTLE_FORMULAS, type GentleFormula, type GentleItem } from './gentle-formulas.ts'
import type { TemplateFilters } from './template-filters.ts'
import { TEMPLATE_CATEGORY_KEYS, isProTemplate, searchTemplates } from './template-list.ts'
import { foldName } from './ingredient-names.ts'
import { vialShape, type VialShape } from './vial.ts'

/** Danh sách Công thức dịu nhẹ: 57 bản riêng, cùng những mẫu vốn đã dịu. Kiểm thử: scripts/check-gentle-formulas.mts. */

export const gentleBySlug = (slug: string) => GENTLE_FORMULAS.find((g) => g.slug === slug) ?? null
export const baseTemplate = (g: GentleFormula): FormulaTemplate | null => ('template' in g.from ? templateBySlug(g.from.template) : null)
/** Bản dịu nhẹ của một Công thức Pro cũng chỉ thành viên Pro xem được */
export const isProGentle = (g: GentleFormula) => { const t = baseTemplate(g); return !!t && isProTemplate(t) }
export const OPEN_GENTLE = GENTLE_FORMULAS.filter((g) => !isProGentle(g))
/** Bản dịu nhẹ dựng từ một mẫu, để trang mẫu dẫn sang */
export const gentleOf = (template: string) => GENTLE_FORMULAS.filter((g) => 'template' in g.from && g.from.template === template)

export const gentleItems = (g: GentleFormula): GentleItem[] => g.phases.flatMap((p) => p.items)
/** Tỷ lệ của từng chất thật (dung dịch pha sẵn đã quy đổi) */
export const gentleRows = (g: GentleFormula) => (g.lab ?? gentleItems(g)).map(([id, pct]) => ({ id, pct }))
export const gentleShape = (g: GentleFormula): VialShape => {
  const name = foldName(g.name)
  if (/^(phan|bot)\b/.test(name)) return 'tin'
  if (/^son\b/.test(name)) return 'stick'
  return vialShape(g.name, '', g.productType === 'rinse_off')
}

const LAB_CATEGORY: Partial<Record<TemplateCategory, string>> = { moi: 'lip_care', toc: 'hair_care', 'duong-the': 'body_care' }
export function gentleLabHref(g: GentleFormula) {
  const u = new URLSearchParams({ src: 'template', f: gentleRows(g).map((r) => `${r.id.replace(/^ing_/, '')}:${r.pct}`).join(','), pt: g.productType, cat: LAB_CATEGORY[g.category] ?? 'face_care' })
  if (g.ph) u.set('ph', String(Math.round(((g.ph[0] + g.ph[1]) / 2) * 10) / 10))
  return `/lab?${u}`
}

export type GentleEntry = { slug: string; name: string; summary: string; category: TemplateCategory; pro: boolean } & ({ gentle: GentleFormula } | { template: FormulaTemplate })
/** Công thức mở đứng trước, Công thức Pro đứng sau */
export const GENTLE_LIST: GentleEntry[] = [
  ...GENTLE_FORMULAS.map((g) => ({ slug: g.slug, name: g.name, summary: g.summary, category: g.category, pro: isProGentle(g), gentle: g })),
  ...ALREADY_GENTLE.map((slug) => templateBySlug(slug)!).map((t) => ({ slug: t.slug, name: t.name, summary: t.summary, category: t.category, pro: isProTemplate(t), template: t })),
].sort((a, b) => Number(a.pro) - Number(b.pro) || TEMPLATE_CATEGORY_KEYS.indexOf(a.category) - TEMPLATE_CATEGORY_KEYS.indexOf(b.category))

export const filterGentle = (f: TemplateFilters) => searchTemplates(GENTLE_LIST.filter((x) => !f.loai || x.category === f.loai), f.q)

export const GENTLE_PATH = '/mau-cong-thuc/ban-diu'
