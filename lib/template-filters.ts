/**
 * Bộ lọc của trang Mẫu công thức và tab Công thức Pro, nằm trong địa chỉ trang như thư viện mở (lib/library-filters.ts).
 * Chạy cả ở trình duyệt nên không nhập danh sách mẫu vào đây (lib/template-list.ts). Kiểm thử: scripts/check-formula-templates.mts.
 */
import type { TemplateCategory } from './formula-templates.ts'
import type { RawParams } from './library-filters.ts'

export const TEMPLATE_LEVELS = { de: 'Dễ', vua: 'Trung bình', kho: 'Nâng cao' } as const
/** Mẫu cơ bản (khung chuẩn) và loại không khuyến nghị tự làm. Công thức ý tưởng nằm ở tab Công thức Pro. */
export const TEMPLATE_KINDS = { 'co-ban': 'Mẫu cơ bản', 'canh-bao': 'Không nên tự làm' } as const

export type TemplateFilters = {
  q: string
  /** loại sản phẩm */
  loai: '' | TemplateCategory
  /** độ khó; đang lọc độ khó thì không có loại "không nên tự làm" */
  muc: '' | keyof typeof TEMPLATE_LEVELS
  /** kiểu mẫu, chỉ dùng ở trang Mẫu công thức */
  xem: '' | keyof typeof TEMPLATE_KINDS
}
export const NO_TEMPLATE_FILTERS: TemplateFilters = { q: '', loai: '', muc: '', xem: '' }
export const MAX_TEMPLATE_Q = 80

const CATEGORIES: Record<TemplateCategory, true> = {
  'duong-mat': true, 'lam-sach': true, 'trang-diem-nen': true, 'trang-diem-mat': true, moi: true, toc: true, 'duong-the': true, 'bao-ve': true, massage: true, khac: true, 'thu-thuat': true,
}
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ''
const known = <K extends string>(v: string | string[] | undefined, options: Record<K, unknown>): '' | K => (Object.hasOwn(options, one(v)) ? (one(v) as K) : '')

/** Đọc bộ lọc từ tham số địa chỉ; giá trị lạ được bỏ qua */
export const parseTemplateFilters = (p: RawParams): TemplateFilters => ({
  q: one(p.q).trim().slice(0, MAX_TEMPLATE_Q), loai: known(p.loai, CATEGORIES), muc: known(p.muc, TEMPLATE_LEVELS), xem: known(p.xem, TEMPLATE_KINDS),
})

const params = (f: Partial<TemplateFilters>, u: URLSearchParams, size?: number) => {
  const q = f.q?.trim()
  if (q) u.set('q', q)
  if (f.loai) u.set('loai', f.loai)
  if (f.muc) u.set('muc', f.muc)
  if (f.xem) u.set('xem', f.xem)
  if (size) u.set('n', String(size))
  return u.toString()
}

/** Địa chỉ trang Mẫu công thức ứng với bộ lọc */
export const templatesHref = (f: Partial<TemplateFilters> = {}, size?: number) => {
  const s = params(f, new URLSearchParams(), size)
  return s ? `/mau-cong-thuc?${s}` : '/mau-cong-thuc'
}
/** Địa chỉ tab Công thức Pro ứng với bộ lọc */
export const proFiltersHref = (f: Partial<TemplateFilters> = {}, size?: number) => `/?${params({ ...f, xem: '' }, new URLSearchParams({ tab: 'pro' }), size)}`
/** Địa chỉ trang Công thức bản dịu ứng với bộ lọc; trang này chỉ tìm và lọc theo loại sản phẩm */
export const gentleHref = (f: Partial<TemplateFilters> = {}, size?: number) => {
  const s = params({ ...f, muc: '', xem: '' }, new URLSearchParams(), size)
  return s ? `/mau-cong-thuc/ban-diu?${s}` : '/mau-cong-thuc/ban-diu'
}
/** Đường dẫn từ trang khác tới danh sách trong tab Công thức Pro */
export const proTemplatesHref = (f: Partial<TemplateFilters> = {}) => `${proFiltersHref(f)}#cong-thuc-pro`
