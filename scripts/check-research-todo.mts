/**
 * Kiểm thử "Việc đang dở" (lib/research-todo.ts):
 *   node scripts/check-research-todo.mts
 */
import { researchTodos } from '../lib/research-todo.ts'

let failed = 0
const ok = (cond: boolean, msg: string) => {
  if (!cond) failed++
  console.log(`  ${cond ? '✓' : '✗'} ${msg}`)
}
const today = new Date('2026-12-15T05:00:00Z')
const rec = (slug: string) => ({ slug, title_vi: slug })
const chk = (make_id: number, week: number, o: Partial<{ mold: boolean; separated: boolean }> = {}) =>
  ({ make_id, week, separated: false, mold: false, smell_changed: false, color_changed: false, ...o })

const t = researchTodos({
  sources: [
    { id: 1, name: 'Dầu ngâm', stage: 'testing', ingredient_id: 'ing_sunflower' },
    { id: 2, name: 'Trà xanh', stage: 'researching', ingredient_id: 'ing_green_tea' },
    { id: 3, name: 'Lá lạ', stage: 'researching', ingredient_id: null },
  ],
  makes: [
    { id: 10, made_on: '2026-11-01', recipe: rec('scrub') },
    { id: 11, made_on: '2026-12-05', recipe: rec('serum') },
    { id: 12, made_on: '2026-11-20', recipe: rec('cream') },
  ],
  checks: [chk(10, 1), chk(10, 4), chk(12, 1, { separated: true })],
  uses: [{ make_id: 10, source_id: 1 }],
  pantry: [{ ingredient_id: 'ing_x', name: 'Glycerin', expires_on: '2026-12-01' }, { ingredient_id: 'ing_y', name: 'Shea', expires_on: '2027-06-01' }],
}, today)
const keys = t.map((x) => x.key)
ok(keys.includes('due-11') && !keys.includes('due-12') && !keys.includes('due-10'), 'chỉ nhắc mốc đã tới mà chưa ghi (mẻ 11 tới tuần 1; mẻ 12 chưa tới tuần 4; mẻ 10 đã ghi đủ)')
ok(keys.includes('fix-12'), 'mẻ tách lớp chưa làm lại thì gợi ý sửa')
ok(keys.includes('expired') && !t.find((x) => x.key === 'expired')!.text.includes('Shea'), 'nhắc nguyên liệu quá hạn, bỏ thứ còn hạn')
ok(keys.includes('src-11') && keys.includes('src-12') && !keys.includes('src-10'), 'mẻ chưa ghi nguồn thì nhắc, mẻ đã ghi thì thôi')
ok(keys.includes('promote-1'), 'nguồn đang thử ổn qua tuần 4 thì gợi ý chuyển Đang dùng')
ok(keys.includes('try-2') && t.find((x) => x.key === 'try-2')!.href.startsWith('/shopping?d=green_tea'), 'nguồn đang tìm hiểu có nguyên liệu tương đương thì gợi ý mua thử')
ok(t.find((x) => x.key === 'try-3')!.href === '/my/sources#nguon-3', 'nguồn chưa nối thư viện thì mở sổ nguồn')
ok(t.findIndex((x) => x.level !== 'urgent') > t.findLastIndex((x) => x.level === 'urgent'), 'việc gấp xếp trước')

const redone = researchTodos({
  sources: [], uses: [], pantry: [],
  makes: [{ id: 1, made_on: '2026-10-01', recipe: rec('a') }, { id: 2, made_on: '2026-10-20', recipe: rec('a') }],
  checks: [chk(1, 1, { mold: true }), chk(1, 4), chk(1, 12), chk(2, 1), chk(2, 4)],
}, today)
ok(!redone.some((x) => x.key === 'fix-1'), 'đã làm lại công thức sau mẻ hỏng thì không nhắc sửa')
ok(researchTodos({ sources: [], makes: [], checks: [], uses: [], pantry: [] }, today).length === 0, 'chưa có gì thì không có việc')

if (failed) {
  console.error(`\n${failed} kiểm thử thất bại`)
  process.exit(1)
}
console.log('\nTất cả kiểm thử việc đang dở đều qua')
