export const CATEGORY: Record<string, string> = {
  lip_care: 'Chăm sóc môi',
  body_care: 'Chăm sóc cơ thể',
  skin_care: 'Chăm sóc da',
  face_care: 'Chăm sóc da mặt',
  hair_care: 'Chăm sóc tóc',
  other: 'Khác',
}
export const DIFFICULTY: Record<string, string> = { beginner: 'Dễ', intermediate: 'Trung bình', advanced: 'Nâng cao' }
export const PRODUCT_TYPE: Record<string, string> = { leave_on: 'Lưu trên da', rinse_off: 'Rửa trôi' }
export const COST: Record<string, string> = { low: 'Thấp', medium: 'Vừa', high: 'Cao' }
export const SEVERITY: Record<string, string> = { info: 'Lưu ý', warning: 'Cảnh báo', danger: 'Nguy hiểm' }
export const RECIPE_STATUS: Record<string, string> = {
  draft: 'Nháp',
  pending_review: 'Chờ duyệt',
  published: 'Đã xuất bản',
  rejected: 'Bị từ chối',
  archived: 'Lưu trữ',
}
export const WARNING_STATUS: Record<string, string> = {
  pending_review: 'Chờ duyệt',
  approved: 'Đã duyệt',
  rejected: 'Từ chối',
  needs_changes: 'Cần sửa',
}
export const WARNING_CATEGORY: Record<string, string> = {
  allergy: 'Dị ứng',
  hygiene: 'Vệ sinh',
  process: 'Quy trình',
  legal: 'Pháp lý',
  dosage: 'Liều lượng',
  handling: 'Thao tác',
  preservation: 'Bảo quản (vi sinh)',
  storage: 'Lưu trữ',
  usage: 'Cách dùng',
  misconception: 'Hiểu lầm',
}
export const SKIN: Record<string, string> = {
  all: 'Mọi loại da',
  dry: 'Da khô',
  normal: 'Da thường',
  oily: 'Da dầu',
  combination: 'Da hỗn hợp',
  sensitive: 'Da nhạy cảm',
  hair_all: 'Mọi loại tóc',
}
export const label = (map: Record<string, string>, key: string | null | undefined) => (key ? map[key] ?? key : '')

export const LICENSE_NAME = 'CC BY-SA 4.0'
export const LICENSE_URL = 'https://creativecommons.org/licenses/by-sa/4.0/deed.vi'

// ---------------------------------------------------------------- công thức độc quyền
export const EXCLUSIVE_LICENSE_NAME = 'Chỉ dùng cá nhân'
export const PREMIUM_LICENSE_NAME = 'Chỉ thành viên Pro'
export const REQUEST_STATUS: Record<string, string> = {
  submitted: 'Đã gửi, chờ báo giá',
  quoted: 'Đã báo giá, chờ thanh toán',
  paid: 'Đã nhận tiền',
  in_progress: 'Đang thực hiện',
  shipped: 'Đã gửi hàng',
  delivered: 'Hoàn tất',
  cancelled: 'Đã huỷ',
}
export const REQUEST_TYPE: Record<string, string> = { recipe: 'Công thức', kit: 'Công thức + nguyên liệu', product: 'Sản phẩm' }
export const SHIPS = (t: string) => t === 'kit' || t === 'product'
export const SKIN_TYPE: Record<string, string> = {
  dry: 'Da khô',
  oily: 'Da dầu',
  combination: 'Da hỗn hợp',
  normal: 'Da thường',
  sensitive: 'Da nhạy cảm',
}
export const CONCERN: Record<string, string> = {
  acne: 'Mụn',
  blackheads: 'Mụn đầu đen, mụn ẩn',
  oiliness: 'Da tiết nhiều dầu, bóng nhờn',
  dark_spots: 'Thâm, nám, sạm',
  sun_damage: 'Da tổn thương do nắng',
  aging: 'Lão hoá, nếp nhăn',
  dehydration: 'Thiếu nước, căng khô',
  redness: 'Ửng đỏ, dễ kích ứng',
  pores: 'Lỗ chân lông to',
  dullness: 'Da xỉn màu',
  uneven_texture: 'Bề mặt da sần, không đều',
  eczema_prone: 'Cơ địa chàm, viêm da',
  scalp_dandruff: 'Gàu, ngứa da đầu',
  other: 'Khác (ghi ở mục mong muốn)',
}
/** Nhãn ngắn cho ô chọn vấn đề da, để các ô đều nhau và xếp ít dòng. Phần tóm tắt dùng CONCERN. */
export const CONCERN_SHORT: Record<string, string> = {
  acne: 'Mụn',
  blackheads: 'Mụn ẩn, đầu đen',
  oiliness: 'Da dầu, bóng',
  dark_spots: 'Thâm, nám, sạm',
  sun_damage: 'Tổn thương nắng',
  aging: 'Lão hoá, nhăn',
  dehydration: 'Thiếu nước, khô',
  redness: 'Đỏ, dễ kích ứng',
  pores: 'Lỗ chân lông to',
  dullness: 'Da xỉn màu',
  uneven_texture: 'Sần, không đều',
  eczema_prone: 'Chàm, viêm da',
  scalp_dandruff: 'Gàu, ngứa đầu',
  other: 'Khác',
}
export const AGE_GROUP: Record<string, string> = {
  under_18: 'Dưới 18 tuổi', '18_29': '18–29 tuổi', '30_44': '30–44 tuổi', '45_59': '45–59 tuổi', '60_plus': 'Từ 60 tuổi',
}
export const CLIMATE_ZONE: Record<string, string> = {
  hot_humid: 'Nóng ẩm (miền Nam, nhiệt đới)',
  hot_dry: 'Nóng khô, gió',
  temperate: 'Ôn hoà, có mùa',
  cold_dry: 'Lạnh khô (mùa đông miền Bắc, xứ lạnh)',
  air_conditioned: 'Ở phòng máy lạnh phần lớn thời gian',
}
export const SUN_EXPOSURE: Record<string, string> = {
  low: 'Ít ra nắng (chủ yếu trong nhà)', medium: 'Ra nắng vừa phải (đi lại hằng ngày)', high: 'Ra nắng nhiều (làm ngoài trời, thể thao)',
}
export const SENSITIVITY: Record<string, string> = { low: 'Ít khi kích ứng', medium: 'Thỉnh thoảng kích ứng', high: 'Rất dễ kích ứng' }
export const PREFERENCE: Record<string, string> = {
  vegan: 'Thuần chay',
  fragrance_free: 'Không hương liệu',
  essential_oil_free: 'Không tinh dầu',
  no_nut_oils: 'Không dầu từ hạt (dị ứng hạt)',
  light_texture: 'Kết cấu mỏng nhẹ',
  rich_texture: 'Kết cấu đặc, giàu dưỡng',
}
/** Nhãn ngắn cho ô chọn ưu tiên. Phần tóm tắt dùng PREFERENCE. */
export const PREFERENCE_SHORT: Record<string, string> = {
  vegan: 'Thuần chay',
  fragrance_free: 'Không hương liệu',
  essential_oil_free: 'Không tinh dầu',
  no_nut_oils: 'Không dầu hạt',
  light_texture: 'Mỏng nhẹ',
  rich_texture: 'Đặc, giàu dưỡng',
}
/**
 * Chất cần tránh trong hồ sơ da. `codes` khớp đặc tính với da hoặc chất gây dị ứng của nguyên liệu; `byName` là tìm thêm theo tên.
 * Giữ khớp với hàm skin_avoid_terms trong cơ sở dữ liệu.
 */
