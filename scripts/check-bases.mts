/**
 * Kiểm thử bảng dạng nền (lib/bases.ts):
 *   node scripts/check-bases.mts
 */
import { ACTIVES, type ProfileInput } from '../lib/skin-research.ts'
import { FORMULA_TEMPLATES, templateBySlug } from '../lib/formula-templates.ts'
import { BASES, FAMILY, activeFit, baseById, baseOfTemplate, basesForActive, bestBase, rankBases } from '../lib/bases.ts'

let failed = 0
const eq = (got: unknown, want: unknown, msg: string) => {
  const good = JSON.stringify(got) === JSON.stringify(want)
  if (!good) failed++
  console.log(good ? `  ✓ ${msg}` : `  ✗ ${msg}: được ${JSON.stringify(got)}, cần ${JSON.stringify(want)}`)
}
const ok = (cond: boolean, msg: string) => eq(!!cond, true, msg)

console.log('Bảng dạng nền')
eq(new Set(BASES.map((b) => b.id)).size, BASES.length, 'mã nền không trùng nhau')
ok(BASES.every((b) => b.name && b.one.endsWith('.')), 'nền nào cũng có tên và một câu mô tả')
ok(BASES.every((b) => FAMILY[b.family]), 'họ nền có trong FAMILY')
ok(BASES.every((b) => b.pros.length >= 2 && b.cons.length >= 2 && b.keep && b.needs.length), 'nền nào cũng có lợi, hại, cách giữ và dụng cụ')
ok(BASES.every((b) => b.oil[0] <= b.oil[1] && b.oil[1] <= 100), 'khoảng dầu hợp lệ')
ok(BASES.every((b) => Object.values(b.feel).every((v) => v >= 0 && v <= 10)), 'cảm giác trong thang 0–10')
ok(BASES.every((b) => !b.ph || (b.ph[0] < b.ph[1] && b.ph[0] >= 2 && b.ph[1] <= 10)), 'khoảng pH hợp lệ')
ok(BASES.every((b) => (b.water ? b.ph !== null : true)), 'nền có nước thì phải đo pH')
ok(BASES.every((b) => (!b.water ? !b.carries.includes('water') : true)), 'nền khan không mang hoạt chất tan trong nước')
ok(BASES.every((b) => b.carries.length > 0 && !b.carries.includes('none')), 'nền nào cũng mang được ít nhất một pha')
ok(BASES.every((b) => templateBySlug(b.example)), 'mẫu công thức ví dụ của mỗi nền có thật')
ok(BASES.filter((b) => b.water).every((b) => `${b.keep} ${b.cons.join(' ')} ${b.pros.join(' ')}`.includes('bảo quản')), 'nền có nước đều nói tới chất bảo quản')

console.log('Hoạt chất hợp nền nào')
eq(activeFit('gel', 'ing_retinol').ok, false, 'retinol tan trong dầu: không vào gel nước')
eq(activeFit('kem', 'ing_retinol').ok, true, 'retinol vào được kem')
eq(activeFit('dau', 'ing_niacinamide').ok, false, 'niacinamide tan trong nước: không vào dầu khan')
eq(activeFit('gel', 'ing_salicylic_acid').ok, true, 'axit salicylic hoà dung môi rồi vào gel')
eq(activeFit('dau', 'ing_salicylic_acid').ok, false, 'axit salicylic không vào nền khan')
eq(activeFit('kem', 'ing_ascorbic_acid').ok, false, 'vitamin C dạng axit cần sản phẩm riêng')
eq(activeFit('sap', 'ing_tocopherol').ok, true, 'vitamin E vào được sáp')
ok(basesForActive('ing_niacinamide').every((b) => b.water), 'niacinamide chỉ ở nền có nước')
ok(basesForActive('ing_retinol').every((b) => b.oil[1] > 0), 'retinol chỉ ở nền có dầu')
ok(Object.values(ACTIVES).every((a) => a.phase === 'none' || basesForActive(a.id).length > 0), 'hoạt chất nào cũng có ít nhất một nền mang được')

