/** Kiểm thử cách đặt tên trên biểu đồ thấm qua da (lib/chart-labels.ts): node scripts/check-chart-labels.mts */
import { readFileSync } from 'node:fs'
import { PERM, permeationLayout, placeLabels, textWidth, type Box } from '../lib/chart-labels.ts'
import { FORMULA_TEMPLATES, starterRows } from '../lib/formula-templates.ts'
import { PERMEATION } from '../lib/optimize.ts'

let failed = 0
const ok = (cond: boolean, msg: string, got?: unknown) => {
  if (!cond) failed++
  console.log(cond ? `  ✓ ${msg}` : `  ✗ ${msg}: được ${JSON.stringify(got)}`)
}
const names = new Map((JSON.parse(readFileSync(new URL('../data/json/seed_all.json', import.meta.url), 'utf8')) as { ingredients: { id: string; name_vi: string }[] }).ingredients.map((i) => [i.id, i.name_vi]))
const point = (id: string) => ({ name: names.get(id) ?? id, mw: PERMEATION[id].mw, logp: PERMEATION[id].logp })
const hit = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

/** Mọi chỗ đè nhau trong một hình: tên với tên, tên với chấm, tên với chữ vùng xanh, tên ra khỏi khung */
const clashes = (ids: string[], W: number) => {
  const { dots, spots, zone } = permeationLayout(ids.map(point), W)
  const r = PERM.r
  const marks = dots.map((d): Box => ({ x: d.x - r, y: d.y - r, w: 2 * r, h: 2 * r }))
  const out: string[] = []
  spots.forEach((s, i) => {
    if (!s) return
    if (s.box.x < PERM.L || s.box.x + s.box.w > W || s.box.y < 0 || s.box.y + s.box.h > PERM.H - PERM.B) out.push(`${dots[i].text} ra ngoài khung`)
    if (hit(s.box, zone)) out.push(`${dots[i].text} đè chữ vùng xanh`)
    marks.forEach((m, j) => { if (hit(s.box, m)) out.push(`${dots[i].text} đè chấm ${dots[j].text}`) })
    spots.forEach((t, j) => { if (j > i && t && hit(s.box, t.box)) out.push(`${dots[i].text} đè ${dots[j].text}`) })
  })
  return { out, unnamed: spots.filter((s) => !s).length, lines: spots.filter((s) => s?.line).length }
}

// Công thức người dùng báo lỗi: tên Niacinamide đè lên Kẽm PCA
const seen = ['ing_niacinamide', 'ing_zinc_pca', 'ing_glycerin', 'ing_gluconolactone', 'ing_tocopherol']
for (const W of [640, 340]) ok(JSON.stringify(clashes(seen, W)) === '{"out":[],"unnamed":0,"lines":0}', `năm chất hay đi cùng nhau, rộng ${W}: đủ tên ngay cạnh chấm, không đè`, clashes(seen, W))

// Mọi khung công thức có sẵn, màn hình rộng và điện thoại
for (const W of [640, 340, 280]) {
  let bad = 0, missing = 0, n = 0
  for (const t of FORMULA_TEMPLATES) {
    const ids = starterRows(t).map((r) => r.id).filter((id) => PERMEATION[id] && PERMEATION[id].mw <= 5000)
    if (!ids.length) continue
    n++
    const c = clashes(ids, W)
    bad += c.out.length
    missing += c.unnamed
  }
  ok(n > 100 && bad === 0 && missing === 0, `${n} khung công thức, rộng ${W}: đủ tên, không đè`, { n, bad, missing })
}

// Dồn mọi chất trong bảng tra vào một hình: được phép thiếu tên nhưng không được đè
const all = Object.keys(PERMEATION).filter((id) => PERMEATION[id].mw <= 5000)
for (const W of [640, 340]) ok(clashes(all, W).out.length === 0, `${all.length} chất cùng lúc, rộng ${W}: không đè`, clashes(all, W).out.slice(0, 3))

ok(textWidth('Vitamin E (tocopherol)', 11) > 115 && textWidth('Vitamin E (tocopherol)', 11) < 135, 'bề rộng chữ ước lượng sát thực tế', textWidth('Vitamin E (tocopherol)', 11))
const far = placeLabels([{ x: 100, y: 100, text: 'A' }], { r: 6, size: 11, frame: { x: 0, y: 0, w: 200, h: 200 } })[0]
ok(!!far && far.line === null && far.box.x > 100, 'một chấm đứng riêng thì tên nằm ngay bên phải, không cần vạch nối', far)
ok(placeLabels([{ x: 5, y: 5, text: 'Tên dài hơn khung' }], { r: 6, size: 11, frame: { x: 0, y: 0, w: 20, h: 20 } })[0] === null, 'hết chỗ thì bỏ tên chứ không vẽ đè')

console.log(failed ? `\n${failed} lỗi` : '\nTất cả đều đúng')
process.exit(failed ? 1 : 0)
