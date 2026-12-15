/**
 * Kiểm thử nhập bảng giá hàng loạt (dán nhiều dòng hoặc tệp CSV), chạy thẳng bằng Node:
 *   node scripts/check-price-import.mts
 */
import { parseGrams, parsePriceLines, parseVnd } from '../lib/price-import.ts'

let failed = 0
const eq = (got: unknown, want: unknown, msg: string) => {
  const ok = JSON.stringify(got) === JSON.stringify(want)
  if (ok) console.log(`  ✓ ${msg}`)
  else { failed++; console.log(`  ✗ ${msg}: được ${JSON.stringify(got)}, cần ${JSON.stringify(want)}`) }
}

console.log('Đọc giá')
eq(parseVnd('120000'), 120000, '120000')
eq(parseVnd('120.000'), 120000, '120.000 (dấu chấm ngăn nghìn)')
eq(parseVnd('1.250.000 đ'), 1250000, '1.250.000 đ')
eq(parseVnd('120,000VND'), 120000, '120,000VND')
eq(parseVnd('120k'), 120000, '120k')
eq(parseVnd('1,5tr'), 1500000, '1,5tr')
eq(parseVnd('45000đ'), 45000, '45000đ')
eq(parseVnd('abc'), null, 'chữ thì không đọc')
eq(parseVnd('0'), null, 'giá 0 không hợp lệ')

console.log('Đọc khối lượng')
eq(parseGrams('500'), 500, '500')
eq(parseGrams('500g'), 500, '500g')
eq(parseGrams('1kg'), 1000, '1kg')
eq(parseGrams('1,5 kg'), 1500, '1,5 kg')
eq(parseGrams('250 ml'), 250, '250 ml')
eq(parseGrams('1l'), 1000, '1l')
eq(parseGrams('gói'), null, 'chữ thì không đọc')

console.log('Tách dòng')
const a = parsePriceLines('Glycerin; 45.000; 500g; Shop A\nDầu dừa; 120k; 1kg\n\nNiacinamide; 95000; 100')
eq(a.map((l) => [l.name, l.price_vnd, l.pack_g, l.supplier, l.error]), [
  ['Glycerin', 45000, 500, 'Shop A', ''], ['Dầu dừa', 120000, 1000, '', ''], ['Niacinamide', 95000, 100, '', ''],
], 'chấm phẩy, bỏ dòng trống')
const b = parsePriceLines('Tên,Giá,Khối lượng,Nơi mua\n"Dầu dừa, ép lạnh",120000,1000,"Shop ""B"""\nGlycerin,45000,500,')
eq(b.map((l) => [l.name, l.price_vnd, l.pack_g, l.supplier]), [['Dầu dừa, ép lạnh', 120000, 1000, 'Shop "B"'], ['Glycerin', 45000, 500, '']], 'CSV có tiêu đề và ngoặc kép')
const c = parsePriceLines('Glycerin\t45000\t500\tShop A\r\n1,2-Hexanediol\t80000\t100')
eq(c.map((l) => [l.name, l.price_vnd, l.pack_g]), [['Glycerin', 45000, 500], ['1,2-Hexanediol', 80000, 100]], 'dán từ bảng tính (Tab), giữ dấu phẩy trong tên')
const d = parsePriceLines('Glycerin; ?; 500\nX; 100; 1\nDầu dừa; 120000')
eq(d.map((l) => l.error), ['giá không đọc được', 'thiếu tên nguyên liệu', 'khối lượng gói không đọc được'], 'báo lỗi từng dòng')
eq(d.map((l) => l.line), [1, 2, 3], 'số dòng')
eq(parsePriceLines('﻿Glycerin;45000;500')[0].name, 'Glycerin', 'bỏ BOM đầu tệp')

if (failed) { console.log(`\n${failed} kiểm tra KHÔNG ĐẠT`); process.exit(1) }
console.log('\nTẤT CẢ KIỂM TRA NHẬP BẢNG GIÁ ĐẠT')
