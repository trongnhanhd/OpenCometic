import type { ARTICLE_SOURCES } from '../ingredient-articles.ts'

/** Người đọc mà bài viết nhắm tới, cũng là nhãn trên thẻ bài */
export const GROUPS = { top: 'Top 10 theo công dụng', moi: 'Hoạt chất mới', 'tu-lam': 'Tự làm tại nhà', hoc: 'Học làm mỹ phẩm', spa: 'Da và spa' } as const
export type Group = keyof typeof GROUPS

export type Post = {
  slug: string
  /** tiêu đề lớn trên trang */
  title: string
  /** tiêu đề ở kết quả tìm kiếm, tối đa 65 ký tự */
  seo: string
  /** mô tả ở kết quả tìm kiếm, 110 đến 160 ký tự */
  description: string
  group: Group
  /** năm-tháng-ngày; chỉ ghi `updated` khi nội dung thật sự đổi */
  published: string
  updated?: string
  /** hình lọ đầu bài lấy từ một công thức mở hoặc một mẫu công thức có thật */
  art: { recipe: string } | { template: string }
  /** câu trả lời ngắn, đứng ngay dưới tiêu đề */
  lead: string
  /** nội dung, xem ký hiệu ở markup.ts */
  body: string
  /** nguồn khoa học dùng chung với trang nguyên liệu */
  src: (keyof typeof ARTICLE_SOURCES)[]
  /** nguồn riêng của bài: tên và địa chỉ */
  links?: [title: string, url: string][]
  /** bài nên đọc tiếp */
  next: string[]
}
