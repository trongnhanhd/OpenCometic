/**
 * Kiểm thử phần chọn nguyên liệu gửi trong sitemap, chạy thẳng bằng Node:
 *   node scripts/check-sitemap.mts
 * Sitemap chỉ gửi nguyên liệu có bài viết riêng hoặc giới hạn pháp lý, và phải có đủ mọi nguyên liệu mà công thức mẫu dùng.
 */
import { readFileSync } from 'node:fs'
import { inSitemap, ingredientArticle } from '../lib/ingredient-articles.ts'

let failed = 0
const ok = (cond: boolean, msg: string) => {
  if (!cond) failed++
  console.log(`  ${cond ? '✓' : '✗'} ${msg}`)
}
const text = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')

const ids = (JSON.parse(text('data/json/ingredients.json')) as { id: string }[]).map((i) => i.id)
const limited = new Set((JSON.parse(text('data/json/regulatory_limits.json')) as { ingredient_id: string }[]).map((l) => l.ingredient_id))
const sent = new Set(ids.filter((id) => inSitemap(id, limited)))
ok(sent.size >= 900 && sent.size < ids.length / 2, `gửi ${sent.size} trên ${ids.length} nguyên liệu`)
ok(ids.every((id) => sent.has(id) === (!!ingredientArticle(id) || limited.has(id))), 'đúng các trang có bài viết hoặc giới hạn pháp lý')

const used = new Set(text('data/json/recipes.json').match(/"ing_[a-z0-9_]+"/g)!.map((s) => s.slice(1, -1)))
const missing = [...used].filter((id) => !sent.has(id))
ok(used.size > 0 && missing.length === 0, `đủ ${used.size} nguyên liệu trong công thức mẫu${missing.length ? `, thiếu ${missing.join(', ')}` : ''}`)

const map = text('app/sitemap.ts')
ok(map.includes("from('regulatory_limits')") && map.includes('inSitemap(x.id, limited)'), 'sitemap đọc giới hạn pháp lý và lọc nguyên liệu')

if (failed) { console.error(`${failed} kiểm thử lỗi`); process.exit(1) }
