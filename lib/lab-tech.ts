/**
 * Kiểm tra nhũ hoá và bảo quản của công thức trong Phòng pha chế: số liệu cho khối "Pha dầu và nước"
 * và các cảnh báo làm hiện huy hiệu trên tab Kỹ thuật & Bảo quản. Kiểm thử: node scripts/check-lab-tech.mts
 */
import { blendHlb, preservativeDose, requiredHlb, type HlbItem } from './hlb.ts'
import type { LabData, Merged, ProductType } from './lab'
import type { Finding } from './optimize-plan'

const vn = (x: number) => x.toLocaleString('vi-VN', { maximumFractionDigits: 1 })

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
  return { list, req, blend, target, fit, preservatives }
}

export type TechAlert = { level: 'serious' | 'warning'; text: string; fix?: string }
/** Nhận xét đã được báo ở tab Kỹ thuật & Bảo quản */
export const TECH = ['emulsifier', 'coemulsifier', 'preservative']

/** Cảnh báo về bảo quản và nhũ hoá. `weak`: lời nhắc của phép kiểm mẻ khi hệ bảo quản chưa phủ đủ vi khuẩn, nấm */
export function techAlerts(findings: Finding[], emulsion: EmulsionCheck | null, weak: string[] = []): TechAlert[] {
  const out: TechAlert[] = findings.flatMap((f) => (TECH.includes(f.id) && (f.level === 'serious' || f.level === 'warning') ? [{ level: f.level, text: f.text, fix: f.fix }] : []))
  if (!findings.some((f) => f.id === 'preservative' && f.level === 'serious')) out.push(...weak.map((text) => ({ level: 'warning' as const, text })))
  if (emulsion?.fit === 'low' || emulsion?.fit === 'high')
    out.push({ level: 'warning', text: `HLB chất nhũ hoá ${vn(emulsion.blend.value!)} ${emulsion.fit === 'low' ? 'thấp' : 'cao'} hơn mức cần ${vn(emulsion.target!)}.`, fix: 'Xem cặp nhũ hoá gợi ý bên dưới.' })
  for (const { item, dose } of emulsion?.preservatives ?? [])
    if (dose.atCap) out.push({ level: 'warning', text: `${item.name}: pha dầu có thể giữ lại nhiều, tăng liều cũng không bù đủ trong giới hạn cho phép.`, fix: 'Dùng kèm chất tăng hiệu lực hoặc chất bảo quản tan trong nước.' })
  return out.sort((a, b) => Number(b.level === 'serious') - Number(a.level === 'serious'))
}
