import { unstable_cache } from 'next/cache'
import { templateBySlug } from '../formula-templates'
import { createPublicClient } from '../supabase/server'
import { templateArt, templateShape } from '../template-art'
import { loadTemplateIngredients } from '../template-load'
import { TEMPLATE_PLANT } from '../tile-icons'
import { vialShape, type VialShape } from '../vial'
import { loadVials, type VialArt } from '../vial-load'
import type { Post } from './types'

export type RecipeLink = { id: string; slug: string; title_vi: string; category: string; product_type: string; difficulty: string }
export type IngredientLink = { id: string; name_vi: string; inci_name: string; typical_use_min: number | null; typical_use_max: number | null }
/** Hình lọ của một công thức hoặc một mẫu, kèm tên và đường dẫn tới nơi lấy hình */
export type Art = VialArt & { shape: VialShape; cat: string; name: string; href: string }

// Chỉ đọc nội dung công khai bằng quyền khách, giống nhau với mọi người xem nên lưu đệm chung. Lỗi thì không được lưu đệm.
const recipes = unstable_cache(async (slugs: string[]): Promise<RecipeLink[]> => {
  const { data, error } = await createPublicClient().from('recipes').select('id, slug, title_vi, category, product_type, difficulty').eq('status', 'published').eq('visibility', 'public').in('slug', slugs)
  if (error) throw new Error(error.message)
  return data
}, ['blog-recipes'], { revalidate: 300, tags: ['recipes'] })

const ingredients = unstable_cache(async (ids: string[]): Promise<IngredientLink[]> => {
  const { data, error } = await createPublicClient().from('ingredients').select('id, name_vi, inci_name, typical_use_min, typical_use_max').eq('status', 'approved').in('id', ids)
  if (error) throw new Error(error.message)
  return data
}, ['blog-ingredients'], { revalidate: 3600, tags: ['ingredients'] })

/** Theo đúng thứ tự trong bài; mục đã gỡ khỏi thư viện thì bỏ qua, lỗi mạng thì bài vẫn đọc được */
async function pick<T>(keys: string[], read: (keys: string[]) => Promise<T[]>, keyOf: (x: T) => string): Promise<T[]> {
  if (!keys.length) return []
  try {
    const found = new Map((await read([...new Set(keys)].sort())).map((x) => [keyOf(x), x]))
    return keys.flatMap((k) => found.get(k) ?? [])
  } catch (e) {
    console.error(e)
    return []
  }
}
export const loadRecipeLinks = (slugs: string[]) => pick(slugs, recipes, (r) => r.slug)
export const loadIngredientLinks = (ids: string[]) => pick(ids, ingredients, (i) => i.id)

export async function recipeArts(list: RecipeLink[]): Promise<Record<string, Art>> {
  const vials = await loadVials(list.map((r) => r.id))
  return Object.fromEntries(list.map((r) => [r.slug, {
    ...(vials[r.id] ?? { layers: [], plants: [] }), shape: vialShape(r.title_vi, r.category, r.product_type === 'rinse_off'), cat: r.category, name: r.title_vi, href: `/recipes/${r.slug}`,
  }]))
}

export async function templateArts(slugs: string[]): Promise<Record<string, Art>> {
  if (!slugs.length) return {}
  const ings = await loadTemplateIngredients()
  return Object.fromEntries(slugs.flatMap((s) => {
    const t = templateBySlug(s)
    return t ? [[s, { ...templateArt(t, ings), shape: templateShape(t), cat: TEMPLATE_PLANT[t.category].cat, name: t.name, href: `/mau-cong-thuc/${s}` }]] : []
  }))
}

/** Hình đầu bài của nhiều bài, theo slug của bài */
export async function postArts(posts: Post[]): Promise<Record<string, Art>> {
  const [fromRecipes, fromTemplates] = await Promise.all([
    loadRecipeLinks(posts.flatMap((p) => ('recipe' in p.art ? [p.art.recipe] : []))).then(recipeArts),
    templateArts(posts.flatMap((p) => ('template' in p.art ? [p.art.template] : []))),
  ])
  return Object.fromEntries(posts.flatMap((p) => {
    const art = 'recipe' in p.art ? fromRecipes[p.art.recipe] : fromTemplates[p.art.template]
    return art ? [[p.slug, art]] : []
  }))
}
