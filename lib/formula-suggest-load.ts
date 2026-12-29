import type { SuggestSource } from './formula-suggest'
import { FORMULA_TEMPLATES, starterRows, type TemplateCategory } from './formula-templates'
import { GENTLE_FORMULAS } from './gentle-formulas'
import { GENTLE_PATH, gentleRows, isProGentle } from './gentle-list'
import { sharedCache } from './shared-cache'
import { createPublicClient } from './supabase/server'
import { isProTemplate } from './template-list'

/** Loại mẫu ứng với nhóm sản phẩm nào của Phòng pha chế */
const CATS: Partial<Record<TemplateCategory, string[]>> = {
  'duong-mat': ['face_care', 'skin_care'],
  'lam-sach': ['face_care', 'skin_care', 'body_care'],
  'trang-diem-nen': [], 'trang-diem-mat': [],
  moi: ['lip_care'],
  toc: ['hair_care'],
  'duong-the': ['body_care', 'skin_care'],
  'bao-ve': ['body_care', 'skin_care'],
  massage: ['body_care'],
}
/** Sữa tắm, nước rửa tay cũng thuộc loại làm sạch nhưng không dùng cho mặt, và ngược lại */
const BODY_WASH = /(tắm|rửa tay|rửa chân|gội|khử mùi)/i
const FACE_WASH = /(mặt|tẩy trang)/i
const catsOf = (category: TemplateCategory, name: string) => (CATS[category] ?? []).filter((c) =>
  category !== 'lam-sach' || (c === 'body_care' ? !FACE_WASH.test(name) : !BODY_WASH.test(name)))
const mid = (r: [number, number] | null) => (r ? Math.round(((r[0] + r[1]) / 2) * 10) / 10 : null)

const OWN: SuggestSource[] = [
  ...FORMULA_TEMPLATES.filter((t) => !t.notRecommended && t.starter.length).map((t): SuggestSource => {
    const pro = isProTemplate(t)
    return { kind: pro ? 'pro' : 'open', name: t.name, href: `/mau-cong-thuc/${t.slug}`, cats: catsOf(t.category, t.name), pt: t.productType, ph: mid(t.ph), rows: starterRows(t), pro }
  }),
  ...GENTLE_FORMULAS.map((g): SuggestSource => ({
    kind: 'gentle', name: g.name, href: `${GENTLE_PATH}/${g.slug}`, cats: catsOf(g.category, g.name), pt: g.productType, ph: mid(g.ph), rows: gentleRows(g), pro: isProGentle(g),
  })),
]

/** Công thức mở đang đăng, đọc như khách nên không bao giờ có công thức bị giới hạn người xem */
const loadOpenRecipes = sharedCache(async (): Promise<SuggestSource[]> => {
  const { data, error } = await createPublicClient().from('recipes')
    .select('slug, title_vi, category, product_type, ph_min, ph_max, recipe_items(percentage, ingredient_id)')
    .eq('status', 'published').eq('visibility', 'public').order('slug').limit(500)
  if (error) throw new Error(error.message)
  return data.map((r): SuggestSource => {
    const ph = [r.ph_min ?? r.ph_max, r.ph_max ?? r.ph_min].map((x) => (x == null ? null : Number(x)))
    const sum = new Map<string, number>()
    for (const i of r.recipe_items) if (Number(i.percentage) > 0) sum.set(i.ingredient_id, (sum.get(i.ingredient_id) ?? 0) + Number(i.percentage))
    return {
      kind: 'recipe', name: r.title_vi, href: `/recipes/${r.slug}`, cats: r.category === 'face_care' || r.category === 'skin_care' ? ['face_care', 'skin_care'] : [r.category],
      pt: r.product_type === 'rinse_off' ? 'rinse_off' : 'leave_on', ph: ph[0] == null || ph[1] == null ? null : mid([ph[0], ph[1]]),
      rows: [...sum].map(([id, pct]) => ({ id, pct })), pro: false,
    }
  })
}, ['formula-suggest-recipes-1'], { revalidate: 300, tags: ['recipes'] })

export async function loadSuggestSources(): Promise<SuggestSource[]> {
  // Không đọc được thư viện thì vẫn còn công thức của trang
  const recipes = await loadOpenRecipes().catch((e) => { console.error(e); return [] as SuggestSource[] })
  return [...OWN, ...recipes]
}
