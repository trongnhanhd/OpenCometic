/**
 * Kiểm thử phần tính của trình soạn (lib/editor.ts, lib/editor-checks.ts, lib/qs.ts):
 *   node scripts/check-editor.mts
 */
import { WATER, balance, emptyItem, emptyPhase, emptyRecipe, fillRow, setQs, type EditorState } from '../lib/editor.ts'
import { editorChecks, formulaBase, pickBaseOil, type ChecksInput } from '../lib/editor-checks.ts'
import type { DesignIng } from '../lib/design.ts'
import { checkProcess } from '../lib/process-check.ts'
import { isOpenQs } from '../lib/qs.ts'
import { roleOf } from '../lib/suggest-process.ts'

let failed = 0
const eq = (got: unknown, want: unknown, msg: string) => {
  const good = JSON.stringify(got) === JSON.stringify(want)
  if (!good) failed++
  console.log(good ? `  ✓ ${msg}` : `  ✗ ${msg}: được ${JSON.stringify(got)}, cần ${JSON.stringify(want)}`)
}
const recipe = (...rows: [id: string, pct: string, qs?: boolean][]): EditorState => ({
  ...emptyRecipe(), phases: [{ ...emptyPhase('Pha'), items: rows.map(([id, percentage, is_qs = false]) => ({ ...emptyItem(), key: id, ingredient_id: id, percentage, is_qs })) }],
})
const pcts = (s: EditorState) => s.phases[0].items.map((i) => i.percentage)
const ticks = (s: EditorState) => s.phases[0].items.map((i) => i.is_qs)
const acid = (id: string) => id === 'acid'

console.log('Vừa đủ')
eq(pcts(balance(recipe([WATER, '', true], ['a', '5'], ['b', '0.3']))), ['94.7', '5', '0.3'], 'nước bù phần còn thiếu')
eq(pcts(balance(recipe(['oil', '40', true], ['e', '0.5']))), ['99.5', '0.5'], 'dầu nền bù phần còn thiếu')
eq(pcts(balance(recipe([WATER, '80', true], ['acid', '0', true], ['a', '5']), acid)), ['95', '0', '5'], 'chất chỉnh pH ghi vừa đủ không bị bù')
eq(pcts(balance(recipe([WATER, '80'], ['acid', '0', true], ['a', '5']), acid)), ['80', '0', '5'], 'bỏ tích nước thì chất chỉnh pH vẫn không bị bù')
eq(pcts(balance(recipe([WATER, '80', true], ['x', '0.2', true], ['a', '5']))), ['94.8', '0.2', '5'], 'có nước thì nước bù, dòng khác giữ nguyên')
eq(fillRow(recipe(['a', '1', true], ['b', '2', true])), null, 'hai dòng cùng tích, không có nước thì không đoán')
eq(pcts(balance(recipe(['oil', '40', true], ['a', '110']))), ['40', '110'], 'các dòng khác vượt 100% thì giữ nguyên')
const moved = setQs(recipe([WATER, '95', true], ['acid', '0', true], ['oil', '3']), 'oil', true, acid)
eq([pcts(moved), ticks(moved)], [['95', '0', '5'], [false, true, true]], 'tích dòng khác thì chuyển vai trò bù, chất chỉnh pH giữ nguyên')
eq(ticks(setQs(recipe([WATER, '95', true], ['acid', '0']), 'acid', true, acid)), [true, true], 'tích chất chỉnh pH không làm mất tích của nước')
eq(pcts(setQs(recipe(['oil', '95', true], ['a', '3']), 'oil', false)), ['95', '3'], 'bỏ tích thì giữ tỷ lệ đang có')
eq([isOpenQs({ is_qs: true, percentage: 80 }, WATER), isOpenQs({ is_qs: true, percentage: '0' }, 'acid'), isOpenQs({ is_qs: true, percentage: 92 }, 'oil'), isOpenQs({ is_qs: false, percentage: 0 }, 'a')], [true, true, false, false], 'dầu nền đã bù thì hiện tỷ lệ thật')
eq([roleOf({ name: 'Simmondsia Chinensis Seed Oil', pct: 92, phase: 'oil', functions: ['emollient'], qs: true } as never), roleOf({ name: 'Aqua', pct: 80, phase: 'water', functions: ['solvent'], qs: true } as never)], ['oil', 'water'], 'cách làm gợi ý không coi dầu nền là nước')

