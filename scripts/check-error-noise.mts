/** Máy quét gửi biểu mẫu tới trang bị chặn và không lấp trang Lỗi hệ thống, lỗi thật vẫn được ghi: node scripts/check-error-noise.mts */
import assert from 'node:assert/strict'
import { guard } from '../lib/bot-guard.ts'
import { isScannerNoise } from '../lib/error-noise.ts'

const UA = { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0' }
const post = (path: string, headers: Record<string, string> = {}) => guard(path, 'POST', new Headers({ ...UA, ...headers })).ok
for (const p of ['/', '/wp-admin/admin-ajax.php', '/servlet/x', '/login']) assert.ok(!post(p), `${p}: gửi không kèm Origin phải bị chặn`)
for (const p of ['/', '/login', '/auth/signout', '/lab/goi-y']) assert.ok(post(p, { origin: 'https://opencometic.com' }), `${p}: trình duyệt gửi thì được nhận`)
assert.ok(post('/api/sepay/webhook') && post('/api/errors'), '/api kiểm tra riêng')
assert.ok(guard('/', 'GET', new Headers(UA)).ok, 'mở trang không cần Origin')

const FORM = 'Failed to parse body as FormData.'
assert.ok(isScannerNoise(FORM, '/_not-found/page') && isScannerNoise('Invalid forward reference.', '/'))
assert.ok(!isScannerNoise(FORM, '/login'), 'biểu mẫu hỏng ở trang có thật vẫn phải ghi')
assert.ok(!isScannerNoise('Không đọc được nguồn: upstream request timeout', '/ingredients/[id]'))
assert.ok(!isScannerNoise('Cannot read properties of undefined', '/_not-found/page'))
console.log('ok: chặn gửi biểu mẫu tự động, lỗi thật vẫn được ghi')
