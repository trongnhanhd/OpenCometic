/**
 * Kiểm thử kiểm tra mức sẵn sàng của hồ sơ PIF (lib/pif.ts):
 *   node scripts/check-pif.mts
 */
import { missingLabel, parseResult, progress, readiness, restricted, type Dossier, type ReadinessInput, type Snapshot } from '../lib/pif.ts'

let failed = 0
const ok = (cond: boolean, msg: string) => {
  if (!cond) failed++
  console.log(`  ${cond ? '✓' : '✗'} ${msg}`)
}

const snap: Snapshot = {
  recipe: { id: 'r1', slug: 'kem', title_vi: 'Kem', product_type: 'leave_on', category: 'skin_care', version: 2, ph_min: 5, ph_max: 6, shelf_life_months: 6,
    storage_vi: null, benefits_vi: 'Dưỡng ẩm', usage_vi: 'Thoa sáng tối', contraindications_vi: null, license: 'CC-BY-SA-4.0', author_name: 'A', contains_water: true, label_claim_vi: null },
  items: [
    { ingredient_id: 'ing_aqua', name_vi: 'Nước', inci_name: 'Aqua', functions: ['solvent'], allergens: [], phase_code: 'A', percentage: 78, is_qs: false },
    { ingredient_id: 'ing_phenoxyethanol', name_vi: 'Phenoxyethanol', inci_name: 'Phenoxyethanol', functions: ['preservative'], allergens: [], phase_code: 'C', percentage: 0.8, is_qs: false },
    { ingredient_id: 'ing_lavender_oil', name_vi: 'Tinh dầu oải hương', inci_name: 'Lavandula Angustifolia Oil', functions: ['fragrance'], allergens: ['linalool'], phase_code: 'C', percentage: 0.2, is_qs: false },
  ],
  phases: [], steps: [],
}
const limits = [{ ingredient_id: 'ing_phenoxyethanol', product_type: 'all', max_pct: 1, acid_factor: 1 }]
const base: ReadinessInput = { snap, dossier: null, materials: [], tests: [], limits, claims: [], home: null }

console.log('Hồ sơ trống (xem trước cho gói miễn phí)')
const r0 = readiness(base)
ok(r0.length === 10, 'đủ 10 quy tắc')
ok(r0.find((r) => r.no === 2)!.status === 'ok', 'phenoxyethanol 0,8% trong giới hạn 1%')
ok(r0.find((r) => r.no === 9)!.status === 'missing', 'thiếu đánh giá an toàn')
ok(!progress(r0).ready && progress(r0).printable, 'chưa sẵn sàng nhưng in nháp được')
ok(r0.find((r) => r.no === 7)!.detail.includes('IFRA'), 'tinh dầu cần chứng nhận IFRA')

console.log('Vượt giới hạn, lời của thuốc')
const over = readiness({ ...base, snap: { ...snap, items: snap.items.map((i) => (i.ingredient_id === 'ing_phenoxyethanol' ? { ...i, percentage: 1.2 } : i)) } })
ok(over.find((r) => r.no === 2)!.status === 'fail', 'phenoxyethanol 1,2% không đạt')
const drug = readiness({ ...base, claims: [{ phrase: 'trị mụn', level: 'error' }, { phrase: 'dưỡng ẩm', level: 'warn' }] })
ok(drug.find((r) => r.no === 10)!.status === 'fail' && !progress(drug).printable, 'lời của thuốc thì không in được')
ok(restricted(snap, limits).length === 1, 'một chất có giới hạn để ghi % vào phiếu công bố')

console.log('Kiểm nghiệm')
const hm = readiness({ ...base, tests: [{ kind: 'heavy_metal', tested_on: '2026-12-01', report_path: 'x', results: { hg: 0.1, pb: 25, as: 1, cd: 0.5 } }] })
ok(hm.find((r) => r.no === 4)!.status === 'fail', 'chì 25 mg/kg vượt 20')
const hm2 = readiness({ ...base, tests: [{ kind: 'heavy_metal', tested_on: '2026-12-01', report_path: 'x', results: { hg: 0.1, pb: 2 } }] })
ok(hm2.find((r) => r.no === 4)!.status === 'missing', 'thiếu As, Cd thì chưa đủ')
const micro = (tamc: number, sensitive: boolean) =>
  readiness({ ...base, dossier: { ...(full as Dossier), sensitive_use: sensitive }, tests: [{ kind: 'micro', tested_on: '2026-12-01', report_path: 'x', results: { tamc, pa: false, sa: false, ca: false } }] }).find((r) => r.no === 5)!.status
