import { foldVi } from './search'

/** Các nhóm công thức trong trang kiểm duyệt. "Đã gỡ" là bản từng đăng, đang chờ xem lại. */
export const RECIPE_GROUPS = [
  { key: 'cho-duyet', label: 'Chờ duyệt', empty: 'Không có công thức nào chờ duyệt.' },
  { key: 'da-go', label: 'Đã gỡ', empty: 'Chưa gỡ công thức nào.' },
  { key: 'dang-dang', label: 'Đang đăng', empty: 'Chưa có công thức nào đang đăng.' },
  { key: 'tra-ve', label: 'Đã trả về', empty: 'Không có công thức nào bị trả về.' },
  { key: 'luu-tru', label: 'Lưu trữ', empty: 'Kho lưu trữ đang trống.' },
  { key: 'nhap', label: 'Nháp', empty: 'Không có bản nháp nào.' },
] as const
export type RecipeGroup = (typeof RECIPE_GROUPS)[number]['key']

export function recipeGroup(r: { status: string; published_at: string | null }): RecipeGroup {
  if (r.status === 'pending_review') return r.published_at ? 'da-go' : 'cho-duyet'
  if (r.status === 'published') return 'dang-dang'
  if (r.status === 'rejected') return 'tra-ve'
  return r.status === 'archived' ? 'luu-tru' : 'nhap'
}

/** Mọi từ trong ô tìm đều phải có, không phân biệt dấu */
export function matches(q: string, ...fields: (string | null | undefined)[]): boolean {
  const hay = foldVi(fields.filter(Boolean).join(' '))
  return foldVi(q).split(/\s+/).filter(Boolean).every((w) => hay.includes(w))
}

export function waited(since: string | null | undefined, now: number): string | null {
  if (!since) return null
  const h = Math.floor((now - new Date(since).getTime()) / 3_600_000)
  return h < 1 ? 'vừa xong' : h < 24 ? `${h} giờ` : `${Math.floor(h / 24)} ngày`
}
