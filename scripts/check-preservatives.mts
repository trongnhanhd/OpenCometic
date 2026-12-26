/**
 * Kiểm thử bảng hệ bảo quản (lib/preservatives.ts):
 *   node scripts/check-preservatives.mts
 */
import { SYSTEMS, BOOSTERS, SYSTEM_BY_ID, isBroad, weakAgainst, pickSystems, suggestLine, vnDose, type PresvSystem } from '../lib/preservatives.ts'
import ings from '../data/json/ingredients.json' with { type: 'json' }

let failed = 0
const ok = (cond: boolean, msg: string) => {
  if (!cond) failed++
  console.log(`  ${cond ? '✓' : '✗'} ${msg}`)
}
const eq = (got: unknown, want: unknown, msg: string) => ok(JSON.stringify(got) === JSON.stringify(want), `${msg}${JSON.stringify(got) === JSON.stringify(want) ? '' : `: được ${JSON.stringify(got)}, cần ${JSON.stringify(want)}`}`)
const ids = new Set((ings as { id: string }[]).map((i) => i.id))
const first = (ph: number | null) => pickSystems({ ph }).filter((p) => p.fit !== 'no')[0].sys.id

console.log('Bảng hệ bảo quản')
ok(SYSTEMS.length >= 20, `${SYSTEMS.length} hệ bảo quản`)
ok(new Set(SYSTEMS.map((s) => s.priority)).size === SYSTEMS.length, 'thứ tự gợi ý không trùng nhau')
ok(SYSTEMS.every((s) => s.name && s.how), 'hệ nào cũng có tên và câu giải thích')
ok(new Set(SYSTEMS.map((s) => s.id)).size === SYSTEMS.length, 'mã hệ không trùng nhau')
ok(SYSTEMS.every((s) => s.parts.every((p) => ids.has(p.id))), 'chất nào trong hệ cũng có trong thư viện nguyên liệu')
ok(BOOSTERS.every((b) => ids.has(b.id)), 'chất tăng lực nào cũng có trong thư viện nguyên liệu')
ok(SYSTEMS.every((s) => s.min > 0 && s.max >= s.min), 'liều dùng hợp lệ')
ok(SYSTEMS.every((s) => s.phMin < s.phMax && s.phMin >= 2 && s.phMax <= 12), 'khoảng pH hợp lệ')
ok(SYSTEMS.every((s) => s.evidence !== 'emerging' || s.caution), 'hệ bằng chứng mỏng nào cũng có cảnh báo')
ok(SYSTEMS.filter((s) => s.limit?.includes('Phụ lục V')).length >= 7, 'phần lớn hệ có trích giới hạn EU')
eq(SYSTEM_BY_ID.phenoxy_ehg.max, 1, 'phenoxyethanol dừng ở 1% theo Phụ lục V/29')

console.log('Phổ vi sinh')
ok(isBroad(SYSTEM_BY_ID.geogard_221), 'axit dehydroacetic + cồn benzyl phủ đủ ba nhóm')
ok(!isBroad(SYSTEM_BY_ID.phenoxy_ehg), 'phenoxyethanol + EHG chưa phủ chắc nấm mốc')
eq(weakAgainst(SYSTEM_BY_ID.phenoxy_ehg), ['mould'], 'chỗ yếu của phenoxyethanol là nấm mốc')
eq(weakAgainst(SYSTEM_BY_ID.ferment).length, 3, 'dịch lên men củ cải không phủ chắc nhóm nào')
ok(SYSTEMS.every((s) => isBroad(s) || s.caution), 'hệ chưa phủ đủ ba nhóm nào cũng nói cách bù')

