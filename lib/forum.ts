/** Chủ đề của trang cộng đồng: tên, mô tả ngắn và chủ đề nào cần dẫn nguồn + chờ duyệt. */
export const FORUM_CATEGORY: Record<string, { label: string; hint: string; needsSource?: boolean }> = {
  discussion: { label: 'Thảo luận chung', hint: 'Chia sẻ kinh nghiệm, cách làm, dụng cụ.' },
  question: { label: 'Hỏi đáp', hint: 'Hỏi cộng đồng về cách pha, lỗi khi làm, bảo quản.' },
  recipe: { label: 'Công thức', hint: 'Bàn về một công thức cụ thể, đề xuất sửa, kết quả làm thử.' },
  active: { label: 'Hoạt chất', hint: 'Nồng độ, pH, phối hợp, nghiên cứu về hoạt chất.' },
  product: { label: 'Sản phẩm mỹ phẩm', hint: 'Phân tích bảng thành phần, so sánh sản phẩm trên thị trường.' },
  review: { label: 'Đánh giá', hint: 'Chấm sao cho một hoạt chất, sản phẩm, công thức hay cửa hàng bạn đã dùng.' },
  law: { label: 'Luật và quy định', hint: 'Văn bản mới về mỹ phẩm (EU, ASEAN, Việt Nam…). Cần dẫn nguồn, chờ duyệt.', needsSource: true },
  news: { label: 'Tin tức', hint: 'Tin ngành mỹ phẩm, thu hồi sản phẩm, nghiên cứu mới. Cần dẫn nguồn, chờ duyệt.', needsSource: true },
}
export const FORUM_CATEGORIES = Object.keys(FORUM_CATEGORY)
export const forumLabel = (c: string) => FORUM_CATEGORY[c]?.label ?? c

export const FORUM_STATUS: Record<string, string> = { pending: 'Chờ duyệt', visible: 'Đang hiện', hidden: 'Đã ẩn' }

/** Đánh giá là về cái gì */
export const SUBJECT_KIND: Record<string, { label: string; hint: string; placeholder: string }> = {
  active: { label: 'Hoạt chất', hint: 'Một hoạt chất bạn đã dùng đủ lâu', placeholder: 'Ví dụ: Niacinamide 5%' },
  product: { label: 'Sản phẩm', hint: 'Sản phẩm bán trên thị trường', placeholder: 'Ví dụ: Kem chống nắng ABC SPF50' },
  recipe: { label: 'Công thức', hint: 'Một công thức trên trang bạn đã làm thử', placeholder: 'Ví dụ: Serum B5 dịu da' },
  shop: { label: 'Cửa hàng', hint: 'Nơi bán nguyên liệu, dụng cụ', placeholder: 'Ví dụ: Cửa hàng nguyên liệu XYZ' },
}
export const SUBJECT_KINDS = Object.keys(SUBJECT_KIND)
export const subjectLabel = (k: string | null) => (k ? SUBJECT_KIND[k]?.label ?? k : '')

/** Cách sắp xếp danh sách bài */
export const FORUM_SORT: Record<string, { label: string; hint: string }> = {
  active: { label: 'Mới hoạt động', hint: 'Bài có trả lời mới nhất lên đầu' },
  new: { label: 'Mới đăng', hint: 'Bài đăng gần đây nhất lên đầu' },
  replies: { label: 'Nhiều trả lời', hint: 'Bài được bàn nhiều nhất' },
  unanswered: { label: 'Chưa có trả lời', hint: 'Bài đang chờ người đầu tiên trả lời' },
  top: { label: 'Điểm cao', hint: 'Bài đánh giá nhiều sao nhất' },
}
export const FORUM_SORTS = Object.keys(FORUM_SORT)

/** Dàn ý gợi ý cho từng chủ đề: điền sẵn khi người dùng bắt đầu viết */
export const FORUM_TEMPLATE: Record<string, string> = {
  discussion: 'Bối cảnh: \nĐiều mình đã thử: \nKết quả: \nCâu hỏi cho mọi người: ',
  question: 'Mình đang làm: \nCông thức và nồng độ: \npH đo được: \nVấn đề gặp phải: \nĐã thử cách nào: ',
  recipe: 'Công thức: \nMình đổi gì so với bản gốc: \nKết quả sau khi làm: \nĐiều muốn hỏi: ',
  active: 'Hoạt chất: \nNồng độ và pH: \nDùng cùng với: \nQuan sát sau mấy tuần: \nNguồn tham khảo: ',
  product: 'Sản phẩm: \nBảng thành phần đáng chú ý: \nHợp với loại da nào: \nSo với sản phẩm khác: ',
  review: 'Mình đã dùng bao lâu: \nƯu điểm: \nNhược điểm: \nHợp với ai: \nCó mua lại không: ',
  law: 'Văn bản: \nNội dung thay đổi: \nẢnh hưởng tới người tự làm: \nNguồn: ',
  news: 'Tin: \nTóm tắt: \nVì sao đáng chú ý: \nNguồn: ',
}

export type ForumPost = {
  id: number
  author_id: string
  category: string
  title: string
  body: string
  source_url: string | null
  recipe_id: string | null
  ingredient_id: string | null
  rating: number | null
  subject_kind: string | null
  subject_name: string | null
  seo_description: string | null
  status: string
  pinned: boolean
  locked: boolean
  reply_count: number
  last_activity_at: string
  created_at: string
  updated_at: string
  author: { display_name: string; role?: string } | null
  recipe: { slug: string; title_vi: string; category: string; difficulty: string | null; active_time_min: number | null; default_batch_g: number | null } | null
  ingredient: { name_vi: string; inci_name: string } | null
}
export const FORUM_POST_SELECT =
  'id, author_id, category, title, body, source_url, recipe_id, ingredient_id, rating, subject_kind, subject_name, seo_description, ' +
  'status, pinned, locked, reply_count, last_activity_at, created_at, updated_at, ' +
  'author:profiles(display_name, role), recipe:recipes(slug, title_vi, category, difficulty, active_time_min, default_batch_g), ingredient:ingredients(name_vi, inci_name)'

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

/** Gộp các bài đánh giá theo đối tượng: điểm trung bình và số lượt */
export type ReviewStat = { kind: string; name: string; avg: number; n: number; postId: number }
export function reviewStats(rows: { id: number; rating: number | null; subject_kind: string | null; subject_name: string | null }[]): ReviewStat[] {
  const by = new Map<string, { kind: string; name: string; sum: number; n: number; postId: number }>()
  for (const r of rows) {
    if (!r.rating || !r.subject_kind || !r.subject_name) continue
    const key = `${r.subject_kind}|${r.subject_name.trim().toLowerCase()}`
    const cur = by.get(key)
    if (cur) { cur.sum += r.rating; cur.n += 1 }
    else by.set(key, { kind: r.subject_kind, name: r.subject_name.trim(), sum: r.rating, n: 1, postId: r.id })
  }
  return [...by.values()]
    .map((x) => ({ kind: x.kind, name: x.name, avg: Math.round((x.sum / x.n) * 10) / 10, n: x.n, postId: x.postId }))
    .sort((a, b) => b.n - a.n || b.avg - a.avg)
}

/** Chuỗi sao đặc và rỗng, dùng cho nhãn đọc màn hình */
export const starText = (r: number) => `${r}/5 sao`
