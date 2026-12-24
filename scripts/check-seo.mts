/**
 * Kiểm thử tiêu đề, mô tả và dữ liệu có cấu trúc trên toàn bộ dữ liệu mẫu, chạy thẳng bằng Node:
 *   node scripts/check-seo.mts
 * 1. Mọi công thức và nguyên liệu trong data/json có tiêu đề, mô tả vừa độ dài kết quả tìm kiếm và không trùng nhau.
 * 2. Dữ kiện (loại da, độ khó, khu vực; INCI, chức năng, liều, giới hạn) nằm trong mô tả.
 * 3. HowTo của bản xem trước không lộ tỷ lệ hay nhiệt độ: hai thứ này chỉ dành cho thành viên.
 */
import { readFileSync } from 'node:fs'
import { howToLd, ingredientMeta, limitFact, outlineSteps, recipeMeta } from '../lib/seo.ts'

let failed = 0
const ok = (cond: boolean, msg: string) => {
  if (!cond) failed++
  console.log(`  ${cond ? '✓' : '✗'} ${msg}`)
}
const read = (f: string) => {
  const d = JSON.parse(readFileSync(new URL(`../data/json/${f}.json`, import.meta.url), 'utf8'))
  return Array.isArray(d) ? d : Object.values(d).find(Array.isArray)
}
const bad = (s: string) => /undefined|null|NaN|(?<!\.)\.\.(?!\.)|\s{2}/.test(s)

console.log('Công thức')
const oily = recipeMeta({ title_vi: 'Toner niacinamide 4%', description_vi: 'Nước cân bằng dưỡng ẩm.', skin_types: ['oily', 'combination', 'normal'], difficulty: 'beginner', target_regions: ['VN', 'ASEAN', 'EU'] })
ok(oily.title === 'Toner niacinamide 4%: công thức cho da dầu, da hỗn hợp', oily.title)
ok(oily.description === 'Nước cân bằng dưỡng ẩm. Hợp da dầu, da hỗn hợp, da thường. Độ khó: dễ. Đã kiểm tra quy định Việt Nam, ASEAN, EU.', oily.description)
const named = recipeMeta({ title_vi: 'Kem dưỡng cho da dầu', description_vi: null, skin_types: ['oily'], difficulty: 'advanced', target_regions: null })
ok(named.title === 'Kem dưỡng cho da dầu: công thức tự làm · OpenCosmetic', 'không lặp loại da đã có trong tên')
ok(!named.description.includes('quy định'), 'chưa chọn khu vực thì không nói đã kiểm tra')
const recipes = read('recipes').map((r: never) => recipeMeta(r))
ok(recipes.length > 0 && recipes.every((m: typeof oily) => m.title.length <= 65 && m.description.length <= 175 && !bad(m.title + m.description)), `${recipes.length} công thức mẫu vừa độ dài`)

console.log('Nguyên liệu')
const sal = { name_vi: 'Axit salicylic', inci_name: 'Salicylic Acid', functions: ['active'], notes: 'Tan trong dầu', typical_use_min: 0.5, typical_use_max: 2 }
const lim = [{ jurisdiction: 'EU', product_type: 'all', max_pct: 2, conditions: '0,5% với son môi' }, { jurisdiction: 'ASEAN', product_type: 'all', max_pct: 2, conditions: null }]
const s = ingredientMeta(sal, undefined, lim)
ok(s.title === 'Axit salicylic (Salicylic Acid): công dụng, liều dùng 0,5–2%', s.title)
ok(s.description === 'INCI: Salicylic Acid, chức năng hoạt chất. Liều thường dùng 0,5–2%. Giới hạn ASEAN, EU 2% (kèm điều kiện). Tan trong dầu.', s.description)
ok(limitFact([{ ...lim[0], conditions: null, max_pct: 1 }, lim[1]]) === 'Giới hạn ASEAN 2%; EU 1%', 'hai khu vực khác mức thì ghi riêng')
ok(limitFact([{ jurisdiction: 'KR', product_type: 'all', max_pct: 1, conditions: null }]) === '', 'không có mức ASEAN, EU thì bỏ qua')
ok(ingredientMeta({ ...sal, typical_use_min: 0, typical_use_max: 0 }).title.includes('không dùng trong mỹ phẩm tự làm'), 'chất cấm không ghi liều dùng')
const rows: (typeof sal)[] = read('ingredients')
const ings = rows.map((i) => ingredientMeta(i))
ok(ings.length > 0 && ings.every((m) => m.title && m.description.length <= 175 && !bad(m.title + m.description)), `${ings.length} nguyên liệu mẫu có mô tả hợp lệ`)
// Thư viện có mục trùng cả tên lẫn INCI thì tiêu đề trùng theo; còn lại mỗi nguyên liệu một tiêu đề
ok(new Set(ings.map((m) => m.title)).size === new Set(rows.map((i) => `${i.name_vi}|${i.inci_name}`.toLowerCase())).size, 'khác tên hoặc INCI thì khác tiêu đề')

console.log('HowTo')
const item = (name_vi: string) => ({ ingredient: { name_vi }, percentage: 12.5 })
const steps = outlineSteps({
  phases: [{ name_vi: 'Pha nước', temp_min: 70, items: [item('Nước cất'), item('Glycerin'), item('Nước cất')] }, { name_vi: 'Trống', items: [] }] as never,
  equipment: [], contains_water: true, ph_min: 4.5, ph_max: 5.5,
})
ok(steps.map((x) => x.text).join('|') === 'Sát khuẩn dụng cụ và bao bì, cân đủ nguyên liệu theo cỡ mẻ.|Dùng Nước cất, Glycerin.|Mục tiêu pH 4,5–5,5.', 'mỗi pha một bước, bỏ pha trống, không lặp nguyên liệu')
ok(!/12[.,]5|%|70/.test(JSON.stringify(steps)), 'không lộ tỷ lệ hay nhiệt độ')
ok(outlineSteps({ phases: [], equipment: [], contains_water: true, ph_min: 5, ph_max: 6 }).length === 0, 'công thức Pro không có danh sách pha thì không có HowTo')
const ld = JSON.parse(JSON.stringify(howToLd({ name: 'Cách làm X', path: '/recipes/x', minutes: 30, supplies: ['A'], tools: [], steps })))
ok(ld.totalTime === 'PT30M' && ld.step[1].position === 2 && ld.step[1].url.endsWith('/recipes/x#buoc-2') && !('description' in ld), 'đúng cấu trúc schema.org')

if (failed) { console.error(`${failed} kiểm thử lỗi`); process.exit(1) }
