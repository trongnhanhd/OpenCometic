/**
 * Kiểm thử các bài blog, chạy thẳng bằng Node: node scripts/check-blog.mts
 * 1. Tiêu đề, mô tả vừa độ dài kết quả tìm kiếm và không trùng nhau; ngày hợp lệ, không ở tương lai.
 * 2. Mọi liên kết trong web, thẻ mẫu, bài đọc tiếp, mục lục đều trỏ tới chỗ có thật; bảng đủ ô, bảng xếp hạng đủ 10 chất.
 * 3. Bài có nguồn, và không viết những lời mỹ phẩm không được nói.
 * 4. Công thức trong bảng cân cộng đủ 100% và khớp với số gam.
 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { POSTS, postBySlug, postsAboutIngredient, postsAboutRecipe } from '../lib/blog/index.ts'
import { anchor, inline, minutes, parse, plain, texts, words } from '../lib/blog/markup.ts'
import { FORMULA_TEMPLATES } from '../lib/formula-templates.ts'
import { ARTICLE_SOURCES, ingredientArticle } from '../lib/ingredient-articles.ts'
import { articleLd, BLOG_EDITOR, fitTitle } from '../lib/seo.ts'

const root = new URL('../', import.meta.url)
const pages = new Set((readdirSync(new URL('app/', root), { recursive: true }) as string[]).map((f) => f.replaceAll('\\', '/')).filter((f) => /(^|\/)page\.tsx$/.test(f)).map((f) => `/${f.replace(/\/?page\.tsx$/, '')}`))
const templates = new Set(FORMULA_TEMPLATES.map((t) => t.slug))
const seed = readdirSync(new URL('supabase/', root), { recursive: true }) as string[]
const sql = seed.filter((f) => f.endsWith('.sql')).map((f) => readFileSync(new URL(`supabase/${f}`, root), 'utf8')).join('\n')
const inLibrary = (id: string) => sql.includes(`'${id}'`)

const unique = (what: string, list: string[]) => assert.equal(new Set(list).size, list.length, `${what} bị trùng`)
unique('đường dẫn', POSTS.map((p) => p.slug))
unique('tiêu đề tìm kiếm', POSTS.map((p) => p.seo))
unique('mô tả', POSTS.map((p) => p.description))

function link(where: string, href: string) {
  if (/^https:\/\//.test(href)) return
  const [path] = href.split(/[?#]/)
  const parts = path.split('/')
  if (parts[1] === 'blog' && parts[2]) return assert.ok(postBySlug(parts[2]), `${where}: không có bài ${href}`)
  if (parts[1] === 'mau-cong-thuc' && parts[2]) return assert.ok(templates.has(parts[2]), `${where}: không có mẫu ${href}`)
  if (parts[1] === 'recipes' && parts[2] && !pages.has(path)) return assert.ok(inLibrary(parts[2]) && pages.has(['', 'recipes', '[slug]', ...parts.slice(3)].join('/')), `${where}: không có công thức ${href}`)
  if (parts[1] === 'ingredients' && parts[2] && !pages.has(path)) return assert.ok(inLibrary(parts[2]), `${where}: không có nguyên liệu ${href}`)
  assert.ok(pages.has(path), `${where}: không có trang ${href}`)
}

/** Số ở cột phần trăm hoặc cột gam; ô không phải số thì bỏ qua */
const num = (s: string) => (/^[\d,]+ ?(%|g)$/.test(s) ? Number(s.replace(/[ %g]/g, '').replace(',', '.')) : null)

