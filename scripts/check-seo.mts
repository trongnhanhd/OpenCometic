/**
 * Kiểm thử tiêu đề, mô tả và dữ liệu có cấu trúc trên toàn bộ dữ liệu mẫu, chạy thẳng bằng Node:
 *   node scripts/check-seo.mts
 * 1. Mọi công thức và nguyên liệu trong data/json có tiêu đề, mô tả vừa độ dài kết quả tìm kiếm và không trùng nhau.
 * 2. Dữ kiện (loại da, độ khó, khu vực; INCI, chức năng, liều, giới hạn) nằm trong mô tả.
 * 3. HowTo có đủ tỷ lệ và lời các bước, đúng cấu trúc schema.org.
 */
import { readFileSync } from 'node:fs'
import { forumLd, howToLd, ingredientMeta, limitFact, recipeMeta } from '../lib/seo.ts'

let failed = 0
const ok = (cond: boolean, msg: string) => {
  if (!cond) failed++
  console.log(`  ${cond ? '✓' : '✗'} ${msg}`)
}
const read = (f: string) => {
  const d = JSON.parse(readFileSync(new URL(`../data/json/${f}.json`, import.meta.url), 'utf8'))
  return Array.isArray(d) ? d : Object.values(d).find(Array.isArray)
}
const bad = (s: string) => /undefined|null|NaN|(?<!\.)\.\.(?!\.)|\s{2}/.test(s)

console.log('Công thức')
const oily = recipeMeta({ title_vi: 'Toner niacinamide 4%', description_vi: 'Nước cân bằng dưỡng ẩm.', skin_types: ['oily', 'combination', 'normal'], difficulty: 'beginner', target_regions: ['VN', 'ASEAN', 'EU'] })
ok(oily.title === 'Toner niacinamide 4%: công thức cho da dầu, da hỗn hợp', oily.title)
ok(oily.description === 'Nước cân bằng dưỡng ẩm. Hợp da dầu, da hỗn hợp, da thường. Độ khó: dễ. Đã kiểm tra quy định Việt Nam, ASEAN, EU.', oily.description)
const named = recipeMeta({ title_vi: 'Kem dưỡng cho da dầu', description_vi: null, skin_types: ['oily'], difficulty: 'advanced', target_regions: null })
ok(named.title === 'Kem dưỡng cho da dầu: công thức tự làm · OpenCosmetic', 'không lặp loại da đã có trong tên')
ok(!named.description.includes('quy định'), 'chưa chọn khu vực thì không nói đã kiểm tra')
const recipes = read('recipes').map((r: never) => recipeMeta(r))
ok(recipes.length > 0 && recipes.every((m: typeof oily) => m.title.length <= 65 && m.description.length <= 175 && !bad(m.title + m.description)), `${recipes.length} công thức mẫu vừa độ dài`)

console.log('Nguyên liệu')
const sal = { name_vi: 'Axit salicylic', inci_name: 'Salicylic Acid', functions: ['active'], notes: 'Tan trong dầu', typical_use_min: 0.5, typical_use_max: 2 }
const lim = [{ jurisdiction: 'EU', product_type: 'all', max_pct: 2, conditions: '0,5% với son môi' }, { jurisdiction: 'ASEAN', product_type: 'all', max_pct: 2, conditions: null }]
const s = ingredientMeta(sal, undefined, lim)
ok(s.title === 'Axit salicylic (Salicylic Acid): công dụng, liều dùng 0,5–2%', s.title)
ok(s.description === 'INCI: Salicylic Acid, chức năng hoạt chất. Liều thường dùng 0,5–2%. Giới hạn ASEAN, EU 2% (kèm điều kiện). Tan trong dầu.', s.description)
ok(limitFact([{ ...lim[0], conditions: null, max_pct: 1 }, lim[1]]) === 'Giới hạn ASEAN 2%; EU 1%', 'hai khu vực khác mức thì ghi riêng')
ok(limitFact([{ jurisdiction: 'KR', product_type: 'all', max_pct: 1, conditions: null }]) === '', 'không có mức ASEAN, EU thì bỏ qua')
ok(ingredientMeta({ ...sal, typical_use_min: 0, typical_use_max: 0 }).title.includes('không dùng trong mỹ phẩm tự làm'), 'chất cấm không ghi liều dùng')
const rows: (typeof sal)[] = read('ingredients')
const ings = rows.map((i) => ingredientMeta(i))
ok(ings.length > 0 && ings.every((m) => m.title && m.description.length <= 175 && !bad(m.title + m.description)), `${ings.length} nguyên liệu mẫu có mô tả hợp lệ`)
// Thư viện có mục trùng cả tên lẫn INCI thì tiêu đề trùng theo; còn lại mỗi nguyên liệu một tiêu đề
ok(new Set(ings.map((m) => m.title)).size === new Set(rows.map((i) => `${i.name_vi}|${i.inci_name}`.toLowerCase())).size, 'khác tên hoặc INCI thì khác tiêu đề')

