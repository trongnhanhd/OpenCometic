/** Mọi trang của web phải thuộc đúng một bước nhỏ trên bản đồ: node scripts/check-site-map.mts */
import { readdirSync } from 'node:fs'
import { STOPS } from '../lib/journey.ts'
import { placeOf, placesOf, SITE_MAP, subsOf } from '../lib/site-map.ts'

let failed = 0
const eq = (got: unknown, want: unknown, what: string) => {
  if (got === want) console.log(`  ✓ ${what}`)
  else { failed++; console.log(`  ✗ ${what}: được ${JSON.stringify(got)}, cần ${JSON.stringify(want)}`) }
}
const app = new URL('../app/', import.meta.url)
const routes = (readdirSync(app, { recursive: true }) as string[]).map((f) => f.replaceAll('\\', '/')).filter((f) => /(^|\/)page\.tsx$/.test(f))
  .map((f) => `/${f.replace(/\/?page\.tsx$/, '')}`.replace(/\[[^\]]+\]/g, 'x1'))
const bad = routes.map((r) => [r, placesOf(r).length] as const).filter(([, n]) => n !== 1)
eq(bad.map(([r, n]) => `${r} (${n})`).join(', '), '', `${routes.length} trang, trang nào cũng thuộc đúng một bước nhỏ`)

const links = STOPS.flatMap((_, i) => subsOf(i, 'x1', 'x1'))
const lost = links.filter(({ href }) => !routes.includes(href.split('#')[0]))
eq(lost.map((x) => x.href).join(', '), '', `${links.length} liên kết trong bản đồ đều tới trang có thật`)
eq(links.filter(({ sub, href }) => { const [p, h] = href.split('#'); return placeOf(p, h)?.sub !== sub }).map((x) => x.href).join(', '), '', 'bấm bước nhỏ nào thì bản đồ sáng đúng bước nhỏ đó')
const ids = Object.values(SITE_MAP).flat().flatMap((s) => s.ids ?? [])
eq(new Set(ids).size, ids.length, 'không mục nào thuộc hai bước')
eq(placeOf('/recipes/gel', 'cach-lam')?.stop, 2, 'thẻ Cách làm: chặng 3')
eq(placeOf('/recipes/gel')?.stop, 1, 'trang công thức: chặng 2')
eq(subsOf(5, 'cua-nguoi-khac', 'cua-toi').some((x) => x.sub.own), false, 'công thức người khác: không mời gửi duyệt')
eq(subsOf(6).length, 0, 'chưa có công thức: không có bước nhỏ cần công thức')
if (failed) { console.log(`\n${failed} kiểm tra không đạt`); process.exit(1) }
console.log('\nĐạt tất cả')
