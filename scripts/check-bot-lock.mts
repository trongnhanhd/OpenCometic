/** Khoá máy tự động: đóng thì chặn, mở thì cho vào nhưng vẫn giữ các lớp chặn khác, không đọc được thì coi như đóng: node scripts/check-bot-lock.mts */
import assert from 'node:assert/strict'
import { guard } from '../lib/bot-guard.ts'

process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://vi-du.test'
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'khoa-thu'
const { botsAllowed, keepBotLock } = await import('../lib/bot-lock.ts')

const bot = new Headers({ 'user-agent': 'curl/8.0', 'x-real-ip': '10.0.0.1' })
const closed = guard('/', 'GET', bot)
assert.ok(!closed.ok && closed.status === 403 && closed.bot, 'khoá đóng thì máy tự động bị chặn')
assert.ok(guard('/', 'GET', bot, 0, true).ok, 'khoá mở thì máy tự động được vào')
const post = guard('/login', 'POST', bot, 0, true)
assert.ok(!post.ok && !post.bot, 'khoá mở vẫn chặn gửi biểu mẫu không kèm Origin')
let last = guard('/', 'GET', bot, 0, true)
for (let i = 0; i < 300; i++) last = guard('/', 'GET', bot, 0, true)
assert.ok(!last.ok && last.status === 429 && !last.bot, 'khoá mở vẫn giới hạn tần suất')

let calls = 0
let reply: () => Response = () => Response.json([{ open: true }])
globalThis.fetch = async () => { calls++; return reply() }
const state = (globalThis as unknown as { __botLock: { until: number } }).__botLock
const errors = console.error
console.error = () => {}
const again = () => { state.until = 0; return botsAllowed() }

assert.deepEqual(await Promise.all([botsAllowed(), botsAllowed(), botsAllowed()]), [true, true, true])
assert.equal(await botsAllowed(), true)
assert.equal(calls, 1, 'nhiều lượt trong 30 giây chỉ hỏi CSDL một lần')
keepBotLock(false)
assert.equal(await botsAllowed(), false, 'vừa đóng là có hiệu lực ngay')
assert.equal(calls, 1)
for (const [name, r] of Object.entries<() => Response>({
  'đang đóng': () => Response.json([{ open: false }]), 'bảng trống': () => Response.json([]), 'CSDL báo lỗi': () => new Response('', { status: 500 }), 'mất mạng': () => { throw new Error('mất mạng') },
})) { reply = r; assert.equal(await again(), false, `${name}: phải coi là đóng`) }
reply = () => Response.json([{ open: true }])
assert.equal(await again(), true, 'hết lỗi thì đọc lại được')
console.error = errors
console.log('ok: khoá đóng thì chặn, mở thì cho vào, lỗi thì coi như đóng')
