/**
 * Kiểm thử nhập nguyên liệu từ tệp CSV / Excel, chạy thẳng bằng Node:
 *   node scripts/check-ingredient-import.mts
 */
import { catalogTable, COLUMN_WIDTHS, parseCsv, readImport, readNumber, type CatalogRow } from '../lib/ingredient-import.ts'
import { readXlsx } from '../lib/xlsx-read.ts'
import { writeXlsx } from '../lib/xlsx-write.ts'

let failed = 0
const eq = (got: unknown, want: unknown, msg: string) => {
  const ok = JSON.stringify(got) === JSON.stringify(want)
  if (ok) console.log(`  ✓ ${msg}`)
  else { failed++; console.log(`  ✗ ${msg}: được ${JSON.stringify(got)}, cần ${JSON.stringify(want)}`) }
}

console.log('Đọc số')
eq(['1200', '1.200', '1,200', '1.200,5', '1,200.5', '1200.5', '1.250.000', '1.200 đ', '500g', '0,125'].map((s) => readNumber(s, true)), [1200, 1200, 1200, 1200.5, 1200.5, 1200.5, 1250000, 1200, 500, 0.125], 'giá và gram, dấu chấm hoặc phẩy ngăn nghìn')
eq(['0,5', '0.125', '1.200', '2,5%'].map((s) => readNumber(s, false)), [0.5, 0.125, 1.2, 2.5], 'phần trăm: dấu nào cũng là thập phân')
eq(readNumber(33.333, true), 33.333, 'ô số của Excel giữ nguyên')
eq(['abc', '-5', '1e5', '1.2.3'].map((s) => readNumber(s, false)), [null, null, null, null], 'không đoán số sai')

console.log('Đọc CSV')
eq(parseCsv('\uFEFFINCI;Giá mỗi gram (đ)\r\n"Aqua; ""x""\ny";1.500\r\n'), [['INCI', 'Giá mỗi gram (đ)'], ['Aqua; "x"\ny', '1.500']], 'dấu chấm phẩy, ngoặc kép, xuống dòng trong ô')
const csv = readImport(parseCsv(`INCI,Tên tiếng Việt,Giá mỗi gram (đ),Cỡ gói (g),Tồn kho (g),Giới hạn VN (%),Giới hạn EU (%),Link mua (Tên shop | link),Nhóm chức năng,Mức dùng tối đa (%),Pha
Niacinamide,Niacinamide,"1.500",50,"2.000",,"lưu 0,5; rửa 2,5",Shop A | https://shopee.vn/a-i.1.2; Shop B | https://www.lazada.vn/products/b.html,"Hoạt chất, giữ ẩm",10,Pha nước
,,,,,,,,,,
Glycerin,,,,,"0,5",,,,,
`))
eq(csv.errors, [], 'tệp đúng không báo lỗi')
eq(csv.items, [
  { row: 2, inci_name: 'Niacinamide', name_vi: 'Niacinamide', price_per_gram: 1500, min_pack_gram: 50, stock_gram: 2000, typical_use_max: 10,
    limits: [{ jurisdiction: 'EU', product_type: 'leave_on', max_pct: 0.5 }, { jurisdiction: 'EU', product_type: 'rinse_off', max_pct: 2.5 }],
    affiliate_links: [{ platform: 'shopee', url: 'https://shopee.vn/a-i.1.2', seller: 'Shop A' }, { platform: 'lazada', url: 'https://www.lazada.vn/products/b.html', seller: 'Shop B' }],
    functions: ['active', 'humectant'], phase_hint: 'water' },
  { row: 4, inci_name: 'Glycerin', limits: [{ jurisdiction: 'VN', product_type: 'all', max_pct: 0.5 }] },
], 'đọc đủ các cột, ô trống không gửi, dòng trống bỏ qua')
eq(readImport(parseCsv('Tên;Giá\nA;1')).errors.length, 1, 'thiếu cột INCI thì báo')
eq(readImport(parseCsv('INCI;Giá mỗi gram;Giới hạn EU;Link mua;Nhóm chức năng;Tồn kho\nA B;1,5;mặt 3;Shop A | http://evil.vn/x;Lạ;abc\n;5')).errors.map((e) => e.row), [2, 2, 2, 2, 2, 3], 'báo hết lỗi kèm số dòng')

console.log('Tệp Excel')
const row: CatalogRow = {
  inci_name: 'Sodium <Benzoate> & "Acid"', name_vi: 'Natri benzoat', price_per_gram: 1200.5, min_pack_gram: 25, stock_gram: 140, functions: ['preservative'], phase_hint: 'cool_down', typical_use_min: 0.1, typical_use_max: 0.5,
  limits: [{ jurisdiction: 'EU', product_type: 'leave_on', max_pct: 0.5 }, { jurisdiction: 'EU', product_type: 'rinse_off', max_pct: 2.5 }, { jurisdiction: 'ASEAN', product_type: 'all', max_pct: 0.125 }],
  affiliate_links: [{ platform: 'shopee', seller: 'Shop A', url: 'https://shopee.vn/a-i.1.2', active: false }],
}
const file = writeXlsx('Nguyên liệu', catalogTable([row]), COLUMN_WIDTHS)
const back = readImport(await readXlsx(new Uint8Array(file).buffer))
eq(back.errors, [], 'tệp mẫu đọc lại không lỗi')
eq(back.items, [{
  row: 2, inci_name: row.inci_name, name_vi: 'Natri benzoat', price_per_gram: 1200.5, min_pack_gram: 25, stock_gram: 140, stock_seen: 140, typical_use_min: 0.1, typical_use_max: 0.5,
  limits: [{ jurisdiction: 'ASEAN', product_type: 'all', max_pct: 0.125 }, ...row.limits.slice(0, 2)],
  affiliate_links: [{ platform: 'shopee', url: 'https://shopee.vn/a-i.1.2', seller: 'Shop A' }], functions: ['preservative'], phase_hint: 'cool_down',
}], 'ghi rồi đọc lại đúng từng ô')
await readXlsx(new TextEncoder().encode('INCI,Giá\nA,1 và thêm chữ cho đủ dài').buffer).then(() => eq('đọc được', 'báo lỗi', 'tệp không phải Excel'), (e: Error) => eq(e.message, 'Tệp không phải .xlsx', 'tệp không phải Excel thì báo'))

if (failed) { console.error(`\n${failed} kiểm thử sai`); process.exit(1) }
console.log('\nTất cả đúng')
