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
