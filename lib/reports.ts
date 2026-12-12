export const REPORT_REASON: Record<string, string> = {
  spam: 'Spam, quảng cáo',
  unsafe: 'Không an toàn cho sức khoẻ',
  misinformation: 'Thông tin sai lệch',
  offensive: 'Xúc phạm, quấy rối',
  copyright: 'Vi phạm bản quyền',
  other: 'Lý do khác',
}

export const REPORT_ENTITY: Record<string, string> = {
  recipe: 'Công thức',
  rating: 'Đánh giá công thức',
  comment: 'Bình luận',
  forum_post: 'Bài cộng đồng',
  forum_reply: 'Trả lời cộng đồng',
  ingredient_review: 'Đánh giá nguyên liệu',
}

export const REPORT_STATUS: Record<string, string> = { open: 'Đang mở', resolved: 'Đã xử lý', dismissed: 'Không vi phạm' }

/** Chỉ chấp nhận đường dẫn nội bộ để quay lại sau khi gửi báo cáo. */
export function safeBack(p: string): string {
  return /^\/(?!\/)[\w\-./?=&#%]*$/.test(p) ? p : '/'
}
