// Kiểm tra trang nào cần đăng nhập, nhất là phần mở cho khách tới từ liên kết tiếp thị và trang @ten: node scripts/check-login-gate.mts
import assert from 'node:assert/strict'
import { gateMessage, requiresLogin } from '../lib/login-gate.ts'
import { labelNext, loginHref, loginWhy, LOGIN_WHY, nameFromEmail } from '../lib/login-prompt.ts'

const shop = '22222222-2222-4222-8222-222222222222'
const visitor = [`tl_${shop}`]
const cases: [string, string, string[], boolean][] = [
  ['/recipes/gel-lo-hoi', '', [], false],
  ['/recipes/gel-lo-hoi/lam', '', visitor, true],
  ['/recipes/new', '', [], true],
  ['/recipes/gel-lo-hoi/print', '?batch=100', [], true],
  ['/lab', '?f=aqua:70', [], false],
  ['/lab/phieu', '?f=aqua:70', [], true],
  ['/kits', '', [], true],
  ['/kits/12', '', [], true],
  ['/kits/12', '', visitor, false],
  ['/kits/12/mua', '', visitor, true],
  ['/kits/new', '', visitor, true],
  ['/kits', '', visitor, true],
  ['/kits', `?ch=${shop}`, visitor, false],
  ['/kits', '?ch=33333333-3333-4333-8333-333333333333', visitor, true],
  ['/kits/12', '', [`kit_${shop}`], false],
  ['/kits/12/mua', '', [`kit_${shop}`], true],
  ['/kits', `?ch=${shop}`, [`kit_${shop}`], false],
  ['/suppliers/3', '', visitor, true],
  ['/shopping', '', visitor, true],
]
for (const [path, search, cookies, want] of cases) assert.equal(requiresLogin(path, search, cookies), want, `${path}${search}`)
assert.match(gateMessage('/recipes/new?lab=aqua:70')!, /tạo và lưu/)
assert.match(gateMessage('/recipes/x/mua?g=50')!, /mua nguyên liệu/)
assert.match(gateMessage('/lab/phieu?f=aqua:70')!, /tính năng này/)
assert.equal(gateMessage('/recipes/x'), null)
// Địa chỉ quay lại giữ trọn công thức đang nhập và #neo
assert.equal(new URLSearchParams(loginHref('/lab?f=aqua:70,glycerin:5&g=200#can-me').split('?')[1]).get('next'), '/lab?f=aqua:70,glycerin:5&g=200#can-me')
assert.equal(loginWhy('rules'), LOGIN_WHY.rules)
for (const x of [undefined, 'toString', 'la']) assert.equal(loginWhy(x), LOGIN_WHY.hello)
// Khách bấm Phân tích: đăng nhập xong phải về đúng nhãn, loại sản phẩm và lời quảng cáo đã nhập
{
  const q = new URLSearchParams(labelNext('Aqua, Glycerin & Parfum', 'rinse_off', ' Làm sáng da ').split('?')[1])
  assert.deepEqual([q.get('f'), q.get('pt'), q.get('c')], ['Aqua, Glycerin & Parfum', 'rinse_off', 'Làm sáng da'])
  assert.equal(new URLSearchParams(labelNext('Aqua', 'leave_on', ' ').split('?')[1]).has('c'), false)
}
assert.deepEqual(['minh.thu+shop@vidu.com', 'an@x.vn', null].map(nameFromEmail), ['minh.thu', 'an', ''])
console.log(`Trang cần đăng nhập: ${cases.length} trường hợp đạt`)