console.log('HowTo')
const ld = JSON.parse(JSON.stringify(howToLd({
  name: 'Cách làm X', path: '/recipes/x', minutes: 30, supplies: [{ name: 'Glycerin', amount: '5%' }, { name: 'Nước' }], tools: [],
  steps: [{ name: 'Bước 1', text: 'Đun pha nước tới 70 °C.' }, { name: 'Bước 2', text: 'Đo pH.' }],
})))
ok(ld.totalTime === 'PT30M' && ld.step[1].position === 2 && ld.step[1].url.endsWith('/recipes/x#buoc-2') && !('description' in ld), 'đúng cấu trúc schema.org')
ok(ld.supply[0].requiredQuantity === '5%' && !('requiredQuantity' in ld.supply[1]) && ld.step[0].text.includes('70 °C'), 'có tỷ lệ và lời các bước')

console.log('Cộng đồng')
type LdPost = Parameters<typeof forumLd>[0]
type LdReply = Parameters<typeof forumLd>[1][number]
const team = { id: 'aaaa', name: 'Ban quản trị', role: 'admin' }, member = { id: 'bbbb', name: 'Lan', role: 'user' }
const long = 'Mình làm thử kem dưỡng 100 g. '.repeat(80).trim()
const post = (author: LdPost['author'], more: Partial<LdPost> = {}): LdPost => ({ id: 7, title: 'Kem bị tách lớp', body: long, description: 'Kem bị tách lớp', category: 'question', categoryLabel: 'Hỏi đáp', created: '2026-12-18T05:53:27.202654+00:00', updated: '2026-12-19T05:53:27+00:00', author, ...more })
const reply = (id: number, author: LdReply['author']): LdReply => ({ id, body: `Trả lời ${id}`, created: '2026-12-19T01:00:00+00:00', author })
const json = (p: LdPost, r: LdReply[] = []) => JSON.parse(JSON.stringify(forumLd(p, r)))
const zoned = /T.+(Z|[+-]\d\d:\d\d)$/
const talk = json(post(member), [reply(1, team), reply(2, { id: 'cccc', name: null, role: 'user' })])
ok(talk['@type'] === 'DiscussionForumPosting' && talk.author.name === 'Lan' && talk.author.url.endsWith('/u/bbbb'), 'thảo luận có tên và trang hồ sơ của tác giả')
ok(talk.text === long && talk.url.endsWith('/community/7') && zoned.test(talk.datePublished) && talk.isPartOf.name === 'Hỏi đáp', 'đủ toàn bộ chữ của bài, ngày có múi giờ')
ok(talk.commentCount === 2 && talk.comment.length === 2 && talk.comment.every((c: { '@type': string; text: string; url: string; datePublished: string; author: { name: string; url: string } }, k: number) => c['@type'] === 'Comment' && c.text === `Trả lời ${k + 1}` && c.url.endsWith(`/community/7#tra-loi-${k + 1}`) && zoned.test(c.datePublished) && c.author.name && c.author.url), 'từng trả lời có chữ, ngày, tác giả, liên kết riêng')
ok(json(post(member)).commentCount === 0 && !('comment' in json(post(member))), 'chưa ai trả lời thì không khai trả lời rỗng')
ok(json(post(team), [reply(1, team)])['@type'] === 'Article' && json(post(team))['@type'] === 'Article', 'mọi lời đều của ban quản trị thì khai là bài viết, không khai là thảo luận')
ok(json(post(team), [reply(1, team), reply(2, member)])['@type'] === 'DiscussionForumPosting', 'có thành viên trả lời thì thành thảo luận')
ok(json(post(team)).author.url.endsWith('/u/aaaa') && json(post(team)).image[0].startsWith('http'), 'bài viết có tác giả và ảnh')
const rev = json(post(member, { review: { of: 'Product', name: 'Serum X', rating: 4 } }))
ok(rev['@type'] === 'Review' && rev.reviewRating.ratingValue === 4 && rev.itemReviewed.name === 'Serum X' && rev.author.url.endsWith('/u/bbbb'), 'bài đánh giá có số sao và tác giả')

if (failed) { console.error(`${failed} kiểm thử lỗi`); process.exit(1) }
