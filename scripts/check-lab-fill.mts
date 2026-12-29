/** Kiểm thử nút Điền đủ 100% của Phòng pha chế (lib/lab-fill.ts): node scripts/check-lab-fill.mts */
import { readFileSync } from 'node:fs'
import { FORMULA_TEMPLATES, starterRows } from '../lib/formula-templates.ts'
import type { LabIngredient } from '../lib/lab.ts'
import { fillTo100 } from '../lib/lab-fill.ts'

let failed = 0
const ok = (cond: boolean, msg: string, got?: unknown) => {
  if (!cond) failed++
  console.log(cond ? `  ✓ ${msg}` : `  ✗ ${msg}: được ${JSON.stringify(got)}`)
}
const seed = JSON.parse(readFileSync(new URL('../data/json/seed_all.json', import.meta.url), 'utf8')) as { ingredients: { id: string; name_vi: string; inci_name: string; functions: string[]; phase_hint: string | null; typical_use_pct: { min: number; max: number } | null }[] }
const byId = new Map(seed.ingredients.map((i): [string, LabIngredient] => [i.id, {
  id: i.id, name_vi: i.name_vi, name_en: null, inci: i.inci_name, functions: i.functions, allergens: [], is_vegan: true, phase_hint: i.phase_hint,
  typical_min: i.typical_use_pct?.min ?? null, typical_max: i.typical_use_pct?.max ?? null, traits: null, full_pct: null, comedogenic: i.id === 'ing_coconut' ? 4 : 0,
}]))
const fill = (o: Record<string, number>) => {
  const r = fillTo100(Object.entries(o).map(([id, pct]) => ({ id: id && `ing_${id}`, pct })), byId)
  return r && { note: r.note, pct: Object.fromEntries(r.rows.map((x) => [x.id.replace('ing_', ''), x.pct])), sum: Math.round(r.rows.reduce((s, x) => s + x.pct, 0) * 1000) / 1000 }
}
const is = (got: ReturnType<typeof fill>, want: Record<string, number>, msg: string) => ok(!!got && got.sum === 100 && JSON.stringify(got.pct) === JSON.stringify(want), msg, got)

is(fill({ aqua: 80, niacinamide: 4, glycerin: 5, xanthan: 0.5, phenoxyethanol: 0.9 }), { aqua: 89.6, niacinamide: 4, glycerin: 5, xanthan: 0.5, phenoxyethanol: 0.9 }, 'thiếu thì thêm nước, không động chất khác')
ok(fill({ aqua: 80, glycerin: 5 })?.note === 'Đã thêm 15% Nước cất / nước khử ion cho đủ 100%.', 'nói rõ đã thêm bao nhiêu', fill({ aqua: 80, glycerin: 5 })?.note)
is(fill({ aqua: 95, glycerin: 10 }), { aqua: 90, glycerin: 10 }, 'thừa thì bớt nước')
is(fill({ niacinamide: 4, glycerin: 5 }), { aqua: 91, niacinamide: 4, glycerin: 5 }, 'chưa có nước thì thêm dòng nước')
is(fill({ sunflower: 40, shea: 30, beeswax: 20 }), { sunflower: 50, shea: 30, beeswax: 20 }, 'sản phẩm khan thì bù dầu nền, không thêm nước')
is(fill({ coconut: 50, sunflower: 20, beeswax: 20 }), { coconut: 50, sunflower: 30, beeswax: 20 }, 'có hai dầu thì bù vào dầu ít bít tắc')
is(fill({ aqua: 10, glycerin: 80, betaine: 40 }), { aqua: 7.69, glycerin: 61.54, betaine: 30.77 }, 'bớt hết nước vẫn thừa thì chia lại theo tỷ lệ')
is(fill({ aqua: 0, niacinamide: 0, phenoxyethanol: 0 }), { aqua: 95.75, niacinamide: 3.5, phenoxyethanol: 0.75 }, 'ô trống lấy giữa khoảng khuyên dùng, nước lấy phần còn lại')
{
  const p = fill({ beeswax: 0, sunflower: 0, jojoba: 0 })
  ok(!!p && p.sum === 100 && p.pct.sunflower > 20 && p.pct.jojoba > 20 && p.pct.beeswax > 0 && p.pct.beeswax < 30, 'sản phẩm khan còn trống hết: sáp theo khoảng, dầu nền chia phần còn lại', p)
}
is(fill({ aqua: 50, '': 0 }), { aqua: 100, '': 0 }, 'dòng chưa chọn nguyên liệu giữ nguyên')
ok(fill({ aqua: 95, glycerin: 5 }) === null && fill({}) === null && fill({ '': 0 }) === null, 'đã đủ 100% hoặc bảng trống thì không làm gì')

const wrong = FORMULA_TEMPLATES.flatMap((t) => {
  const rows = starterRows(t).filter((r) => byId.has(r.id))
  if (!rows.length) return []
  return [rows.map((r) => ({ ...r, pct: r.pct * 0.7 })), rows.map((r) => ({ ...r, pct: r.pct * 1.5 })), rows.map((r) => ({ ...r, pct: 0 }))].flatMap((x, k) => {
    const r = fillTo100(x, byId)
    const sum = r?.rows.reduce((s, y) => s + y.pct, 0) ?? 0
    const dry = !t.water && r?.rows.some((y) => y.id === 'ing_aqua') && !rows.some((y) => y.id === 'ing_aqua')
    return !r || Math.abs(sum - 100) > 0.0005 || r.rows.some((y) => y.pct < 0) || (dry && rows.some((y) => byId.get(y.id)!.phase_hint === 'oil')) ? [`${t.slug}/${k} ${sum}${dry ? ' thêm nước vào sản phẩm khan' : ''}`] : []
  })
})
ok(!wrong.length, `${FORMULA_TEMPLATES.length} công thức nền, mỗi công thức ba kiểu thiếu, thừa, trống: luôn ra đúng 100%`, wrong.slice(0, 8))

console.log(failed ? `\n${failed} mục sai` : '\nTất cả đều đúng')
process.exit(failed ? 1 : 0)
