/**
 * Khung chức năng ba gói: nơi duy nhất ghi gói nào được gì. Trang /nang-cap, hộp nâng cấp Pro và các lời nhắc đều đọc từ đây.
 *  - Miễn phí: học và làm mẻ đầu tiên. Cảnh báo an toàn không bao giờ nằm sau gói trả phí.
 *  - Pro: người pha đều, muốn công thức tốt hơn và nhanh hơn. Được bán thử vài bộ kit.
 *  - Business: người bán hàng, cần không giới hạn, khuyến mãi và người tiếp thị.
 * Đổi giới hạn ở đây thì đổi cả hàm tương ứng trong CSDL (ghi cạnh từng con số trong PLAN_CAPS).
 */
export type PlanKey = 'free' | 'pro' | 'business'
export const PLAN_NAME: Record<PlanKey, string> = { free: 'Miễn phí', pro: 'Pro', business: 'Business' }

export const PLAN_CAPS = {
  /** lượt phân tích nhãn mỗi ngày (Pro gồm cả so sánh): my_label_quota(), take_label_use(). Business không giới hạn */
  labels: { free: 3, pro: 30 },
  /** hồ sơ da: skin_profile_limit() */
  skin: { free: 3, pro: 10 },
  /** lần gửi duyệt mỗi ngày: my_review_quota() */
  reviews: { free: 1, pro: 3 },
  /** bộ kit đang bán cùng lúc: kit_limit(); Business không giới hạn */
  kits: { pro: 10 },
  /** hồ sơ PIF: pif_limit() */
  pif: { pro: 10, business: 50 },
} as const
const C = PLAN_CAPS
/** Số Công thức Pro đang có ở thẻ Công thức Pro (PRO_TEMPLATES); scripts/check-kit-pro.mts báo khi con số này cũ */
export const PRO_RECIPES = 200

/** true: có, false: không có, chữ: phần được dùng ở gói đó */
export type PlanCell = boolean | string
export type PlanRow = {
  label: string; free: PlanCell; pro: PlanCell; business: PlanCell
}
const row = (label: string, free: PlanCell, pro: PlanCell, business: PlanCell = pro): PlanRow => ({ label, free, pro, business })

export const PLAN_GROUPS: { label: string; rows: PlanRow[] }[] = [
  {
    label: 'Học và pha chế',
    rows: [
      row('Công thức mở, làm từng bước', true, true),
      row('Cảnh báo an toàn, chất cấm, bảo quản', true, true),
      row('Phòng pha chế, nhật ký mẻ, tủ nguyên liệu', true, true),
      row('Tối ưu công thức', 'Xem phân tích', 'Gợi ý và áp dụng một chạm'),
      row('Công thức Pro', 'Tên và tóm tắt', `${PRO_RECIPES} công thức, có khoảng % và cách làm`),
      row('So sánh phiên bản', 'Dòng thời gian', 'Từng nguyên liệu, từng bước'),
      row('Phiếu pha chế', 'Bản cơ bản', 'Đầy đủ, có nhật ký mẻ'),
      row('Gửi duyệt công thức', `${C.reviews.free} lần mỗi ngày`, `${C.reviews.pro} lần mỗi ngày`),
    ],
  },
  {
    label: 'Nguyên liệu và làn da',
    rows: [
      row('Phân tích nhãn mỹ phẩm', `${C.labels.free} nhãn mỗi ngày`, `${C.labels.pro} lượt mỗi ngày, so sánh hai nhãn`, 'Không giới hạn, so sánh hai nhãn'),
      row('Cách dùng từng nguyên liệu', 'Chức năng, liều dùng', 'Thêm pH, nồng độ tối ưu, chất nên kết hợp'),
      row('Hồ sơ da', `${C.skin.free} hồ sơ`, `${C.skin.pro} hồ sơ`),
      row('Học từ phản hồi da', 'Lưu phản hồi', 'Chỉ ra nguyên liệu nghi không hợp'),
      row('Đặt thiết kế công thức riêng', 'Gửi yêu cầu, xem đề xuất', true),
    ],
  },
  {
    label: 'Pháp lý và hồ sơ',
    rows: [
      row('Kiểm tra pháp lý 6 khu vực', 'Tóm tắt quy định', 'Từng công thức, từng chất'),
      row('Hồ sơ sản phẩm (PIF)', 'Xem việc còn thiếu', `Lập ${C.pif.pro} hồ sơ`, `Lập ${C.pif.business} hồ sơ`),
    ],
  },
  {
    label: 'Bán hàng',
    rows: [
      row('Đăng bán bộ kit', false, `${C.kits.pro} bộ cùng lúc`, 'Không giới hạn'),
      row('Trang riêng @ten, liên kết cửa hàng', false, true),
      row('Khuyến mãi và mã giảm giá riêng', false, false, true),
      row('Tiếp thị liên kết, tự tính hoa hồng', false, false, true),
      row('Báo cáo bán hàng theo kênh', false, false, true),
    ],
  },
]
export const PLAN_ROWS = PLAN_GROUPS.flatMap((g) => g.rows)

