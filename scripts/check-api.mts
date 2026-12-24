/**
 * Kiểm thử API lọc công thức (kiểm tham số, câu truy vấn gửi đi, phân trang), chạy thẳng bằng Node:
 *   node scripts/check-api.mts
 */
import { createClient } from '@supabase/supabase-js'
import { ApiError, fail } from '../lib/api/http.ts'
import { parseRecipeQuery } from '../lib/api/recipe-query.ts'
import { listRecipes } from '../lib/api/recipes.service.ts'

let failed = 0
const eq = (got: unknown, want: unknown, msg: string) => {
  const good = JSON.stringify(got) === JSON.stringify(want)
  if (!good) failed++
  console.log(good ? `  ✓ ${msg}` : `  ✗ ${msg}: được ${JSON.stringify(got)}, cần ${JSON.stringify(want)}`)
}
const parse = (s: string) => parseRecipeQuery(new URLSearchParams(s))
const wrong = (s: string) => {
  try { parse(s) } catch (e) { return e instanceof ApiError && e.status === 400 ? e.fields?.map((f) => f.field) : e }
  return 'không báo lỗi'
}

console.log('Tham số')
eq(parse(''), { tags: [], sort: 'name', page: 1, limit: 12 }, 'mặc định')
eq(parse('category=&page=&tags=,'), { tags: [], sort: 'name', page: 1, limit: 12 }, 'để trống như không gửi')
eq(parse('tags=vegan,nut_free&tags=vegan&tags=x').tags, ['vegan', 'nut_free', 'x'], 'nhiều tag, bỏ trùng')
eq([parse('isPro=true').isPro, parse('isPro=false').isPro], [true, false], 'isPro')
eq(wrong('category=abc&skinType=hair&region=XX&difficulty=9&isPro=1&sort=diem&page=0&limit=49'), ['isPro', 'category', 'skinType', 'region', 'difficulty', 'sort', 'page', 'limit'], 'báo mọi tham số sai trong một lần')
eq(['page=1.5', 'page=-1', 'page=abc', 'limit=1e2'].map(wrong), [['page'], ['page'], ['page'], ['limit']], 'số trang phải là số nguyên dương')
eq([wrong('tags=a}b'), wrong(`tags=${Array.from({ length: 11 }, (_, i) => `t${i}`)}`), wrong(`search=${'a'.repeat(101)}`)], [['tags'], ['tags'], ['search']], 'tag lạ, quá nhiều tag, từ khoá quá dài')

console.log('Truy vấn')
const calls: { method: string; url: URL }[] = []
let reply: () => Response = () => new Response('[]', { headers: { 'content-range': '*/0' } })
const db = createClient('http://db.test', 'k', {
  auth: { persistSession: false, autoRefreshToken: false },
  global: { fetch: async (u, o) => { calls.push({ method: o?.method ?? 'GET', url: new URL(String(u)) }); return reply() } },
})
const row = { skin_types: ['all'], target_regions: ['VN'], tags: ['vegan'], is_pro: false, rating_avg: '4.50', rating_count: 2, make_count: 1,
  recipe: { id: 'rcp_a', slug: 'a', title_vi: 'A', title_en: null, description_vi: null, category: 'lip_care', product_type: 'leave_on', difficulty: 'beginner', allergen_flags: [] } }
reply = () => new Response(JSON.stringify([row]), { headers: { 'content-range': '12-12/13' } })
const res = await listRecipes(db, parse('category=lip_care&skinType=dry&region=VN&difficulty=beginner&tags=vegan,nut_free&isPro=false&search=sáp ong&sort=rating&page=2'))
const p = calls[0].url.searchParams
eq(['category', 'skin_types', 'target_regions', 'difficulty', 'tags', 'is_pro', 'recipe.search_plain'].map((k) => p.get(k)),
  ['eq.lip_care', 'ov.{dry,all}', 'cs.{VN}', 'eq.beginner', 'cs.{vegan,nut_free}', 'eq.false', 'ilike(any).{%sap ong%}'], 'gửi đủ bảy điều kiện')
eq([p.get('order'), p.get('offset'), p.get('limit')], ['rating_avg.desc.nullslast,rating_count.desc,title_vi.asc,recipe_id.asc', '12', '12'], 'xếp theo điểm, trang 2')
eq(/phases|items|steps/.test(p.get('select')!), false, 'không đọc thành phần và các bước')
eq([res.total, res.totalPages, res.items[0].rating, res.items[0].title], [13, 2, { average: 4.5, count: 2 }, 'A'], 'tổng số trang và thẻ công thức')
calls.length = 0
await listRecipes(db, parse(''))
eq([...calls[0].url.searchParams.keys()].sort(), ['limit', 'offset', 'order', 'select'], 'không lọc gì thì không gửi điều kiện thừa')
calls.length = 0
reply = () => calls.length === 1 ? new Response(JSON.stringify({ code: 'PGRST103', message: 'Requested range not satisfiable' }), { status: 416 }) : new Response(null, { headers: { 'content-range': '*/13' } })
eq(await listRecipes(db, parse('page=9')), { items: [], page: 9, limit: 12, total: 13, totalPages: 2 }, 'trang vượt quá cuối: danh sách rỗng, tổng vẫn đúng')
eq(calls.map((c) => c.method), ['GET', 'HEAD'], 'chỉ đếm lại, không đọc dữ liệu')

console.log('Lỗi')
reply = () => new Response(JSON.stringify({ code: 'XX000', message: 'mật khẩu nội bộ' }), { status: 500 })
const quiet = console.error
console.error = () => {}
const bad = await listRecipes(db, parse('')).then(() => null, (e) => fail(e, 'thử'))
console.error = quiet
eq([bad?.status, (await bad?.text())?.includes('nội bộ')], [500, false], 'lỗi CSDL trả 500, không lộ chi tiết')

console.log(failed ? `\n${failed} kiểm thử không đạt` : '\nTất cả đạt')
process.exit(failed ? 1 : 0)
