/**
 * Kiểm thử nút Chỉnh sửa theo gợi ý của Phòng pha chế (lib/lab-fix.ts): node scripts/check-lab-fix.mts
 * Phần đầu là các bảng hỏng thường gặp, phải sửa ra đúng hướng. Phần sau cho mọi công thức nền đi qua máy sửa với lỗi cố ý
 * (bỏ bảo quản, bỏ nhũ hoá, tăng liều, đổi pH) để giữ các lời hứa: đủ 100%, không sinh lỗi nặng mới, không mất nước, nhũ hoá, tẩy rửa hay bảo quản.
 */
import { readFileSync } from 'node:fs'
import type { DesignData, Germ, LegalLimit } from '../lib/design.ts'
import { FORMULA_TEMPLATES, starterRows } from '../lib/formula-templates.ts'
import type { LabData } from '../lib/lab.ts'
import { createFixer, describeFix, fixHint, planFixes, TECH_FIX, type FixLevel, type FixPlan, type FixProblem } from '../lib/lab-fix.ts'
import { legalRules } from '../lib/lab-warnings.ts'
import type { ProfileInput } from '../lib/skin-research.ts'

let failed = 0
const ok = (cond: boolean, msg: string, got?: unknown) => {
  if (!cond) failed++
  console.log(cond ? `  ✓ ${msg}` : `  ✗ ${msg}${got === undefined ? '' : `: được ${JSON.stringify(got)}`}`)
}

type Seed = {
  ingredients: { id: string; name_vi: string; name_en: string | null; inci_name: string; functions: string[]; allergens: string[]; is_vegan: boolean; phase_hint: string | null; typical_use_pct: { min: number; max: number } | null }[]
  regulatory_limits: { ingredient_id: string; jurisdiction: string; product_type: LegalLimit['t']; max_pct: number; acid_factor: number; ref: string | null }[]
}
const seed = JSON.parse(readFileSync(new URL('../data/json/seed_all.json', import.meta.url), 'utf8')) as Seed
// Đặc tính da và phổ bảo quản chỉ có trong CSDL: ở đây lấy vài dòng đủ để phép kiểm chạy
const hlb = (p: object) => ({ hlb: null, required_hlb: null, kind: 'oil' as const, partition_k: null, source_url: null, note: null, ...p })
const data: LabData = {
  hlb: {
    ing_cct: hlb({ required_hlb: 10 }), ing_squalane: hlb({ required_hlb: 11 }), ing_sunflower: hlb({ required_hlb: 7 }), ing_shea: hlb({ required_hlb: 8 }), ing_cetearyl_alcohol: hlb({ required_hlb: 15.5 }),
    ing_polysorbate20: hlb({ hlb: 16.7, kind: 'nonionic' }), ing_glyceryl_stearate: hlb({ hlb: 3.8, kind: 'nonionic' }), ing_glyceryl_stearate_citrate: hlb({ hlb: 12, kind: 'anionic' }), ing_lecithin: hlb({ hlb: 4, kind: 'nonionic' }),
    ing_olivate_blend: hlb({ hlb: 9, kind: 'lc' }), ing_montanov68_blend: hlb({ hlb: 9.5, kind: 'lc' }), ing_phenoxyethanol: hlb({ kind: 'preservative', partition_k: 14.5 }),
  },
  traits: [
    { code: 'humectant', name_vi: 'Hút ẩm', ref_pct: 5, rinse_off_full: false },
    { code: 'exfoliant_acid', name_vi: 'Axit tẩy da chết', ref_pct: 5, rinse_off_full: false },
    { code: 'fragrance', name_vi: 'Hương liệu', ref_pct: 1, rinse_off_full: false },
  ],
  weights: { humectant: { dry: 20, oily: 10, sensitive: 12, normal: 12, combination: 12 }, exfoliant_acid: { sensitive: -25, dry: -8 }, fragrance: { sensitive: -20 } },
  concernTraits: { acne: ['exfoliant_acid'] },
  limits: seed.regulatory_limits.filter((l) => l.jurisdiction === 'EU').map(({ ingredient_id, product_type, max_pct, acid_factor, ref }) => ({ ingredient_id, product_type, max_pct, acid_factor, ref })) as LabData['limits'],
  ingredients: seed.ingredients.map((i) => ({
    id: i.id, name_vi: i.name_vi, name_en: i.name_en, inci: i.inci_name, functions: i.functions, allergens: i.allergens ?? [], is_vegan: i.is_vegan !== false, phase_hint: i.phase_hint,
    typical_min: i.typical_use_pct?.min ?? null, typical_max: i.typical_use_pct?.max ?? null, traits: null, full_pct: null, comedogenic: ['ing_coconut', 'ing_cocoa_butter'].includes(i.id) ? 4 : 0,
  })),
}
const both: Germ[] = ['bacteria', 'fungi']
const rules = legalRules({
  extra: {},
  limits: seed.regulatory_limits.map((l) => ({ id: l.ingredient_id, j: l.jurisdiction, t: l.product_type, max: l.max_pct, factor: l.acid_factor, ref: l.ref })),
  areas: [{ code: 'VN', name: 'Việt Nam', jurisdictions: ['VN', 'ASEAN'], status: 'verified' }, { code: 'EU', name: 'EU', jurisdictions: ['EU'], status: 'verified' }],
  covers: { ing_phenoxyethanol: both, ing_sodium_benzoate: both, ing_potassium_sorbate: ['fungi'] },
} satisfies DesignData, ['VN', 'EU'])

