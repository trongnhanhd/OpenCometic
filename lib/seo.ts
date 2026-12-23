import { doseRange, fnLabel, isBanned } from './ingredients'
import { SITE_URL } from './supabase/env'

/** Cắt gọn thành một dòng mô tả cho kết quả tìm kiếm, không cắt giữa chữ */
export function clip(text: string, max = 160) {
  const s = text.replace(/\s+/g, ' ').trim()
  if (s.length <= max) return s
  const cut = s.slice(0, max - 1)
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max / 2)).replace(/[\s,;:.–-]+$/, '')}…`
}

type Ing = { name_vi: string; inci_name: string; functions: string[]; notes: string | null; typical_use_min: number | null; typical_use_max: number | null }

/** Tiêu đề và mô tả của trang nguyên liệu: nêu đúng điều người ta hay tìm (công dụng, liều dùng), kể cả khi ghi chú trống hoặc rất ngắn */
export function ingredientMeta(i: Ing, lead?: string) {
  const same = i.name_vi.toLowerCase().includes(i.inci_name.toLowerCase())
  const label = same ? i.name_vi : `${i.name_vi} (${i.inci_name})`
  if (isBanned(i)) {
    return { title: `${label}: không dùng trong mỹ phẩm tự làm`, description: clip(`${label} không dùng được trong mỹ phẩm tự làm. ${i.notes ?? ''}`) }
  }
  const dose = doseRange(i.typical_use_min, i.typical_use_max)
  const facts = [
    i.functions.length ? `chức năng ${i.functions.slice(0, 3).map((f) => fnLabel(f).toLowerCase()).join(', ')}` : '',
    dose ? `liều thường dùng ${dose}` : '',
  ].filter(Boolean).join('; ')
  return {
    title: `${label}: công dụng, liều dùng`,
    description: clip(lead ?? `${label}${facts ? `: ${facts}` : ''}. ${i.notes ?? 'Xem giới hạn pháp lý, cảnh báo an toàn và công thức đang dùng.'}`),
  }
}

/** Đường dẫn phân cấp của trang, để Google hiện dạng “Nguyên liệu › Retinol” thay cho địa chỉ */
export const breadcrumbLd = (items: [name: string, path: string][]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE_URL}${path}` })),
})
