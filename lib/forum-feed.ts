/** Phần tính toán của danh sách bài cộng đồng: thời gian thân thiện, tóm tắt bài công thức, chủ đề và thành viên nổi bật. */

const MIN = 60_000
const HOUR = 60 * MIN
const DAY = 24 * HOUR

/** "2 giờ trước", "5 ngày trước"; giờ tương lai do lệch đồng hồ coi như vừa xong */
export function relTime(iso: string, now: number = Date.now()): string {
  const d = now - new Date(iso).getTime()
  if (Number.isNaN(d)) return ''
  if (d < MIN) return 'vừa xong'
  if (d < HOUR) return `${Math.floor(d / MIN)} phút trước`
  if (d < DAY) return `${Math.floor(d / HOUR)} giờ trước`
  const days = Math.floor(d / DAY)
  if (days < 30) return `${days} ngày trước`
  if (days < 365) return `${Math.floor(days / 30)} tháng trước`
  return `${Math.floor(days / 365)} năm trước`
}

const LIBRARY_PREFIX = 'Công thức mở: '

/** Bài do thư viện công thức tự đăng, không phải bài thành viên viết về một công thức */
export const isLibraryPost = (p: { category: string; title: string; recipe_id: string | null }) =>
  p.category === 'recipe' && !!p.recipe_id && p.title.startsWith(LIBRARY_PREFIX)

export const libraryTitle = (title: string) => (title.startsWith(LIBRARY_PREFIX) ? title.slice(LIBRARY_PREFIX.length) : title)

/** Bài từ thư viện mở đầu bằng câu giới thiệu, sau đó là dòng "Nhóm: …" và "Thành phần:"; danh sách chỉ cần câu giới thiệu. */
export function libraryIntro(body: string): string {
  const lines = body.split('\n')
  const cut = lines.findIndex((l) => /^\s*(Nhóm|Hợp với|Thành phần)\s*:/.test(l))
  return (cut < 0 ? lines : lines.slice(0, cut)).join(' ')
}

export function excerpt(text: string, max = 220): string {
  const one = text.replace(/\s+/g, ' ').trim()
  return one.length > max ? one.slice(0, max - 3).trimEnd() + '…' : one
}

export type FeedPost = {
  id: number; author_id: string; category: string; title: string; recipe_id: string | null
  reply_count: number; created_at: string; last_activity_at: string
  author: { display_name: string } | null
  recipe: { category: string } | null
  /** Bài quản trị ghim: đã đứng đầu danh sách nên không gợi ý lần nữa */
  pinned?: boolean
}
export type FeedReply = { post_id: number; author_id: string; created_at: string; author: { display_name: string } | null; post: { author_id: string } | null }

export type HotPost = { id: number; title: string; category: string; /** Nhóm sản phẩm của bài về một công thức */ product: string | null; /** Số người khác tác giả đã trả lời trong khoảng đang xét */ people: number; replies: number }

/**
 * Bài được nhiều người khác tác giả trả lời nhất. Trả lời của chính tác giả (như mẹo biên tập kèm bài công thức) không tính là quan tâm.
 * Chưa có bài nào như vậy thì lấy bài mới có hoạt động (people = 0), mỗi nhóm một bài để không lặp một kiểu.
 */
export function hotPosts(posts: FeedPost[], replies: FeedReply[], limit = 5): HotPost[] {
  const people = new Map<number, Set<string>>()
  const count = new Map<number, number>()
  for (const r of replies) {
    if (!r.post || r.post.author_id === r.author_id) continue
    if (!people.has(r.post_id)) people.set(r.post_id, new Set())
    people.get(r.post_id)!.add(r.author_id)
    count.set(r.post_id, (count.get(r.post_id) ?? 0) + 1)
  }
  const n = (p: FeedPost) => people.get(p.id)?.size ?? 0
  const newest = (a: FeedPost, b: FeedPost) => b.last_activity_at.localeCompare(a.last_activity_at) || b.id - a.id
  const open = posts.filter((p) => !p.pinned)
  const hot = open.filter((p) => n(p) > 0).sort((a, b) => n(b) - n(a) || (count.get(b.id) ?? 0) - (count.get(a.id) ?? 0) || newest(a, b))
  const seen = new Set<string>()
  const rest = open
    .filter((p) => n(p) === 0)
    // Bài thành viên viết đứng trước bài tự đăng từ thư viện
    .sort((a, b) => Number(isLibraryPost(a)) - Number(isLibraryPost(b)) || newest(a, b))
    .filter((p) => {
      const group = isLibraryPost(p) ? `recipe:${p.recipe?.category ?? ''}` : `post:${p.id}`
      if (seen.has(group)) return false
      seen.add(group)
      return true
    })
  return (hot.length ? hot : rest).slice(0, limit).map((p) => ({ id: p.id, title: libraryTitle(p.title), category: p.category, product: p.recipe?.category ?? null, people: n(p), replies: count.get(p.id) ?? 0 }))
}

export type ActiveMember = { id: string; name: string; posts: number; replies: number }

/** Thành viên đăng bài hoặc trả lời bài người khác trong 7 ngày; bài tự đăng từ thư viện công thức không tính. */
export function activeMembers(posts: FeedPost[], replies: FeedReply[], now: number = Date.now(), limit = 5): ActiveMember[] {
  const since = now - 7 * DAY
  const by = new Map<string, ActiveMember>()
  const of = (id: string, name: string | undefined) => {
    if (!by.has(id)) by.set(id, { id, name: name ?? 'Thành viên', posts: 0, replies: 0 })
    return by.get(id)!
  }
  for (const p of posts) if (!isLibraryPost(p) && Date.parse(p.created_at) >= since) of(p.author_id, p.author?.display_name).posts += 1
  for (const r of replies) if (r.post && r.post.author_id !== r.author_id && Date.parse(r.created_at) >= since) of(r.author_id, r.author?.display_name).replies += 1
  return [...by.values()].sort((a, b) => b.posts + b.replies - (a.posts + a.replies) || b.posts - a.posts || a.name.localeCompare(b.name, 'vi')).slice(0, limit)
}
