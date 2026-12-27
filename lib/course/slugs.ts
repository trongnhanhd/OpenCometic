/** Đường dẫn các bài, tách riêng để phần đếm hành vi trên trình duyệt không phải tải nội dung bài học. Khớp với các chặng: node scripts/check-course.mts */
export const COURSE_PATH = '/khoa-hoc'
export const LESSON_SLUGS = [
  'ai-thay-viec-va-nghe-tay', 'doc-bang-thanh-phan', 'chat-can-chu-y', 'hieu-mot-cong-thuc',
  'dung-cu-va-ve-sinh', 'me-dau-son-duong', 'me-hai-toner', 'theo-doi-me',
  'chinh-cong-thuc', 'gia-von-gia-ban', 'giay-to-khi-ban', 'chon-huong-di',
] as const
export const lessonHref = (slug: string) => `${COURSE_PATH}/${slug}`
