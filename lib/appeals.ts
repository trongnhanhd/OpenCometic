export const APPEAL_ENTITY: Record<string, string> = {
  recipe: 'Công thức',
  warning: 'Cảnh báo an toàn',
  comment: 'Bình luận',
  forum_post: 'Bài cộng đồng',
  forum_reply: 'Trả lời cộng đồng',
  ingredient_review: 'Đánh giá nguyên liệu',
  rating: 'Đánh giá công thức',
  photo: 'Ảnh thành phẩm',
  ingredient_substitute: 'Gợi ý thay thế',
}
export const APPEAL_STATUS: Record<string, string> = { open: 'Đang chờ xét', upheld: 'Giữ nguyên quyết định', overturned: 'Được chấp nhận' }
export const TARGET_STATUS: Record<string, string> = { hidden: 'bị ẩn', rejected: 'bị trả về', needs_changes: 'cần sửa' }

export type Appeal = {
  id: number
  user_id: string
  entity_type: string
  entity_id: string
  from_status: string
  reason: string
  status: string
  decision_note: string | null
  decided_at: string | null
  created_at: string
}
export const APPEAL_SELECT = 'id, user_id, entity_type, entity_id, from_status, reason, status, decision_note, decided_at, created_at'
