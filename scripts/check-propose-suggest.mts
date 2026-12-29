/** Kiểm thử gợi ý tên khi đề xuất nguyên liệu: node scripts/check-propose-suggest.mts */
import { readFileSync } from 'node:fs'
import { ING_FUNCTION, ING_PHASE, CORE_FUNCTION, EXTRA_FUNCTION } from '../lib/ingredients.ts'
import { FUNCTION_EN } from '../lib/en.ts'
import { COSING_FN, HAVE_SHOWN, NEW_NAMES, fnFromName, haveByFunction, inciKey, newNames } from '../lib/propose-suggest.ts'

let failed = 0
const ok = (cond: boolean, msg: string) => { if (!cond) failed++; console.log(`  ${cond ? '✓' : '✗'} ${msg}`) }
const same = (a: unknown, b: unknown, msg: string) => ok(JSON.stringify(a) === JSON.stringify(b), `${msg}: ${JSON.stringify(a)}`)
const text = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')

ok(Object.keys(EXTRA_FUNCTION).every((f) => !(f in CORE_FUNCTION)), 'chức năng thêm sau không trùng mã cũ')
same(Object.keys(COSING_FN).sort(), Object.keys(EXTRA_FUNCTION).sort(), 'mỗi chức năng thêm sau đều nối với CosIng')
ok(Object.keys(ING_FUNCTION).every((f) => FUNCTION_EN[f]), 'chức năng nào cũng có tên tiếng Anh')
const cosing = new Set(text('data/catalog/inci_catalog.csv').split('\n').slice(1).flatMap((l) => l.match(/[a-z]+(?:-[a-z]+)*/g) ?? []))
ok(Object.values(COSING_FN).flat().every((f) => cosing.has(f)), 'mã CosIng có thật trong danh mục')

ok(NEW_NAMES.every((n) => n.fns.length > 0 && n.fns.every((f) => f in ING_FUNCTION) && (!n.phase || n.phase in ING_PHASE)), 'chức năng và pha của gợi ý đều hợp lệ')
ok(NEW_NAMES.every((n) => n.url.startsWith('https://cosmileeurope.eu/inci/detail/') && n.url.endsWith(`/${n.inci.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}/`)), 'liên kết nguồn là trang của chính chất đó')
ok(NEW_NAMES.every((n) => n.vi.length <= 120 && n.en.length <= 120 && n.inci.length <= 200), 'tên vừa ô nhập')
ok(new Set(NEW_NAMES.map((n) => inciKey(n.inci))).size === NEW_NAMES.length, 'không gợi ý trùng tên')
const seed = new Set((JSON.parse(text('data/json/ingredients.json')) as { inci_name: string; synonyms?: string[] }[]).flatMap((i) => [i.inci_name, ...(i.synonyms ?? [])]).map(inciKey))
same(NEW_NAMES.filter((n) => seed.has(inciKey(n.inci))).map((n) => n.inci), [], 'không gợi ý chất thư viện đã có')

same([fnFromName('Dưỡng ẩm'), fnFromName('giu am'), fnFromName('Chống nắng'), fnFromName('Rau má'), fnFromName('')], ['humectant', 'humectant', 'uv_filter', null, null], 'nhận ra chức năng gõ vào ô tên')
ok(newNames(['humectant'])[0].fns.includes('humectant') && newNames([]).length === 0, 'gợi ý theo chức năng đang chọn')
ok(!newNames(['humectant'], new Set([inciKey('GLYCERETH 7')])).some((n) => n.inci === 'Glycereth-7'), 'bỏ gợi ý đã có trong thư viện')
same(newNames(['chelator', 'uv_filter']).length, 4, 'gộp gợi ý của nhiều chức năng')

const lib = (id: string, inci_name: string, functions: string[], max: number | null = null) => ({ id, name_vi: id, name_en: null, inci_name, functions, typical_use_max: max })
const have = haveByFunction(
  [lib('a', 'Zinc Oxide', ['active']), lib('b', 'Titanium Dioxide', ['colorant']), lib('c', 'Cam', ['active'], 0), lib('d', 'La', ['active'])],
  [{ inci_key: 'zincoxide', functions: ['uv-filter'], popularity_rank: 9 }, { inci_key: 'titaniumdioxide', functions: ['uv-filter'], popularity_rank: 2 }, { inci_key: 'cam', functions: ['uv-filter'], popularity_rank: 1 }],
)
same(have.uv_filter.map((h) => h.id), ['b', 'a'], 'chất đã có theo CosIng, phổ biến trước, bỏ chất cấm')
same(have.active.map((h) => h.id), ['a', 'd'], 'chất đã có theo chức năng của thư viện')
ok(Object.values(have).every((l) => l.length <= HAVE_SHOWN), 'danh sách ngắn')
if (failed) { console.log(`\n${failed} kiểm tra không đạt`); process.exit(1) }
console.log('\nĐạt tất cả')
