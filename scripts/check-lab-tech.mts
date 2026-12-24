// Kiểm tra cảnh báo của tab Kỹ thuật & Bảo quản: node scripts/check-lab-tech.mts
import assert from 'node:assert/strict'
import { emulsionCheck, techAlerts } from '../lib/lab-tech.ts'

const hlb = (p: object) => ({ hlb: null, required_hlb: null, kind: 'oil', partition_k: null, source_url: null, note: null, ...p })
const ing = (id: string, pct: number, functions: string[], phase_hint = 'oil') => ({ pct, ing: { id, name_vi: id, functions, phase_hint } })
const data = {
  hlb: { cct: hlb({ required_hlb: 10 }), low: hlb({ hlb: 4, kind: 'nonionic' }), mid: hlb({ hlb: 10, kind: 'nonionic' }), phenoxy: hlb({ kind: 'preservative', partition_k: 14.5 }) },
  limits: [{ ingredient_id: 'phenoxy', product_type: 'all', max_pct: 1 }],
}
const run = (...items: ReturnType<typeof ing>[]) => emulsionCheck(items as never, data as never, 'leave_on')
const water = ing('ing_aqua', 80, ['solvent'], 'water')
const oil = ing('cct', 15, ['emollient'])

assert.equal(run(water), null, 'không có dầu')
assert.equal(run(oil), null, 'không có nước')
assert.equal(run(water, oil)!.fit, null, 'chưa có chất nhũ hoá')
assert.equal(run(water, oil, ing('low', 4, ['emulsifier']))!.fit, 'low')
assert.equal(run(water, oil, ing('mid', 4, ['emulsifier']))!.fit, 'ok')

const good = { id: 'preservative', role: '', level: 'good' as const, text: '' }
const none = { id: 'preservative', role: '', level: 'serious' as const, text: 'Không có chất bảo quản' }
assert.deepEqual(techAlerts([good], run(water, oil, ing('mid', 4, ['emulsifier']))), [], 'đạt cả hai thì không có huy hiệu')
assert.equal(techAlerts([good], run(water, oil, ing('low', 4, ['emulsifier']))).length, 1, 'lệch HLB')
assert.deepEqual(techAlerts([good], null, ['yếu']).map((a) => a.level), ['warning'], 'hệ bảo quản yếu')
assert.equal(techAlerts([none], null, ['yếu']).length, 1, 'thiếu hẳn bảo quản thì không nhắc thêm hệ yếu')
assert.equal(techAlerts([{ ...none, id: 'antioxidant' }], null).length, 0, 'việc không thuộc bảo quản, nhũ hoá')
const heavy = techAlerts([none], run(water, oil, ing('low', 4, ['emulsifier']), ing('phenoxy', 0.9, ['preservative'], 'cool_down')))
assert.deepEqual(heavy.map((a) => a.level), ['serious', 'warning', 'warning'], 'nặng nhất đứng trước, gồm lệch HLB và bảo quản tan vào dầu')
console.log('Cảnh báo kỹ thuật của Phòng pha chế: đạt')