/** Ba tấm thẻ ở đầu trang nâng cấp: gói dành cho ai và vài điểm chính */
export const PLAN_CARDS: Record<PlanKey, { who: string; points: string[] }> = {
  free: {
    who: 'Học và làm mẻ đầu tiên',
    points: ['Mọi công thức mở, làm theo từng bước', 'Phòng pha chế, đủ cảnh báo an toàn', `Phân tích ${C.labels.free} nhãn mỗi ngày`, `${C.skin.free} hồ sơ da, gợi ý nguyên liệu hợp da`],
  },
  pro: {
    who: 'Pha đều tay, công thức tốt hơn',
    points: [`${PRO_RECIPES} Công thức Pro, có % và cách làm`, 'Tối ưu công thức một chạm', `${C.labels.pro} lượt phân tích, so sánh nhãn mỗi ngày`, 'Kiểm tra pháp lý từng công thức', `${C.skin.pro} hồ sơ da, tìm chất nghi không hợp`, `Bán ${C.kits.pro} bộ kit, lập ${C.pif.pro} hồ sơ PIF`],
  },
  business: {
    who: 'Bán hàng và mở rộng cửa hàng',
    points: ['Mọi quyền lợi của Pro', 'Bán bộ kit, phân tích nhãn không giới hạn', 'Khuyến mãi và mã giảm giá riêng', 'Người tiếp thị bán giúp, hoa hồng tự tính', `Báo cáo theo kênh, ${C.pif.business} hồ sơ PIF`],
  },
}

export type PlanDeal = { /** tổng tiền nếu trả từng tháng */ was: number; saved: number; pct: number; /** số tháng được tặng, 0 nếu không tròn tháng */ freeMonths: number }
/** Mua nhiều tháng một lần rẻ hơn trả từng tháng bao nhiêu, tính trên giá niêm yết; không rẻ hơn thì null */
export function planDeal(month: { list: number; months: number } | undefined, plan: { list: number; months: number }): PlanDeal | null {
  if (!month || month.months !== 1 || month.list <= 0 || plan.months <= 1) return null
  const was = month.list * plan.months
  const saved = was - plan.list
  if (saved <= 0) return null
  const free = saved / month.list
  return { was, saved, pct: Math.floor((saved / was) * 100 + 1e-9), freeMonths: Math.abs(free - Math.round(free)) < 0.02 ? Math.round(free) : 0 }
}
export const cycleName = (months: number) => (months === 1 ? 'tháng' : months === 12 ? 'năm' : `${months} tháng`)

/** Giá gói quy ra mỗi tháng, làm tròn nghìn đồng */
export const perMonth = (p: { price: number; months: number }) => Math.round(p.price / p.months / 1000) * 1000

/** Số lượt đã dùng hôm nay, từ my_label_quota(); limit null là không giới hạn */
export type LabelQuota = { used: number; limit: number | null }

/** Một dòng của quote_premium(): giá một gói sau khi thử một mã; error khi mã không dùng được cho gói đó */
export type Quote = { plan_id: string; price_vnd: number; discount_vnd: number; label: string | null; error: string | null }
/** code: mã phải gửi kèm khi tạo đơn, null khi giá này không cần mã */
export type BestQuote = Quote & { code: string | null }
/** Giá thấp nhất của từng gói qua các mã đã thử; bằng giá thì giữ dòng đứng trước, nên để dòng không dùng mã lên đầu */
export function cheapest(rows: { code: string | null; quotes: Quote[] }[]): Map<string, BestQuote> {
  const best = new Map<string, BestQuote>()
  for (const { code, quotes } of rows)
    for (const q of quotes) if (!q.error && q.price_vnd < (best.get(q.plan_id)?.price_vnd ?? Infinity)) best.set(q.plan_id, { ...q, code })
  return best
}

/** Gói còn bán cho người đang xem: chưa dùng gói này và chưa ở gói cao hơn. Hết hạn thì bán lại (create_premium_order chặn cùng luật). */
export const onSale = (t: { until: string | null; included: boolean }) => !t.until && !t.included

/** Giá USD sau giảm: giảm cùng tỉ lệ với giá đồng, như paypal_begin() trong CSDL. Chỉ để hiện, số tiền thu do CSDL tính */
export const usdPrice = (usd: number, list: number, price: number) => Math.round((Number(usd) * price * 100) / list) / 100
export const formatUsd = (n: number) => `$${Number(n).toFixed(2)}`

/** Màn hình sau khi gói kích hoạt, chung cho chuyển khoản và PayPal */
export const PLAN_SUCCESS = {
  pro: { title: 'Chúc mừng, gói Pro đã kích hoạt!', text: 'Mọi công cụ Pro đã mở cho tài khoản của bạn.', href: '/lab', action: 'Mở tính năng Pro ngay' },
  business: { title: 'Chúc mừng, gói Business đã kích hoạt!', text: 'Bạn chạy được khuyến mãi và tiếp thị liên kết cho cửa hàng.', href: '/my/cua-hang', action: 'Mở trang cửa hàng ngay' },
} as const

/** Mở bằng thẻ <a>, xem app/nang-cap/paypal/page.tsx */
export const paypalHref = (plan: string, code?: string | null) => `/nang-cap/paypal?${new URLSearchParams({ goi: plan, ...(code ? { ma: code } : {}) })}`
