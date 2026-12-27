import type { LoginWhy } from '../login-prompt.ts'

export type Question = { ask: string; options: string[]; /** vị trí câu đúng, đếm từ 0 */ right: number; why: string }

export type Lesson = {
  /** số cố định lưu trong tiến độ của người học: không đổi, không dùng lại, kể cả khi đổi thứ tự hoặc bỏ bài */
  id: number
  slug: string
  title: string
  /** tiêu đề ở kết quả tìm kiếm, tối đa 50 ký tự để còn chỗ cho tên trang */
  seo: string
  /** mô tả ở kết quả tìm kiếm, 110 đến 160 ký tự */
  description: string
  /** một câu trả lời ngắn, đứng ngay dưới tiêu đề */
  lead: string
  /** nội dung, cùng ký hiệu với bài blog: lib/blog/markup.ts */
  body: string
  /** việc làm ngay trên trang sau khi đọc; minutes là ước lượng */
  task: { text: string; label: string; href: string; minutes: number; /** trang cần tài khoản: khách bấm thì mở hộp đăng nhập */ login?: LoginWhy }
  quiz: Question[]
  /** nguồn: tên và địa chỉ */
  links?: [title: string, url: string][]
}

export type Stage = { key: string; title: string; when: string; /** học xong thì làm được gì */ gain: string; lessons: Lesson[] }