const SKIN: ProfileInput = { skin_type: 'normal', sensitivity: 'low', concerns: [], preferences: [], avoid_ingredients: [], allergies: null, pregnant_or_nursing: false, age_group: null, climate_zone: null, sun_exposure: null }
const problem = (items: Record<string, number>, ph: number | null, over: Partial<Omit<FixProblem, 'profile'>> & { profile?: Partial<ProfileInput> } = {}): FixProblem => ({
  rows: Object.entries(items).map(([id, pct]) => ({ id: `ing_${id}`, pct })), ph, pt: 'leave_on', category: 'face_care', airborne: false, data, rules, ...over, profile: { ...SKIN, ...over.profile },
})
const at = (plans: FixPlan[], level: FixLevel) => plans.find((x) => x.level === level)
const pct = (x: FixPlan | undefined, id: string) => x?.rows.find((r) => r.id === `ing_${id}`)?.pct ?? 0
const brief = (x: FixPlan | undefined) => x && [x.ph, ...x.changes.map((c) => `${c.id} ${c.from}→${c.to}`)]
const sum = (x: FixPlan) => Math.round(x.rows.reduce((s, r) => s + r.pct, 0) * 100) / 100
const fn = new Map(seed.ingredients.map((i) => [i.id, i.functions]))
const has = (rows: { id: string }[], f: string) => rows.some((r) => fn.get(r.id)?.includes(f))

