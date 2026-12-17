/**
 * Kiểm thử mẫu hồ sơ công thức (lib/formula-templates.ts):
 *   node scripts/check-formula-templates.mts
 * Đối chiếu với dữ liệu mở data/json/seed_all.json: nguyên liệu, liều thường dùng, dụng cụ.
 */
import { readFileSync } from 'node:fs'
import { FORMULA_TEMPLATES, labParam, starterRows } from '../lib/formula-templates.ts'

let failed = 0
const ok = (cond: boolean, msg: string) => {
  if (!cond) failed++
  if (!cond) console.log(`  ✗ ${msg}`)
}
type Ing = { id: string; typical_use_pct: { min: number; max: number } | null; functions: string[] }
const seed = JSON.parse(readFileSync(new URL('../data/json/seed_all.json', import.meta.url), 'utf8')) as { ingredients: Ing[]; equipment: { id: string }[] }
const ings = new Map(seed.ingredients.map((i) => [i.id, i]))
const tools = new Set(seed.equipment.map((e) => e.id))
const r2 = (n: number) => Math.round(n * 1000) / 1000

const slugs = new Set<string>()
for (const t of FORMULA_TEMPLATES) {
  ok(!slugs.has(t.slug) && /^[a-z0-9-]+$/.test(t.slug), `${t.slug}: slug hợp lệ, không trùng`)
  slugs.add(t.slug)
  const lo = r2(t.phases.reduce((s, p) => s + p.min, 0))
  const hi = r2(t.phases.reduce((s, p) => s + p.max, 0))
  ok(lo <= 100 && hi >= 100, `${t.slug}: khoảng % các pha bao được 100 % (${lo}–${hi})`)
  for (const p of t.phases) ok(p.min <= p.max, `${t.slug}: pha ${p.code} min ≤ max`)
  ok(t.active.min <= t.active.max && t.preservative.min <= t.preservative.max, `${t.slug}: khoảng hoạt chất, bảo quản hợp lệ`)
  ok(!t.water || t.preservative.min > 0, `${t.slug}: sản phẩm có nước phải có chất bảo quản`)
  if (t.water) ok(t.ph !== null, `${t.slug}: có khoảng pH`)
  for (const id of t.tools) ok(tools.has(id), `${t.slug}: dụng cụ ${id} có trong bảng equipment`)
  ok(t.stability.codes.includes('R'), `${t.slug}: bộ thử ổn định có lọ đối chứng R`)
  ok((t.group === 'creative') === !!t.idea, `${t.slug}: mẫu ý tưởng mới có phần ý tưởng (và chỉ nhóm đó)`)
  ok(!!t.notRecommended === (t.starter.length === 0), `${t.slug}: chỉ mẫu không khuyến nghị mới thiếu công thức khởi điểm`)

  const rows = starterRows(t)
  if (!rows.length) continue
  ok(Math.abs(r2(rows.reduce((s, r) => s + r.pct, 0)) - 100) < 0.01, `${t.slug}: công thức khởi điểm tổng 100 %`)
  for (const r of rows) {
    const i = ings.get(r.id)
    ok(!!i, `${t.slug}: ${r.id} có trong thư viện`)
    if (!i || r.id === 'ing_aqua') continue
    const u = i.typical_use_pct
    if (u) ok(r.pct >= u.min - 1e-9 && r.pct <= u.max + 1e-9, `${t.slug}: ${r.id} ${r.pct} % trong liều thường dùng ${u.min}–${u.max} %`)
  }
  const pres = rows.filter((r) => ings.get(r.id)?.functions.includes('preservative'))
  if (t.water) ok(pres.length > 0, `${t.slug}: công thức khởi điểm có chất bảo quản`)
  const presPct = r2(pres.reduce((s, r) => s + r.pct, 0))
  ok(presPct >= t.preservative.min - 1e-9 && presPct <= t.preservative.max + 1e-9 || !t.water, `${t.slug}: % bảo quản khởi điểm (${presPct}) nằm trong khoảng mẫu`)
  ok(/^[a-z0-9_]+:[0-9.]+(,[a-z0-9_]+:[0-9.]+)*$/.test(labParam(rows)), `${t.slug}: tham số phòng pha chế đúng dạng`)
}

console.log(failed ? `${failed} kiểm thử mẫu công thức lỗi` : `Tất cả kiểm thử mẫu công thức đạt (${FORMULA_TEMPLATES.length} mẫu)`)
process.exit(failed ? 1 : 0)
