/** Trợ lý giới thiệu trang: câu hỏi thường gặp ra đúng chủ đề, liên kết có thật, không hứa thứ trang chưa bán. node scripts/check-chat-guide.mts */
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { answer, matchTopics, needsAccount, subjectOf, TOPICS, topicReply } from '../lib/chat-guide.ts'
import { chatHidden, inviteOf, PAGES, startersOf } from '../lib/chat-pages.ts'
import { MARKET_CLOSED, type MarketOpen } from '../lib/features.ts'
import { foldVi } from '../lib/search.ts'

const OPEN = Object.fromEntries(Object.keys(MARKET_CLOSED).map((k) => [k, true])) as MarketOpen
const page = (href: string) => existsSync(new URL(`../app${href.split(/[?#]/)[0].replace(/^\/$/, '')}/page.tsx`, import.meta.url))

for (const [key, t] of Object.entries(TOPICS)) {
  for (const m of [OPEN, MARKET_CLOSED]) {
    const r = topicReply(key, m)
    assert.ok(r.say.length > 0 && r.say.every((s) => s.length <= 260), `${key}: mỗi đoạn trả lời ngắn, dưới 260 chữ cái`)
    assert.ok(r.links.length > 0 && r.links.length <= 4, `${key}: có từ một tới bốn liên kết`)
    for (const l of r.links) assert.ok(page(l.href), `${key}: ${l.href} là trang có thật`)
  }
  assert.ok(t.next.length > 0 && t.next.every((n) => n in TOPICS && n !== key), `${key}: câu gợi ý tiếp theo phải có thật`)
  for (const k of t.keys) assert.equal(k, foldVi(k), `${key}: từ khoá “${k}” phải viết không dấu`)
  assert.equal(matchTopics(t.ask)[0], key, `gõ lại đúng câu “${t.ask}” phải ra chính chủ đề đó`)
}
for (const [p, key, invite] of PAGES) {
  assert.ok(key in TOPICS && page(p === '/recipes' ? '/' : p), `${p}: chủ đề và trang phải có thật`)
  assert.equal(inviteOf(p), invite, `${p}: không bị dòng đứng trước che mất`)
  assert.equal(startersOf(p)[0], key)
}
assert.equal(startersOf('/')[0], 'tong-quan')

// Câu người dùng hay hỏi, có dấu và không dấu
const ASK: [string, string][] = [
  ['web này để làm gì vậy', 'tong-quan'], ['mình chưa biết gì về mỹ phẩm', 'nguoi-moi'], ['công thức kem chống nắng', 'tim-cong-thuc'],
  ['cong thuc son duong', 'tim-cong-thuc'], ['niacinamide có tác dụng gì', 'nguyen-lieu'], ['gói pro giá bao nhiêu', 'goi-pro'], ['có mất phí không', 'mien-phi'],
  ['da dầu mụn nên dùng chất gì', 'da-cua-toi'], ['chụp ảnh nhãn để kiểm tra được không', 'phan-tich-nhan'], ['bà bầu dùng được không', 'an-toan'],
  ['mua nguyên liệu ở đâu', 'mua-nguyen-lieu'], ['có nhận gia công không', 'dat-lam'], ['muốn bán thì cần công bố gì', 'phap-ly'], ['quên mật khẩu', 'dang-nhap'],
  ['tôi muốn gặp nhân viên hỗ trợ', 'cong-dong'], ['pif là gì', 'phap-ly'], ['cần máy khuấy không', 'dung-cu'], ['có được sao chép không', 'giay-phep'], ['lab là gì', 'phong-pha-che'],
]
for (const [q, want] of ASK) assert.equal(matchTopics(q)[0], want, `“${q}” phải ra ${want}, đang ra ${matchTopics(q)}`)

assert.equal(subjectOf('cho tôi xin công thức kem chống nắng'), 'kem chống nắng')
assert.equal(subjectOf('niacinamide là gì?'), 'niacinamide')
assert.equal(subjectOf('dầu gội cho tóc rụng'), 'dầu gội cho tóc rụng')
for (const q of ['tìm công thức thế nào?', 'tìm công thức ở đâu', 'tra nguyen lieu o dau']) assert.equal(subjectOf(q), '', q)
assert.equal(answer('công thức kem chống nắng', OPEN).links[0].href, `/?q=${encodeURIComponent('kem chống nắng')}`)
assert.equal(answer('niacinamide là gì?', OPEN).links[0].href, '/ingredients?q=niacinamide')
assert.ok(answer('chào bạn', OPEN).say[0].startsWith('Chào'))
for (const q of ['thời tiết hôm nay thế nào nhỉ các bạn ơi cho hỏi với', '???', 'asdf']) {
  assert.deepEqual(matchTopics(q), [], q)
  assert.ok(answer(q, OPEN).links.some((l) => l.href === '/community'), `${q}: không biết thì chỉ sang Diễn đàn`)
}

// Khu chưa mở thì nói là chưa mở, không dẫn tới
const closed = topicReply('mua-nguyen-lieu', MARKET_CLOSED)
assert.match(closed.say.join(' '), /chưa mở bán/)
assert.ok(!closed.links.some((l) => /^\/(kits|suppliers)/.test(l.href)))
assert.match(topicReply('dat-lam', MARKET_CLOSED).say[0], /chưa nhận đơn/)
assert.ok(!/Business/.test(topicReply('goi-pro', MARKET_CLOSED).say.join(' ')))

assert.ok(needsAccount('/my/skin') && needsAccount('/shopping') && needsAccount('/recipes/new') && !needsAccount('/lab') && !needsAccount('/?tab=pro'))
for (const p of ['/admin', '/admin/kho', '/login', '/en', '/en/recipes/x', '/recipes/x/print', '/recipes/x/label', '/lab/phieu']) assert.ok(chatHidden(p), p)
for (const p of ['/', '/ingredients', '/recipes/x', '/nang-cap', '/legal']) assert.ok(!chatHidden(p), p)
console.log(`Trợ lý giới thiệu trang: ${Object.keys(TOPICS).length} chủ đề, ${ASK.length} câu hỏi mẫu`)
