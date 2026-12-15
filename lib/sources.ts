/** Nguồn nguyên liệu riêng (bảng my_ingredient_sources). */

export const SOURCE_KIND: Record<string, string> = {
  bought: 'Mua từ nhà cung cấp',
  homemade_extract: 'Tự chiết xuất',
  infused_oil: 'Dầu ngâm',
  hydrosol: 'Nước cất thảo mộc',
  grown: 'Tự trồng',
  foraged: 'Tự thu hái',
  other: 'Khác',
}

export const SOURCE_STAGE: Record<string, string> = {
  researching: 'Đang tìm hiểu',
  testing: 'Đang thử',
  in_use: 'Đang dùng',
  dropped: 'Đã bỏ',
}

/** Khung ghi chú tìm hiểu gợi ý cho nguồn mới, để thành viên biết cần kiểm chứng gì. */
export const RESEARCH_PROMPTS = [
  'Tên INCI tương đương và bộ phận dùng (lá, hạt, rễ…)',
  'Dung môi và tỷ lệ (ví dụ 1 phần thảo mộc : 5 phần dầu)',
  'Hoạt chất chính, tài liệu nói gì về hiệu quả và độ an toàn',
  'Rủi ro: dị ứng, nhạy sáng, nhiễm vi sinh, ôi dầu',
  'Cách bảo quản và hạn dùng đã quan sát được',
]

export type MySource = {
  id: number
  name: string
  ingredient_id: string | null
  kind: string
  stage: string
  origin_note: string | null
  method: string | null
  research: string | null
  links: string[]
  cost_vnd: number | null
  yield_g: number | null
  shelf_life_days: number | null
  made_on: string | null
  updated_at: string
}

export const SOURCE_SELECT = 'id, name, ingredient_id, kind, stage, origin_note, method, research, links, cost_vnd, yield_g, shelf_life_days, made_on, updated_at'

/** Giá vốn mỗi 100 g khi biết chi phí và sản lượng. */
export function costPer100g(s: Pick<MySource, 'cost_vnd' | 'yield_g'>): number | null {
  if (s.cost_vnd == null || !s.yield_g) return null
  return Math.round((Number(s.cost_vnd) / Number(s.yield_g)) * 100)
}

/** Hạn dùng tính từ ngày làm và số ngày dùng được; null nếu thiếu một trong hai. */
export function sourceExpiry(s: Pick<MySource, 'made_on' | 'shelf_life_days'>): string | null {
  if (!s.made_on || !s.shelf_life_days) return null
  const d = new Date(`${s.made_on}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + Number(s.shelf_life_days))
  return d.toISOString().slice(0, 10)
}
