/**
 * Bộ lọc của thư viện công thức mở (trang chủ).
 *
 * Địa chỉ trang là nơi duy nhất giữ bộ lọc: máy chủ đọc địa chỉ để truy vấn, trình duyệt sửa địa chỉ khi người dùng lọc.
 * Nhờ vậy chia sẻ liên kết, nút Quay lại và các liên kết cũ (/?da=dry, /?tag=vegan…) đều cho đúng kết quả.
 */
import { CATEGORY, DIFFICULTY, SKIN_TYPE } from './labels.ts'
import { REGION_CODES } from './legal.ts'

export type LibraryFilters = {
  q: string
  category: string
  /** Loại da: chỉ giữ công thức từ mức "Cân nhắc" trở lên */
  da: string
  difficulty: string
  /** Khu vực pháp lý: công thức phải đạt ở mọi khu vực đã chọn */
  kv: string[]
  /** Tính chất: công thức phải có đủ mọi tag đã chọn */
  tag: string[]
  /** '' xếp theo tên (hoặc độ hợp với loại da đang lọc), 'diem' theo điểm ★, 'da' theo làn da của người xem */
  sort: '' | 'diem' | 'da'
}

export type RawParams = Record<string, string | string[] | undefined>

export const NO_FILTERS: LibraryFilters = { q: '', category: '', da: '', difficulty: '', kv: [], tag: [], sort: '' }

export const MAX_Q = 100
const MAX_TAGS = 10

/** Tham số viết một lần (a,b) hay lặp lại (tag=a&tag=b) đều đọc thành danh sách */
const list = (v: string | string[] | undefined) =>
  [...new Set((Array.isArray(v) ? v : [v ?? '']).flatMap((x) => x.split(',')).map((x) => x.trim()).filter(Boolean))]
const known = (v: string | string[] | undefined, options: object) => list(v).find((x) => Object.hasOwn(options, x)) ?? ''

/** Đọc bộ lọc từ tham số địa chỉ; giá trị lạ được bỏ qua thay vì làm danh sách trống */
export function parseFilters(p: RawParams): LibraryFilters {
  return {
    q: (Array.isArray(p.q) ? p.q[0] : p.q ?? '').trim().slice(0, MAX_Q),
    category: known(p.category, CATEGORY),
    da: known(p.da, SKIN_TYPE),
    difficulty: known(p.difficulty, DIFFICULTY),
    kv: list(p.kv).filter((x) => REGION_CODES.includes(x)),
    tag: list(p.tag).filter((x) => /^[a-z0-9_-]{1,40}$/.test(x)).slice(0, MAX_TAGS),
    sort: p.sort === 'diem' || p.sort === 'da' ? p.sort : '',
  }
}

/** Địa chỉ trang chủ ứng với bộ lọc. Cùng một bộ lọc luôn cho cùng một địa chỉ. */
export function filtersHref(f: LibraryFilters, size?: number): string {
  const u = new URLSearchParams()
  const q = f.q.trim()
  if (q) u.set('q', q)
  if (f.category) u.set('category', f.category)
  if (f.da) u.set('da', f.da)
  if (f.difficulty) u.set('difficulty', f.difficulty)
  if (f.kv.length) u.set('kv', f.kv.join(','))
  if (f.tag.length) u.set('tag', f.tag.join(','))
  if (f.sort) u.set('sort', f.sort)
  if (size) u.set('n', String(size))
  // Dấu phẩy giữ nguyên cho địa chỉ dễ đọc
  const s = u.toString().replaceAll('%2C', ',')
  return s ? `/?${s}` : '/'
}

/** Có điều kiện nào thu hẹp danh sách không (cách sắp xếp không tính) */
export const isFiltered = (f: LibraryFilters) => filtersHref({ ...f, sort: '' }) !== '/'

/** Số điều kiện đang chọn trong Bộ lọc nâng cao (khu vực pháp lý, tính chất) */
export const advancedCount = (f: LibraryFilters) => f.kv.length + f.tag.length
