import { PLAN_ROWS } from './plans.ts'

/** Tính năng Pro vừa bấm. Mã nằm ở thuộc tính data-pro của liên kết tới /nang-cap (components/pro/ProModal). */
export const PRO_ASK = {
  optimize: { title: 'Mở khóa tính năng Tối ưu công thức 1-chạm & Công thức Pro', then: 'Thanh toán xong, các gợi ý cải tiến áp dụng được ngay vào công thức đang mở.', done: 'Các gợi ý cải tiến đã mở. Công thức của bạn vẫn ở nguyên.', first: 'Tối ưu công thức' },
  compare: { title: 'Mở khóa So sánh hai nhãn & Phân tích không giới hạn', then: 'Thanh toán xong, bạn vào thẳng trang so sánh hai nhãn.', done: 'Bạn so sánh được hai nhãn cạnh nhau rồi.', first: 'Phân tích nhãn mỹ phẩm', go: '/giai-ma-nhan/so-sanh', goText: 'Mở So sánh hai nhãn' },
  label: { title: 'Mở khóa Phân tích nhãn không giới hạn', then: 'Thanh toán xong, bạn phân tích tiếp được ngay.', done: 'Bạn phân tích được không giới hạn nhãn rồi.', first: 'Phân tích nhãn mỹ phẩm' },
  recipe: { title: 'Mở khóa Công thức Pro ✦ này', then: 'Thanh toán xong, tỷ lệ từng pha và cách làm hiện ra ngay tại trang này.', done: 'Tỷ lệ từng pha và cách làm đã mở.', first: 'Công thức Pro' },
  legal: { title: 'Mở khóa Kiểm tra pháp lý từng công thức', then: 'Thanh toán xong, bạn xem được công thức đạt hay chưa đạt ở 6 khu vực.', done: 'Phần pháp lý của từng công thức đã mở.', first: 'Kiểm tra pháp lý 6 khu vực' },
  guide: { title: 'Mở khóa Cách dùng từng nguyên liệu', then: 'Thanh toán xong, pH, nồng độ tối ưu và chất nên kết hợp hiện ra ngay tại trang này.', done: 'Phần hướng dẫn dùng nguyên liệu đã mở.', first: 'Cách dùng từng nguyên liệu' },
  skin: { title: 'Mở khóa Hồ sơ da nâng cao', then: 'Thanh toán xong, bạn lưu thêm hồ sơ và xem được chất nghi không hợp.', done: 'Phần hồ sơ da nâng cao đã mở.', first: 'Học từ phản hồi da' },
  history: { title: 'Mở khóa So sánh chi tiết phiên bản', then: 'Thanh toán xong, bảng so sánh hiện ra ngay tại trang này.', done: 'Phần so sánh phiên bản đã mở.', first: 'So sánh phiên bản' },
  print: { title: 'Mở khóa Phiếu mẻ đầy đủ', then: 'Thanh toán xong, phiếu có thêm dụng cụ, sơ đồ và nhật ký mẻ.', done: 'Phiếu mẻ đầy đủ đã mở.', first: 'Phiếu pha chế' },
  pif: { title: 'Mở khóa Hồ sơ sản phẩm (PIF)', then: 'Thanh toán xong, bạn lập và lưu hồ sơ ngay từ công thức này.', done: 'Bạn lập được hồ sơ PIF rồi.', first: 'Hồ sơ sản phẩm (PIF)' },
  kit: { title: 'Mở khóa Đăng bán bộ kit', then: 'Thanh toán xong, bạn đăng được bộ kit đầu tiên.', done: 'Bạn đăng bán được bộ kit rồi.', first: 'Đăng bán bộ kit' },
  pro: { title: 'Nâng cấp OpenCosmetic Pro ✦', then: 'Thanh toán xong, quyền Pro mở ngay tại trang này.', done: 'Tài khoản của bạn đã là Pro.', first: 'Tối ưu công thức' },
} as const satisfies Record<string, { title: string; then: string; done: string; first: string; go?: string; goText?: string }>
export type ProAsk = keyof typeof PRO_ASK
export const proAsk = (v: string | null | undefined): ProAsk => (v && Object.hasOwn(PRO_ASK, v) ? (v as ProAsk) : 'pro')

const ROWS = ['Tối ưu công thức', 'Công thức Pro', 'Phân tích nhãn mỹ phẩm', 'Kiểm tra pháp lý 6 khu vực', 'Hồ sơ da']
/** Bốn quyền lợi, lấy từ khung ba gói; quyền lợi vừa bấm đứng đầu. Chưa có Công thức Pro nào thì không quảng cáo dòng đó. */
export function proRows(ask: ProAsk, hasRecipes: boolean) {
  const { first } = PRO_ASK[ask]
  return [first, ...ROWS.filter((l) => l !== first)].flatMap((l) => PLAN_ROWS.filter((x) => x.label === l && (!x.needsRecipes || hasRecipes || l === first))).slice(0, 4)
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
