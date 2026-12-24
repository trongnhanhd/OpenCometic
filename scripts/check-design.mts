/**
 * Kiểm thử phần tạo công thức (giới hạn pháp lý, so sánh nguyên liệu, giá vốn, nơi mua, bộ kit), chạy thẳng bằng Node:
 *   node scripts/check-design.mts
 */
import { DEFAULT_KIT, kitCost, kitNeeds, planPurchase, readKitPlan, type Offer } from '../lib/costing.ts'
import { checkLegal, findCandidates, findSavings, indexLimits, legalMax, legalState, missingRoles, productForm, startPct, type Brief, type DesignIng, type LegalArea, type LegalLimit } from '../lib/design.ts'
import { autoRole, nextRole } from '../lib/ingredients.ts'

let failed = 0
const eq = (got: unknown, want: unknown, msg: string) => {
  const good = JSON.stringify(got) === JSON.stringify(want)
  if (!good) failed++
  console.log(good ? `  ✓ ${msg}` : `  ✗ ${msg}: được ${JSON.stringify(got)}, cần ${JSON.stringify(want)}`)
}

console.log('Pháp lý')
const VN: LegalArea = { code: 'VN', name: 'Việt Nam', jurisdictions: ['VN', 'ASEAN'], status: 'verified' }
const EU: LegalArea = { code: 'EU', name: 'EU', jurisdictions: ['EU'], status: 'verified' }
const US: LegalArea = { code: 'US', name: 'Hoa Kỳ', jurisdictions: ['US'], status: 'no_positive_list' }
const rows: LegalLimit[] = [
  { id: 'ing_phenoxyethanol', j: 'ASEAN', t: 'all', max: 1, factor: 1, ref: 'VI/29' },
  { id: 'ing_phenoxyethanol', j: 'EU', t: 'all', max: 1, factor: 1, ref: 'V/29' },
  { id: 'ing_sodium_benzoate', j: 'EU', t: 'rinse_off', max: 2.5, factor: 0.847, ref: 'V/1' },
  { id: 'ing_sodium_benzoate', j: 'EU', t: 'leave_on', max: 0.5, factor: 0.847, ref: 'V/1' },
]
const limits = indexLimits(rows)
const pres = (id: string) => ({ id, functions: ['preservative'] })
eq(checkLegal(pres('ing_phenoxyethanol'), 1, 'leave_on', [VN, EU], limits).map((h) => h.status), ['ok', 'ok'], 'đúng 1% phenoxyethanol là đạt, Việt Nam theo giới hạn ASEAN')
eq(checkLegal(pres('ing_phenoxyethanol'), 1.01, 'leave_on', [VN], limits)[0].status, 'exceeds', '1,01% là vượt')
eq(legalMax(checkLegal(pres('ing_sodium_benzoate'), 0.59, 'leave_on', [EU], limits)), 0.59, 'quy đổi giới hạn theo axit, làm tròn xuống')
eq(legalState(checkLegal(pres('ing_sodium_benzoate'), 0.6, 'leave_on', [EU], limits)), 'fail', 'benzoate 0,6% vượt với sản phẩm lưu trên da')
eq(legalState(checkLegal(pres('ing_sodium_benzoate'), 0.6, 'rinse_off', [EU], limits)), 'ok', 'cùng mức đó đạt với sản phẩm rửa trôi')
eq(checkLegal(pres('ing_la'), 0.5, 'leave_on', [VN, US], limits).map((h) => h.status), ['not_listed', 'no_limit'], 'chất bảo quản không có trong danh mục')
{
  const bha = { id: 'ing_salicylic_acid', functions: ['exfoliant'] }
  const lim = indexLimits([{ id: bha.id, j: 'EU', t: 'all', max: 2, factor: 1, ref: 'III/98', body: 0.5, lip: 0.5, dry: true }, { id: 'ing_ipbc', j: 'EU', t: 'leave_on', max: 0.01, factor: 1, ref: 'V/56', body: 0 }])
  const at = (id: string, pct: number, category: string, kind: 'leave_on' | 'rinse_off', title: string) => checkLegal({ id, functions: [] }, pct, kind, [EU], lim, productForm(category, kind, title)).map((h) => [h.status, h.max])
  eq(at(bha.id, 1.5, 'face_care', 'leave_on', 'Tinh chất BHA'), [['ok', 2]], 'axit salicylic 1,5% cho mặt là đạt')
  eq(at(bha.id, 1.5, 'body_care', 'leave_on', 'Sữa dưỡng thể BHA'), [['exceeds', 0.5]], 'cùng mức đó vượt ở sản phẩm dưỡng thể')
  eq(at(bha.id, 1.5, 'body_care', 'rinse_off', 'Sữa tắm BHA'), [['ok', 2]], 'sữa tắm rửa trôi vẫn theo mức chung')
  eq(at(bha.id, 0.5, 'body_care', 'leave_on', 'Xịt BHA mụn lưng'), [['condition', 0.5]], 'dạng xịt cần xác nhận')
  eq(at('ing_ipbc', 0.005, 'body_care', 'leave_on', 'Kem tay'), [['exceeds', 0]], 'IPBC không được dùng cho sản phẩm dưỡng thể')
  eq(legalState([{ area: 'EU', status: 'condition', max: 0.5, ref: null }]), 'check', 'cần xác nhận không phải là không đạt')
}
eq(checkLegal({ id: 'ing_glycerin', functions: ['humectant'] }, 5, 'leave_on', [VN], limits), [], 'chất không bị giới hạn thì không báo gì')