const full: Dossier = {
  product_name: 'Kem', net_content: '50 g', batch_code_rule: 'YYMMDD', shelf_life_months: 36, notification_no: '123/24/CBMP-HN', sensitive_use: false,
  claim_evidence: { 'dưỡng ẩm': 'Glycerin 3%' }, responsible: { name: 'Công ty A' }, manufacturer: { name: 'Xưởng B' }, gmp_path: 'g',
  stability_make_id: null, safety_report_path: 's', assessor_name: 'DS. C', assessor_cv_path: 'cv', safety_signed_on: '2026-12-10',
}
ok(micro(800, false) === 'ok' && micro(800, true) === 'fail', '800 cfu/g đạt với sản phẩm thường, không đạt cho trẻ dưới 3 tuổi / vùng mắt')
ok(readiness({ ...base, tests: [{ kind: 'micro', tested_on: '2026-12-01', report_path: 'x', results: { tamc: 10, pa: false, sa: true, ca: false } }] }).find((r) => r.no === 5)!.status === 'fail', 'có S. aureus thì không đạt')

console.log('Ổn định')
ok(readiness(base).find((r) => r.no === 6)!.status === 'missing', 'hạn dùng 6 tháng cần báo cáo ổn định')
ok(readiness({ ...base, home: { makeId: 7, fails: 0, days: 28 } }).find((r) => r.no === 6)!.fix!.href === '/my/batches/7', 'có bộ mẫu tự thử thì dẫn về mẻ đó')
ok(readiness({ ...base, dossier: full }).find((r) => r.no === 6)!.status === 'ok', 'hạn dùng 36 tháng không bắt buộc')

console.log('Nhãn: công dụng, cách dùng ghi trong hồ sơ')
const bare: Snapshot = { ...snap, recipe: { ...snap.recipe, benefits_vi: null, usage_vi: null } }
ok(missingLabel(bare, full).join() === 'benefits_vi,usage_vi', 'công thức gốc thiếu công dụng, cách dùng thì báo thiếu')
ok(missingLabel(bare, { ...full, benefits_vi: 'Dưỡng ẩm', usage_vi: 'Thoa sáng tối' }).length === 0, 'ghi trong hồ sơ thì đủ, không cần sửa bản chụp')
ok(missingLabel(snap, full).length === 0, 'để trống thì dùng nội dung của công thức')

console.log('Đủ hồ sơ')
const all = readiness({
  ...base, dossier: full, claims: [{ phrase: 'dưỡng ẩm', level: 'warn' }],
  materials: snap.items.map((i) => ({ ingredient_id: i.ingredient_id, coa_path: 'c', sds_path: 's', ifra_path: i.ingredient_id === 'ing_lavender_oil' ? 'f' : null })),
  tests: [
    { kind: 'heavy_metal', tested_on: '2026-12-01', report_path: 'x', results: { hg: 0.1, pb: 2, as: 1, cd: 0.5 } },
    { kind: 'micro', tested_on: '2026-12-01', report_path: 'x', results: { tamc: 100, pa: false, sa: false, ca: false } },
  ],
})
ok(progress(all).ready, `mọi quy tắc đạt: ${all.filter((r) => r.status !== 'ok').map((r) => r.no).join(',') || 'không còn mục thiếu'}`)
ok(parseResult('0,8') === 0.8 && parseResult('') === null && parseResult('-1') === null, 'đọc số kiểu Việt Nam')

if (failed) {
  console.log(`\n${failed} kiểm thử thất bại`)
  process.exit(1)
}
console.log('\nTất cả kiểm thử đạt')
