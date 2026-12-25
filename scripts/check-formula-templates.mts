/**
 * Kiểm thử mẫu hồ sơ công thức (lib/formula-templates.ts):
 *   node scripts/check-formula-templates.mts
 * Đối chiếu với dữ liệu mở data/json/seed_all.json: nguyên liệu, liều thường dùng, dụng cụ.
 */
import { readFileSync } from 'node:fs'
import { FORMULA_TEMPLATES, labParam, starterRows } from '../lib/formula-templates.ts'
import { templateArt, templateShape, type TemplateIngredients } from '../lib/template-art.ts'
import { NO_TEMPLATE_FILTERS, parseTemplateFilters, proFiltersHref, proTemplatesHref, templatesHref } from '../lib/template-filters.ts'
import { OPEN_TEMPLATES, PRO_TEMPLATES, filterTemplates } from '../lib/template-list.ts'
import { checkLegal, indexLimits, productForm, type LegalArea, type LegalLimit } from '../lib/design.ts'

let failed = 0
const ok = (cond: boolean, msg: string) => {
  if (!cond) failed++
  if (!cond) console.log(`  ✗ ${msg}`)
}
type Limit = { ingredient_id: string; jurisdiction: string; ref: string | null; product_type: LegalLimit['t']; max_pct: number; acid_factor: number; conditions: string | null }
type Ing = { id: string; inci_name: string; typical_use_pct: { min: number; max: number } | null; functions: string[] }
const seed = JSON.parse(readFileSync(new URL('../data/json/seed_all.json', import.meta.url), 'utf8')) as { ingredients: Ing[]; equipment: { id: string }[]; regulatory_limits: Limit[] }
const ings = new Map(seed.ingredients.map((i) => [i.id, i]))
const tools = new Set(seed.equipment.map((e) => e.id))
const r2 = (n: number) => Math.round(n * 1000) / 1000

// Pháp lý: mẫu chưa đạt thì người dùng pha theo sẽ bị chặn khi gửi duyệt.
// Mức riêng cho dưỡng thể, môi và cấm hít phải khớp 20270117000000_legal_gate.sql (dữ liệu mở chưa có các cột này).
const BODY: Record<string, number> = { ing_salicylic_acid: 0.5, ing_retinol: 0.05, ing_alpha_arbutin: 0.5, ing_oxybenzone: 2.2, ing_homosalate: 0, ing_ipbc: 0 }
const LIP: Record<string, number> = { ing_salicylic_acid: 0.5, ing_ipbc: 0, ing_ethyl_lauroyl_arginate: 0 }
const DRY = new Set(['ing_salicylic_acid', 'ing_zinc_oxide', 'ing_titanium_dioxide'])
const limits = indexLimits(seed.regulatory_limits.map((l) => ({
  id: l.ingredient_id, j: l.jurisdiction, t: l.product_type, max: l.max_pct, factor: l.acid_factor, ref: l.ref,
  ...(l.ingredient_id in BODY && { body: BODY[l.ingredient_id] }),
  ...(l.ingredient_id in LIP && { lip: LIP[l.ingredient_id] }),
  ...((DRY.has(l.ingredient_id) || /hít/.test(l.conditions ?? '')) && { dry: true as const }),
})))
const areas: LegalArea[] = [
  { code: 'VN', name: 'Việt Nam', jurisdictions: ['VN', 'ASEAN'], status: 'verified' },
  { code: 'EU', name: 'EU', jurisdictions: ['EU'], status: 'verified' },
]
const CATEGORY: Record<string, string> = { 'duong-the': 'body_care', 'bao-ve': 'body_care', massage: 'body_care', moi: 'lip_care' }
/** Bột nén thành bánh, hầu như không bay; người kiểm duyệt vẫn xác nhận khi đăng */
const PRESSED = new Set(['phan-nen-chong-ham-khong-bay-bui'])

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
  const form = productForm(CATEGORY[t.category] ?? 'face_care', t.productType, t.name)
  for (const r of rows) {
    for (const h of checkLegal({ id: r.id, functions: ings.get(r.id)?.functions ?? [] }, r.pct, t.productType, areas, limits, form)) {
      ok(h.status !== 'exceeds', `${t.slug}: ${r.id} ${r.pct} % vượt mức ${h.max} % ở ${h.area}`)
      ok(h.status !== 'condition' || PRESSED.has(t.slug), `${t.slug}: ${r.id} không được dùng ở dạng xịt, bột rời (${h.area})`)
      ok(h.status !== 'not_listed', `${t.slug}: chất bảo quản ${r.id} không có trong danh mục ${h.area}`)
    }
  }
  const pres = rows.filter((r) => ings.get(r.id)?.functions.includes('preservative'))
  if (t.water) ok(pres.length > 0, `${t.slug}: công thức khởi điểm có chất bảo quản`)
  const presPct = r2(pres.reduce((s, r) => s + r.pct, 0))
  ok(presPct >= t.preservative.min - 1e-9 && presPct <= t.preservative.max + 1e-9 || !t.water, `${t.slug}: % bảo quản khởi điểm (${presPct}) nằm trong khoảng mẫu`)
  ok(/^[a-z0-9_]+:[0-9.]+(,[a-z0-9_]+:[0-9.]+)*$/.test(labParam(rows)), `${t.slug}: tham số phòng pha chế đúng dạng`)
}