console.log('Vai trò tự điền')
eq(autoRole(['humectant']), 'Giữ ẩm', 'một chức năng')
eq(autoRole(['emollient', 'thickener', 'wax']), 'Làm mềm, tạo đặc', 'tối đa hai chức năng')
eq(autoRole(['emollient', 'thickener'], 'thickener'), 'Tạo đặc, làm mềm', 'chức năng đã chọn đứng trước')
eq(autoRole([]), '', 'nguyên liệu tự nhập để trống')
eq(nextRole('', [], ['solvent']), 'Dung môi', 'điền ô trống')
eq(nextRole('Tạo đặc, làm mềm', ['emollient', 'thickener'], ['wax']), 'Sáp', 'đổi nguyên liệu thì vai trò đổi theo')
eq(nextRole('Giữ ẩm', ['humectant'], []), '', 'tên không còn khớp thì bỏ vai trò đã điền')
eq(nextRole('q.s. đến pH 5,0', ['ph_adjuster'], ['humectant']), 'q.s. đến pH 5,0', 'giữ ghi chú tự viết')

console.log('So sánh nguyên liệu')
const ing = (id: string, over: Partial<DesignIng> = {}): DesignIng => ({
  id, name: id, inci: id, functions: ['emollient'], phase: 'oil', min: 1, max: 10, vegan: true, allergens: [], skin: [70, 70, 70, 70, 70], uses: 0, ...over,
})
const brief: Brief = { skin: ['oily'], avoid: ['vegan', 'nut_free'], kind: 'leave_on', areas: [VN] }
const ings = [
  ing('a', { skin: [90, 40, 60, 60, 60] }), ing('b', { skin: [60, 85, 60, 60, 60] }), ing('sap_ong', { vegan: false }), ing('hanh_nhan', { allergens: ['tree_nut'] }),
  ing('cam', { max: 0, min: 0 }), ing('nuoc', { functions: ['humectant'], phase: 'water' }),
]
const base = { ings, brief, limits, prices: new Map([['a', 100], ['b', 40]]), owned: new Set<string>(), used: new Set<string>() }
eq(findCandidates({ ...base, fn: 'emollient' }).map((c) => c.ing.id), ['b', 'a'], 'lọc chất cấm, trái yêu cầu, khác chức năng; xếp theo da dầu')
eq(findCandidates({ ...base, fn: 'emollient', used: new Set(['b']) }).map((c) => c.ing.id), ['a'], 'không gợi ý lại chất đang dùng')
eq(startPct({ min: 0.5, max: 5 }, 1), 1, 'tỷ lệ gợi ý không vượt giới hạn')
eq([startPct({ min: 1, max: 20 }, null), startPct({ min: 0.5, max: 1 }, null)], [4.5, 0.71], 'thêm mới thì nghiêng về đầu thấp của khoảng dùng')
eq(startPct({ min: 1, max: 10 }, null, 20), 10, 'thay nguyên liệu thì đưa về khoảng thường dùng')
eq(findSavings({ ...base, items: [{ ing: ings[0], pct: 5 }], used: new Set(['a']) }).map((x) => [x.to.ing.id, x.save]), [['b', 300]], 'gợi ý loại rẻ hơn, tính tiền giảm cho 100 g')
eq(findSavings({ ...base, items: [{ ing: ings[1], pct: 5 }], used: new Set(['b']) }), [], 'không gợi ý loại đắt hơn')
eq(missingRoles([{ id: 'ing_aqua', functions: ['solvent'], phase: 'water' }, ings[0]], false, 'leave_on').map((r) => r.fn), ['preservative', 'emulsifier', 'humectant', 'thickener', 'antioxidant'], 'nhắc vai trò còn thiếu của nhũ tương')
const keep = (id: string, covers: DesignIng['covers'], over: Partial<DesignIng> = {}) => ing(id, { functions: ['preservative'], phase: 'water', min: 0.1, max: 0.5, covers, ...over })
const sorbate = keep('sorbate', ['fungi'], { skin: [95, 95, 95, 95, 95], uses: 20 })
const benzyl = keep('benzyl', ['bacteria'], { uses: 5 })
const phenoxy = keep('phenoxy', ['bacteria', 'fungi'])
const noLimit = { ...base, ings: [sorbate, benzyl, phenoxy], brief: { ...brief, areas: [] }, fn: 'preservative' }
eq(findCandidates(noLimit)[0].ing.id, 'phenoxy', 'chưa có chất bảo quản thì ưu tiên chất chống được cả vi khuẩn lẫn nấm')
eq(findCandidates({ ...noLimit, used: new Set(['sorbate']) }).map((c) => c.ing.id).sort(), ['benzyl', 'phenoxy'], 'đã có chất chống nấm thì đưa ra chất chống vi khuẩn')
const kept = (i: DesignIng, pct: number) => missingRoles([{ id: 'ing_aqua', functions: ['solvent'], phase: 'water' }, { ...i, pct }], true, 'leave_on').find((r) => r.fn === 'preservative')?.why ?? ''
eq(kept(sorbate, 0.2), 'chất bảo quản đang có chưa chống được vi khuẩn ở tỷ lệ này', 'nhắc khi chất bảo quản chưa đủ phổ')
eq(kept(phenoxy, 0.05), 'chất bảo quản đang có chưa chống được vi khuẩn và nấm ở tỷ lệ này', 'nhắc khi chất bảo quản dưới liều')
eq([kept(phenoxy, 0.2), kept({ ...sorbate, covers: undefined }, 0.2)], ['', ''], 'đủ phổ hoặc chưa tải dữ liệu thì không nhắc')