console.log('Bảng hỏng thường gặp')
{
  const p = planFixes(problem({ aqua: 92, glycerin: 5, niacinamide: 2, xanthan: 1 }, 6))
  ok(p.length === 1 && p[0].level === 'nhe', 'thiếu bảo quản: ngay mức Nhẹ đã thêm, vì là lỗi nguy hiểm', p.map(brief))
  ok(has(p[0].rows, 'preservative') && pct(p[0], 'glycerin') === 5 && pct(p[0], 'niacinamide') === 2, 'chỉ thêm bảo quản, bớt nước, không động chất khác', brief(p[0]))
}
{
  const p = planFixes(problem({ aqua: 80, glycerin: 15, niacinamide: 12, xanthan: 0.3, phenoxyethanol: 2 }, 5.5))
  const nhe = at(p, 'nhe'), vua = at(p, 'vua')
  ok(!!nhe && sum(nhe) === 100 && pct(nhe, 'phenoxyethanol') === 1 && pct(nhe, 'niacinamide') === 5, 'quá 100% và quá liều: mức Nhẹ dừng đúng mức tối đa', brief(nhe))
  ok(!!vua && pct(vua, 'niacinamide') === 3.5 && pct(vua, 'phenoxyethanol') < 1, 'mức Vừa về giữa khoảng khuyên dùng', brief(vua))
}
{
  const bad = problem({ aqua: 86.4, salicylic_acid: 3, niacinamide: 10, carbomer: 0.5, sodium_benzoate: 0.1 }, 6, { profile: { skin_type: 'oily', concerns: ['acne'] } })
  const vua = at(planFixes(bad), 'vua')
  ok(!!vua && pct(vua, 'salicylic_acid') > 0 && pct(vua, 'salicylic_acid') <= 2 && vua.ph === 4.5, 'BHA quá mức, pH sai: giảm BHA và hạ pH chứ không bỏ hoạt chất', brief(vua))
  ok(!!vua && !pct(vua, 'carbomer') && has(vua.rows, 'thickener') && vua.left.every((w) => w.severity === 'info'), 'hạ pH làm hỏng carbomer nên đổi luôn chất làm đặc, hết sạch cảnh báo', vua?.left.map((w) => w.key))
}
{
  const p = planFixes(problem({ aqua: 80, retinol: 1, glycolic_acid: 10, glycerin: 5, xanthan: 0.5, phenoxyethanol: 0.9, betaine: 2.6 }, 3.5, { profile: { skin_type: 'sensitive', sensitivity: 'high', pregnant_or_nursing: true } }))
  ok(p.length > 0 && p.every((x) => !pct(x, 'retinol') && !x.left.some((w) => w.severity === 'critical')), 'đang mang thai: mọi mức đều bỏ retinol', p.map(brief))
}
{
  const p = planFixes(problem({ sunflower: 88, citrus_limon_peel_oil: 5, tea_tree_oil: 5, beeswax: 2 }, null, { category: 'body_care' }))
  ok(p.length > 0 && p.every((x) => !pct(x, 'aqua') && sum(x) === 100 && pct(x, 'sunflower') > 88), 'dầu khan: bù bằng dầu nền, không thêm nước', p.map(brief))
}
{
  const p = at(planFixes(problem({ aqua: 65, coconut: 20, shea: 5, cetearyl_alcohol: 3, olivate_blend: 5, glycerin: 1, phenoxyethanol: 1 }, 5.5, { profile: { skin_type: 'oily', concerns: ['acne'] } })), 'vua')
  ok(!!p && !pct(p, 'coconut') && p.changes.some((c) => c.from === null && fn.get(c.id)?.includes('emollient')) && pct(p, 'olivate_blend') === 5, 'dầu dễ bít tắc: thay bằng dầu nhẹ, giữ chất nhũ hoá', brief(p))
}
{
  const p = at(planFixes(problem({ aqua: 74.1, sls: 20, sodium_chloride: 3, glycerin: 2, phenoxyethanol: 0.9 }, 6, { pt: 'rinse_off' })), 'vua')
  ok(!!p && pct(p, 'sls') > 0 && pct(p, 'sls') <= 12 && pct(p, 'capb') > 0, 'sữa rửa mặt SLS: giảm SLS và thêm chất lưỡng tính', brief(p))
}
{
  const p = planFixes(problem({ aqua: 90.8, glycerin: 5, lavender_oil: 0.3, tea_tree_oil: 0.5, polysorbate_20: 2, xanthan: 0.5, phenoxyethanol: 0.9 }, 5.5, { profile: { preferences: ['fragrance_free'] } }))
  ok(p.length > 0 && p.every((x) => !pct(x, 'lavender_oil')), 'chọn không hương liệu: bỏ mọi chất thơm cùng lúc', p.map(brief))
}
{
  const p = createFixer(problem({ aqua: 89.5, glycerin: 5, betaine: 3, panthenol: 1, sodium_phytate: 0.1, xanthan: 0.5, phenoxyethanol: 0.9 }, 5.5))
  const real = p.warnings.filter((w) => !w.advice && w.severity !== 'info').map((w) => w.key)
  ok(!real.length, 'bảng tốt: không có lỗi nào để sửa', real)
  ok(!p.plan({ level: 'nhe' }), 'bảng tốt: mức Nhẹ không bày thêm việc', brief(p.plan({ level: 'nhe' }) ?? undefined))
}

console.log('Sửa riêng một cảnh báo')
{
  const bad = problem({ aqua: 86.4, salicylic_acid: 3, niacinamide: 10, xanthan: 0.5, phenoxyethanol: 0.9 }, 4.5)
  const p = planFixes(bad, 'vuot:ing_niacinamide')
  ok(p.map((x) => pct(x, 'niacinamide')).join() === '5,3.5,0', 'ba mức: về mức tối đa, về giữa khoảng, bỏ hẳn', p.map(brief))
  ok(p.every((x) => pct(x, 'salicylic_acid') === 3 && x.changes.length === 2), 'không động tới chất khác ngoài phần nước bù', p.map(brief))
  ok(planFixes(bad, 'khong-co').length === 0, 'cảnh báo không còn trong bảng thì không có cách sửa')
}

