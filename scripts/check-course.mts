/**
 * Kiểm thử khoá học miễn phí, chạy thẳng bằng Node: node scripts/check-course.mts
 * 1. Số của bài (id) cố định vì tiến độ người học lưu theo số này; đường dẫn khớp danh sách ở lib/course/slugs.ts.
 * 2. Tiêu đề, mô tả vừa độ dài kết quả tìm kiếm; liên kết, bảng và công thức theo quy tắc chung với blog.
 * 3. Phần Làm ngay mở đúng mục có thật và có đường quay lại bài. Câu tự kiểm tra có đáp án đúng nằm trong danh sách, và lời giải thích.
 * 4. Không hứa việc làm, thu nhập hay công dụng chữa bệnh.
 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { inline, minutes, parse, words } from '../lib/blog/markup.ts'
import { COURSE_DESCRIPTION, COURSE_PATH, COURSE_TITLE, LESSONS, lessonHref, lessonNo, STAGES, stageOf } from '../lib/course/index.ts'
import { LESSON_SLUGS } from '../lib/course/slugs.ts'
import { LOGIN_WHY } from '../lib/login-prompt.ts'
import { courseLd, fitTitle } from '../lib/seo.ts'
import { mapHidden } from '../lib/site-map.ts'
import { pagePattern } from '../lib/ux-events.ts'
import { pageName } from '../lib/ux-insight.ts'
import { checkBlocks, link, root, unique } from './article-rules.mts'

assert.deepEqual(LESSONS.map((l) => l.slug), [...LESSON_SLUGS], 'đường dẫn trong lib/course/slugs.ts phải khớp thứ tự bài')
// Tiến độ lưu theo id: đổi id của bài đã có là làm sai tiến độ của người đang học
assert.deepEqual(
  Object.fromEntries(LESSONS.map((l) => [l.id, l.slug])),
  {
    1: 'ai-thay-viec-va-nghe-tay', 2: 'doc-bang-thanh-phan', 3: 'chat-can-chu-y', 4: 'hieu-mot-cong-thuc',
    5: 'dung-cu-va-ve-sinh', 6: 'me-dau-son-duong', 7: 'me-hai-toner', 8: 'theo-doi-me',
    9: 'chinh-cong-thuc', 10: 'gia-von-gia-ban', 11: 'giay-to-khi-ban', 12: 'chon-huong-di',
  },
)
unique('tiêu đề tìm kiếm', LESSONS.map((l) => l.seo))
unique('mô tả', [COURSE_DESCRIPTION, ...LESSONS.map((l) => l.description)])
unique('mã chặng', STAGES.map((s) => s.key))
assert.ok(COURSE_DESCRIPTION.length >= 110 && COURSE_DESCRIPTION.length <= 160, `mô tả khoá học ${COURSE_DESCRIPTION.length} ký tự`)

const source = ['app', 'components'].flatMap((d) => (readdirSync(new URL(d, root), { recursive: true }) as string[]).filter((f) => f.endsWith('.tsx')).map((f) => readFileSync(new URL(`${d}/${f}`, root), 'utf8'))).join('\n')
const PROMISE = /trị dứt điểm|chữa khỏi|cam kết|hiệu quả 100|đảm bảo (có )?(việc|thu nhập)|thu nhập \d|kiếm \d|làm giàu|nghỉ việc ngay|chắc chắn (có việc|kiếm)/i
for (const l of LESSONS) {
  const at = `bài ${lessonNo(l)} ${l.slug}`
  assert.match(l.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/, `${at}: đường dẫn không dấu`)
  assert.ok(l.title.length <= 60, `${at}: tên bài ${l.title.length} ký tự`)
  assert.ok(fitTitle([l.seo]).length <= 65 && l.seo.length >= 25, `${at}: tiêu đề tìm kiếm ${l.seo.length} ký tự`)
  assert.ok(l.description.length >= 110 && l.description.length <= 160, `${at}: mô tả ${l.description.length} ký tự`)
  assert.ok(l.lead.length <= 340, `${at}: mở bài ${l.lead.length} ký tự`)
  assert.ok(minutes(l.body) <= 12, `${at}: ${minutes(l.body)} phút đọc, quá dài cho một bài`)
  const blocks = parse(l.body)
  const heads = blocks.flatMap((b) => (b.kind === 'h2' || b.kind === 'h3' ? [b.id] : []))
  assert.ok(heads.length >= 3, `${at}: quá ít mục`)
  checkBlocks(at, blocks, heads)
  // Các mã neo mà trang bài học tự đặt
  unique(`${at}: mã neo`, [...heads, 'lam-ngay', 'tu-kiem-tra', 'nguon', 'xong'])

  link(at, l.task.href)
  for (const i of inline(l.task.text)) if (i.href) link(at, i.href)
  // Trang thực hành phải mở đúng mục, và phải hiện được thanh quay lại bài
  for (const href of [l.task.href, ...inline(l.task.text).flatMap((i) => i.href ?? [])]) {
    const mark = href.split('#')[1]
    assert.ok(!mark || source.includes(`id="${mark}"`), `${at}: không trang nào có mục #${mark}`)
    assert.ok(!mapHidden(href.split(/[?#]/)[0]), `${at}: ${href} là trang ẩn thanh dẫn, người học không quay lại bài được`)
  }
  assert.ok(l.task.text && l.task.label && l.task.minutes > 0, `${at}: phần làm ngay thiếu nội dung`)
  if (l.task.login) assert.ok(LOGIN_WHY[l.task.login], `${at}: không có lời mời đăng nhập ${l.task.login}`)
  assert.ok(l.quiz.length >= 2, `${at}: cần ít nhất hai câu tự kiểm tra`)
  for (const q of l.quiz) {
    assert.ok(q.options.length >= 3 && q.right >= 0 && q.right < q.options.length, `${at}: đáp án của “${q.ask}”`)
    unique(`${at}: lựa chọn của “${q.ask}”`, q.options)
    assert.ok(q.ask.endsWith('?') && q.why.length >= 20, `${at}: câu “${q.ask}” thiếu lời giải thích`)
  }
  for (const [t, u] of l.links ?? []) assert.ok(t && u.startsWith('https://'), `${at}: nguồn ${u}`)
  const text = [l.title, l.description, l.lead, l.body, l.task.text].join('\n')
  const bad = text.split(/[.\n]/).find((s) => PROMISE.test(s) && !/không|đừng|cấm|chưa/i.test(s))
  assert.ok(!bad, `${at}: lời hứa không được dùng ở “${bad?.trim()}”`)
  assert.ok(!/[—→]/.test(text), `${at}: dùng dấu gạch dài hoặc mũi tên`)
  // Từng bài đếm riêng, để biết người học dừng ở đâu
  assert.equal(pagePattern(lessonHref(l.slug)), lessonHref(l.slug), `${at}: số đo hành vi phải đếm riêng`)
  assert.equal(pageName(lessonHref(l.slug)), `Bài ${lessonNo(l)} của khoá học`)
  assert.ok(stageOf(l).lessons.includes(l))
}
// Đáp án đúng không nằm mãi một chỗ
for (const n of [0, 1, 2]) assert.ok(LESSONS.flatMap((l) => l.quiz).some((q) => q.right === n), `không câu nào có đáp án ở vị trí ${n + 1}`)
assert.equal(pagePattern('/khoa-hoc/khong-co'), '/khoa-hoc/:ma')

// Bài trong khoá phải mở được từ sơ đồ trang và từ blog
const sitemap = readFileSync(new URL('app/sitemap.ts', root), 'utf8')
assert.ok(sitemap.includes(`path: '${COURSE_PATH}'`) && sitemap.includes('lessonHref(l.slug)'))
assert.ok(inline('[a](/khoa-hoc)')[0].href === COURSE_PATH && existsSync(new URL('app/khoa-hoc/opengraph-image.tsx', root)))
const ld = courseLd({ name: COURSE_TITLE, description: COURSE_DESCRIPTION, path: COURSE_PATH, lessons: LESSONS.map((l) => ({ name: l.title, path: lessonHref(l.slug) })) })
assert.equal(ld.hasPart.length, LESSONS.length)
assert.equal(ld.isAccessibleForFree, true)
console.log(`Khoá học: ${LESSONS.length} bài, ${LESSONS.map((l) => minutes(l.body)).join(', ')} phút đọc, ${LESSONS.reduce((n, l) => n + words(l.body), 0)} tiếng`)
