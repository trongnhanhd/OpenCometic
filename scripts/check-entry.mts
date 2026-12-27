/** Lối vào của người mới: bot tìm kiếm được vào, bot huấn luyện vẫn bị chặn, câu báo trước ở hộp đăng nhập nói đúng: node scripts/check-entry.mts */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { guard } from '../lib/bot-guard.ts'
import { cardVerdict, peekLine, SHARE_CODE, sharePath } from '../lib/label-card.ts'
import { requiresLogin } from '../lib/login-gate.ts'
import { SITE_DESCRIPTION, SITE_TITLE } from '../lib/seo.ts'

const open = (ua: string) => guard('/', 'GET', new Headers({ 'user-agent': ua, 'x-real-ip': ua })).ok
for (const ua of [
  'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; bingbot/2.0)', 'facebookexternalhit/1.1',
  'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; OAI-SearchBot/1.3; +https://openai.com/searchbot', 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot',
]) assert.ok(open(ua), `phải được vào: ${ua}`)
for (const ua of ['Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.3; +https://openai.com/gptbot)', 'CCBot/2.0', 'ClaudeBot/1.0', 'curl/8.0', '']) assert.ok(!open(ua), `phải bị chặn: ${ua}`)
// Bot nào proxy cho vào thì robots.txt cũng không được cấm
const banned = readFileSync(new URL('../app/robots.ts', import.meta.url), 'utf8').match(/NO_SCRAPE = \[([^\]]+)\]/)![1].match(/'[^']+'/g)!.map((x) => x.slice(1, -1))
assert.ok(banned.length > 20 && banned.includes('GPTBot'))
for (const b of banned) assert.ok(!open(`Mozilla/5.0 (compatible; ${b}/1.0)`), `${b}: robots.txt cấm mà proxy cho vào`)

assert.equal(peekLine({ total: 20, known: 18, notable: 3 }), 'Đã nhận ra 18 trên 20 thành phần, 3 chất đáng chú ý.')
assert.equal(peekLine({ total: 9, known: 9, notable: 0 }), 'Đã nhận ra cả 9 thành phần, chưa thấy chất nào phải chú ý.')
assert.match(peekLine({ total: 4, known: 0, notable: 0 }), /^Chưa nhận ra/)
assert.equal(cardVerdict({ score: 90, banned: 0 }), 'Ít điểm cần lưu ý')
assert.equal(cardVerdict({ score: 30, banned: 1 }), 'Có chất bị cấm')
assert.equal(cardVerdict({ score: null, banned: 0 }), 'Chưa đủ dữ liệu để chấm')
assert.ok(SHARE_CODE.test('a1b2c3d4e5') && !SHARE_CODE.test('A1b2c3d4e5') && !SHARE_CODE.test('a1b2c3d4e5/x'))
assert.equal(requiresLogin(sharePath('a1b2c3d4e5')), false, 'người nhận liên kết không phải đăng nhập')

assert.ok(`${SITE_TITLE} · OpenCosmetic`.length <= 65, 'tên trang vừa một dòng kết quả tìm kiếm')
assert.ok(SITE_DESCRIPTION.length <= 160, `mô tả trang dài ${SITE_DESCRIPTION.length} ký tự`)
console.log(`ok: ${banned.length} bot bị chặn, bot tìm kiếm của ChatGPT được vào`)