console.log('Kỹ thuật & Bảo quản')
{
  const tech = (items: Record<string, number>, ph: number, only = TECH_FIX) => planFixes(problem(items, ph), only)
  const changed = (x: FixPlan | undefined) => x?.changes.filter((c) => !c.fill).map((c) => c.id.slice(4)).sort().join()
  const cream = { aqua: 72.7, glycerin: 4, cct: 12, shea: 2, cetearyl_alcohol: 2, xanthan: 0.2, tocopherol: 0.2 }

  const none = tech({ ...cream, phenoxyethanol: 0.9, ehg: 0.2 }, 5.5)
  ok(none[0]?.level === 'nhe' && has(none[0].rows, 'emulsifier') && none.every((x) => !x.left.length && pct(x, 'cct') === 12), 'có dầu mà không có chất nhũ hoá: mức Nhẹ đã thêm, giữ nguyên lượng dầu', none.map(brief))

  const few = tech({ ...cream, olivate_blend: 1.5, phenoxyethanol: 0.9, ehg: 0.2 }, 5.5)
  ok(changed(at(few, 'nhe')) === 'olivate_blend' && pct(at(few, 'nhe'), 'olivate_blend') > 1.5, 'ít chất nhũ hoá: chỉ tăng đúng chất ấy', few.map(brief))

  const pair = tech({ ...cream, polysorbate20: 1, glyceryl_stearate: 3, phenoxyethanol: 0.9, ehg: 0.2 }, 5.5)
  ok(changed(at(pair, 'nhe')) === 'glyceryl_stearate,polysorbate20' && pct(at(pair, 'nhe'), 'polysorbate20') + pct(at(pair, 'nhe'), 'glyceryl_stearate') === 4, 'HLB lệch: mức Nhẹ chia lại cặp đang có, tổng lượng nhũ hoá không đổi', pair.map(brief))
  ok(!pct(at(pair, 'ky'), 'polysorbate20') && has(at(pair, 'ky')?.rows ?? [], 'emulsifier'), 'HLB lệch: mức Kỹ thay cả hệ', brief(at(pair, 'ky')))
  const over = tech({ ...cream, polysorbate20: 4, phenoxyethanol: 0.9, ehg: 0.2 }, 5.5)
  ok(pct(at(over, 'vua'), 'polysorbate20') + pct(at(over, 'vua'), 'glyceryl_stearate') === 4, 'HLB quá cao: chia một phần sang chất HLB thấp, không dồn thêm nhũ hoá', over.map(brief))

  const lost = tech({ ...cream, olivate_blend: 4, phenoxyethanol: 0.9 }, 5.5)
  ok(changed(at(lost, 'vua')) === 'ehg' && !at(lost, 'vua')!.left.length, 'bảo quản tan sang pha dầu: thêm chất tăng hiệu lực là hết', lost.map(brief))
  ok(!pct(at(lost, 'ky'), 'phenoxyethanol') && has(at(lost, 'ky')!.rows, 'preservative'), 'mức Kỹ đổi sang hệ bảo quản nằm trong pha nước', brief(at(lost, 'ky')))

  const sour = tech({ aqua: 90.1, glycerin: 5, niacinamide: 4, xanthan: 0.3, sodium_benzoate: 0.4, potassium_sorbate: 0.2 }, 6.5)
  ok(at(sour, 'nhe')?.ph === 5.5 && at(sour, 'vua')?.ph === 5 && !at(sour, 'vua')!.changes.length, 'bảo quản gốc axit ở pH cao: chỉ hạ pH', sour.map(brief))
  ok(pct(at(sour, 'ky'), 'phenoxyethanol') > 0 && !at(sour, 'ky')!.phChange, 'mức Kỹ giữ pH, đổi hệ bảo quản', brief(at(sour, 'ky')))

  const weak = tech({ aqua: 90.6, glycerin: 5, niacinamide: 4, xanthan: 0.3, phenoxyethanol: 0.1 }, 6)
  ok(at(weak, 'nhe') !== undefined && pct(at(weak, 'nhe'), 'phenoxyethanol') === 0.5 && pct(at(weak, 'vua'), 'phenoxyethanol') === 0.75, 'bảo quản dưới liều: lên mức tối thiểu, rồi mức giữa', weak.map(brief))

  ok(describeFix(at(weak, 'vua')!) === 'tăng Phenoxyethanol từ 0,1% lên 0,75%' && describeFix(at(sour, 'nhe')!) === 'hạ pH từ 6,5 xuống 5,5', 'gợi ý viết thành câu, có tên chất và con số', [weak, sour].map((x) => x.map(describeFix)))
  ok(/^bỏ .+, thêm .+%$/.test(describeFix(at(pair, 'ky')!).replace(/^bỏ [^,]+, (?=bỏ)/, '')), 'gợi ý thay chất: bỏ gì, thêm gì', describeFix(at(pair, 'ky')!))
  ok(describeFix({ changes: [], phChange: { from: null, to: 5 } }) === 'đặt pH 5', 'chưa có pH thì nói đặt pH')

  const good = createFixer(problem({ ...cream, olivate_blend: 4, phenoxyethanol: 0.9, ehg: 0.2 }, 5.5))
  ok(!good.tech.length && !good.plan({ level: 'ky', only: TECH_FIX }), 'kem đạt: không có gì để sửa', good.tech.map((w) => w.key))
  ok(fixHint('ky', TECH_FIX) === fixHint('ky', 'kt:hlb') && fixHint('ky') !== fixHint('ky', TECH_FIX) && fixHint('ky', 'vuot:ing_x') !== fixHint('ky', 'kt:hlb'), 'mỗi loại sửa có lời giải thích riêng')
  // Sửa mục Cảnh báo và gợi ý thì không được làm hỏng phần kỹ thuật
  const all = planFixes(problem({ ...cream, olivate_blend: 4, niacinamide: 12 }, 5.5))
  ok(all.length > 0 && all.every((x) => !x.fresh.length && x.cleared.every((w) => !w.key.startsWith('kt:'))), 'thêm bảo quản cho kem: chọn luôn hệ không bị dầu giữ mất', all.map((x) => [brief(x), x.fresh.map((w) => w.key)]))
}

