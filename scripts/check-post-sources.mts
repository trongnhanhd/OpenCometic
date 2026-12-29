// Kiểm tra phần tự tìm liên kết nguồn cho bài Cộng đồng. Chạy: node scripts/check-post-sources.mts
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { findSources, nameIndex } from '../lib/post-sources.ts'

const seed = JSON.parse(readFileSync(new URL('../data/json/seed_all.json', import.meta.url), 'utf8'))
const names = nameIndex(seed.ingredients)
const SITE = 'https://opencometic.com'
const find = (category: string, title: string, body = '', ingredientId: string | null = null) => findSources({ category, title, body, ingredientId }, names, SITE)
/** Liên kết được tự điền: mục đầu và phải khớp rõ */
const top = (...q: Parameters<typeof find>) => { const [h] = find(...q); return h?.sure ? h.url : '' }

// Bài về cách dùng trang và thao tác: trang của mình
assert.equal(top('recipe', 'Cách dùng trang web opencometic.com để coppy công thức, đưa ra cách làm tại nhà'), `${SITE}/guide`)
assert.ok(find('recipe', 'Cách dùng trang web opencometic.com để coppy công thức').some((h) => h.url === `${SITE}/giai-ma-nhan`))
assert.equal(top('question', 'Kem của mình bị tách lớp sau hai ngày'), `${SITE}/nhu-hoa`)
assert.equal(top('discussion', 'Mua dụng cụ pha mỹ phẩm ở đâu'), `${SITE}/equipment`)
assert.ok(find('question', 'Hạn dùng của serum tự làm').every((h) => h.url !== `${SITE}/equipment`), '"dùng của" không phải là dụng cụ')

// Văn bản luật và tin tức
for (const [title, part] of [
  ['Thông tư 06 về quản lý mỹ phẩm', '06-2011'], ['Phiếu công bố mỹ phẩm làm thế nào', '06-2011'], ['Bán mỹ phẩm handmade có bị phạt không', '1456'],
  ['EU giới hạn retinol trong kem dưỡng', '2024/996'], ['TPO bị cấm trong sơn gel ở châu Âu', 'tpo-nail'], ['Chất bảo quản được phép ở ASEAN', 'Annex-VI_'],
  ['Chất chống nắng được phép ở ASEAN', 'Annex-VII_'], ['Việt Nam thêm 4 chất cấm trong mỹ phẩm', 'thanhnien.vn'], ['Quy định mỹ phẩm Hàn Quốc', 'easylaw.go.kr'], ['MoCRA là gì', 'mocra'],
]) assert.ok(top('law', title).includes(part), `${title}: ${top('law', title)}`)
for (const c of ['law', 'news']) for (const title of ['Cách dùng trang web opencometic.com', 'Niacinamide 5% cho da dầu', 'Quy định ghi nhãn mỹ phẩm', 'Kem bị tách lớp'])
  assert.ok(find(c, title).every((h) => !h.url.startsWith(SITE)), `${c} "${title}": tin luật và tin tức phải dẫn nguồn bên ngoài`)
assert.equal(top('news', 'Hàn Quốc ra mắt hoạt chất mới từ rau má'), '', 'nghiên cứu không phải là nguồn của bản tin')

// Nguyên liệu: nhắc trong tiêu đề, viết tắt, gắn vào bài
assert.match(find('active', 'Niacinamide 5% dùng ba tháng cho da dầu')[0].title, /Niacinamide/)
assert.match(find('question', 'Da dầu mụn nên dùng BHA mấy lần một tuần')[0].title, /salicylic/i)
assert.match(find('discussion', 'Tinh dầu tràm trà cho da mụn')[0].title, /tea tree/i)
assert.ok(find('active', 'Dùng thử một tháng', '', 'ing_niacinamide')[0]?.sure, 'nguyên liệu gắn vào bài là đủ để tìm')
assert.ok(find('recipe', 'Cách dùng trang web').every((h) => !h.url.includes('/ingredients/')), '"trang" không phải là nguyên liệu')
assert.deepEqual(find('review', 'Mua niacinamide ở shop A giao nhanh').filter((h) => !h.url.startsWith(SITE)), [])

// Liên kết có sẵn trong bài luôn đứng đầu, bỏ dấu câu ở cuối
assert.equal(top('law', 'Thông tư 06 về quản lý mỹ phẩm', 'Đọc ở đây (https://moh.gov.vn/van-ban/abc?id=1).'), 'https://moh.gov.vn/van-ban/abc?id=1')
assert.doesNotThrow(() => find('news', 'Tin mới hôm nay', 'Xem http://[abc và https://…'))

// Không khớp thì để trống, không đoán
for (const title of ['Hôm nay trời đẹp quá', 'Chào mọi người mình mới vào nhóm', 'Ra mắt sản phẩm mới của hãng X', 'aaa bbb ccc', ''])
  for (const c of ['discussion', 'news']) assert.equal(top(c, title), '', `${c} "${title}"`)
assert.equal(top('news', 'Mỹ thay đổi luật việc làm'), '', 'bài gần giống tiêu đề chỉ là gợi ý cho tin tức')

// Mọi kết quả là địa chỉ http(s) thật, không lặp, tối đa bốn
for (const c of ['law', 'recipe', 'active']) for (const title of ['Chất cấm trong mỹ phẩm ASEAN và EU', 'Serum vitamin C bị vàng', 'Quy định chống nắng, chất bảo quản, dị ứng hương liệu', 'Retinol và bakuchiol']) {
  const urls = find(c, title).map((h) => h.url)
  assert.ok(urls.length <= 4 && urls.every((u) => /^https?:\/\/[^/]+\.[^/]+/.test(u)), title)
  assert.equal(new Set(urls.map((u) => u.toLowerCase())).size, urls.length, title)
}
console.log('Tự tìm liên kết nguồn: đạt')