console.log('Chọn nền theo hồ sơ da')
const base: ProfileInput = {
  skin_type: 'normal', sensitivity: 'low', concerns: [], preferences: [], avoid_ingredients: [],
  allergies: null, pregnant_or_nursing: false, age_group: null, climate_zone: null, sun_exposure: null,
}
const top = (p: Partial<ProfileInput>, actives: string[] = []) => bestBase({ ...base, ...p }, actives).base.id
eq(top({ skin_type: 'oily', concerns: ['oiliness'], climate_zone: 'hot_humid' }), 'gel', 'da dầu, nóng ẩm: gel nước')
eq(top({ skin_type: 'dry', climate_zone: 'cold_dry' }), 'kem', 'da khô, lạnh khô: kem dưỡng')
eq(top({ skin_type: 'dry', climate_zone: 'cold_dry', preferences: ['rich_texture'] }), 'kem-giau', 'da khô, lạnh khô, thích đặc: kem giàu dưỡng')
eq(top({ skin_type: 'combination', climate_zone: 'hot_humid' }), 'gel-kem', 'da hỗn hợp, nóng ẩm: gel-kem')
eq(top({ skin_type: 'normal', climate_zone: 'air_conditioned' }), 'kem', 'da thường, phòng máy lạnh: kem')
eq(top({ skin_type: 'oily', concerns: ['acne'], climate_zone: 'hot_humid' }, ['ing_retinol']), 'gel-kem', 'muốn dùng retinol thì phải có pha dầu, nhẹ nhất là gel-kem')
eq(top({ skin_type: 'dry', preferences: ['light_texture'] }), 'lotion', 'da khô nhưng thích mỏng nhẹ: lotion')
ok(rankBases({ ...base, skin_type: 'oily' }, ['ing_retinol']).find((x) => x.base.id === 'gel')!.blocked !== null, 'gel bị chặn khi chọn retinol')
ok(rankBases({ ...base }, []).every((x) => x.blocked === null), 'không chọn hoạt chất thì không nền nào bị chặn')
ok(rankBases({ ...base, skin_type: 'dry' }, [])[0].pros.length > 0, 'nền đứng đầu có nêu lý do')
eq(rankBases(base).length, BASES.length, 'xếp hạng đủ mọi nền')

console.log('Nhận ra nền của mẫu công thức')
const of = (slug: string) => baseOfTemplate(templateBySlug(slug)!)
eq(of('kem-duong-am'), 'kem', 'kem dưỡng ẩm')
eq(of('gel-duong-am'), 'gel', 'gel dưỡng ẩm')
eq(of('serum-goc-nuoc'), 'serum', 'serum gốc nước')
eq(of('nuoc-can-bang'), 'nuoc', 'nước cân bằng')
eq(of('dau-duong-da'), 'dau', 'dầu dưỡng da')
eq(of('son-duong-moi'), 'sap', 'son dưỡng môi')
eq(of('bo-duong-the'), 'bo', 'bơ dưỡng thể')
eq(of('mat-na-dat-set'), 'bot', 'mặt nạ đất sét dạng bột')
eq(of('sua-rua-mat'), 'rua-troi', 'sữa rửa mặt gel')
eq(of('dau-tay-trang'), 'dau-tay-trang', 'dầu tẩy trang')
eq(of('serum-hai-lop'), 'serum-2-lop', 'serum hai lớp')
eq(of('sua-duong-the'), 'lotion', 'sữa dưỡng thể')
ok(FORMULA_TEMPLATES.every((t) => baseById(baseOfTemplate(t))), 'mẫu nào cũng xếp được vào một nền có thật')
const dist = new Map<string, number>()
for (const t of FORMULA_TEMPLATES) dist.set(baseOfTemplate(t), (dist.get(baseOfTemplate(t)) ?? 0) + 1)
ok(dist.size >= 10, `mẫu trải trên ${dist.size} nền`)
console.log('  ' + [...dist].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '))

console.log(failed ? `check-bases: ${failed} lỗi` : 'check-bases: đạt')
process.exit(failed ? 1 : 0)
