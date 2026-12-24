import type { Warning } from './recipes'

/** Thẻ của trang công thức mà một cảnh báo thuộc về */
export type WarningTab = 'thanh-phan' | 'cach-lam' | 'da-phap-ly' | 'danh-gia'

/** Liều lượng, bảo quản thuộc thành phần; vệ sinh, quy trình, thao tác thuộc cách làm; dị ứng, pháp lý thuộc da và pháp lý; loại còn lại (cách dùng, lưu trữ, hiểu lầm) ở thẻ đánh giá */
const TAB: Record<string, WarningTab> = {
  dosage: 'thanh-phan', preservation: 'thanh-phan',
  hygiene: 'cach-lam', process: 'cach-lam', handling: 'cach-lam',
  allergy: 'da-phap-ly', legal: 'da-phap-ly',
}
const RANK = { danger: 0, warning: 1, info: 2 }

/** Cảnh báo người xem được thấy: đã duyệt, cộng cảnh báo nguy hiểm đang chờ duyệt; điều hành viên thấy tất cả */
export const visibleWarnings = (list: Warning[], showAll = false) =>
  showAll ? list : list.filter((w) => w.status === 'approved' || (w.severity === 'danger' && w.status !== 'rejected'))

/** Chia cảnh báo về từng thẻ, nặng đứng trước. noSteps: công thức bị khoá không có thẻ Cách làm, cảnh báo của thẻ đó về Thành phần */
export function splitWarnings(list: Warning[], noSteps = false): Record<WarningTab, Warning[]> {
  const out: Record<WarningTab, Warning[]> = { 'thanh-phan': [], 'cach-lam': [], 'da-phap-ly': [], 'danh-gia': [] }
  for (const w of [...list].sort((a, b) => RANK[a.severity] - RANK[b.severity])) {
    const tab = TAB[w.category] ?? 'danh-gia'
    out[noSteps && tab === 'cach-lam' ? 'thanh-phan' : tab].push(w)
  }
  return out
}

/** Hai nhóm ở trang công thức cho khách: mức nguy hiểm và cảnh báo (nặng đứng trước), rồi mức thông tin */
export function groupWarnings(list: Warning[]): { key: Warning[]; notes: Warning[] } {
  const seen = [...visibleWarnings(list)].sort((a, b) => RANK[a.severity] - RANK[b.severity])
  return { key: seen.filter((w) => w.severity !== 'info'), notes: seen.filter((w) => w.severity === 'info') }
}
