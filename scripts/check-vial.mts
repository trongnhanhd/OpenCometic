// Lọ phân lớp: phần trăm theo nhóm, chiều cao từng lớp và kiểu lọ. Chạy: node scripts/check-vial.mts
import assert from 'node:assert/strict'
import { LAYERS, doseLayers, layerName, vialLayers, vialShape } from '../lib/vial.ts'

const it = (id: string, pct: number, ...functions: string[]) => ({ id, pct, functions })
const sumPart = (l: { part: number }[]) => l.reduce((n, x) => n + x.part, 0)

// Kem dưỡng: cộng đúng từng nhóm, xếp từ đáy lên miệng, chiều cao cộng lại bằng 1
const cream = vialLayers([
  it('ing_aqua', 70.1, 'solvent'), it('ing_glycerin', 5, 'humectant'), it('ing_shea', 8, 'butter'), it('ing_sunflower', 7, 'emollient'),
  it('ing_olivem', 5, 'emulsifier'), it('ing_cetyl', 2, 'co_emulsifier'), it('ing_xanthan', 0.2, 'thickener'), it('ing_allantoin', 0.2, 'active'),
  it('ing_panthenol', 1, 'active'), it('ing_vite', 0.5, 'antioxidant'), it('ing_phenoxy', 0.9, 'preservative'), it('ing_ehg', 0.1, 'preservative_booster'), it('ing_citric', 0, 'ph_adjuster'),
])
assert.deepEqual(cream.map((l) => [l.key, l.pct]), [['nuoc', 70.1], ['nen', 20.2], ['nhu-hoa', 7], ['hoat-chat', 1.7], ['bao-quan', 1]])
assert.ok(Math.abs(sumPart(cream) - 1) < 1e-9)
// Lớp 1% vẫn nhìn thấy được, và lớp dày hơn luôn vẽ cao hơn
assert.ok(cream.every((l) => l.part >= 0.045))
assert.ok(cream[0].part > cream[1].part && cream[1].part > cream[2].part && cream[2].part > cream[3].part)

// Dầu dưỡng không có nước; chất chưa rõ chức năng tính vào nền
const oil = vialLayers([it('ing_x', 99, 'emollient'), it('ing_y', 1)])
assert.deepEqual(oil, [{ key: 'nen', pct: 100, part: 1 }])

// Công thức Pro chưa mở khoá không có tỷ lệ: không vẽ lớp nào
assert.deepEqual(vialLayers([]), [])
assert.deepEqual(vialLayers([it('ing_aqua', 0, 'solvent')]), [])

// Trang nguyên liệu: phần tô là liều cao nhất, chất cấm (0%) và liều sai thì không vẽ
const dose = doseLayers(it('ing_glycerin', 5, 'humectant'))
assert.deepEqual(dose.map((l) => [l.key, l.pct]), [['con-lai', 95], ['nen', 5]])
assert.ok(Math.abs(sumPart(dose) - 1) < 1e-9)
assert.deepEqual(doseLayers(it('ing_oil', 100, 'emollient')), [{ key: 'nen', pct: 100, part: 1 }])
assert.deepEqual(doseLayers(it('ing_banned', 0, 'active')), [])
assert.ok(doseLayers(it('ing_retinol', 0.1, 'active'))[1].part >= 0.045)

// Tên lớp
assert.equal(new Set(LAYERS.map((l) => l.name)).size, LAYERS.length)
assert.equal(layerName('con-lai'), 'Phần còn lại của công thức')

// Kiểu lọ đoán từ tên và nhóm
for (const [title, cat, rinse, shape] of [
  ['Kem dưỡng tay bơ hạt mỡ', 'skin_care', false, 'jar'], ['Serum cấp ẩm natri hyaluronat', 'face_care', false, 'dropper'], ['Dầu dưỡng da mặt tầm xuân', 'face_care', false, 'dropper'],
  ['Dầu gội khô dạng bột', 'hair_care', false, 'tin'], ['Sữa rửa mặt dạng gel dịu nhẹ', 'face_care', true, 'pump'], ['Son dưỡng môi', 'lip_care', false, 'stick'],
  ['Toner niacinamide 4%', 'skin_care', false, 'bottle'],
] as const) assert.equal(vialShape(title, cat, rinse), shape, title)

console.log('check-vial: đạt')
