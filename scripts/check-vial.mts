// Lọ phân lớp và bó hoa: phần trăm theo nhóm, chiều cao từng lớp, kiểu lọ, cây theo nguyên liệu. Chạy: node scripts/check-vial.mts
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PLANT_DUST, PLANT_IDS, recipePlants, topFirst } from '../lib/plants.ts'
import { PLANT_PARTS } from '../lib/plant-parts.ts'
import { LAYERS, doseLayers, layerName, vialLayers, vialShape, wholeLayer } from '../lib/vial.ts'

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

// Cây sau lọ: chỉ cây có trong bảng thành phần, cây đặc trưng trước dầu nền, tối đa ba
assert.deepEqual(recipePlants(['Aqua', 'Simmondsia Chinensis Seed Oil', 'Helianthus Annuus Seed Oil', 'Cocos Nucifera Oil', 'Rosa Canina Fruit Oil']), ['hoa-hong', 'huong-duong', 'dua'])
assert.deepEqual(recipePlants(['Camellia Sinensis Leaf Extract']), ['tra-xanh'])
assert.deepEqual(recipePlants(['Camellia Japonica Seed Oil']), ['tra-hoa'])
assert.deepEqual(recipePlants(['Cera Alba', 'Sucrose']), ['mat-ong'])
// Tên gần giống không được nhận nhầm; không có cây nào thì là bọt nước
assert.deepEqual(recipePlants(['Aqua', 'Niacinamide', 'Melanin', 'Citric Acid', 'Coco-Glucoside', 'Cetearyl Olivate (and) Sorbitan Olivate']), ['bot-nuoc'])
assert.deepEqual(topFirst(['ca-cao', 'xoai', 'huong-duong']), ['huong-duong', 'ca-cao', 'xoai'])
assert.deepEqual(topFirst(['ca-cao', 'qua-bo', 'canh-hat']), ['ca-cao', 'qua-bo', 'canh-hat'])
// Hình nào được gọi tên cũng phải có trong tệp hình
const sprite = readFileSync(new URL('../public/hoa.svg', import.meta.url), 'utf8')
for (const id of [...PLANT_IDS, 'hoa-sen']) assert.ok(sprite.includes(`<symbol id="${id}"`), `thiếu hình ${id}`)

// Hình động: thân và từng bộ phận của mọi cây đều có trong tệp hình động, không thừa không thiếu
const moving = readFileSync(new URL('../public/hoa-dong.svg', import.meta.url), 'utf8')
const drawn = new Set([...moving.matchAll(/<symbol id="([^"]+)"/g)].map((m) => m[1]))
for (const [id, parts] of Object.entries(PLANT_PARTS)) {
  assert.ok(sprite.includes(`<symbol id="${id}"`), `cây lạ ${id}`)
  for (let i = 0; i <= parts.length; i++) assert.ok(drawn.delete(`${id}-${i}`), `thiếu bộ phận ${id}-${i}`)
  for (const [kind, x, y] of parts) {
    assert.ok(['gat', 'du', 'la', 'noi', 'bay'].includes(kind), `${id}: kiểu ${kind}`)
    assert.ok(x >= 0 && x <= 100 && y >= 0 && y <= 140, `${id}: khớp nằm ngoài khung`)
  }
}
assert.deepEqual([...drawn].filter((id) => PLANT_PARTS[id.replace(/-\d+$/, '')]), [], 'bộ phận vẽ ra mà không dùng')
// Bông sen nền ở trang chủ đứng yên có chủ ý
for (const id of PLANT_IDS) assert.ok(id === 'sen-nen' || PLANT_PARTS[id] || PLANT_DUST[id], `${id} đứng yên hoàn toàn`)
for (const id of Object.keys(PLANT_DUST)) assert.ok(sprite.includes(`<symbol id="${id}"`), `thứ rơi của cây lạ ${id}`)
// Mỗi kiểu chuyển động có luật CSS và chỉ chạy khi trang cho phép
const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8')
for (const kind of ['gat', 'du', 'la', 'noi', 'bay']) assert.ok(css.includes(`[data-motion='on'] .vial-${kind} {`), `thiếu chuyển động ${kind}`)
for (const line of css.split('\n')) if (/^\.vial[^{]*\{[^}]*animation:/.test(line)) assert.fail(`chuyển động chạy cả khi đã tắt: ${line.slice(0, 80)}`)

// Chất chưa có liều thường dùng và nước vẫn có hình: cả lọ một màu
assert.deepEqual(wholeLayer({ id: 'ing_aqua', functions: ['solvent'] }), [{ key: 'nuoc', pct: 0, part: 1 }])
assert.equal(wholeLayer({ id: 'ing_x', functions: ['active'] })[0].key, 'hoat-chat')
assert.equal(wholeLayer({ id: 'ing_x', functions: [] })[0].key, 'nen')

console.log('check-vial: đạt')