console.log('Chọn hệ theo pH')
eq(pickSystems({ ph: 6.5 }).find((p) => p.sys.id === 'benzoate_sorbate')?.fit, 'no', 'pH 6,5: natri benzoat + kali sorbat bị loại')
ok(pickSystems({ ph: 6.5 }).find((p) => p.sys.id === 'benzoate_sorbate')!.why.includes('5,5'), 'câu giải thích nói rõ mốc pH 5,5')
eq(pickSystems({ ph: 4.5 }).find((p) => p.sys.id === 'benzoate_sorbate')?.fit, 'good', 'pH 4,5: bộ đôi muối dùng được')
eq(pickSystems({ ph: 5.4 }).find((p) => p.sys.id === 'benzoate_sorbate')?.fit, 'edge', 'pH 5,4 là sát mép trên')
eq(pickSystems({ ph: 8.5 }).filter((p) => p.fit !== 'no').map((p) => p.sys.id).sort(), ['alcohol_20', 'diol_only', 'hydroxymethylglycinate', 'imidazolidinyl_urea'], 'pH 8,5 chỉ còn hệ giải phóng formaldehyde, diol và cồn')
eq(first(9), 'hydroxymethylglycinate', 'pH 9: chỉ còn natri hydroxymethylglycinat làm hệ chính')
ok(SYSTEMS.filter((s) => s.phMax > 9).every((s) => /kiềm|xà phòng|dầu gội/.test(s.how)), 'hệ sống được trên pH 9 phải nói rõ dùng cho sản phẩm kiềm')
ok(pickSystems({ ph: 5 }).every((p) => p.fit !== 'no'), 'pH 5 thì hệ nào cũng dùng được')
eq(first(5), 'phenoxy_ehg', 'pH 5: gợi ý đầu là hệ dễ mua nhất')
ok(pickSystems({ ph: 5 }).slice(0, 3).some((p) => isBroad(p.sys)), 'pH 5: trong ba gợi ý đầu có hệ phủ đủ ba nhóm')
ok(pickSystems({ ph: 5 }).findIndex((p) => p.sys.id === 'germall_plus') > 3, 'hệ giải phóng formaldehyde không nằm trong nhóm gợi ý đầu')
eq(first(7), 'phenoxy_ehg', 'pH 7: vẫn còn hệ phenoxyethanol')
ok(pickSystems({ ph: 7 }).filter((p) => p.fit !== 'no').every((p) => p.sys.phMax >= 7), 'pH 7: hệ nào còn lại cũng có khoảng pH tới 7')
ok(SYSTEMS.every((s) => s.priority >= 1), 'hệ nào cũng có thứ tự gợi ý')
eq(pickSystems({ ph: 7, natural: true }).filter((p) => p.fit !== 'no')[0].sys.id, 'spectrastat', 'pH 7 mà muốn hệ tự nhiên: axit caprylhydroxamic')
ok(first(null) !== 'alcohol_20', 'chưa đo pH thì không gợi ý cồn trước')

console.log('Câu gợi ý cho Phòng pha chế')
ok(suggestLine(6.5).includes('%'), 'câu gợi ý có liều dùng')
ok(!suggestLine(6.5).toLowerCase().includes('benzoat'), 'pH 6,5 không gợi ý hệ benzoat')
ok(suggestLine(null).includes('Đo pH'), 'chưa đo pH thì nhắc đo lại')
ok(suggestLine(9).includes('hạ pH'), 'pH quá cao thì bảo hạ pH, không gợi ý diol hay cồn')
ok(!suggestLine(8.5).includes('diol'), 'pH 8,5 không gợi ý hệ chỉ dùng diol làm hệ chính')

console.log('Hệ mới của đợt 2')
eq(SYSTEM_BY_ID.mit.max, 0.0015, 'methylisothiazolinone dừng ở 0,0015% theo Phụ lục V/57')
ok(/rửa trôi/.test(SYSTEM_BY_ID.mit.limit || ''), 'methylisothiazolinone chỉ cho sản phẩm rửa trôi')
ok(/dị ứng|viêm da/.test(SYSTEM_BY_ID.mit.caution || ''), 'phải cảnh báo methylisothiazolinone hay gây dị ứng')
ok(SYSTEMS.filter((s) => /formaldehyde/.test(s.caution || '')).every((s) => s.priority >= 15), 'hệ giải phóng formaldehyde luôn xếp cuối danh sách gợi ý')
ok(SYSTEMS.filter((s) => s.natural).length >= 8, 'có đủ hệ đạt chuẩn hữu cơ để người dùng chọn')
ok(SYSTEM_BY_ID.sharomix_eco.phMax <= 5.5 && isBroad(SYSTEM_BY_ID.sharomix_eco), 'hệ axit hữu cơ phủ ba nhóm nhưng chỉ ở pH thấp')
ok(/mùi hoa hồng/.test(SYSTEM_BY_ID.phenethyl_caprylyl.caution || ''), 'phenethyl alcohol có mùi, phải nói trước')
ok(SYSTEMS.filter((s) => (s.limit || '').includes('Không nằm trong Phụ lục V')).length >= 4, 'hệ ngoài Phụ lục V được nói rõ là chất đa năng')

console.log('Cách viết liều dùng')
eq(vnDose(0.0015), '0,0015', 'liều phần vạn phải hiện đủ chữ số')
eq(vnDose(0.9), '0,9', 'liều thường vẫn viết gọn')
eq(vnDose(20), '20', 'liều lớn không thêm số lẻ thừa')
ok(SYSTEMS.every((s) => vnDose(s.min) !== '0' && vnDose(s.max) !== '0'), 'không hệ nào bị hiện liều thành 0%')
ok(BOOSTERS.every((b) => vnDose(b.min) !== '0'), 'không chất tăng lực nào bị hiện liều thành 0%')

const sameName = (a: PresvSystem, b: PresvSystem) => a !== b && a.name === b.name
ok(!SYSTEMS.some((a) => SYSTEMS.some((b) => sameName(a, b))), 'tên hệ không trùng nhau')

if (failed) {
  console.log(`\n${failed} kiểm thử thất bại`)
  process.exit(1)
}
console.log('\nTất cả kiểm thử đạt')