export const AVOID: Record<string, { label: string; codes: string[]; byName?: boolean }> = {
  fragrance: { label: 'Hương liệu', codes: ['fragrance', 'essential_oil'] },
  essential_oil: { label: 'Tinh dầu', codes: ['essential_oil'] },
  drying_alcohol: { label: 'Cồn khô', codes: ['drying_alcohol'] },
  exfoliant_acid: { label: 'Axit AHA, BHA', codes: ['exfoliant_acid'] },
  retinoid: { label: 'Retinoid', codes: ['retinoid'], byName: true },
  lanolin: { label: 'Lanolin', codes: ['lanolin'], byName: true },
  propolis: { label: 'Keo ong', codes: ['propolis'], byName: true },
  tree_nut: { label: 'Dầu hạt cây', codes: ['tree_nut'] },
  peanut: { label: 'Đậu phộng', codes: ['peanut'], byName: true },
  soy: { label: 'Đậu nành', codes: ['soy'], byName: true },
  milk: { label: 'Sữa', codes: ['milk'] },
  gluten: { label: 'Gluten', codes: ['gluten', 'wheat'] },
}
/** Ưu tiên cũ của hồ sơ nói cùng một điều với chất cần tránh */
export const PREFERENCE_AVOID: Record<string, string> = { fragrance_free: 'fragrance', essential_oil_free: 'essential_oil', no_nut_oils: 'tree_nut' }

/** Số phần trăm trong lời báo của cơ sở dữ liệu (1.000%, 0.5%) viết kiểu Việt Nam: 1%, 0,5% */
export const viPercents = (text: string) => text.replace(/(\d+)\.(\d+)(?=\s?%)/g, (_, a: string, b: string) => { const d = b.replace(/0+$/, ''); return d ? `${a},${d}` : a })
export const formatVnd = (n: number | null | undefined) => (n == null ? '' : n.toLocaleString('vi-VN') + ' đ')

/** Số ngày đã trôi qua từ một mốc thời gian */
export const daysSince = (ts: string) => (Date.now() - new Date(ts).getTime()) / 864e5

/** Mốc thời gian còn ở tương lai (vd. hạn gói Pro) */
export const isFuture = (ts: string | null | undefined) => !!ts && new Date(ts).getTime() > Date.now()

/** Số theo cách viết Việt Nam: dấu phẩy thập phân, tối đa ba chữ số lẻ */
export const viNumber = (n: number | string) => Number(n).toLocaleString('vi-VN', { maximumFractionDigits: 3 })
