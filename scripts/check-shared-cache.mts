/**
 * Bộ đệm chung (lib/shared-cache.ts) với một next/cache giả lập:
 *   node scripts/check-shared-cache.mts
 */
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'

type Entry = { json: string; tags: string[] }
const store = new Map<string, Entry>()
const fake = {
  unstable_cache: (cb: (...a: unknown[]) => Promise<unknown>, key: string[], o: { tags?: string[] }) => async (...args: unknown[]) => {
    const k = JSON.stringify([key, args, cb.toString()])
    const hit = store.get(k)
    if (hit) return JSON.parse(hit.json)
    const value = await cb(...args)
    store.set(k, { json: JSON.stringify(value), tags: o.tags ?? [] })
    return value
  },
  updateTag: (tag: string) => { for (const [k, e] of store) if (e.tags.includes(tag)) store.delete(k) },
}
;(globalThis as { __fakeCache?: typeof fake }).__fakeCache = fake
registerHooks({
  resolve: (s, c, next) => (s === 'next/cache' ? { url: 'data:text/javascript,export const { unstable_cache, updateTag } = globalThis.__fakeCache', shortCircuit: true } : next(s, c)),
})
const { sharedCache, refreshTag } = await import('../lib/shared-cache.ts')

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
let db = 'cũ'
let reads = 0
let fail = false
const load = sharedCache(async (id: string) => {
  reads++
  const seen = db
  await wait(20)
  if (fail) throw new Error('quá giờ')
  return { id, seen }
}, ['thu'], { revalidate: 60, tags: ['nhan-thu'] })

fail = true
const bad = await Promise.allSettled(Array.from({ length: 50 }, () => load('a')))
assert(bad.every((x) => x.status === 'rejected') && reads === 1, 'Lỗi thì mọi lượt đang chờ đều báo lỗi, chỉ đọc một lần')
fail = false
const all = await Promise.all(Array.from({ length: 100 }, () => load('a')))
assert(all.every((x) => x.seen === 'cũ') && reads === 2, `Lỗi không bị lưu lại, và 100 lượt cùng lúc chỉ đọc một lần (đọc ${reads - 1})`)
await load('a')
assert.equal(reads, 2, 'Lượt sau dùng bản đã lưu')
assert.equal((await load('b')).id, 'b', 'Tham số khác thì kết quả khác')

db = 'mới'
refreshTag('nhan-thu')
assert.equal((await load('a')).seen, 'mới', 'Sửa dữ liệu xong thì lượt xem kế tiếp thấy ngay')

refreshTag('nhan-thu')
const early = load('a')
await wait(5)
db = 'mới hơn'
refreshTag('nhan-thu')
assert.equal((await load('a')).seen, 'mới hơn', 'Không chờ chung lượt đọc bắt đầu từ trước khi sửa')
assert.equal((await early).seen, 'mới hơn', 'Lượt đọc dở được đọc lại')
assert.equal(JSON.parse([...store.values()].at(-1)!.json).seen, 'mới hơn', 'Bản cũ không ghi đè lên bản mới')
for (const e of store.values()) assert(!e.json.includes('"seen":"cũ"') && !e.json.includes('"seen":"mới"'), 'Không còn bản cũ nào trong bộ đệm')

console.log('Bộ đệm chung: gộp lượt đọc cùng lúc, không lưu lỗi, làm mới ngay sau khi sửa')
