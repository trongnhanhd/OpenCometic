/**
 * Kiểm thử API lọc công thức (kiểm tham số, câu truy vấn gửi đi, phân trang), chạy thẳng bằng Node:
 *   node scripts/check-api.mts
 */
import { createClient } from '@supabase/supabase-js'
import { ApiError, fail } from '../lib/api/http.ts'
import { parseRecipeQuery } from '../lib/api/recipe-query.ts'
import { listRecipes, searchRecipes } from '../lib/api/recipes.service.ts'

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
eq(parse(''), { tags: [], page: 1, limit: 12 }, 'mặc định')
eq(parse('category=&page=&tags=,'), { tags: [], page: 1, limit: 12 }, 'để trống như không gửi')
eq(parse('tags=vegan,nut_free&tags=vegan&tags=x').tags, ['vegan', 'nut_free', 'x'], 'nhiều tag, bỏ trùng')
eq([parse('isPro=true').isPro, parse('isPro=false').isPro], [true, false], 'isPro')
eq(wrong('category=abc&skinType=hair&region=XX&difficulty=9&isPro=1&sort=diem&page=0&limit=49'), ['isPro', 'category', 'skinType', 'region', 'difficulty', 'sort', 'page', 'limit'], 'báo mọi tham số sai trong một lần')
eq(['page=1.5', 'page=-1', 'page=abc', 'limit=1e2'].map(wrong), [['page'], ['page'], ['page'], ['limit']], 'số trang phải là số nguyên dương')
eq([wrong('tags=a}b'), wrong(`tags=${Array.from({ length: 11 }, (_, i) => `t${i}`)}`), wrong(`search=${'a'.repeat(101)}`)], [['tags'], ['tags'], ['search']], 'tag lạ, quá nhiều tag, từ khoá quá dài')

console.log('Truy vấn')
const calls: { path: string; body: Record<string, unknown> }[] = []
let reply: () => Response = () => new Response('{}')
const db = createClient('http://db.test', 'k', {
  auth: { persistSession: false, autoRefreshToken: false },
  global: { fetch: async (u, o) => { calls.push({ path: new URL(String(u)).pathname, body: JSON.parse(String(o?.body)) }); return reply() } },
})
const json = (x: unknown) => () => new Response(JSON.stringify(x), { headers: { 'content-type': 'application/json' } })
const row = { id: 'rcp_a', slug: 'a', title_vi: 'A', title_en: null, description_vi: null, category: 'lip_care', product_type: 'leave_on', difficulty: 'beginner',
  skin_types: ['all'], target_regions: ['VN'], tags: ['vegan'], allergen_flags: [], is_pro: false, rating_avg: 4.5, rating_count: 2, make_count: 1, skin_score: 72, skin_verdict: 'Phù hợp' }
reply = json({ total_count: 13, items: [row] })
const res = await listRecipes(db, parse('category=lip_care&skinType=dry&region=VN&difficulty=beginner&tags=vegan,nut_free&isPro=false&search=sáp ong&sort=rating&page=2'))
eq(calls, [{ path: '/rest/v1/rpc/search_recipes', body: { p_category: 'lip_care', p_skin_type: 'dry', p_region: ['VN'], p_difficulty: 'beginner', p_tags: ['vegan', 'nut_free'],
  p_search: 'sáp ong', p_sort: 'rating', p_is_pro: false, p_limit: 12, p_offset: 12 } }], 'một lần gọi duy nhất, đủ mọi điều kiện, trang 2')
eq([res.total, res.totalPages, res.items[0].rating, res.items[0].title, res.items[0].skinFit], [13, 2, { average: 4.5, count: 2 }, 'A', { score: 72, verdict: 'Phù hợp' }], 'tổng số trang và thẻ công thức')
calls.length = 0
await listRecipes(db, parse(''))
eq(calls[0].body, { p_limit: 12, p_offset: 0 }, 'không lọc gì thì không gửi điều kiện thừa')
reply = json({ total_count: 13, items: [] })
eq(await listRecipes(db, parse('page=9')), { items: [], page: 9, limit: 12, total: 13, totalPages: 2 }, 'trang vượt quá cuối: danh sách rỗng, tổng vẫn đúng')

console.log('Làn da của người xem')
eq('skinMatch' in res.items[0], false, 'API công khai không có trường làn da')
calls.length = 0
reply = json({ total_count: 1, items: [{ ...row, skin_score: null, skin_verdict: null, skin_match_score: 40, skin_warning: 'Chứa dầu dừa, bạn đang tránh dầu dừa' }] })
const mine = await searchRecipes(db, { limit: 12, sort: 'skin_match', skin: { skin_type: 'oily', sensitivity: 'low', concerns: ['acne'], preferences: ['vegan'], avoid_ingredients: ['fragrance'],
  allergies: 'dầu dừa', pregnant_or_nursing: true, age_group: null, climate_zone: null, sun_exposure: null } })
eq(calls[0].body, { p_sort: 'skin_match', p_limit: 12, p_offset: 0, p_user_skin_type: 'oily', p_user_concerns: ['acne'], p_user_avoid_tags: ['fragrance', 'retinoid', 'animal', 'dầu dừa'], p_user_sensitivity: 'low' }, 'gửi đủ loại da, vấn đề da, chất cần tránh')
eq([mine.items[0].skinMatch, mine.items[0].skinFit], [{ score: 40, warning: 'Chứa dầu dừa, bạn đang tránh dầu dừa' }, null], 'đọc điểm và cảnh báo')

console.log('Lỗi')
reply = () => new Response(JSON.stringify({ code: 'XX000', message: 'mật khẩu nội bộ' }), { status: 500 })
const quiet = console.error
console.error = () => {}
const bad = await listRecipes(db, parse('')).then(() => null, (e) => fail(e, 'thử'))
console.error = quiet
eq([bad?.status, (await bad?.text())?.includes('nội bộ')], [500, false], 'lỗi CSDL trả 500, không lộ chi tiết')

console.log(failed ? `\n${failed} kiểm thử không đạt` : '\nTất cả đạt')
process.exit(failed ? 1 : 0)
