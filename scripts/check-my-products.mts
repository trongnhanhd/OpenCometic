/**
 * Kiểm thử Kho mỹ phẩm và ba trang theo nhóm khách, chạy thẳng bằng Node: node scripts/check-my-products.mts
 * Phép tính hạn phải khớp cột use_by trong cơ sở dữ liệu (kiểm ở supabase/tests, cùng các ví dụ dưới đây).
 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { AUDIENCE_SLUGS, AUDIENCES, audienceHref } from '../lib/audience.ts'
import { postBySlug } from '../lib/blog/index.ts'
import { lessonBySlug } from '../lib/course/index.ts'
import { addMonths, bestBy, byUrgency, flagsOf, isDay, leftText, PRODUCT_KIND, readProduct, type MyProduct } from '../lib/my-products.ts'
import { mapHidden } from '../lib/site-map.ts'
import { pagePattern } from '../lib/ux-events.ts'
import { pageName } from '../lib/ux-insight.ts'

// Cộng tháng như PostgreSQL
assert.equal(addMonths('2027-01-31', 1), '2027-02-28')
assert.equal(addMonths('2028-01-31', 1), '2028-02-29')
assert.equal(addMonths('2026-11-30', 12), '2027-11-30')
assert.equal(addMonths('2026-12-15', 1), '2027-01-15')
assert.deepEqual(bestBy({ opened_on: '2027-01-31', pao_months: 1, expires_on: '2028-06-30' }), { day: '2027-02-28', by: 'opened' })
assert.deepEqual(bestBy({ opened_on: '2027-01-01', pao_months: 24, expires_on: '2027-03-01' }), { day: '2027-03-01', by: 'printed' })
assert.equal(bestBy({ opened_on: null, pao_months: 12, expires_on: null }), null)
assert.equal(bestBy({ opened_on: '2027-01-01', pao_months: null, expires_on: null }), null)
assert.ok(isDay('2028-02-29') && !isDay('2027-02-29') && !isDay('1999-12-31') && !isDay('hôm nay'))

const today = '2027-01-10'
const p = (o: Partial<MyProduct>): MyProduct => ({ id: 1, name: 'A', kind: 'other', quantity: 1, low_at: null, opened_on: null, pao_months: null, expires_on: null, use_by: null, note: null, analysis_id: null, ...o })
assert.deepEqual(flagsOf(p({ use_by: '2027-01-09' }), today), { out: false, left: -1, over: true, soon: false, low: false })
assert.deepEqual(flagsOf(p({ use_by: '2027-02-09', low_at: 1 }), today), { out: false, left: 30, over: false, soon: true, low: true })
assert.equal(flagsOf(p({ use_by: '2027-02-10' }), today).soon, false)
assert.deepEqual(flagsOf(p({ quantity: 0, use_by: '2027-01-01', low_at: 0 }), today), { out: true, left: -9, over: false, soon: false, low: true }, 'đã dùng hết thì không báo quá hạn')
assert.deepEqual([p({ name: 'Hết', quantity: 0, use_by: '2026-01-01' }), p({ name: 'Không hạn' }), p({ name: 'Sau', use_by: '2027-05-01' }), p({ name: 'Trước', use_by: '2027-02-01' })].sort(byUrgency).map((x) => x.name),
  ['Trước', 'Sau', 'Không hạn', 'Hết'])
assert.deepEqual([-3, 0, 5, 59, 60, 400].map(leftText), ['quá hạn 3 ngày', 'hết hạn hôm nay', 'còn 5 ngày', 'còn 59 ngày', 'còn khoảng 2 tháng', 'còn khoảng 13 tháng'])

const form = (o: Record<string, string>) => readProduct((k) => o[k] ?? '')
assert.deepEqual(form({ name: '  Serum   B5 ', kind: 'serum', quantity: '2', pao_months: '12M', opened_on: '2027-01-02', analysis_id: '7' }),
  { name: 'Serum B5', kind: 'serum', quantity: 2, low_at: null, opened_on: '2027-01-02', pao_months: 12, expires_on: null, note: null, analysis_id: 7 })
assert.equal((form({ name: 'A', kind: 'constructor' }) as MyProduct).kind, 'other', 'mã nhóm lạ thì về nhóm Khác')
for (const bad of [{ name: ' ' }, { name: 'A', quantity: '-1' }, { name: 'A', quantity: '1.5' }, { name: 'A', pao_months: '0' }, { name: 'A', pao_months: '61' }, { name: 'A', opened_on: '2027-02-30' }, { name: 'A', note: 'x'.repeat(201) }] as Record<string, string>[])
  assert.equal(typeof form(bad), 'string', JSON.stringify(bad))
const sql = readFileSync(new URL('../supabase/migrations/20270218000000_my_products.sql', import.meta.url), 'utf8')
assert.deepEqual([...sql.match(/check \(kind in \(([^)]+)\)/)![1].matchAll(/'(\w+)'/g)].map((m) => m[1]).sort(), Object.keys(PRODUCT_KIND).sort(), 'mã nhóm khớp ràng buộc trong cơ sở dữ liệu')

// Ba trang theo nhóm khách
assert.deepEqual(AUDIENCES.map((a) => a.slug), [...AUDIENCE_SLUGS])
const app = (path: string) => new URL(`../app${path === '/' ? '' : path}/page.tsx`, import.meta.url)
for (const a of AUDIENCES) {
  const at = audienceHref(a.slug)
  assert.ok(a.seo.length <= 65, `${a.slug}: tiêu đề tìm kiếm dài ${a.seo.length} ký tự`)
  assert.ok(a.desc.length >= 110 && a.desc.length <= 170, `${a.slug}: mô tả ${a.desc.length} ký tự`)
  for (const h of [a.start.href, ...a.steps.map((s) => s.href)]) assert.ok(h.startsWith('#') || existsSync(app(h.split(/[?#]/)[0])), `${a.slug}: ${h} phải là trang có thật`)
  for (const s of a.steps) assert.equal(!!s.member, s.href.startsWith('/my/'), `${a.slug}: ${s.title} ghi đúng là cần tài khoản hay không`)
  for (const s of a.posts) assert.ok(postBySlug(s), `${a.slug}: không có bài ${s}`)
  for (const s of a.lessons) assert.ok(lessonBySlug(s), `${a.slug}: không có bài học ${s}`)
  assert.ok(!/\b(chữa|điều trị|đặc trị|cam kết)\b/i.test(JSON.stringify(a)), `${a.slug}: không viết như thuốc`)
  assert.ok(!/[—→]/.test(JSON.stringify(a)))
  assert.equal(pagePattern(at), at, 'mỗi trang đếm riêng')
  assert.ok(pageName(at).includes(a.chip))
  assert.ok(mapHidden(at), 'trang giới thiệu không hiện bản đồ các chặng pha')
}
console.log(`Kho mỹ phẩm: ${Object.keys(PRODUCT_KIND).length} nhóm sản phẩm; ${AUDIENCES.length} trang theo nhóm khách`)
