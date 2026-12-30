/** Kiểm thử lọc, đếm, sắp xếp thư viện nguyên liệu: node scripts/check-ingredient-library.mts */
import { GROUPS, SORTS, countRows, groupOf, groupOfFn, parseSort, sortRows, viewRows } from '../lib/ingredient-library.ts'
import { ING_FUNCTION } from '../lib/ingredients.ts'

let failed = 0
const eq = (got: unknown, want: unknown, what: string) => {
  const [a, b] = [JSON.stringify(got), JSON.stringify(want)]
  if (a === b) console.log(`  ✓ ${what}`)
  else { failed++; console.log(`  ✗ ${what}: được ${a}, cần ${b}`) }
}
const row = (id: string, name_vi: string, functions: string[], max: number | null = null) => ({ id, name_vi, functions, typical_use_max: max })
const rows = [
  row('a', '1,2-Hexanediol', ['solvent', 'preservative_booster']), row('b', 'Glycerin', ['humectant'], 10), row('c', 'Bơ hạt mỡ', ['butter', 'emollient']),
  row('d', 'Hydroquinone', ['active'], 0), row('e', 'Đất sét', ['thickener']),
]
const ids = (list: { id: string }[]) => list.map((x) => x.id).join('')
const none = { used: new Map(), price: new Map(), stars: new Map(), sellers: new Map() }

eq(GROUPS.flatMap((g) => g.fns).sort(), Object.keys(ING_FUNCTION).sort(), 'mỗi chức năng nằm đúng một nhóm')
eq(Object.keys(SORTS)[0], 'popular', 'Phổ biến nhất đứng đầu danh sách sắp xếp')
eq([parseSort(undefined), parseSort('name'), parseSort('toString')], ['popular', 'name', 'popular'], 'cách sắp xếp lạ về mặc định')
eq(groupOfFn('butter')?.id, 'nen', 'chức năng mở đúng tab nhóm')

const all = { group: null, fn: null, ban: false }
eq(ids(viewRows(rows, all, false)), 'abce', 'tab Tất cả bỏ chất cấm')
eq(ids(viewRows(rows, all, true)), 'abcde', 'khi tìm thì vẫn thấy chất cấm')
eq(ids(viewRows(rows, { ...all, ban: true }, false)), 'd', 'tab chất cấm')
eq(ids(viewRows(rows, { ...all, group: groupOf('nen') }, false)), 'abce', 'lọc theo nhóm')
eq(ids(viewRows(rows, { ...all, group: groupOf('nen'), fn: 'butter' }, false)), 'c', 'lọc theo chức năng')
for (const searching of [false, true]) {
  const n = countRows(rows, searching)
  eq(n.all, viewRows(rows, all, searching).length, `số của tab Tất cả khớp danh sách (tìm: ${searching})`)
  eq(n.ban, 1, `số chất cấm (tìm: ${searching})`)
  eq(GROUPS.map((g) => n.groups.get(g.id) ?? 0), GROUPS.map((g) => viewRows(rows, { ...all, group: g }, searching).length), `số của từng nhóm khớp danh sách (tìm: ${searching})`)
  eq(Object.keys(ING_FUNCTION).map((f) => n.fns.get(f) ?? 0), Object.keys(ING_FUNCTION).map((f) => viewRows(rows, { ...all, fn: f }, searching).length), `số của từng chức năng khớp danh sách (tìm: ${searching})`)
}
eq(ids(sortRows(rows, 'popular', { ...none, used: new Map([['b', 18], ['e', 3]]) })), 'becda', 'phổ biến trước, còn lại theo tên')
eq(ids(sortRows(rows, 'name', none)), 'cebda', 'tên A–Z theo tiếng Việt, tên bắt đầu bằng số xuống cuối')
eq(ids(sortRows(rows, 'price', { ...none, price: new Map([['e', 5], ['a', 2]]) })).slice(0, 2), 'ae', 'giá thấp trước, chưa có giá xuống cuối')
eq(ids(sortRows(rows, 'name_desc', none)), 'dbeca', 'tên Z–A đảo đúng thứ tự A–Z, tên bắt đầu bằng số vẫn xuống cuối')
eq(ids(sortRows(rows, 'price_desc', { ...none, price: new Map([['e', 5], ['a', 2]]) })).slice(0, 2), 'ea', 'giá cao trước, chưa có giá vẫn xuống cuối')
eq(ids(rows), 'abcde', 'không sửa mảng gốc')
if (failed) { console.log(`\n${failed} kiểm tra không đạt`); process.exit(1) }
console.log('\nĐạt tất cả')
