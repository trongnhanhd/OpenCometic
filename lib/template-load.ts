import { FORMULA_TEMPLATES, starterRows } from './formula-templates'
import { GENTLE_FORMULAS } from './gentle-formulas'
import { gentleRows } from './gentle-list'
import { sharedCache } from './shared-cache'
import { createPublicClient } from './supabase/server'
import type { TemplateIngredients } from './template-art'

/** Nguyên liệu trong công thức khởi điểm của mọi mẫu và mọi công thức dịu nhẹ: dữ liệu công khai, giống nhau với mọi người xem nên lưu đệm chung */
const cached = sharedCache(async (): Promise<TemplateIngredients> => {
  const ids = [...new Set([...FORMULA_TEMPLATES.flatMap(starterRows), ...GENTLE_FORMULAS.flatMap(gentleRows)].map((r) => r.id))]
  const { data, error } = await createPublicClient().from('ingredients').select('id, inci_name, functions').in('id', ids).limit(1000)
  if (error) throw new Error(error.message) // lỗi thì không được lưu đệm
  return Object.fromEntries(data.map((i) => [i.id, { inci: i.inci_name, functions: i.functions ?? [] }]))
}, ['template-ingredients'], { revalidate: 3600, tags: ['ingredients'] })

export async function loadTemplateIngredients(): Promise<TemplateIngredients> {
  try {
    return await cached()
  } catch (e) {
    // Thiếu hình thì thẻ vẫn dùng được
    console.error(e)
    return {}
  }
}
