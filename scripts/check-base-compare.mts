/**
 * Kiểm thử phép so nền theo hoạt chất (lib/base-compare.ts):
 *   node scripts/check-base-compare.mts
 */
import { ACTIVES } from '../lib/skin-research.ts'
import { BASES, baseById } from '../lib/bases.ts'
import { PERMEATION } from '../lib/optimize.ts'
import { COMPARABLE_IDS, GROUP_LABEL, activeInfo, comparableActives, compareActive, doseIn, findActives, frame, targetPh, type LibRow } from '../lib/base-compare.ts'

let failed = 0
const eq = (got: unknown, want: unknown, msg: string) => {
  const good = JSON.stringify(got) === JSON.stringify(want)
  if (!good) failed++
  console.log(good ? `  ✓ ${msg}` : `  ✗ ${msg}: được ${JSON.stringify(got)}, cần ${JSON.stringify(want)}`)
}
const ok = (cond: boolean, msg: string) => eq(!!cond, true, msg)

// Thư viện nguyên liệu giả lập: trang thật lấy tên và liều từ bảng ingredients
const libs = new Map<string, LibRow>(COMPARABLE_IDS.map((id) => [id, { id, name_vi: `Tên ${id}`, inci: id, typical_min: 0.5, typical_max: 2 }]))
const all = comparableActives(libs)
const info = (id: string) => activeInfo(id, libs.get(id))!
const row = (id: string, baseId: string) => compareActive(info(id)).rows.find((r) => r.base.id === baseId)!

console.log('Danh mục hoạt chất')
eq(all.length, COMPARABLE_IDS.length, `${COMPARABLE_IDS.length} hoạt chất so sánh được`)
ok(all.every((a) => a.name && !a.name.startsWith('ing_')), 'hoạt chất nào cũng có tên người đọc được')
ok(all.every((a) => GROUP_LABEL[a.group]), 'hoạt chất nào cũng thuộc một nhóm có nhãn')
ok(all.every((a) => a.phase !== 'none' || ACTIVES[a.id]), 'chỉ hoạt chất trong bảng ACTIVES mới được để pha "cần sản phẩm riêng"')
ok(Object.keys(PERMEATION).every((id) => COMPARABLE_IDS.includes(id)), 'chất nào có số liệu phân tử cũng có trong danh mục')
ok(Object.keys(ACTIVES).every((id) => COMPARABLE_IDS.includes(id)), 'hoạt chất nào trong bảng nghiên cứu cũng có trong danh mục')
eq(activeInfo('ing_khong_co_that'), null, 'mã lạ thì không có trong danh mục')
eq(activeInfo('ing_niacinamide')!.name, 'Niacinamide (vitamin B3)', 'tên lấy từ bảng ACTIVES trước')
eq(comparableActives().length, Object.keys(ACTIVES).length, 'không có thư viện thì chỉ còn hoạt chất có sẵn tên')
ok(all.filter((a) => a.perm).length >= 50, `${all.filter((a) => a.perm).length} hoạt chất có khối lượng phân tử và logP`)

console.log('Ô tìm hoạt chất')
const find = (q: string) => findActives(all, q).map((a) => a.id)
eq(find('').length, all.length, 'chưa gõ gì thì hiện cả danh mục')
ok(find('aha').length >= 5, `gõ "AHA" ra ${find('aha').length} axit`)
ok(find('bha').includes('ing_salicylic_acid'), 'gõ "BHA" ra axit salicylic')
ok(find('vitamin c').length >= 6, `gõ "vitamin C" ra ${find('vitamin c').length} dạng`)
ok(find('vitamin a').length >= 3, 'gõ "vitamin A" ra nhóm retinoid')
ok(find('rau ma').length >= 4, 'gõ "rau má" không dấu vẫn ra hoạt chất rau má')
ok(find('RAU MÁ').length >= 4, 'gõ hoa có dấu cũng ra')
ok(find('peptide').length >= 4, 'gõ "peptide" ra nhóm peptide')
ok(find('niacinamide').includes('ing_niacinamide') && find('b3').includes('ing_niacinamide'), 'gõ tên hoặc "B3" đều ra niacinamide')
ok(find('Hyaluronic').length >= 2, 'gõ tên INCI cũng ra')
eq(find('xyz'), [], 'chữ lạ thì không ra gì')

console.log('Khung đại diện của nền')
for (const b of BASES) {
  const a = info('ing_niacinamide')
  const f = frame(b, a, 1, targetPh(b, a))
  const total = Math.round(f.items.reduce((s, x) => s + x.pct, 0) * 10) / 10
  if (total !== 100) { failed++; console.log(`  ✗ khung nền ${b.id} cộng lại ${total}%, cần 100%`) }
}
ok(true, 'khung của 14 nền đều cộng đủ 100%')
ok(frame(baseById('rua-troi')!, info('ing_niacinamide'), 1, 5).product_type === 'rinse_off', 'nền rửa trôi được tính là sản phẩm rửa trôi')
ok(!frame(baseById('dau')!, info('ing_tocopherol'), 1, null).contains_water, 'nền dầu khan không có nước')
eq(targetPh(baseById('dau')!, info('ing_tocopherol')), null, 'nền khan không đặt pH')
eq(targetPh(baseById('gel')!, info('ing_salicylic_acid')), 4, 'pH đặt cho BHA trong gel là giữa phần giao 3,5–4,5')

