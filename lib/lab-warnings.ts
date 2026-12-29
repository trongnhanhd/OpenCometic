/** Danh sách Cảnh báo và gợi ý của Phòng pha chế gộp hai phép kiểm: của công thức (lab.ts) và của mẻ (lab-batch.ts). Trang và phần tính cách sửa cùng dùng nên hai bên luôn khớp. */
import { indexLimits, type DesignData, type Germ, type LegalArea, type LegalLimit } from './design.ts'
import { SEV_ORDER, type LabIngredient, type Warning } from './lab.ts'
import type { BatchIngredient, BatchWarning } from './lab-batch.ts'

// Dựng sẵn bộ định dạng: phần tính cách sửa gọi hàng nghìn lần, toLocaleString dựng lại mỗi lần nên chậm gấp nhiều lần
const number = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3 })
const vn = (x: number) => number.format(x)
const TITLE: Partial<Record<BatchWarning['code'], string>> = {
  banned: 'Chất bị cấm hoặc không được tự pha',
  over_limit: 'Vượt mức cho phép',
  hazard: 'Phối hợp cần tránh',
  weak_preservative: 'Hệ bảo quản chưa đủ',
  inhalation: 'Không dùng cho dạng xịt, bột rời',
  not_listed: 'Chất bảo quản chưa có trong danh mục',
  unverified: 'Chưa đối chiếu giới hạn',
  allergen: 'Chất gây dị ứng',
}
/** Đưa cảnh báo của mẻ vào danh sách chung. Thiếu bảo quản và quá liều thường dùng đã có sẵn ở đó nên bỏ qua. */
export function batchToLab(warnings: BatchWarning[], nameOf: (id: string) => string | undefined): Warning[] {
  return warnings.filter((w) => TITLE[w.code]).map((w) => ({
    // Một cặp chất có thể dính hai quy tắc phối hợp: thêm tên quy tắc cho khỏi trùng. Hệ bảo quản yếu thì chỉ có một dòng, dù đổi sang chất nào
    key: `me:${w.code}:${w.code === 'weak_preservative' ? '' : w.ingredientIds.join(',')}${w.code === 'hazard' ? `:${w.message.split(':')[0]}` : ''}`,
    severity: w.level === 'red' ? 'critical' : 'warning',
    title: [TITLE[w.code], w.ingredientIds.map(nameOf).join(', ')].filter(Boolean).join(': '),
    why: w.message + (w.ref ? ` Căn cứ: ${w.ref}.` : ''),
    ...(w.code === 'over_limit' && w.maxPct ? { fix: `Giảm xuống tối đa ${vn(w.maxPct)}%.` } : {}),
    // Lời nhắc cho người dị ứng, hoặc thiếu dữ liệu để kết luận: không phải lỗi của bảng thành phần
    ...((w.code === 'allergen' || w.code === 'unverified') && { advice: true as const }),
  }))
}
export const bySeverity = (a: Warning, b: Warning) => SEV_ORDER.indexOf(a.severity) - SEV_ORDER.indexOf(b.severity)
export const toBatch = (i: LabIngredient): BatchIngredient => ({
  id: i.id, name_vi: i.name_vi, inci_name: i.inci, functions: i.functions, allergens: i.allergens, phase_hint: i.phase_hint, typical_use_min: i.typical_min, typical_use_max: i.typical_max,
})

export type LegalRules = { limits: Map<string, LegalLimit[]>; areas: LegalArea[]; covers: Record<string, Germ[]> }
/** Giới hạn pháp lý theo dạng phép kiểm cần, chỉ giữ các khu vực `codes` */
export const legalRules = (d: DesignData, codes: string[]): LegalRules => ({ limits: indexLimits(d.limits), areas: d.areas.filter((a) => codes.includes(a.code)), covers: d.covers ?? {} })
