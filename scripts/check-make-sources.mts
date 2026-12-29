/** Kiểm thử phần nguồn nguyên liệu của mẻ (lib/make-sources.ts): node scripts/check-make-sources.mts */
import {
  EMPTY_SRC, cleanRow, fillBlank, fromPantry, isBlank, isDay, packNote, pantryChanges, readExpiry, readNote, readRow, sameRow, sourceChanges, srcIssues, type SrcRow,
} from '../lib/make-sources.ts'

let failed = 0
const ok = (cond: boolean, msg: string, got?: unknown) => {
  if (!cond) failed++
  console.log(cond ? `  ✓ ${msg}` : `  ✗ ${msg}: được ${JSON.stringify(got)}`)
}
const row = (r: Partial<SrcRow>): SrcRow => ({ ...EMPTY_SRC, ...r })
const save = (r: SrcRow) => {
  const c = sourceChanges([], { ing_x: r }).insert[0]
  return c ? readRow(c) : EMPTY_SRC
}

// Lưu rồi mở lại phải y nguyên
for (const [name, r] of Object.entries({
  'trong tủ, đủ lô và hạn': row({ place: 't', lot: 'A12/3', expires: '2027-03-12' }),
  'nơi khác, tên có dấu phẩy': row({ place: 'o', other: 'Chợ Kim Biên, Quận 5', lot: '0091', note: 'túi zip, để ngăn mát' }),
  'nguồn riêng': row({ place: 's:12', expires: '2027-01-31' }),
  'cửa hàng, không lô': row({ place: 'p:7' }),
  'chỉ có ghi chú': row({ note: 'xin của bạn' }),
  'chỉ có số lô': row({ lot: 'B7' }),
  trống: row({}),
})) ok(sameRow(save(r), r), `lưu rồi mở lại: ${name}`, save(r))
const longest = row({ place: 'o', other: 'x'.repeat(99), lot: 'y'.repeat(99), expires: '2027-01-01', note: 'z'.repeat(99) })
ok(packNote(longest)!.length <= 200 && sameRow(save(longest), longest), 'gõ hết cỡ vẫn vừa cột 200 ký tự', packNote(longest)!.length)
ok(packNote(row({ place: 'o', other: 'Shop · A' })) === 'Mua ở Shop - A', 'dấu chấm giữa trong tên không làm hỏng dòng', packNote(row({ place: 'o', other: 'Shop · A' })))
ok(['Lô A1', 'lô: A1', 'Số lô A1', 'lô số #A1'].every((x) => readNote(x).lot.replace('#', '') === 'A1') && readNote('Lông mềm').lot === '', 'nhận ra số lô viết nhiều kiểu, không nhầm chữ khác')
ok(readNote('túi nhỏ, mua tháng 3').note === 'túi nhỏ, mua tháng 3', 'chữ không nhận ra thì giữ nguyên ở ghi chú')
ok(isBlank(row({ place: 'o' })) && cleanRow(row({ place: 'x:1' })).place === '' && cleanRow(row({ place: 's:1; drop' })).place === '', 'nơi lấy lạ hoặc thiếu tên thì coi như chưa ghi')
ok(isDay('2027-02-28') && !isDay('2027-02-30') && !isDay('0027-02-03') && !isDay('2127-02-03'), 'ngày không có thật hoặc sai năm thì bỏ')

// Gõ hạn dùng
for (const [text, want] of Object.entries({
  '12/3/2027': '2027-03-12', '12.03.27': '2027-03-12', '12 3 2027': '2027-03-12', '12032027': '2027-03-12', '120327': '2027-03-12', 'HSD: 12/03/2027': '2027-03-12',
  '2027-03-12': '2027-03-12', '2027.3.12': '2027-03-12', '20270312': '2027-03-12', '20122027': '2027-12-20',
  '02/2028': '2028-02-29', '2/27': '2027-02-28', '032027': '2027-03-31', '0327': '2027-03-31', '12/27': '2027-12-31',
}) as [string, string][]) if (readExpiry(text) !== want) ok(false, `đọc hạn dùng "${text}"`, readExpiry(text))
ok(readExpiry('12/3/2027') === '2027-03-12' && readExpiry('03/2027') === '2027-03-31', 'đọc hạn dùng: ngày trước tháng sau, chỉ có tháng thì tới cuối tháng')
ok(['31/2/2027', '3/25/2027', '12', 'A12', '12/3', '1/1/1999', '13/2027', ''].every((x) => readExpiry(x) === null), 'hạn dùng không có thật thì không đoán', ['31/2/2027', '3/25/2027', '12', 'A12', '12/3', '1/1/1999', '13/2027', ''].map(readExpiry))

// Lấy từ tủ
ok(sameRow(fromPantry({ expires_on: null, note: null }), row({ place: 't' })), 'tủ chưa ghi gì: vẫn chọn được "Trong tủ"')
ok(sameRow(fromPantry({ expires_on: '2027-05-01', note: 'Lô A12, mua ở Chợ B; hũ to' }), row({ place: 'o', other: 'Chợ B', lot: 'A12', expires: '2027-05-01', note: 'hũ to' })), 'đọc được lô và nơi mua trong ghi chú của tủ', fromPantry({ expires_on: '2027-05-01', note: 'Lô A12, mua ở Chợ B; hũ to' }))