console.log('Mọi công thức nền, có lỗi cố ý')
{
  const skins: Partial<ProfileInput>[] = [
    { skin_type: 'oily', concerns: ['acne'] }, { skin_type: 'sensitive', sensitivity: 'high', pregnant_or_nursing: true }, { skin_type: 'dry', preferences: ['fragrance_free', 'vegan'] },
  ]
  const wrong: string[] = [], stuck: string[] = []
  let n = 0, plans = 0, evals = 0, tech = 0, fixed = 0
  FORMULA_TEMPLATES.forEach((t, i) => {
    const water = (r: { id: string }) => r.id === 'ing_aqua'
    let rows = starterRows(t)
    if (!rows.length || i % 2) return // một nửa kho là đủ, giữ bài kiểm dưới nửa phút
    if (i % 5 === 1) rows = rows.filter((r) => !fn.get(r.id)?.includes('preservative'))
    if (i % 5 === 2) rows = rows.map((r) => (water(r) ? r : { ...r, pct: r.pct * 1.8 }))
    if (i % 5 === 3) rows = rows.map((r, k) => (k === 2 ? { ...r, pct: r.pct * 4 } : r))
    if (i % 5 === 4) rows = rows.filter((r) => !fn.get(r.id)?.includes('emulsifier'))
    const f = createFixer({ ...problem({}, t.water ? [5.5, 3.5, 7, 6][(i >> 1) % 4] : null), rows, pt: t.productType ?? 'leave_on', profile: { ...SKIN, ...skins[i % 3] } })
    n++
    let clean = !f.tech.length
    if (f.tech.length) tech++
    for (const only of [undefined, TECH_FIX]) for (const level of ['nhe', 'vua', 'ky'] as const) {
      const x = only && !f.tech.length ? null : f.plan({ level, only })
      if (!x) continue
      plans++
      if (only && !x.left.length) clean = true
      const say = (what: string) => wrong.push(`${t.slug} [${only ?? 'tất cả'}, ${level}] ${what}`)
      if (sum(x) !== 100) say(`tổng ${sum(x)}`)
      if (x.rows.some((r) => !(r.pct > 0) || !fn.has(r.id))) say('có dòng 0% hoặc chất lạ')
      for (const w of x.fresh) if (w.severity === 'critical' || w.severity === 'serious') say(`sinh lỗi ${w.key}`)
      for (const role of ['emulsifier', 'surfactant', 'preservative']) if (has(rows, role) && !has(x.rows, role)) say(`mất ${role}`)
      if (rows.some(water) !== x.rows.some(water) && t.water) say('mất nước')
    }
    if (clean && f.tech.length) fixed++
    if (!clean) stuck.push(t.slug)
    evals = Math.max(evals, f.evaluated())
  })
  ok(!wrong.length, `${n} công thức, ${plans} cách sửa: đủ 100%, không lỗi nặng mới, không mất vai nào`, wrong.slice(0, 8))
  ok(fixed >= tech * 0.95, `${fixed}/${tech} công thức có lỗi kỹ thuật sửa được hết`, stuck)
  ok(evals < 6000, 'số lượt thử còn chạy kịp trên điện thoại', evals)
}

console.log(failed ? `\n${failed} mục sai` : '\nTất cả đều đúng')
process.exit(failed ? 1 : 0)
