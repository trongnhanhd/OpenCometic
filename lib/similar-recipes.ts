/** Công thức tự làm gần giống sản phẩm vừa phân tích (hàm match_similar_recipes trong cơ sở dữ liệu). */

export type SimilarRecipe = {
  id: string
  slug: string
  title_vi: string
  category: string
  product_type: string
  visibility: string
  match_pct: number
  matched_count: number
  query_count: number
  recipe_count: number
  matched_ids: string[]
  matched_names: string[]
  missing_ids: string[]
}

/** Có trong rất nhiều công thức hoặc chỉ giữ cho sản phẩm ổn định, nên không cho biết hai sản phẩm giống nhau. Trùng _SUPPORT trong python/opencosmetic/inci_analyzer.py */
const SUPPORT = new Set(['solvent', 'preservative', 'preservative_booster', 'ph_adjuster', 'thickener', 'emulsifier', 'co_emulsifier', 'fragrance', 'colorant', 'antioxidant'])

/** Hoạt chất và nền chính của nhãn, mỗi chất một lần, theo thứ tự trên nhãn */
export function keyIngredients(items: { id: string; functions: string[] }[]): string[] {
  const all = [...new Map(items.map((i) => [i.id, i])).values()]
  const main = all.filter((i) => !i.functions.every((f) => SUPPORT.has(f)))
  return (main.length ? main : all.filter((i) => i.id !== 'ing_aqua')).map((i) => i.id)
}
