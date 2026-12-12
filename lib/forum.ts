/** Chủ đề của trang cộng đồng: tên, mô tả ngắn và chủ đề nào cần dẫn nguồn + chờ duyệt. */
export const FORUM_CATEGORY: Record<string, { label: string; hint: string; needsSource?: boolean }> = {
  discussion: { label: 'Thảo luận chung', hint: 'Chia sẻ kinh nghiệm, cách làm, dụng cụ.' },
  question: { label: 'Hỏi đáp', hint: 'Hỏi cộng đồng về cách pha, lỗi khi làm, bảo quản.' },
  recipe: { label: 'Công thức', hint: 'Bàn về một công thức cụ thể, đề xuất sửa, kết quả làm thử.' },
  active: { label: 'Hoạt chất', hint: 'Nồng độ, pH, phối hợp, nghiên cứu về hoạt chất.' },
  product: { label: 'Sản phẩm mỹ phẩm', hint: 'Phân tích bảng thành phần, so sánh sản phẩm trên thị trường.' },
  law: { label: 'Luật và quy định', hint: 'Văn bản mới về mỹ phẩm (EU, ASEAN, Việt Nam…). Cần dẫn nguồn, chờ duyệt.', needsSource: true },
  news: { label: 'Tin tức', hint: 'Tin ngành mỹ phẩm, thu hồi sản phẩm, nghiên cứu mới. Cần dẫn nguồn, chờ duyệt.', needsSource: true },
}
export const FORUM_CATEGORIES = Object.keys(FORUM_CATEGORY)
export const forumLabel = (c: string) => FORUM_CATEGORY[c]?.label ?? c

export const FORUM_STATUS: Record<string, string> = { pending: 'Chờ duyệt', visible: 'Đang hiện', hidden: 'Đã ẩn' }

export type ForumPost = {
  id: number
  author_id: string
  category: string
  title: string
  body: string
  source_url: string | null
  recipe_id: string | null
  ingredient_id: string | null
  status: string
  pinned: boolean
  locked: boolean
  reply_count: number
  last_activity_at: string
  created_at: string
  updated_at: string
  author: { display_name: string } | null
  recipe: { slug: string; title_vi: string } | null
  ingredient: { name_vi: string; inci_name: string } | null
}
export const FORUM_POST_SELECT =
  'id, author_id, category, title, body, source_url, recipe_id, ingredient_id, status, pinned, locked, reply_count, last_activity_at, created_at, updated_at, ' +
  'author:profiles(display_name), recipe:recipes(slug, title_vi), ingredient:ingredients(name_vi, inci_name)'

export const fmtTime = (s: string) =>
  new Date(s).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' })

/** Tách văn bản thành chữ và liên kết http(s) để hiện liên kết bấm được mà không chèn HTML. */
export function splitLinks(text: string): { text: string; href?: string }[] {
  const out: { text: string; href?: string }[] = []
  const re = /https?:\/\/[^\s<>"]+[^\s<>".,;:!?)\]]/g
  let last = 0
  for (const m of text.matchAll(re)) {
    if (m.index! > last) out.push({ text: text.slice(last, m.index) })
    out.push({ text: m[0], href: m[0] })
    last = m.index! + m[0].length
  }
  if (last < text.length) out.push({ text: text.slice(last) })
  return out
}

export const PAGE_SIZE = 20

export const initials = (name?: string | null) =>
  (name ?? 'TV').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || 'TV'