console.log('Giá vốn và nơi mua')
const offer = (ingredient_id: string, supplier: string, price_vnd: number, pack_g: number): Offer => ({ ingredient_id, supplier, price_vnd, pack_g, kind: 'mine' })
const needs = [{ id: 'x', name: 'X', g: 100 }, { id: 'y', name: 'Y', g: 100 }]
const offers = [offer('x', 'A', 50000, 100), offer('y', 'B', 50000, 100), offer('x', 'C', 60000, 100), offer('y', 'c', 60000, 100)]
eq(planPurchase(needs, offers, 0).cheapest.shops, ['A', 'B'], 'không phí gửi thì mua mỗi món nơi rẻ nhất')
eq((({ shops, total }) => [shops, total])(planPurchase(needs, offers, 30000).cheapest), [['C'], 150000], 'có phí gửi thì gom một nơi rẻ hơn; tên viết hoa thường là một')
eq(planPurchase(needs, offers, 0).fewest.shops, ['C'], 'ít nơi mua nhất')
eq(planPurchase([{ id: 'x', name: 'X', g: 250 }], [offer('x', 'A', 50000, 100)], 0).cheapest.lines.map((l) => [l.packs, l.buy, l.used]), [[3, 150000, 125000]], 'mua theo gói chẵn, giá vốn theo lượng dùng')
eq(planPurchase([...needs, { id: 'z', name: 'Z', g: 1 }], offers, 0).cheapest.missing.map((n) => n.id), ['z'], 'món chưa có giá được liệt kê')
const many = Array.from({ length: 15 }, (_, i) => offer('x', `S${i}`, 50000 + i, 100)).concat(offer('y', 'S14', 50000, 100))
eq(planPurchase(needs, many, 30000).cheapest.shops, ['S14'], 'nhiều nơi mua vẫn gom được')

console.log('Bộ kit')
const kit = { ...DEFAULT_KIT, batch_g: 100, sets: 2, waste: 0, ship: 10000, packaging: 5000, labor: 5000, margin: 50, excluded: ['ing_aqua'] }
const kn = kitNeeds([{ id: 'ing_aqua', name: 'Nước', pct: 80 }, { id: 'x', name: 'X', pct: 15 }, { id: 'x', name: 'X', pct: 5 }], kit)
eq(kn, [{ id: 'x', name: 'X', g: 40 }], 'bỏ phần không kèm, gộp dòng trùng')
eq(kitCost(planPurchase(kn, [offer('x', 'A', 50000, 100)], kit.ship).cheapest, kit), { ingredients: 15000, cost: 25000, price: 50000, profit: 25000, outlay: 80000, breakEven: 2 }, 'giá vốn, giá bán, vốn bỏ ra và điểm hoà vốn')
eq(kitCost(planPurchase(kn, [], 0).cheapest, kit).price, null, 'thiếu giá thì không gợi ý giá bán')
eq(readKitPlan({ margin: 500, sets: 'x', excluded: ['a', 3] }), { ...DEFAULT_KIT, margin: 90, excluded: ['a'] }, 'đọc kế hoạch lưu sai kiểu')

if (failed) { console.log(`\n${failed} kiểm thử hỏng`); process.exit(1) }
console.log('\nTất cả đạt')
