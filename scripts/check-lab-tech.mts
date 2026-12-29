// Kiểm tra cảnh báo của tab Kỹ thuật & Bảo quản: node scripts/check-lab-tech.mts
import assert from 'node:assert/strict'
import { emulsionCheck, techAlerts, techCheck } from '../lib/lab-tech.ts'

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
assert.deepEqual(techAlerts([{ ...none, level: 'warning', text: 'Dưới liều' }], null, ['yếu']).map((a) => a.key), ['kt:preservative'], 'dưới liều đã báo thì không nhắc thêm hệ yếu')
const heavy = techAlerts([none], run(water, oil, ing('low', 4, ['emulsifier']), ing('phenoxy', 0.9, ['preservative'], 'cool_down')))
assert.deepEqual(heavy.map((a) => a.level), ['serious', 'warning', 'warning'], 'nặng nhất đứng trước, gồm lệch HLB và bảo quản tan vào dầu')
assert.equal(new Set(heavy.map((a) => a.key)).size, 3, 'mỗi lỗi một tên riêng')
assert.ok(heavy.every((a) => a.key.startsWith('kt:')), 'tên lỗi kỹ thuật bắt đầu bằng kt:')

// Pha dầu giữ mất chất bảo quản: đã có chất đỡ đúng liều thì thôi nhắc, vì lời khuyên của chính cảnh báo ấy đã được làm theo
const dose = (id: string, pct: number, fn: string, min: number, phase = 'cool_down') => ({ pct, ing: { ...ing(id, pct, [fn], phase).ing, typical_min: min } })
const cream = (...more: ReturnType<typeof ing>[]) => techAlerts([good], run(water, oil, ing('mid', 4, ['emulsifier']), ing('phenoxy', 0.9, ['preservative'], 'cool_down'), ...more)).map((a) => a.key)
assert.deepEqual(cream(), ['kt:dau:phenoxy'], 'phenoxyethanol đứng một mình trong kem')
assert.deepEqual(cream(dose('ing_ehg', 0.1, 'preservative_booster', 0.05)), [], 'đã có chất tăng hiệu lực')
assert.deepEqual(cream(dose('ing_ehg', 0.01, 'preservative_booster', 0.05)), ['kt:dau:phenoxy'], 'chất tăng hiệu lực chưa đủ liều')
assert.deepEqual(cream(dose('ing_sodium_phytate', 0.1, 'preservative_booster', 0.05, 'water')), ['kt:dau:phenoxy'], 'chất giữ ion kim loại không thay được phần bảo quản đã mất')
assert.deepEqual(cream(dose('sulfit', 0.2, 'antioxidant', 0.05, 'water')), ['kt:dau:phenoxy'], 'chất chống oxy hoá không tính')
assert.deepEqual(cream(dose('sorbate', 0.2, 'preservative', 0.1, 'water')), [], 'đã có chất bảo quản nằm trong pha nước')
assert.deepEqual(cream(dose('pcmx', 0.2, 'preservative', 0.1, 'oil')), ['kt:dau:phenoxy'], 'chất bảo quản tan trong dầu thì không đỡ được')

const whole = techCheck([water, oil] as never, data as never, 'leave_on', 6)
assert.equal(whole.inp.contains_water, true)
assert.deepEqual(whole.alerts.map((a) => a.key), ['kt:preservative', 'kt:emulsifier', 'kt:coemulsifier'], 'nước với dầu: thiếu bảo quản, thiếu nhũ hoá, thiếu chất giữ kết cấu')
console.log('Cảnh báo kỹ thuật của Phòng pha chế: đạt')