const items = [{ id: 'a', name: 'Glycerin' }, { id: 'b', name: 'Squalane' }, { id: 'c', name: 'Xanthan' }, { id: 'd', name: 'Vitamin E' }]
const start = { a: row({}), b: row({ place: 'o', other: 'Chợ B' }), c: row({}), d: row({}) }
const f = fillBlank(start, items, { a: row({ place: 't' }), b: row({ place: 't' }), c: row({ place: 't', expires: '2026-12-01' }) }, '2026-12-20')
ok(f.filled.join() === 'Glycerin' && f.rows.b === start.b && f.expired.join() === 'Xanthan' && isBlank(f.rows.c) && isBlank(f.rows.d), 'điền nhanh: chỉ dòng trống, không đè dòng đã ghi, bỏ qua món hết hạn trước ngày làm', f)

// Nhắc nhầm lẫn
const bad = (r: Partial<Record<'a' | 'b' | 'c' | 'd', Partial<SrcRow>>>) => srcIssues({ a: row(r.a ?? {}), b: row(r.b ?? {}), c: row(r.c ?? {}), d: row(r.d ?? {}) }, items, '2026-12-20')
ok(Object.keys(bad({})).length === 0 && Object.keys(bad({ a: { place: 't', lot: 'A1', expires: '2027-12-01' }, b: { place: 't', lot: 'B1' } })).length === 0, 'nhập đúng thì không nhắc gì')
ok(bad({ a: { place: 't', expires: '2026-12-19' } }).a?.[0].level === 'bad', 'hạn dùng trước ngày làm mẻ thì báo đỏ')
ok(bad({ a: { place: 't', expires: '2027-01-04' } }).a?.[0].text.includes('15 ngày'), 'sắp hết hạn lúc làm thì nhắc')
ok(bad({ a: { place: 't', expires: '2072-01-04' } }).a?.[0].text.includes('năm'), 'gõ nhầm năm thì nhắc')
ok(bad({ a: { place: 't', lot: '12/3/27' } }).a?.[0].move === '2027-03-12', 'gõ hạn dùng vào ô số lô thì mời chuyển', bad({ a: { place: 't', lot: '12/3/27' } }))
ok(bad({ a: { place: 't', lot: 'a1' }, c: { place: 't', lot: 'A1 ' } }).c?.[0].text === 'Trùng số lô với Glycerin.', 'hai nguyên liệu trùng số lô thì nhắc')
ok(bad({ a: { place: 'o' } }).a?.[0].level === 'bad' && bad({ a: { lot: 'A1' } }).a?.[0].text === 'Chưa chọn nơi lấy.', 'thiếu tên nơi mua, thiếu nơi lấy')

// Lưu: chỉ động vào dòng đổi
const was = [{ ingredient_id: 'a', source_id: null, supplier_id: null, lot_note: 'Từ tủ nguyên liệu · Lô 1' }, { ingredient_id: 'b', source_id: null, supplier_id: 5, lot_note: null }, { ingredient_id: 'c', source_id: 3, supplier_id: null, lot_note: null }]
const ch = sourceChanges(was, { a: readRow(was[0]), b: row({ place: 'p:5', lot: '9' }), c: row({}), d: row({ place: 't' }) })
ok(ch.insert.map((x) => x.ingredient_id).join() === 'd' && ch.update.map((x) => x.ingredient_id).join() === 'b' && ch.remove.join() === 'c', 'chỉ thêm, sửa, xoá đúng dòng đổi', ch)

// Ghi ngược vào tủ
const tu = [{ ingredient_id: 'a', expires_on: null, note: null }, { ingredient_id: 'b', expires_on: '2027-01-01', note: 'Lô cũ, hũ to' }, { ingredient_id: 'c', expires_on: null, note: 'hũ nhỏ' }]
const all = { a: row({ place: 't', lot: 'A1', expires: '2027-06-01' }), b: row({ place: 't', lot: 'B2', expires: '2028-01-01' }), c: row({ place: 'o', other: 'Chợ B', lot: 'C3' }), d: row({ place: 't', lot: 'D4' }) }
const pc = pantryChanges(tu, all, true)
ok(JSON.stringify(pc.update) === JSON.stringify([{ ingredient_id: 'a', expires_on: '2027-06-01', note: 'Lô A1' }, { ingredient_id: 'c', expires_on: null, note: 'hũ nhỏ, Lô C3' }]), 'chỉ điền chỗ tủ còn trống, không sửa lô và hạn đã có', pc.update)
ok(JSON.stringify(pc.insert) === JSON.stringify([{ ingredient_id: 'd', expires_on: null, note: 'Lô D4' }]), 'chọn "Trong tủ" mà tủ chưa có thì thêm vào tủ', pc.insert)
ok(pantryChanges(tu, all, false).update.length === 0, 'bỏ tick thì không sửa món trong tủ')
ok(sameRow(fromPantry(pc.update[0]), all.a), 'mẻ sau lấy từ tủ ra đúng lô và hạn vừa ghi', fromPantry(pc.update[0]))

console.log(failed ? `\n${failed} lỗi` : '\nTất cả đều đúng')
process.exit(failed ? 1 : 0)
