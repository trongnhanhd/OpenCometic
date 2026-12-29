/** Mọi liên kết viết trong mã phải dẫn tới một trang có thật: node scripts/check-links.mts */
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'

const root = new URL('../', import.meta.url)
const files = (dir: string) => (readdirSync(new URL(dir, root), { recursive: true }) as string[]).map((f) => `${dir}${f.replaceAll('\\', '/')}`)

// Địa chỉ có thật: trang, nơi nhận yêu cầu, và địa chỉ được chuyển hướng hoặc viết lại trong next.config.ts
const routes = files('app/').filter((f) => /(^|\/)(page\.tsx|route\.ts)$/.test(f)).map((f) => f.replace(/^app/, '').replace(/\/(page\.tsx|route\.ts)$/, '') || '/')
for (const m of readFileSync(new URL('next.config.ts', root), 'utf8').matchAll(/source:\s*'([^']+)',\s*destination/g)) routes.push(m[1].replace(/:(\w+)(\([^)]*\))?[*+?]?/g, '[$1]'))

const HOLE = '\u0000'
/** So từng khúc: khúc [ma] của trang nhận mọi chữ, khúc còn biến trong mã thì chưa biết nên cho qua */
const fits = (route: string, link: string) => {
  const r = route.split('/'), l = link.split('/')
  return r.length === l.length && r.every((x, i) => x === l[i] || (x.startsWith('[') && !!l[i]) || (x.startsWith('@[') && l[i].startsWith('@')) || l[i].includes(HOLE))
}

const bad: string[] = []
let n = 0
for (const f of [...files('app/'), ...files('components/'), ...files('lib/')].filter((x) => /\.tsx?$/.test(x))) {
  readFileSync(new URL(f, root), 'utf8').split('\n').forEach((line, i) => {
    for (const m of line.matchAll(/\b(?:href(?:En)?|action)(?:=\{?|:\s*)(["'`])(\/[^"'`]*)/g)) {
      // Bỏ tham số, mục trong trang; ${…} dở dang (có dấu nháy bên trong) thì không đoán
      const link = m[2].replace(/\$\{[^}]*\}/g, HOLE).replace(/[?#].*$/, '')
      // Biến dính ngay sau tên trang (`/nen${qs}`) là phần tham số
      const path = link.replace(new RegExp(`([^/])${HOLE}.*$`), '$1').replace(/(.)\/$/, '$1')
      if (path.includes('${') || path.startsWith('//')) continue
      n++
      if (!routes.some((r) => fits(r, path)) && !existsSync(new URL(`public${path}`, root))) bad.push(`${f}:${i + 1}: ${m[2]}`)
    }
  })
}
assert.ok(n > 300, `chỉ đọc được ${n} liên kết, có thể cách tìm đã hỏng`)
assert.deepEqual(bad, [], 'liên kết dẫn tới trang không tồn tại')
console.log(`${n} liên kết đều có trang đích`)
