import { PLAN_LIMITS } from './features.ts'

/** Tính năng Pro vừa bấm. Mã nằm ở thuộc tính data-pro của liên kết tới /nang-cap (components/pro/ProModal). */
export const PRO_ASK = {
  optimize: { title: 'Mở khóa tính năng Tối ưu công thức 1-chạm & Công thức Pro', then: 'Thanh toán xong, các gợi ý cải tiến áp dụng được ngay vào công thức đang mở.', done: 'Các gợi ý cải tiến đã mở. Công thức của bạn vẫn ở nguyên.', first: 'Tối ưu công thức' },
  compare: { title: 'Mở khóa So sánh hai nhãn & Phân tích không giới hạn', then: 'Thanh toán xong, bạn vào thẳng trang so sánh hai nhãn.', done: 'Bạn so sánh được hai nhãn cạnh nhau rồi.', first: 'Phân tích thành phần mỹ phẩm', go: '/giai-ma-nhan/so-sanh', goText: 'Mở So sánh hai nhãn' },
  label: { title: 'Mở khóa Phân tích nhãn không giới hạn', then: 'Thanh toán xong, bạn phân tích tiếp được ngay.', done: 'Bạn phân tích được không giới hạn nhãn rồi.', first: 'Phân tích thành phần mỹ phẩm' },
  recipe: { title: 'Mở khóa Công thức Pro ✦ này', then: 'Thanh toán xong, tỷ lệ từng pha và cách làm hiện ra ngay tại trang này.', done: 'Tỷ lệ từng pha và cách làm đã mở.', first: 'Công thức Pro' },
  pro: { title: 'Nâng cấp OpenCosmetic Pro ✦', then: 'Thanh toán xong, quyền Pro mở ngay tại trang này.', done: 'Tài khoản của bạn đã là Pro.', first: 'Công thức Pro' },
} as const satisfies Record<string, { title: string; then: string; done: string; first: string; go?: string; goText?: string }>
export type ProAsk = keyof typeof PRO_ASK
export const proAsk = (v: string | null | undefined): ProAsk => (v && Object.hasOwn(PRO_ASK, v) ? (v as ProAsk) : 'pro')

const ROWS = ['Tối ưu công thức', 'Công thức Pro', 'Phân tích thành phần mỹ phẩm', 'Hồ sơ da']
/** Bốn quyền lợi, lấy từ bảng so sánh gói ở /nang-cap; quyền lợi vừa bấm đứng đầu */
export function proRows(ask: ProAsk) {
  const { first } = PRO_ASK[ask]
  return [first, ...ROWS.filter((l) => l !== first)].flatMap((l) => PLAN_LIMITS.filter((x) => x.label === l))
}

/** Mua cả năm rẻ hơn mua từng tháng bao nhiêu phần trăm, làm tròn xuống; không rẻ hơn thì 0 */
export function yearSaving(month: { price: number; months: number } | undefined, year: { price: number; months: number }): number {
  if (!month || month.price <= 0) return 0
  return Math.max(0, Math.floor((1 - year.price / year.months / (month.price / month.months)) * 100 + 1e-9))
}

const KEY = 'oc:pro'
const HOUR = 3_600_000
export type ProResume = { ask: ProAsk; plan: string; path: string; at: number }
/** Khách chọn gói rồi mới đăng nhập: nhớ lại để vào xong mở đúng hộp và đúng gói */
export function rememberPro(x: Omit<ProResume, 'at'>) {
  try { sessionStorage.setItem(KEY, JSON.stringify({ ...x, at: Date.now() })) } catch { /* chế độ riêng tư */ }
}
/** Lấy ra và xoá luôn; chỉ dùng cho đúng trang đã bấm và trong một giờ */
export function takePro(path: string): ProResume | null {
  try {
    const x = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as ProResume | null
    if (!x || x.path !== path) return null
    sessionStorage.removeItem(KEY)
    return Date.now() - x.at < HOUR ? { ...x, ask: proAsk(x.ask) } : null
  } catch {
    return null
  }
}