for (const p of POSTS) {
  const at = p.slug
  assert.match(p.slug, /^[a-z0-9]+(-[a-z0-9]+)*$/, `${at}: đường dẫn không dấu`)
  assert.ok(fitTitle([p.seo]).length <= 65 && p.seo.length >= 30, `${at}: tiêu đề tìm kiếm ${p.seo.length} ký tự`)
  assert.ok(p.title.length <= 110, `${at}: tiêu đề ${p.title.length} ký tự, Google chỉ nhận 110`)
  assert.ok(p.description.length >= 110 && p.description.length <= 160, `${at}: mô tả ${p.description.length} ký tự`)
  assert.ok(p.lead.length <= 340, `${at}: phần trả lời ngắn ${p.lead.length} ký tự`)
  for (const d of [p.published, p.updated ?? p.published]) {
    assert.match(d, /^\d{4}-\d{2}-\d{2}$/, `${at}: ngày ${d}`)
    assert.ok(Date.parse(d) <= Date.now() + 86_400_000, `${at}: ngày ${d} ở tương lai`)
  }
  assert.ok((p.updated ?? p.published) >= p.published, `${at}: ngày cập nhật trước ngày đăng`)
  if ('template' in p.art) assert.ok(templates.has(p.art.template), `${at}: hình lấy từ mẫu không có`)
  else assert.ok(inLibrary(p.art.recipe), `${at}: hình lấy từ công thức không có`)

  const blocks = parse(p.body)
  const heads = blocks.flatMap((b) => (b.kind === 'h2' || b.kind === 'h3' ? [b.id] : []))
  assert.ok(blocks.filter((b) => b.kind === 'h2').length >= 4, `${at}: quá ít mục`)
  assert.ok(words(p.body) >= 600, `${at}: bài quá ngắn (${words(p.body)} tiếng)`)
  for (const b of blocks) {
    for (const t of texts(b)) {
      for (const i of inline(t)) if (i.href) link(at, i.href)
      assert.ok(!/\*\*|\]\(|::/.test(plain(t)), `${at}: ký hiệu chưa đóng ở “${t.slice(0, 60)}”`)
    }
    if (b.kind === 'table') {
      assert.ok(b.rows.length && b.rows.every((r) => r.length === b.head.length), `${at}: bảng “${b.head.join(' | ')}” thiếu ô`)
      const pct = b.head.indexOf('Tỷ lệ'), g = b.head.findIndex((h) => /^Mẻ \d+ g$/.test(h))
      if (pct > 0 && g > 0) {
        const batch = Number(b.head[g].match(/\d+/)![0])
        const rows = b.rows.map((r) => [num(r[pct]), num(r[g])] as const).filter((r): r is readonly [number, number] => r[0] !== null && r[1] !== null)
        assert.ok(Math.abs(rows.reduce((n, r) => n + r[0], 0) - 100) < 1e-9, `${at}: công thức cộng ${rows.reduce((n, r) => n + r[0], 0)}%`)
        for (const [x, y] of rows) assert.ok(Math.abs((x * batch) / 100 - y) < 1e-9, `${at}: ${x}% của ${batch} g không phải ${y} g`)
      }
    }
    if (b.kind === 'bars') assert.ok(b.bars.length > 1 && b.bars.every((x) => x.value > 0 && x.label), `${at}: biểu đồ thiếu số`)
    if (b.kind === 'top') {
      assert.equal(b.rows.length, 10, `${at}: top 10 có ${b.rows.length} chất`)
      unique(`${at}: chất trong bảng xếp hạng`, b.rows.map((r) => r.id))
      assert.ok(b.rows.every((r) => [1, 2, 3].includes(r.level) && /^(Dễ|Vừa|Khó)$/.test(r.diy) && r.fits && r.text), `${at}: bảng xếp hạng thiếu ô`)
      assert.ok(b.rows.every((r, i) => !i || b.rows[i - 1].level >= r.level), `${at}: chất ít thử nghiệm hơn đang đứng trên`)
      for (const r of b.rows) assert.ok(inLibrary(r.id), `${at}: không có nguyên liệu ${r.id}`)
      heads.push(...b.rows.map((r) => r.anchor))
    }
    if (b.kind === 'templates') for (const id of b.ids) assert.ok(templates.has(id), `${at}: không có mẫu ${id}`)
    if (b.kind === 'recipes') for (const id of b.ids) assert.ok(inLibrary(id), `${at}: không có công thức ${id}`)
    if (b.kind === 'ingredients') for (const id of b.ids) assert.ok(inLibrary(id) || ingredientArticle(id), `${at}: không có nguyên liệu ${id}`)
  }
  unique(`${at}: mã neo`, heads)
  for (const s of p.next) assert.ok(postBySlug(s) && s !== p.slug, `${at}: bài đọc tiếp ${s}`)
  assert.equal(p.next.length, 3, `${at}: ba bài đọc tiếp`)
  assert.ok(p.src.length + (p.links?.length ?? 0) >= 2, `${at}: cần ít nhất hai nguồn`)
  for (const k of p.src) assert.ok(ARTICLE_SOURCES[k], `${at}: không có nguồn ${k}`)
  for (const [t, u] of p.links ?? []) assert.ok(t && u.startsWith('https://'), `${at}: nguồn ${u}`)
  const said = [p.title, p.description, p.lead].join(' ')
  assert.ok(!/trị dứt điểm|chữa khỏi|cam kết|hiệu quả 100/i.test(said), `${at}: lời hứa không được dùng`)
}

// Bài nào cũng có ít nhất một bài khác dẫn tới
for (const p of POSTS) assert.ok(POSTS.some((o) => o !== p && (o.next.includes(p.slug) || o.body.includes(`/blog/${p.slug}`))), `${p.slug}: chưa bài nào dẫn tới`)

assert.equal(anchor('Liều dùng & độ pH?'), 'lieu-dung-do-ph')
assert.deepEqual(inline('a **b** [c](/d).'), [{ text: 'a ' }, { text: 'b', bold: true }, { text: ' ' }, { text: 'c', href: '/d' }, { text: '.' }])
assert.throws(() => parse('::la gi'), /không có khối/)
assert.equal(postsAboutIngredient('ing_khong_co').length, 0)
assert.ok(postsAboutIngredient('ing_niacinamide').length > 0 && postsAboutRecipe('toner-niacinamide-4').length > 0)
const ld = articleLd({ title: 'T', description: 'D', path: '/blog/x', published: '2026-12-25', section: 'S', words: 9 })
assert.equal(ld.datePublished, '2026-12-25T08:00:00+07:00')
assert.equal(ld.dateModified, ld.datePublished)
// Google đọc được ai phụ trách chuyên môn; trang Giới thiệu phải có mục mà tên này dẫn tới
assert.equal(ld.editor.name, BLOG_EDITOR.name)
assert.match(readFileSync(new URL('app/about/page.tsx', root), 'utf8'), /id="blog"/)

// Thư viện ảnh chia sẻ và thẻ hình đi cùng bài
assert.ok(existsSync(new URL('app/blog/[slug]/opengraph-image.tsx', root)))
console.log(`Blog: ${POSTS.length} bài, ${POSTS.map((p) => minutes(p.body)).join(', ')} phút đọc, ${POSTS.reduce((n, p) => n + words(p.body), 0)} tiếng`)
