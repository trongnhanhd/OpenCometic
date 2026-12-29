/** Kiểm thử tìm nguyên liệu theo chức năng: node scripts/check-function-search.mts */
import { readFileSync } from 'node:fs'
import { extraFns, fnOfQuery, mergeByFn } from '../lib/function-search.ts'
import { EXTRA_FUNCTION, ING_FUNCTION } from '../lib/ingredients.ts'
import { inciKey } from '../lib/propose-suggest.ts'

let failed = 0
const eq = (got: unknown, want: unknown, what: string) => {
  const [a, b] = [JSON.stringify(got), JSON.stringify(want)]
  if (a === b) console.log(`  ✓ ${what}`)
  else { failed++; console.log(`  ✗ ${what}: được ${a}, cần ${b}`) }
}
const fn = (q: string, partial = false) => fnOfQuery(q, partial)?.fn ?? null

eq(['Dưỡng ẩm', 'duong am', 'CẤP ẨM', 'Giữ ẩm', 'chất giữ ẩm', 'dưỡng ẩm cho da', 'Humectant'].map((q) => fn(q)), Array(7).fill('humectant'), 'các cách gọi giữ ẩm')
eq(['chống nắng', 'làm dịu', 'nhũ hoá', 'bảo quản', 'dưỡng trắng da'].map((q) => fn(q)), ['uv_filter', 'soothing', 'emulsifier', 'preservative', 'brightening'], 'chức năng khác')
eq(['Glycerin', 'rau má', 'hương thảo', 'dầu', 'da', ''].map((q) => fn(q, true)), Array(6).fill(null), 'tên chất không bị coi là chức năng')
eq([fn('dưỡng ẩ'), fn('dưỡng ẩ', true), fn('dưỡn', true)], [null, 'humectant', null], 'gõ dở chỉ đoán khi được phép và chỉ hợp một chức năng')
eq([fnOfQuery('trị mụn')?.loose, fnOfQuery('dưỡng ẩm')?.loose], [true, false], 'cách nói rộng được đánh dấu')
eq(Object.values(ING_FUNCTION).filter((l) => !fn(l)), [], 'nhãn chức năng nào gõ vào cũng nhận ra')
eq(Object.keys(ING_FUNCTION).filter((f) => fn(ING_FUNCTION[f]) !== f), [], 'gõ đúng nhãn thì ra đúng chức năng đó')

const row = (id: string, functions: string[], max: number | null = null) => ({ id, functions, typical_use_max: max })
const lib = [row('a', ['humectant']), row('b', ['active']), row('c', ['humectant'], 0), row('d', ['active', 'humectant'])]
const m = mergeByFn([lib[0], lib[1]], lib, 'humectant')
eq([m.rows.map((r) => r.id).join(''), m.hits], ['abd', 2], 'gộp theo tên và chức năng, không trùng, bỏ chất cấm')
eq(mergeByFn([lib[2]], lib, 'humectant').rows.map((r) => r.id).join(''), 'cad', 'chất cấm khớp tên thì vẫn hiện')
eq(extraFns(['uv_filter', 'soothing'], ['uv-absorber']), ['uv_filter'], 'nối chức năng thêm sau với CosIng')

// Dữ liệu mẫu của thư viện: chức năng nào tìm cũng có kết quả
const text = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
type Ing = { inci_name: string; functions: string[] }
const ings = JSON.parse(text('data/json/ingredients.json')) as Ing[]
const cat = new Map(text('data/catalog/inci_catalog.csv').split('\n').slice(1).filter(Boolean).map((l) => {
  const c = [...l.matchAll(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)].map((x) => x[1].replace(/^"|"$/g, ''))
  return [inciKey(c[1]), c[5].split(';')] as const
}))
const n = (f: string) => ings.filter((i) => i.functions.includes(f) || extraFns([f], cat.get(inciKey(i.inci_name)) ?? []).length).length
console.log('  ', Object.keys(EXTRA_FUNCTION).map((f) => `${f} ${n(f)}`).join(', '))
eq(Object.keys(ING_FUNCTION).filter((f) => !n(f)), [], 'chức năng nào cũng có nguyên liệu')
if (failed) { console.log(`\n${failed} kiểm tra không đạt`); process.exit(1) }
console.log('\nĐạt tất cả')