console.log('Nền nào mang được hoạt chất nào')
eq(row('ing_niacinamide', 'dau').ok, false, 'niacinamide không vào dầu khan')
eq(row('ing_niacinamide', 'gel').ok, true, 'niacinamide vào gel nước')
eq(row('ing_retinol', 'gel').ok, false, 'retinol không vào gel nước')
eq(row('ing_retinol', 'kem').ok, true, 'retinol vào kem dưỡng')
eq(row('ing_salicylic_acid', 'nuoc').ok, false, 'BHA cần dung môi, không vào nước đơn thuần')
eq(row('ing_glycolic_acid', 'gel').ok, true, 'AHA vào gel nước')
eq(row('ing_magnesium_ascorbyl_phosphate', 'gel').ok, true, 'MAP vào được gel ở mép trên khoảng pH')
ok(compareActive(info('ing_ascorbic_acid')).ok.length === 0, 'vitamin C dạng axit: không nền chung nào mang được')
ok(compareActive(info('ing_ascorbic_acid')).verdict.includes('sản phẩm riêng'), 'câu đánh giá nói cần sản phẩm riêng')

console.log('Thấm, pH và liều')
const gly = compareActive(info('ing_glycolic_acid'))
const glySerum = gly.rows.find((r) => r.base.id === 'serum')!
const glyKem = gly.rows.find((r) => r.base.id === 'kem')!
ok(glySerum.freeAcid! > glyKem.freeAcid!, 'serum đặt pH thấp hơn nên AHA có nhiều axit tự do hơn kem')
ok(glySerum.index! > glyKem.index!, 'cùng liều, AHA vào da nhiều hơn ở nền pH thấp')
ok(gly.rows.find((r) => r.base.id === 'rua-troi')!.index! < glySerum.index!, 'nền rửa trôi thấm ít hơn hẳn vì bị rửa đi')
eq(gly.rows.find((r) => r.base.id === 'rua-troi')!.vehicle, 0.1, 'hệ số nền của nền rửa trôi là 0,1')
ok(row('ing_retinol', 'kem-giau').vehicle > 1, 'nền có bơ sáp khoá ẩm được cộng hệ số thấm')
ok(compareActive(info('ing_sodium_hyaluronate')).ok.every((r) => r.index === null), 'polyme phân tử lớn không tính chỉ số thấm')
ok(compareActive(info('ing_sodium_hyaluronate')).verdict.includes('bề mặt'), 'câu đánh giá của polyme nói về bề mặt da')
ok(doseIn(baseById('gel-kem')!, info('ing_thd_ascorbate')).why !== null, 'nền ít dầu thì hạ liều hoạt chất tan trong dầu, có nói lý do')
eq(doseIn(baseById('dau')!, info('ing_tocopherol')).why, null, 'nền toàn dầu không phải hạ liều')
ok(compareActive(info('ing_niacinamide')).ok.every((r) => r.dose > 0 && r.dose <= 10), 'liều dùng trong mọi nền đều hợp lệ')
ok(compareActive(info('ing_niacinamide')).rows.every((r) => r.index === null || (r.index >= 0 && r.index <= 100)), 'chỉ số thấm nằm trong thang 0–100')

console.log('Giữ hoạt tính')
eq(row('ing_retinal', 'serum').keep.level, 'warn', 'retinoid trong nền nước: cảnh báo oxy hoá')
eq(row('ing_retinal', 'dau').keep.level, 'good', 'retinoid trong nền khan: giữ được lâu hơn')
eq(row('ing_niacinamide', 'gel').keep.level, 'ok', 'niacinamide bền trong nền nước nếu đủ bảo quản')
ok(row('ing_tripeptide_1', 'serum').keep.text.includes('Peptide'), 'peptide có lưu ý riêng')
ok(BASES.filter((b) => b.water).every((b) => row('ing_niacinamide', b.id).keep.text.includes('bảo quản') || !row('ing_niacinamide', b.id).ok), 'nền có nước luôn nhắc chất bảo quản')

console.log('Chạy hết danh mục')
let empty = 0
for (const a of all) {
  const c = compareActive(a)
  if (c.rows.length !== BASES.length) { failed++; console.log(`  ✗ ${a.id}: thiếu nền`) }
  if (!c.verdict) { failed++; console.log(`  ✗ ${a.id}: không có câu đánh giá`) }
  if (!c.ok.length) empty++
  for (const r of c.ok) {
    if (r.ph != null && r.base.ph && (r.ph < r.base.ph[0] - 0.01 || r.ph > r.base.ph[1] + 0.01)) { failed++; console.log(`  ✗ ${a.id} ở ${r.base.id}: pH ${r.ph} ngoài khoảng nền`) }
    if (a.phMin != null && a.phMax != null && r.ph != null && (r.ph < a.phMin - 0.01 || r.ph > a.phMax + 0.01)) { failed++; console.log(`  ✗ ${a.id} ở ${r.base.id}: pH ${r.ph} ngoài khoảng hoạt chất`) }
  }
}
ok(true, `${all.length} hoạt chất đều so được trên ${BASES.length} nền`)
eq(empty, 4, 'bốn chất cần sản phẩm riêng (vitamin C dạng axit, kaolin, tinh dầu tràm trà, lưu huỳnh) không vào nền chung')
const top = (id: string) => compareActive(info(id)).best!.base.id
console.log(`  nền vào da nhiều nhất: niacinamide → ${top('ing_niacinamide')}, BHA → ${top('ing_salicylic_acid')}, retinol → ${top('ing_retinol')}, ceramide → ${top('ing_ceramide_np')}`)

console.log(failed ? `check-base-compare: ${failed} lỗi` : 'check-base-compare: đạt')
process.exit(failed ? 1 : 0)
