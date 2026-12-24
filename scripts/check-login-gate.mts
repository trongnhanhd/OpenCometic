// Kiểm tra trang nào cần đăng nhập, nhất là phần mở cho khách tới từ liên kết tiếp thị và trang @ten: node scripts/check-login-gate.mts
import assert from 'node:assert/strict'
import { requiresLogin } from '../lib/login-gate.ts'

const shop = '22222222-2222-4222-8222-222222222222'
const visitor = [`tl_${shop}`]
const cases: [string, string, string[], boolean][] = [
  ['/recipes/gel-lo-hoi', '', [], false],
  ['/recipes/gel-lo-hoi/lam', '', visitor, true],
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
console.log(`Trang cần đăng nhập: ${cases.length} trường hợp đạt`)
