/**
 * Kiểm thử phần chỉnh tỷ lệ bằng nút − và + trên trang tối ưu:
 * bước nhảy theo độ lớn, đọc / ghi tham số địa chỉ, và bù phần chênh vào nước.
 */
import assert from 'node:assert/strict'
import { applyEdits, encodeEdits, nextPct, parseEdits, stepOf, withEdit } from '../lib/optimize-edit.ts'
import type { OptItem } from '../lib/optimize.ts'

// Bước nhảy
assert.equal(stepOf(0.5), 0.1)
assert.equal(stepOf(3), 0.25)
assert.equal(stepOf(10), 0.5)
assert.equal(stepOf(60), 1)

// Tăng, giảm bám lưới bước nhảy
assert.equal(nextPct(0.5, 1), 0.6)
assert.equal(nextPct(0.5, -1), 0.4)
assert.equal(nextPct(0.05, -1), 0)
assert.equal(nextPct(0, -1), 0, 'không xuống dưới 0')
assert.equal(nextPct(100, 1), 100, 'không vượt 100')
assert.equal(nextPct(4.3, 1), 4.5, 'số lẻ thì về đúng lưới')
assert.equal(nextPct(4.3, -1), 4.25)
assert.equal(nextPct(12, 1), 12.5)

// Đọc tham số
const known = (id: string) => ['ing_niacinamide', 'ing_tocopherol'].includes(id)
const e = parseEdits('niacinamide:4,tocopherol:0.3,xyz:5,niacinamide:abc', known)
assert.deepEqual([...e.entries()], [['ing_niacinamide', 4], ['ing_tocopherol', 0.3]])
assert.equal(parseEdits(undefined).size, 0)
assert.equal(parseEdits('niacinamide:120', known).size, 0, 'bỏ giá trị vô lý')
assert.equal(encodeEdits(e), 'niacinamide:4,tocopherol:0.3')

// Đặt lại đúng tỷ lệ gốc thì bỏ khỏi danh sách chỉnh sửa
assert.equal(withEdit(e, 'ing_niacinamide', 5, 5).has('ing_niacinamide'), false)
assert.equal(withEdit(e, 'ing_niacinamide', 5, 4).get('ing_niacinamide'), 5)

// Áp chỉnh sửa: phần chênh bù vào nước, tổng vẫn 100%
const items: OptItem[] = [
  { id: 'ing_aqua', name: 'Nước', pct: 80, functions: [], phase_hint: 'water', typical_min: null, typical_max: null },
  { id: 'ing_niacinamide', name: 'Niacinamide', pct: 4, functions: ['active'], phase_hint: 'water', typical_min: 2, typical_max: 10 },
  { id: 'ing_glycerin', name: 'Glycerin', pct: 16, functions: ['humectant'], phase_hint: 'water', typical_min: 1, typical_max: 10 },
]
const out = applyEdits(items, new Map([['ing_niacinamide', 6]]))
assert.equal(out.find((i) => i.id === 'ing_niacinamide')!.pct, 6)
assert.equal(out.find((i) => i.id === 'ing_aqua')!.pct, 78)
assert.equal(Math.round(out.reduce((s, i) => s + i.pct, 0)), 100)
assert.equal(items[1].pct, 4, 'không sửa mảng gốc')
assert.equal(applyEdits(items, new Map()), items, 'không chỉnh gì thì giữ nguyên')

console.log('check-optimize-edit: đạt')
