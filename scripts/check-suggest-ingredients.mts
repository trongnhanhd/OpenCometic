/**
 * Kiểm thử phần "Trang gợi ý" ở bước Thành phần, chạy thẳng bằng Node:
 *   node scripts/check-suggest-ingredients.mts
 */
import { formulaBase } from '../lib/editor-checks.ts'
import { indexLimits, missingRoles, type Avoid, type DesignIng, type LegalLimit } from '../lib/design.ts'
import { suggestIngredients, type Sample } from '../lib/suggest-ingredients.ts'

let failed = 0
const ok = (good: boolean, msg: string, got?: unknown) => {
  if (!good) failed++
  console.log(good ? `  ✓ ${msg}` : `  ✗ ${msg}: ${JSON.stringify(got)}`)
}

const ing = (id: string, fn: string, phase: string, min: number, max: number, extra: Partial<DesignIng> = {}): DesignIng =>
  ({ id, name: id, inci: id, functions: [fn], phase, min, max, vegan: true, allergens: [], skin: [60, 60, 60, 60, 60], uses: 1, covers: [], ...extra })
const list = [
  ing('ing_aqua', 'solvent', 'water', 0, 100),
  ing('glycerin', 'humectant', 'water', 1, 10),
  ing('ha', 'humectant', 'water', 0.1, 1),
  ing('propanediol', 'humectant', 'water', 1, 10),
  ing('xanthan', 'thickener', 'water', 0.1, 1),
  ing('phenoxy', 'preservative', 'cool_down', 0.5, 1, { covers: ['bacteria', 'fungi'] }),
  ing('sorbat', 'preservative', 'water', 0.1, 0.5, { covers: ['fungi'], uses: 99 }),
  ing('squalane', 'emollient', 'oil', 1, 100),
  ing('sap_ong', 'wax', 'solid', 1, 30, { vegan: false }),
  ing('candelilla', 'wax', 'solid', 1, 30),
  ing('vitamin_e', 'antioxidant', 'oil', 0.1, 1),
  ing('chat_cam', 'active', 'water', 0, 0),
]
const library = new Map(list.map((i) => [i.id, i]))
const samples: Sample[] = [
  ['Gel dưỡng ẩm', 'duong-mat', 1, 1, [['glycerin', 5], ['ha', 0.2], ['propanediol', 3], ['xanthan', 0.8], ['phenoxy', 0.9], ['sorbat', 0.2], ['chat_cam', 1]]],
  ['Kem dưỡng', 'duong-mat', 1, 1, [['glycerin', 3], ['squalane', 6], ['phenoxy', 1]]],
  ['Son dưỡng môi', 'moi', 1, 0, [['squalane', 60], ['sap_ong', 20], ['candelilla', 8], ['vitamin_e', 0.5]]],
  ['Sữa rửa mặt', 'lam-sach', 0, 1, [['glycerin', 2], ['phenoxy', 0.9]]],
]
const areas = [{ code: 'VN', name: 'Việt Nam', jurisdictions: ['ASEAN'], status: 'verified' }]
const rows: LegalLimit[] = [
  { id: 'phenoxy', j: 'ASEAN', t: 'all', max: 0.7, factor: 1, ref: null },
  { id: 'sorbat', j: 'ASEAN', t: 'all', max: 0.6, factor: 1, ref: null },
]
const run = (o: { title?: string; category?: string; avoid?: Avoid[]; have?: [string, number][]; clash?: string } = {}) => {
  const items = (o.have ?? []).map(([id, pct]) => ({ ing: library.get(id)!, pct }))
  return suggestIngredients({
    samples, title: o.title ?? '', category: o.category ?? 'face_care', brief: { skin: [], avoid: o.avoid ?? [], kind: 'leave_on', areas },
    base: formulaBase(items.map((i) => i.ing), false), items, room: 100 - items.reduce((s, i) => s + i.pct, 0), library, limits: indexLimits(rows),
    prices: new Map(), owned: new Set(), missing: missingRoles(items.map((i) => ({ ...i.ing, pct: i.pct })), false, 'leave_on'), clash: (i) => i.id === o.clash,
  })
}
const ids = (r: ReturnType<typeof run>) => r.list.map((x) => x.ing.id)

console.log('Trang gợi ý')
const gel = run({ title: 'Gel cho da dầu' })
ok(gel.from[0] === 'Gel dưỡng ẩm', 'tên sản phẩm chọn đúng mẫu gần nhất', gel.from)
ok(!gel.from.includes('Sữa rửa mặt'), 'không lấy mẫu rửa trôi cho sản phẩm lưu trên da', gel.from)
ok(ids(gel).includes('glycerin') && !ids(gel).includes('chat_cam') && !ids(gel).includes('ing_aqua'), 'có chất hay dùng, không có chất cấm hay nước', ids(gel))
ok(gel.list.find((x) => x.ing.id === 'phenoxy')?.pct === 0.7, 'tỷ lệ của mẫu bị hạ về mức pháp lý', gel.list)
const wet = run({ title: 'Gel', have: [['ing_aqua', 0], ['glycerin', 5]] })
ok(wet.list[0]?.ing.id === 'phenoxy' && wet.list[0].need === 'preservative', 'có nước thì nhắc chất bảo quản đủ phổ trước', wet.list[0])
ok(!ids(wet).includes('glycerin') && !ids(wet).includes('sap_ong'), 'không nhắc lại chất đã có, không lấy mẫu khan', ids(wet))
ok(ids(run({ have: [['ing_aqua', 0], ['phenoxy', 0.7]] })).every((x) => x !== 'sorbat'), 'đã đủ bảo quản thì không mời thêm')
const son = run({ title: 'Son dưỡng môi', category: 'lip_care', avoid: ['vegan'] })
ok(son.from.length === 1 && ids(son).includes('candelilla') && !ids(son).includes('sap_ong'), 'son thuần chay: có sáp candelilla, không có sáp ong', ids(son))
ok(!ids(run({ title: 'Son', category: 'lip_care', have: [['candelilla', 30], ['vitamin_e', 0.5], ['squalane', 69.5]] })).length, 'hết chỗ trong 100% thì thôi gợi ý')
ok(!ids(run({ title: 'Gel', clash: 'ha' })).includes('ha'), 'bỏ chất sinh cảnh báo phối hợp')
ok(run({ category: 'hair_care' }).list.length === 0, 'không có mẫu cùng nhóm thì không đoán')

if (failed) { console.error(`\n${failed} kiểm thử không đạt`); process.exit(1) }
console.log('\nTất cả đạt')
