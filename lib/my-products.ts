/**
 * Kho mỹ phẩm (bảng my_products): lọ nào cần dùng trước, lọ nào sắp hết.
 * Phép tính ngày phải khớp cột use_by trong cơ sở dữ liệu. File này không import gì ngoài reminders.ts để kiểm thử chạy thẳng bằng Node.
 */
import { addDays } from './reminders.ts'

export const KHO = '/my/kho-my-pham'
/** Nhóm sản phẩm, theo thứ tự hay dùng trong ngày. Mã phải khớp ràng buộc my_products_kind_check. */
export const PRODUCT_KIND = {
  cleanse: 'Làm sạch, tẩy trang', tone: 'Toner, xịt khoáng', serum: 'Serum, tinh chất', cream: 'Kem dưỡng', sun: 'Chống nắng', mask: 'Mặt nạ, tẩy da chết',
  eye: 'Mascara, kẻ mắt, kem mắt', makeup: 'Trang điểm khác', hair: 'Tóc', body: 'Cơ thể', perfume: 'Nước hoa', other: 'Khác',
} as const
export type ProductKind = keyof typeof PRODUCT_KIND
export const isKind = (k: string): k is ProductKind => Object.hasOwn(PRODUCT_KIND, k)

export type MyProduct = {
  id: number; name: string; kind: ProductKind; quantity: number; low_at: number | null
  opened_on: string | null; pao_months: number | null; expires_on: string | null; use_by: string | null
  note: string | null; analysis_id: number | null
}
export const PRODUCT_SELECT = 'id, name, kind, quantity, low_at, opened_on, pao_months, expires_on, use_by, note, analysis_id'
export const MAX_PRODUCTS = 500
/** Còn ít hơn chừng này ngày thì xếp vào nhóm cần dùng trước, giống product_reminders trong cơ sở dữ liệu */
export const SOON_DAYS = 30

const DAY = /^\d{4}-\d{2}-\d{2}$/
/** Ngày có thật, trong khoảng cơ sở dữ liệu nhận */
export const isDay = (d: string) => DAY.test(d) && d >= '2000-01-01' && d <= '2100-01-01' && !Number.isNaN(Date.parse(`${d}T00:00:00Z`)) && addDays(d, 0) === d

/** Cộng số tháng; ngày 31 rơi vào tháng ngắn thì lấy ngày cuối tháng, như PostgreSQL */
export function addMonths(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number)
  const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate()
  return new Date(Date.UTC(y, m - 1 + n, Math.min(d, last))).toISOString().slice(0, 10)
}

export type BestBy = { day: string; /** hạn nào quyết định */ by: 'opened' | 'printed' } | null
/** Ngày nên dùng xong: hạn in trên vỏ hoặc ngày mở nắp cộng số tháng, ngày nào tới trước */
export function bestBy(p: { opened_on: string | null; pao_months: number | null; expires_on: string | null }): BestBy {
  const opened = p.opened_on && p.pao_months ? addMonths(p.opened_on, p.pao_months) : null
  if (opened && (!p.expires_on || opened < p.expires_on)) return { day: opened, by: 'opened' }
  return p.expires_on ? { day: p.expires_on, by: 'printed' } : null
}

export const daysTo = (day: string, today: string) => Math.round((Date.parse(`${day}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000)
export const fullDay = (d: string) => `${Number(d.slice(8, 10))}/${Number(d.slice(5, 7))}/${d.slice(0, 4)}`
export const leftText = (n: number) => (n < 0 ? `quá hạn ${-n} ngày` : n === 0 ? 'hết hạn hôm nay' : n < 60 ? `còn ${n} ngày` : `còn khoảng ${Math.floor(n / 30)} tháng`)

/** out: đã dùng hết; over: quá hạn; soon: còn dưới 30 ngày; low: chạm mức báo sắp hết */
export type Flags = { out: boolean; over: boolean; soon: boolean; low: boolean; left: number | null }
export function flagsOf(p: Pick<MyProduct, 'quantity' | 'low_at' | 'use_by'>, today: string): Flags {
  const out = p.quantity === 0
  const left = p.use_by ? daysTo(p.use_by, today) : null
  return { out, left, over: !out && left !== null && left < 0, soon: !out && left !== null && left >= 0 && left <= SOON_DAYS, low: p.low_at !== null && p.quantity <= p.low_at }
}

/** Cần dùng trước lên đầu, món chưa ghi hạn xuống sau, món đã hết ở cuối */
export const byUrgency = (a: MyProduct, b: MyProduct) =>
  Number(a.quantity === 0) - Number(b.quantity === 0) || (a.use_by ?? '9').localeCompare(b.use_by ?? '9') || a.name.localeCompare(b.name, 'vi')

export type ProductInput = Omit<MyProduct, 'id' | 'use_by'>
const whole = (s: string) => (/^\d{1,4}$/.test(s) ? Number(s) : NaN)

/** Đọc biểu mẫu thêm hoặc sửa một món. Trả câu báo lỗi khi có ô ghi sai. */
export function readProduct(get: (name: string) => string): ProductInput | string {
  const t = (k: string) => get(k).trim()
  const name = t('name').replace(/\s+/g, ' ')
  if (!name || name.length > 120) return 'Tên sản phẩm cần từ 1 tới 120 ký tự.'
  const quantity = t('quantity') === '' ? 1 : whole(t('quantity'))
  const low_at = t('low_at') === '' ? null : whole(t('low_at'))
  if (Number.isNaN(quantity) || Number.isNaN(low_at)) return 'Số lượng là số nguyên từ 0 tới 9999.'
  const pao_months = t('pao_months') === '' ? null : whole(t('pao_months').replace(/\s*(m|tháng)$/i, ''))
  if (pao_months !== null && !(pao_months >= 1 && pao_months <= 60)) return 'Số tháng dùng sau khi mở nắp là số từ 1 tới 60.'
  const day = (k: string) => { const d = t(k); return !d ? null : isDay(d) ? d : undefined }
  const opened_on = day('opened_on'), expires_on = day('expires_on')
  if (opened_on === undefined || expires_on === undefined) return 'Ngày chưa đúng, hãy chọn lại.'
  const kind = t('kind')
  const note = t('note')
  if (note.length > 200) return 'Ghi chú dài nhất 200 ký tự.'
  const nhan = t('analysis_id')
  return {
    name, kind: isKind(kind) ? kind : 'other', quantity, low_at, opened_on, pao_months, expires_on,
    note: note || null, analysis_id: /^\d{1,15}$/.test(nhan) ? Number(nhan) : null,
  }
}
