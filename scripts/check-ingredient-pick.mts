/** Kiểm thử thứ tự gợi ý khi gõ tên nguyên liệu: node scripts/check-ingredient-pick.mts */
import { MAX_SHOWN, byPopular, findOptions, pickOptions, type PickIngredient } from '../lib/ingredient-pick.ts'

let failed = 0
const eq = (got: unknown, want: unknown, what: string) => {
  const [a, b] = [JSON.stringify(got), JSON.stringify(want)]
  if (a === b) console.log(`  ✓ ${what}`)
  else { failed++; console.log(`  ✗ ${what}: được ${a}, cần ${b}`) }
}
const ing = (id: string, name_vi: string, inci: string, used = 0, max: number | null = null): PickIngredient => ({ id, name_vi, name_en: null, inci, typical_max: max, ...(used && { used }) })
const list = [
  ing('nhuom', '1-Naphthol', '1-Naphthol', 0, 0),
  ing('hexan', '1,2-Hexanediol', '1,2-Hexanediol', 0, 3),
  ing('cam', 'Cam thảo', 'Glycyrrhiza Glabra Root Extract'),
  ing('betain', 'Cocamidopropyl betaine', 'Cocamidopropyl Betaine', 4),
  ing('gly', 'Glycerin', 'Glycerin', 18, 5),
  ing('glymono', 'Glyceryl stearate', 'Glyceryl Stearate', 2),
  ing('glydi', 'Glyceryl dibehenate', 'Glyceryl Dibehenate'),
  ing('glycam', 'Glycerin nguồn gốc khác', 'Glyoxal', 0, 0),
  ing('nuoc', 'Nước cất', 'Aqua', 18),
  ing('oai', 'Tinh dầu oải hương', 'Lavandula Angustifolia Oil', 3, 0.5),
  ing('oai2', 'Oải hương lai', 'Lavandula Hybrida Oil'),
]
const options = pickOptions(list)
const ids = (text: string, limits = {}) => findOptions(options, text, limits).map((o) => o.ing.id)

eq(byPopular(list).map((i) => i.id), ['gly', 'nuoc', 'betain', 'oai', 'glymono', 'cam', 'glydi', 'oai2', 'hexan', 'glycam', 'nhuom'], 'hay dùng trước, tên bắt đầu bằng số xuống sau, chất cấm cuối')
eq(ids(''), ['gly', 'nuoc', 'betain', 'oai', 'glymono', 'cam', 'glydi', 'oai2', 'hexan'], 'chưa gõ: không gợi ý chất cấm')
eq(ids('  '), ids(''), 'chỉ có khoảng trắng thì như chưa gõ')
eq(ids('', { skip: new Set(['nuoc', 'gly']) })[0], 'betain', 'chưa gõ: bỏ chất đã có trong bản soạn')
eq(ids('nuoc', { skip: new Set(['nuoc']) }), ['nuoc'], 'gõ tên thì chất đã có vẫn hiện')
eq(ids('', { exclude: ['gly'] })[0], 'nuoc', 'bỏ hẳn chất bị loại')
eq(ids('gly'), ['gly', 'glymono', 'cam', 'glydi', 'glycam'], 'gõ đầu tên hoặc đầu INCI: hay dùng trước, chất cấm sau cùng')
eq(ids('oai huong'), ['oai', 'oai2'], 'chất hay dùng đứng trên dù tên không bắt đầu bằng chữ đã gõ')
eq(ids('cam'), ['cam', 'betain'], 'khớp giữa từ đứng sau khớp đầu từ')
eq(ids('1-naphthol'), ['nhuom'], 'gõ đúng tên chất cấm thì vẫn thấy để đọc cảnh báo')
eq(findOptions(options, '1-naph')[0].banned, true, 'chất cấm có dấu để ghi nhãn')
eq(ids('không có đâu'), [], 'không khớp thì trống')
eq(findOptions(pickOptions(Array.from({ length: 80 }, (_, i) => ing(`x${i}`, `Chất ${i}`, `X ${i}`))), '').length, MAX_SHOWN, 'giới hạn số dòng')

if (failed) { console.log(`${failed} kiểm thử hỏng`); process.exit(1) }
console.log('Đạt')
