/** Chia cảnh báo về đúng thẻ của trang công thức: node scripts/check-warning-tabs.mts */
import { groupWarnings, splitWarnings, visibleWarnings } from '../lib/warning-tabs.ts'

let failed = 0
const eq = (got: unknown, want: unknown, what: string) => {
  if (got === want) console.log(`  ✓ ${what}`)
  else { failed++; console.log(`  ✗ ${what}: được ${JSON.stringify(got)}, cần ${JSON.stringify(want)}`) }
}
const all = ['allergy', 'hygiene', 'process', 'legal', 'dosage', 'handling', 'preservation', 'storage', 'usage', 'misconception']
const w = (category: string, severity = 'warning', status = 'approved') => ({ id: category + severity, category, severity, status }) as never
const keys = (list: { category: string }[]) => list.map((x) => x.category).join()

const tabs = splitWarnings(all.map((c) => w(c)))
eq(keys(tabs['thanh-phan']), 'dosage,preservation', 'thành phần')
eq(keys(tabs['cach-lam']), 'hygiene,process,handling', 'cách làm')
eq(keys(tabs['da-phap-ly']), 'allergy,legal', 'da và pháp lý')
eq(keys(tabs['danh-gia']), 'storage,usage,misconception', 'các loại còn lại ở đánh giá')
eq(Object.values(tabs).flat().length, all.length, 'không cảnh báo nào bị bỏ sót')
const locked = splitWarnings(all.map((c) => w(c)), true)
eq(locked['cach-lam'].length, 0, 'công thức bị khoá không có thẻ cách làm')
eq(Object.values(locked).flat().length, all.length, 'công thức bị khoá vẫn hiện đủ cảnh báo')
eq(splitWarnings([w('dosage', 'info'), w('preservation', 'danger')])['thanh-phan'][0].severity, 'danger', 'cảnh báo nặng đứng trước')
eq(visibleWarnings([w('usage', 'danger', 'pending_review'), w('usage', 'info', 'pending_review'), w('usage', 'danger', 'rejected')]).length, 1, 'chưa duyệt: chỉ hiện mức nguy hiểm')
const g = groupWarnings([w('process', 'info'), w('hygiene'), w('legal', 'info'), w('allergy'), w('preservation', 'danger'), w('usage', 'info', 'pending_review')])
eq(keys(g.key), 'preservation,hygiene,allergy', 'nhóm quan trọng: nguy hiểm rồi cảnh báo')
eq(keys(g.notes), 'process,legal', 'nhóm lưu ý: mức thông tin đã duyệt')
if (failed) { console.log(`\n${failed} kiểm tra không đạt`); process.exit(1) }
console.log('\nĐạt tất cả')