console.log('Loại công thức')
const ing = (id: string, phase: string | null, functions: string[] = ['emollient'], max = 100, over: Partial<DesignIng> = {}): DesignIng => ({ id, name: id, inci: id, functions, phase, min: 1, max, vegan: true, allergens: [], skin: [50, 50, 50, 50, 50], uses: 0, ...over })
eq(formulaBase([], false), 'unsure', 'chưa có gì thì mời cả hai')
eq(formulaBase([ing('o', 'oil'), ing('w', 'solid', ['wax'])], false), 'dry', 'toàn dầu và sáp là công thức khan')
eq(formulaBase([ing('o', 'oil'), ing('e', 'cool_down', ['antioxidant'])], false), 'dry', 'thêm vitamin E vẫn là công thức khan')
eq(formulaBase([ing('o', 'oil'), ing('m', 'solid', ['emulsifier'])], false), 'unsure', 'có chất nhũ hoá thì có thể sắp thêm nước')
eq([formulaBase([ing('o', 'oil'), ing('g', 'water')], false), formulaBase([ing('o', 'oil')], true)], ['water', 'water'], 'có chất pha nước hoặc đã đánh dấu chứa nước')
const lib = new Map([ing('ing_sunflower', 'oil'), ing('ing_jojoba', 'oil', ['emollient'], 100, { skin: [90, 50, 50, 50, 50] }), ing('ing_almond', 'oil', ['emollient'], 100, { skin: [99, 99, 99, 99, 99], allergens: ['almond', 'tree_nut'] })].map((i) => [i.id, i]))
const mine = [{ ing: ing('ing_rosehip', 'oil'), pct: 30 }, { ing: ing('ing_jojoba', 'oil'), pct: 5 }, { ing: ing('ing_cct', 'oil'), pct: 20 }]
eq([pickBaseOil(mine, lib, [], [])?.ing.id, pickBaseOil(mine, lib, [], [])?.used], ['ing_cct', true], 'dùng dầu nền nhiều nhất đang có')
eq(pickBaseOil(mine.slice(0, 1), lib, [], ['nut_free']), { ing: lib.get('ing_jojoba'), used: false }, 'dầu tầm xuân giữ nguyên tỷ lệ, thêm dầu nền riêng')
eq(pickBaseOil([], lib, [], ['nut_free'])?.ing.id, 'ing_jojoba', 'chưa có dầu thì chọn dầu hợp da, tránh hạt cây khi được yêu cầu')
eq(pickBaseOil([], new Map(), [], []), null, 'thư viện chưa tải thì chưa chọn')

console.log('Năm tiêu chí')
const good: ChecksInput = { items: 3, noPct: 0, total: 100, hasFiller: true, hazards: 0, legal: [], dosed: [{ ing: ing('o', 'oil'), pct: 99 }], heat: [], missing: [], water: false, oil: true, title: 'Dầu dưỡng', steps: 3, regions: 1, hasPh: false, badClaims: 0, broken: 0 }
const run = (e: Partial<ChecksInput>) => editorChecks({ ...good, ...e })
const states = (e: Partial<ChecksInput>) => run(e).map((c) => c.state).join(' ')
eq(states({}), 'ok ok ok ok ok', 'đủ hết là 5/5')
eq(states({ items: 0, total: 0, dosed: [], title: '', steps: 0, regions: 0 }), 'wait wait wait wait fail', 'chưa có nguyên liệu thì chưa kiểm, không tính là đạt')
eq(run({ total: 92.5 })[0].todo, [{ text: 'Bù 7,5% còn thiếu', act: { do: 'fillRest' } }], 'thiếu tổng, có dòng vừa đủ thì bù giúp')
eq(run({ total: 103, hasFiller: false })[0].todo[0].text, 'Đang thừa 3%', 'vượt tổng')
eq(run({ dosed: [{ ing: ing('Vitamin E', 'cool_down', [], 1), pct: 5 }] })[1], { key: 'dose', todo: [{ text: 'Cao hơn mức thường dùng: Vitamin E (tối đa 1%)', soft: true, act: { do: 'show', at: 'ed-formula' } }], state: 'warn', text: 'Liều dùng cần xem lại' }, 'vượt mức thường dùng chỉ là lưu ý')
eq([states({ hazards: 1 }), states({ legal: ['Retinol'] })], ['ok fail ok ok ok', 'ok fail ok ok ok'], 'chất cấm, vượt quy định là lỗi')
eq(run({ missing: [{ fn: 'antioxidant', why: 'dầu dễ ôi' }] })[3].todo.map((t) => [t.text, t.soft, t.act]), [['Chưa chọn chất chống oxy hoá cho dầu', true, { do: 'compare', fn: 'antioxidant' }]], 'dầu khan nhắc chất chống oxy hoá')
eq(states({ water: true, hasPh: true, missing: [{ fn: 'preservative', why: 'có nước nên cần chất bảo quản' }] }), 'ok ok ok fail ok', 'có nước mà thiếu chất bảo quản là lỗi')
eq(states({ water: true }), 'ok ok ok ok fail', 'có nước thì cần khoảng pH')
const phase = (temp_min: number | null, temp_max: number | null, functions: string[], phase_hint: string) => checkProcess({ phases: [{ code: 'A', name_vi: 'Pha dầu', temp_min, temp_max, items: [{ pct: 5, ing: { id: 'x', name: 'Chất X', phase_hint, functions } }] }], steps: [], equipment: [], contains_water: false }).filter((i) => i.heat).length
eq([phase(70, 75, ['wax'], 'solid'), phase(null, null, ['wax'], 'solid'), phase(75, 70, ['wax'], 'solid'), phase(70, 75, ['fragrance'], 'cool_down')], [0, 1, 1, 1], 'nhiệt độ: thiếu, ghi ngược, chất kém bền nhiệt')
// Lời nhắc sửa câu chữ chỉ dành cho người viết; lưu ý an toàn thì ai cũng thấy
const twoPhases = checkProcess({ phases: ['A', 'B'].map((code) => ({ code, name_vi: `Pha ${code}`, temp_min: null, temp_max: null, items: [] })), steps: ['Khuấy đều rồi rót chai'], equipment: [], contains_water: true })
eq(twoPhases.filter((i) => i.author).map((i) => /chưa nhắc tới pha A, B/.test(i.text)), [true], 'lời nhắc ghi rõ tên pha chỉ dành cho người viết')
eq(twoPhases.some((i) => !i.author && /đo và chỉnh pH/.test(i.text)), true, 'thiếu bước đo pH thì người làm vẫn thấy')

if (failed) { console.log(`\n${failed} lỗi`); process.exit(1) }
console.log('\nĐạt hết')
