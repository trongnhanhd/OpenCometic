/** Kiểm tra nội dung thư nhắc (lib/reminder-mail.ts): node scripts/check-reminder-mail.mts */
import assert from 'node:assert/strict'
import { renderMail } from '../lib/reminder-mail.ts'

const item = { title: 'Có hoa hồng tới hạn trả', body: 'Tiệm <b>A</b> & "B"\nbáo 1.000 đ.', link: '/my/orders?ban=1&don=2#don-2' }
const m = { mail: '00000000-0000-4000-8000-000000000001', email: 'a@example.com', name: '<script>x</script>', items: [item, { ...item, title: 'Việc hai' }] }
const r = renderMail(m, 'https://opencometic.com')
assert.equal(r.subject, 'Có hoa hồng tới hạn trả và 1 việc khác')
assert.ok(!r.html.includes('<script>') && !r.html.includes('<b>A</b>'), 'thoát ký tự do người dùng nhập')
assert.ok(r.html.includes('href="https://opencometic.com/my/orders?ban=1&amp;don=2#don-2"'))
for (const s of [r.html, r.text]) assert.ok(s.includes('https://opencometic.com/huy-thu?t=' + m.mail), 'luôn có liên kết tắt thư')
assert.equal(renderMail({ ...m, name: null, items: [item] }, 'https://x').subject, item.title)
assert.ok(renderMail({ ...m, name: null }, 'https://x').text.startsWith('Chào bạn,'))
console.log('OK: thư nhắc hạn')
