/**
 * Kiểm thử khay công thức (lib/tray.ts):
 *   node scripts/check-tray.mts
 */
import { draftFromTray, labParam, parseTray, readTray, startPct, toggleTray, trayString, TRAY_MAX, type TrayIngredient } from '../lib/tray.ts'

let failed = 0
const ok = (cond: boolean, msg: string) => {
  if (!cond) failed++
  console.log(`  ${cond ? '✓' : '✗'} ${msg}`)
}
const ing = (id: string, fns: string[], phase: string | null, lo: number | null = null, hi: number | null = null): TrayIngredient => ({
  id: `ing_${id}`, name_vi: id, functions: fns, phase_hint: phase, typical_use_min: lo, typical_use_max: hi,
})
const total = (d: ReturnType<typeof draftFromTray>) => Math.round((d.water + d.rows.reduce((s, r) => s + r.pct, 0)) * 100) / 100

console.log('URL khay')
ok(JSON.stringify(parseTray('niacinamide,ing_glycerin,niacinamide')) === '["ing_niacinamide","ing_glycerin"]', 'bỏ trùng, chấp nhận cả tiền tố ing_')
ok(parseTray('a,B!,;drop table,x y').length === 1, 'bỏ id không hợp lệ')
ok(parseTray(Array.from({ length: 40 }, (_, i) => `x${i}`).join(',')).length === TRAY_MAX, `tối đa ${TRAY_MAX}`)
ok(parseTray(['a', 'b,c']).length === 3, 'nhận nhiều tham số tray')
ok(trayString(['ing_a', 'ing_b']) === 'a,b', 'ghi lại URL gọn')
ok(toggleTray(['ing_a'], 'ing_a').length === 0 && toggleTray(['ing_a'], 'ing_b').length === 2, 'bật tắt nguyên liệu')

console.log('Liều khởi điểm')
ok(startPct(ing('n', ['active'], 'water', 2, 5)) === 3.5, 'giữa khoảng thường dùng')
ok(startPct(ing('jojoba', ['emollient'], 'oil', 1, 100)) === 10, 'khoảng rộng (dầu nền 1–100 %) bắt đầu ở 10 %')
ok(startPct(ing('aloe', ['humectant'], 'water', 15, 99)) === 15, 'khoảng rộng nhưng liều tối thiểu cao hơn 10 % thì lấy liều tối thiểu')
ok(startPct(ing('p', ['preservative'], 'cool_down')) === 1, 'thiếu khoảng thì theo chức năng')
ok(startPct(ing('z', [], null)) === 1, 'không biết gì thì 1 %')

console.log('Bản nháp có nước')
const serum = draftFromTray([ing('niacinamide', ['active'], 'water', 2, 5), ing('glycerin', ['humectant'], 'water', 2, 5)])
ok(serum.water === 93 && total(serum) === 100, `thêm nước đủ 100 % (nước ${serum.water} %)`)
ok(serum.notes.some((n) => n.text.includes('chất bảo quản')), 'nhắc thiếu chất bảo quản')
ok(labParam(serum) === 'aqua:93,niacinamide:3.5,glycerin:3.5', `chuỗi /lab: ${labParam(serum)}`)
const cream = draftFromTray([ing('shea', ['butter'], 'solid', 5, 15), ing('glycerin', ['humectant'], 'water', 2, 5), ing('pe', ['preservative'], 'cool_down', 0.5, 1)])
ok(cream.notes.some((n) => n.text.includes('nhũ hoá')), 'có dầu và nước mà thiếu chất nhũ hoá thì cảnh báo')
ok(!cream.notes.some((n) => n.text.includes('chất bảo quản')), 'đã có chất bảo quản thì không nhắc')
const heavy = draftFromTray(Array.from({ length: 6 }, (_, i) => ing(`s${i}`, ['surfactant'], 'water', 20, 30)))
ok(heavy.water >= 4.99 && total(heavy) === 100 && heavy.notes.some((n) => n.level === 'warn' && n.text.includes('95')), `vượt 95 % thì thu nhỏ (nước ${heavy.water} %)`)

console.log('Bản nháp khan')
const balm = draftFromTray([ing('shea', ['butter'], 'solid', 5, 15), ing('jojoba', ['emollient'], 'oil', 5, 30), ing('wax', ['wax'], 'solid', 2, 10)])
ok(balm.anhydrous && balm.water === 0 && total(balm) === 100, 'toàn dầu thì không thêm nước, đủ 100 %')
ok(!labParam(balm).includes('aqua'), 'không có nước trong chuỗi /lab')
ok(balm.notes.some((n) => n.text.includes('chống oxy hoá')), 'nhắc chất chống oxy hoá')

console.log('Trường hợp rỗng')
ok(draftFromTray([]).rows.length === 0 && draftFromTray([ing('aqua', ['solvent'], 'water')]).rows.length === 0, 'khay rỗng, hoặc chỉ có nước, không dựng gì')

ok(readTray(null).length === 0 && readTray('{hỏng').length === 0 && readTray('{"a":1}').length === 0, 'khay đã nhớ bị hỏng thì coi như trống')
ok(readTray(JSON.stringify([ing('glycerin', ['humectant'], 'water'), { id: 'x' }, null])).length === 1, 'chỉ giữ nguyên liệu đọc được')
if (failed) {
  console.error(`\n${failed} kiểm thử thất bại`)
  process.exit(1)
}
console.log('\nTất cả kiểm thử khay công thức đều qua')
