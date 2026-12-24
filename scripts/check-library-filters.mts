/**
 * Kiểm thử bộ lọc thư viện công thức ở trang chủ (đọc và ghi địa chỉ), chạy thẳng bằng Node:
 *   node scripts/check-library-filters.mts
 */
import { advancedCount, filtersHref, isFiltered, NO_FILTERS, parseFilters } from '../lib/library-filters.ts'

let failed = 0
const eq = (got: unknown, want: unknown, msg: string) => {
  const good = JSON.stringify(got) === JSON.stringify(want)
  if (!good) failed++
  console.log(good ? `  ✓ ${msg}` : `  ✗ ${msg}: được ${JSON.stringify(got)}, cần ${JSON.stringify(want)}`)
}
const round = (p: Record<string, string | string[]>) => filtersHref(parseFilters(p))

eq(parseFilters({}), NO_FILTERS, 'không tham số thì không lọc')
eq(filtersHref(NO_FILTERS), '/', 'không lọc thì về đúng trang chủ')
eq(round({ da: 'dry' }), '/?da=dry', 'liên kết cũ theo loại da')
eq(round({ tag: 'vegan' }), '/?tag=vegan', 'liên kết cũ theo một tag')
eq(round({ difficulty: 'beginner' }), '/?difficulty=beginner', 'liên kết cũ theo độ khó')
eq(round({ kv: 'VN' }), '/?kv=VN', 'liên kết cũ theo khu vực')
eq([round({ sort: 'da' }), round({ sort: 'diem', da: 'dry' })], ['/?sort=da', '/?da=dry&sort=diem'], 'xếp theo làn da, theo điểm sao')
eq(parseFilters({ tag: 'vegan,gel,vegan' }).tag, ['vegan', 'gel'], 'nhiều tag, bỏ trùng')
eq(parseFilters({ tag: ['vegan', 'gel'] }).tag, ['vegan', 'gel'], 'tham số lặp lại')
eq(round({ tag: 'vegan,gel', kv: 'VN,EU' }), '/?kv=VN,EU&tag=vegan,gel', 'dấu phẩy giữ nguyên trong địa chỉ')
eq(round({ category: 'la', da: 'toString', difficulty: 'x', kv: 'ZZ', tag: "a');drop", sort: 'x' }), '/', 'giá trị lạ bị bỏ qua')
eq(parseFilters({ q: `  ${'a'.repeat(200)}` }).q.length, 100, 'từ khoá cắt còn 100 ký tự')
eq(round({ q: ' kem & dưỡng ' }), '/?q=kem+%26+d%C6%B0%E1%BB%A1ng', 'từ khoá được mã hoá')
eq(parseFilters({ tag: Array.from({ length: 20 }, (_, i) => `t${i}`).join(',') }).tag.length, 10, 'tối đa 10 tag')
eq([isFiltered(parseFilters({ sort: 'diem' })), isFiltered(parseFilters({ q: 'serum' }))], [false, true], 'cách sắp xếp không tính là lọc')
eq(advancedCount(parseFilters({ kv: 'VN,EU', tag: 'vegan', sort: 'diem', da: 'dry' })), 3, 'đếm mục trong bộ lọc nâng cao, không tính sắp xếp')
eq(filtersHref(parseFilters({ da: 'dry' }), 24), '/?da=dry&n=24', 'xem thêm giữ bộ lọc')

if (failed) { console.error(`\n${failed} kiểm thử không đạt.`); process.exit(1) }
console.log('\nBộ lọc thư viện đều đúng.')
