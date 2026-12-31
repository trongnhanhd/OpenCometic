/** Kiểm thử gợi ý chất thay thế ở trang so sánh: node scripts/check-alternatives.mts */
import { ALL_CRITS, critLabel, critsOf, findAlternatives, gradeOf, moveCrit, partText, prioParam, readPrio, versus, type AltIngredient } from '../lib/alternatives.ts'

let failed = 0
const eq = (got: unknown, want: unknown, what: string) => {
  const [a, b] = [JSON.stringify(got), JSON.stringify(want)]
  if (a === b) console.log(`  ✓ ${what}`)
  else { failed++; console.log(`  ✗ ${what}: được ${a}, cần ${b}`) }
}
const ing = (id: string, functions: string[], o: Partial<AltIngredient> = {}): AltIngredient => ({ id, name_vi: id, inci_name: id, functions, phase_hint: 'water', typical_use_max: 5, comedogenic_rating: 0, irritation_risk: 0, ...o })
const ids = (xs: { ing: AltIngredient }[]) => xs.map((x) => x.ing.id)

const panthenol = ing('ing_panthenol', ['active', 'humectant'])
const oat = ing('ing_colloidal_oatmeal', ['active'])
const glycerin = ing('ing_glycerin', ['humectant'])
const plain = ing('ing_khong_co_diem', ['humectant'])
const lib = [plain, glycerin, panthenol, oat, ing('ing_urea', ['humectant'], { typical_use_max: 0 }), ing('ing_squalane', ['emollient'])]

eq(critsOf(panthenol).slice(0, 3), ['hydration', 'barrier', 'soothing'], 'chức năng của panthenol xếp theo điểm bằng chứng')
eq([critsOf(ing('ing_phenoxyethanol', ['preservative']))[0], critsOf(ing('ing_tocopherol', ['antioxidant']))[0]], ['preservative', 'antioxidant'], 'công dụng bằng chứng yếu không đứng trước việc chính')
eq([critsOf(ing('x', ['active'])), critsOf(ing('x', ['botanical_extract', 'emollient']))], [[], ['emollient']], 'nhãn chung chung không thành chức năng để so')
eq(ALL_CRITS.filter((c) => critLabel(c) === c), [], 'chức năng nào cũng có tên tiếng Việt')

const three = findAlternatives(panthenol, lib, ['hydration', 'barrier', 'soothing'])
eq(ids(three), ['ing_colloidal_oatmeal', 'ing_glycerin'], 'đạt đủ chức năng đứng trước; bỏ chính nó, chất cấm, chất kém ở ưu tiên 1')
eq(three.map((a) => [a.verdict, a.met]), [['equal', 3], ['partly', 1]], 'nói đúng đạt mấy chức năng')
eq(ids(findAlternatives(panthenol, lib, ['soothing', 'hydration'])), ['ing_colloidal_oatmeal'], 'đổi ưu tiên 1 thì danh sách đổi theo')
eq(findAlternatives(panthenol, lib, []), [], 'không có chức năng thì không gợi ý bừa')

const byScore = findAlternatives(plain, lib, ['hydration'])
eq([byScore[0].ing.id, byScore[0].verdict], ['ing_glycerin', 'better'], 'chất có nghiên cứu hơn chất chưa có số liệu')
eq(findAlternatives(ing('a', ['emollient']), [ing('b', ['emollient'])], ['emollient'])[0].verdict, 'same', 'cả hai chưa có số thì chỉ nói cùng chức năng')
eq(ids(findAlternatives(ing('a', ['wax']), [ing('b', ['wax'], { irritation_risk: 5 }), ing('c', ['wax'], { phase_hint: 'oil' }), ing('d', ['wax'], { phase_hint: 'cool_down' })], ['wax'])), ['d', 'c', 'b'], 'bằng điểm: cùng pha trước, dễ kích ứng hơn thì cuối')

eq(findAlternatives(ing('ing_phenoxyethanol', ['preservative']), [ing('ing_dmdm_hydantoin', ['preservative'])], ['preservative'])[0].verdict, 'same', 'ô 1 thiếu số liệu kỹ thuật thì không gọi chất kia là tốt hơn')
eq(ids(findAlternatives(panthenol, [{ ...oat, danger: true }, glycerin], ['hydration', 'soothing'])), ['ing_glycerin', 'ing_colloidal_oatmeal'], 'chất có cảnh báo nguy hiểm xuống cuối')
eq([versus({ value: 80 }, { value: 71 }), versus({ value: 80 }, { value: 70 }), versus({ value: 70 }, { value: 80 }), versus({ value: 70 }, null), versus(null, { value: null })], ['equal', 'worse', 'better', 'none', 'better'], 'chênh dưới 10 điểm là ngang')
eq(gradeOf(ing('ing_carbomer', ['thickener']), 'thickener')?.detail?.includes('pH 5–9'), true, 'chất tạo đặc có số liệu kỹ thuật')
eq(partText({ crit: 'hydration', base: { value: 83 }, mine: { value: 42 }, vs: 'worse' }), '42/100, kém 41 điểm', 'diễn giải')

eq(readPrio(prioParam('ing_panthenol', ['soothing', 'hydration']), panthenol), { crits: ['soothing', 'hydration'], custom: true }, 'đọc lại đúng thứ tự đã xếp')
eq(readPrio('ing_glycerin.soothing', panthenol), { crits: ['hydration', 'barrier', 'soothing'], custom: false }, 'đổi ô 1 thì bỏ thứ tự cũ')
eq(readPrio('ing_panthenol.la.hydration.hydration', panthenol, 'emollient').crits, ['hydration', 'emollient'], 'bỏ mã lạ, mã trùng; thêm chức năng vào cuối')
eq(readPrio(undefined, ing('ing_phenoxyethanol', ['preservative'])).crits, ['preservative'], 'chọn sẵn chỉ gồm việc chính')
eq([moveCrit(['a', 'b', 'c'], 2, -1), moveCrit(['a', 'b'], 0, -1)], [['a', 'c', 'b'], ['a', 'b']], 'đưa lên, hạ xuống')
if (failed) { console.error(`${failed} lỗi`); process.exit(1) }