// Bộ lọc nằm trong địa chỉ trang: đọc rồi viết lại phải ra đúng địa chỉ cũ, giá trị lạ bị bỏ
const back = (href: string) => parseTemplateFilters(Object.fromEntries(new URL(href, 'https://x').searchParams))
for (const f of [NO_TEMPLATE_FILTERS, { ...NO_TEMPLATE_FILTERS, q: 'kem nền', loai: 'moi' }, { ...NO_TEMPLATE_FILTERS, muc: 'kho', xem: 'co-ban' }] as const) {
  ok(JSON.stringify(back(templatesHref(f))) === JSON.stringify(f), `bộ lọc ${templatesHref(f)} đọc lại không đổi`)
}
ok(templatesHref() === '/mau-cong-thuc' && proFiltersHref({ loai: 'toc', xem: 'canh-bao' }) === '/?tab=pro&loai=toc', 'địa chỉ gọn, tab Pro không có kiểu mẫu')
ok(proTemplatesHref({ q: 'son' }) === '/?tab=pro&q=son#cong-thuc-pro', 'đường dẫn sang tab Pro có neo tới danh sách')
ok(JSON.stringify(parseTemplateFilters({ loai: 'la', muc: 'toString', xem: ['x'], q: ' a ' })) === JSON.stringify({ ...NO_TEMPLATE_FILTERS, q: 'a' }), 'giá trị lạ bị bỏ qua')
const all = filterTemplates(OPEN_TEMPLATES, NO_TEMPLATE_FILTERS)
ok(all.length === OPEN_TEMPLATES.length && all.findIndex((t) => t.notRecommended) === all.filter((t) => !t.notRecommended).length, 'mẫu làm được đứng trước loại không nên tự làm')
ok(filterTemplates(OPEN_TEMPLATES, { ...NO_TEMPLATE_FILTERS, muc: 'de' }).every((t) => t.level === 'Dễ' && !t.notRecommended), 'lọc độ khó không ra loại không nên tự làm')
ok(filterTemplates(OPEN_TEMPLATES, { ...NO_TEMPLATE_FILTERS, xem: 'canh-bao' }).every((t) => t.notRecommended), 'lọc loại không nên tự làm')
ok(filterTemplates(PRO_TEMPLATES, { ...NO_TEMPLATE_FILTERS, q: 'dau goi' }).length > 0, 'tìm không dấu vẫn ra kết quả')

// Hình lọ lấy từ công thức khởi điểm
const art: TemplateIngredients = Object.fromEntries(seed.ingredients.map((i) => [i.id, { inci: i.inci_name, functions: i.functions }]))
for (const t of FORMULA_TEMPLATES) {
  const { layers, plants } = templateArt(t, art)
  if (t.notRecommended) { ok(!layers.length, `${t.slug}: loại không nên tự làm không có lớp chất`); continue }
  ok(layers.length > 0 && Math.abs(layers.reduce((n, l) => n + l.part, 0) - 1) < 1e-6 && plants.length > 0, `${t.slug}: vẽ được hình lọ`)
}
const shape = (slug: string) => templateShape(FORMULA_TEMPLATES.find((t) => t.slug === slug)!)
ok(shape('kem-duong-am') === 'jar' && shape('serum-goc-nuoc') === 'dropper', 'kiểu lọ theo tên mẫu')

console.log(failed ? `${failed} kiểm thử mẫu công thức lỗi` : `Tất cả kiểm thử mẫu công thức đạt (${FORMULA_TEMPLATES.length} mẫu)`)
process.exit(failed ? 1 : 0)
