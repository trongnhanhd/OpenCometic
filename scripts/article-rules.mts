/**
 * Quy tắc chung cho mọi nội dung viết bằng ký hiệu ở lib/blog/markup.ts, dùng ở check-blog.mts và check-course.mts:
 * liên kết trỏ tới chỗ có thật, bảng đủ ô, công thức trong bảng cân cộng đủ 100% và khớp với số gam.
 */
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { postBySlug } from '../lib/blog/index.ts'
import { inline, plain, texts, type Block } from '../lib/blog/markup.ts'
import { lessonBySlug } from '../lib/course/index.ts'
import { FORMULA_TEMPLATES } from '../lib/formula-templates.ts'
import { ingredientArticle } from '../lib/ingredient-articles.ts'

export const root = new URL('../', import.meta.url)
const pages = new Set((readdirSync(new URL('app/', root), { recursive: true }) as string[]).map((f) => f.replaceAll('\\', '/')).filter((f) => /(^|\/)page\.tsx$/.test(f)).map((f) => `/${f.replace(/\/?page\.tsx$/, '')}`))
export const templates = new Set(FORMULA_TEMPLATES.map((t) => t.slug))
const seed = readdirSync(new URL('supabase/', root), { recursive: true }) as string[]
const sql = seed.filter((f) => f.endsWith('.sql')).map((f) => readFileSync(new URL(`supabase/${f}`, root), 'utf8')).join('\n')
export const inLibrary = (id: string) => sql.includes(`'${id}'`)

export const unique = (what: string, list: string[]) => assert.equal(new Set(list).size, list.length, `${what} bị trùng`)

export function link(where: string, href: string) {
  if (/^https:\/\//.test(href)) return
  const [path] = href.split(/[?#]/)
  const parts = path.split('/')
  if (parts[1] === 'blog' && parts[2]) return assert.ok(postBySlug(parts[2]), `${where}: không có bài ${href}`)
  if (parts[1] === 'mau-cong-thuc' && parts[2]) return assert.ok(templates.has(parts[2]), `${where}: không có mẫu ${href}`)
  if (parts[1] === 'recipes' && parts[2] && !pages.has(path)) return assert.ok(inLibrary(parts[2]) && pages.has(['', 'recipes', '[slug]', ...parts.slice(3)].join('/')), `${where}: không có công thức ${href}`)
  if (parts[1] === 'ingredients' && parts[2] && !pages.has(path)) return assert.ok(inLibrary(parts[2]), `${where}: không có nguyên liệu ${href}`)
  if (parts[1] === 'khoa-hoc' && parts[2]) return assert.ok(lessonBySlug(parts[2]), `${where}: không có bài học ${href}`)
  assert.ok(pages.has(path), `${where}: không có trang ${href}`)
}

/** Số ở cột phần trăm hoặc cột gam; ô không phải số thì bỏ qua */
const num = (s: string) => (/^[\d,]+ ?(%|g)$/.test(s) ? Number(s.replace(/[ %g]/g, '').replace(',', '.')) : null)

/** Kiểm từng khối của một bài; mã neo của bảng xếp hạng được thêm vào heads */
export function checkBlocks(at: string, blocks: Block[], heads: string[]) {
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
}
