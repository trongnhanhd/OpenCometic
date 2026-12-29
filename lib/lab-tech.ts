/**
 * Kiểm tra nhũ hoá và bảo quản của công thức trong Phòng pha chế: số liệu cho khối "Pha dầu và nước"
 * và các cảnh báo làm hiện huy hiệu trên tab Kỹ thuật & Bảo quản. Kiểm thử: node scripts/check-lab-tech.mts
 */
import { blendHlb, preservativeDose, requiredHlb, type HlbItem } from './hlb.ts'
import type { LabData, Merged, ProductType } from './lab'
import { checks, type OptInput } from './optimize.ts'
import type { Finding } from './optimize-plan'

// Dựng sẵn bộ định dạng: phần tính cách sửa gọi hàng nghìn lần
const number = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 })
const vn = (x: number) => number.format(x)

const WATERY = new Set(['ing_aqua', 'ing_aloe', 'ing_witch_hazel'])
/** Bảng của Phòng pha chế viết theo cách các phép kiểm ở lib/optimize.ts đọc được */
export const optInput = (items: Merged[], pt: ProductType, ph: number | null): OptInput => ({
  items: items.map((x) => ({ id: x.ing.id, name: x.ing.name_vi, pct: x.pct, functions: x.ing.functions, phase_hint: x.ing.phase_hint, typical_min: x.ing.typical_min, typical_max: x.ing.typical_max, is_qs: x.ing.id === 'ing_aqua' })),
  product_type: pt,
  contains_water: items.some((x) => WATERY.has(x.ing.id) && x.pct >= 1),
  ph: ph != null ? [ph, ph] : null,
})

/**
 * Chất đỡ cho phần bảo quản bị dầu giữ lại, khi đủ liều có tác dụng: các chất tăng hiệu lực dưới đây, hoặc một chất bảo quản nằm trong pha nước.
 * Chất giữ ion kim loại (EDTA, phytat) cũng tăng lực nhưng không thay được phần bảo quản đã mất, nên không tính.
 */
const BACKUP = new Set(['ehg', 'hexylglycerin', 'caprylyl_glycol', 'hexanediol', 'pentylene_glycol', 'decylene_glycol', 'caprylhydroxamic_acid', 'glyceryl_caprylate', 'glyceryl_caprylate_caprate',
  'hydroxyacetophenone', 'phenylpropanol', 'phenethyl_alcohol', 'sodium_levulinate', 'levulinic_acid', 'p_anisic_acid', 'sodium_anisate', 'polylysine'].map((x) => `ing_${x}`))

export type EmulsionCheck = NonNullable<ReturnType<typeof emulsionCheck>>

/** null khi công thức không có đủ cả nước và dầu */
export function emulsionCheck(items: Merged[], data: Pick<LabData, 'hlb' | 'limits'>, pt: ProductType) {
  const hlb = data.hlb ?? {}
  const list: HlbItem[] = items.map((m) => ({ id: m.ing.id, name: m.ing.name_vi, pct: m.pct, functions: m.ing.functions, phase_hint: m.ing.phase_hint, info: hlb[m.ing.id] ?? null }))
  const req = requiredHlb(list)
  if (!items.some((m) => m.ing.id === 'ing_aqua') || req.oilPct <= 0) return null
  const blend = blendHlb(list)
  const target = req.value
  const fit = target == null || blend.value == null ? null : Math.abs(blend.value - target) <= 1 ? 'ok' as const : blend.value < target ? 'low' as const : 'high' as const
  const waterPct = items.reduce((s, m) => s + m.pct, 0) - req.oilPct
  // Chất bảo quản có hệ số phân bố
  const preservatives = list.flatMap((item) => {
    if (item.info?.partition_k == null) return []
    const lim = data.limits.filter((l) => l.ingredient_id === item.id && (l.product_type === 'all' || l.product_type === pt)).map((l) => l.max_pct)
    const dose = preservativeDose(item.pct, item.info.partition_k, req.oilPct, waterPct, lim.length ? Math.min(...lim) : null)
    return dose ? [{ item, dose }] : []
  })
  const backup = items.filter(({ ing, pct }) => pct >= (ing.typical_min ?? 0) - 1e-9 && hlb[ing.id]?.partition_k == null && (
    BACKUP.has(ing.id) || (ing.functions.includes('preservative') && ing.phase_hint !== 'oil' && !ing.functions.some((f) => ['antioxidant', 'conditioning', 'active'].includes(f))))).map(({ ing }) => ing.name_vi)
  return { list, req, blend, target, fit, preservatives, backup }
}

export type TechAlert = {
  /** Tên cố định của lỗi, bắt đầu bằng kt:, để biết sửa xong lỗi đó còn hay hết (lib/lab-fix.ts) */
  key: string
  level: 'serious' | 'warning'; text: string; fix?: string
}
/** Nhận xét đã được báo ở tab Kỹ thuật & Bảo quản */
export const TECH = ['emulsifier', 'coemulsifier', 'preservative']

/** Cảnh báo về bảo quản và nhũ hoá. `weak`: lời nhắc của phép kiểm mẻ khi hệ bảo quản chưa phủ đủ vi khuẩn, nấm */
export function techAlerts(findings: Finding[], emulsion: EmulsionCheck | null, weak: string[] = []): TechAlert[] {
  const out: TechAlert[] = findings.flatMap((f) => (TECH.includes(f.id) && (f.level === 'serious' || f.level === 'warning') ? [{ key: `kt:${f.id}`, level: f.level, text: f.text, fix: f.fix }] : []))
  // Thiếu hẳn hoặc dưới liều đã báo ở trên thì không nhắc thêm lần nữa
  if (!out.some((a) => a.key === 'kt:preservative')) out.push(...weak.map((text) => ({ key: 'kt:weak', level: 'warning' as const, text, fix: 'Nâng chất bảo quản lên đủ liều, hoặc thêm một chất chống được phần còn thiếu.' })))
  if (emulsion?.fit === 'low' || emulsion?.fit === 'high')
    out.push({ key: 'kt:hlb', level: 'warning', text: `HLB chất nhũ hoá ${vn(emulsion.blend.value!)} ${emulsion.fit === 'low' ? 'thấp' : 'cao'} hơn mức cần ${vn(emulsion.target!)}.`, fix: 'Đổi sang cặp nhũ hoá có HLB khớp với pha dầu.' })
  for (const { item, dose } of emulsion?.preservatives ?? [])
    if (dose.atCap && !emulsion!.backup.length) out.push({ key: `kt:dau:${item.id}`, level: 'warning', text: `${item.name}: pha dầu có thể giữ lại nhiều, tăng liều cũng không bù đủ trong giới hạn cho phép.`, fix: 'Dùng kèm chất tăng hiệu lực hoặc chất bảo quản tan trong nước.' })
  return out.sort((a, b) => Number(b.level === 'serious') - Number(a.level === 'serious'))
}

/** Toàn bộ phép kiểm của tab Kỹ thuật & Bảo quản. Không phụ thuộc điều kiện dùng (khí hậu, thói quen) */
export function techCheck(items: Merged[], data: Pick<LabData, 'hlb' | 'limits'>, pt: ProductType, ph: number | null, weak: string[] = []) {
  const inp = optInput(items, pt, ph)
  const emulsion = emulsionCheck(items, data, pt)
  return { inp, emulsion, alerts: techAlerts(checks(inp), emulsion, weak) }
}
