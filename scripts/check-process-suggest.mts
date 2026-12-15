/**
 * Kiểm thử cách làm gợi ý, chạy thẳng bằng Node:
 *   node scripts/check-process-suggest.mts
 * 1. Với các công thức mẫu (data/json): gợi ý phải xếp mỗi nguyên liệu vào đúng nhóm nhiệt như tác giả
 *    (pha đun hay pha nguội) ở ít nhất 85% số dòng, và nhận đúng kiểu sản phẩm có nước / khan.
 * 2. Sản phẩm có nước luôn có bước chỉnh pH; sản phẩm khan thì không.
 * 3. Nguyên liệu tự nhập (không có chức năng, chỉ có tên) vẫn được đoán vai trò hợp lý.
 */
import { readFileSync } from 'node:fs'
import { roleOf, suggestProcess, targetPh, type SuggestItem } from '../lib/suggest-process.ts'

let failed = 0
const ok = (cond: boolean, msg: string) => {
  if (cond) console.log(`  ✓ ${msg}`)
  else { failed++; console.log(`  ✗ ${msg}`) }
}

type Ing = { id: string; name_vi: string; inci_name: string; functions: string[]; phase_hint: string | null }
type Rec = { id: string; contains_water: boolean; phases: { name_vi: string; temperature_c: { min: number; max: number } | null; items: { ingredient_id: string; percentage: number; is_qs: boolean }[] }[] }
const seed = JSON.parse(readFileSync(new URL('../data/json/seed_all.json', import.meta.url), 'utf8')) as { ingredients: Ing[]; recipes: Rec[] }
const ing = new Map(seed.ingredients.map((i) => [i.id, i]))

console.log('1. Công thức mẫu')
let total = 0, same = 0
for (const r of seed.recipes) {
  const rows: { item: SuggestItem; cool: boolean }[] = []
  r.phases.forEach((p) => {
    const cool = /nguội|dưới\s*4\d/i.test(p.name_vi)
    for (const x of p.items) {
      const g = ing.get(x.ingredient_id)!
      rows.push({ item: { name: g.inci_name, pct: x.percentage, phase: g.phase_hint, functions: g.functions, qs: x.is_qs }, cool })
    }
  })
  const res = suggestProcess({ items: rows.map((x) => x.item) })
  const coolIdx = new Set(res.phases.filter((p) => /nguội|thêm sau|Chỉnh pH/.test(p.name_vi)).flatMap((p) => p.items))
  const heated = r.phases.some((p) => p.temperature_c && p.temperature_c.max >= 50)
  rows.forEach((x, i) => {
    // Chỉ so ở công thức có đun: công thức trộn nguội thì pha nào cũng "nguội"
    if (!heated) return
    total++
    if (coolIdx.has(i) === x.cool) same++
    else console.log(`    · ${r.id}: ${x.item.name} tác giả ${x.cool ? 'pha nguội' : 'pha đun'}, gợi ý ${coolIdx.has(i) ? 'pha nguội' : 'pha đun'}`)
  })
  const hasWater = ['emulsion', 'aqueous', 'cleanser', 'two_phase'].includes(res.kind)
  ok(hasWater === r.contains_water, `${r.id}: ${res.kind} khớp “chứa nước” = ${r.contains_water}`)
  ok(res.steps.some((s) => s.startsWith('Đo pH')) === r.contains_water, `${r.id}: bước chỉnh pH chỉ khi có nước`)
  ok(res.phases.flatMap((p) => p.items).length === rows.length, `${r.id}: mọi nguyên liệu đều có pha`)
}
ok(total > 0 && same / total >= 0.85, `xếp đúng pha đun / pha nguội ${same}/${total}`)

console.log('2. Đoán theo tên (nguyên liệu tự nhập)')
const role = (name: string) => roleOf({ name, pct: null })
ok(role('Nước cất') === 'water', 'nước cất → pha nước')
ok(role('Dầu gấc nhà ép') === 'oil', 'dầu gấc → pha dầu')
ok(role('Tinh dầu bưởi tự chưng') === 'cool', 'tinh dầu → pha nguội')
ok(role('Sáp ong') === 'solid', 'sáp ong → chất rắn')
ok(role('Axit citric') === 'ph', 'axit citric → chỉnh pH')
ok(role('Xanthan Gum') === 'thickener', 'xanthan → tạo đặc')
ok(role('Olivem 1000 (Cetearyl Olivate, Sorbitan Olivate)') === 'emulsifier', 'olivem → nhũ hoá')
ok(role('Coco Glucoside') === 'surfactant', 'coco glucoside → làm sạch')

console.log('3. Kiểu sản phẩm và pH')
const kem = suggestProcess({ items: ['Aqua', 'Glycerin', 'Xanthan Gum', 'Dầu jojoba', 'Olivem 1000', 'Phenoxyethanol', 'Tinh dầu oải hương', 'Citric Acid'].map((name) => ({ name, pct: null })) })
ok(kem.kind === 'emulsion', 'nước + dầu + nhũ hoá → nhũ tương')
ok(kem.steps.some((s) => /xay/.test(s)) && kem.steps.some((s) => /70–75 °C/.test(s)), 'nhũ tương có bước đun 70–75 °C và xay')
ok(kem.steps.some((s) => /Citric Acid/.test(s)), 'bước chỉnh pH dùng chất chỉnh pH có trong công thức')
ok(kem.steps.some((s) => /Trộn Xanthan Gum với Glycerin/.test(s)), 'phân tán xanthan trong glycerin')
const son = suggestProcess({ items: ['Sáp ong', 'Bơ hạt mỡ', 'Dầu dừa', 'Vitamin E'].map((name) => ({ name, pct: null })) })
ok(son.kind === 'anhydrous_melt' && son.ph === null, 'son dưỡng: khan, nấu chảy, không chỉnh pH')
const tach = suggestProcess({ items: ['Nước hoa hồng', 'Dầu jojoba'].map((name) => ({ name, pct: null })) })
ok(tach.kind === 'two_phase' && tach.notes.some((n) => /nhũ hoá/.test(n)), 'nước + dầu không nhũ hoá → cảnh báo tách lớp')
ok(targetPh([{ name: 'Sodium Benzoate', pct: 0.5 }]).range[1] <= 5.5, 'hệ benzoat: pH ≤ 5,5')
ok(targetPh([{ name: 'Glycolic Acid', pct: 5 }]).range[1] <= 4, 'AHA: pH ≤ 4')
ok(targetPh([], 4.8, 5.2).range[0] === 4.8, 'ưu tiên pH của công thức')

if (failed) { console.log(`\n${failed} kiểm tra không đạt`); process.exit(1) }
console.log('\nTẤT CẢ KIỂM TRA CÁCH LÀM GỢI Ý ĐẠT')
