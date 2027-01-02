import type { FeedPost, FeedReply } from './forum-feed'
import { RULES_POST_ID } from './rules'
import { sharedCache } from './shared-cache'
import { createPublicClient } from './supabase/server'

export type ReviewRow = { id: number; rating: number | null; subject_kind: string | null; subject_name: string | null }
export type CommunitySide = { reviews: ReviewRow[]; posts: FeedPost[]; replies: FeedReply[] }

/** Khoảng ngày xét chủ đề đang được quan tâm */
const HOT_DAYS = 30

/**
 * Cột bên của trang cộng đồng (chủ đề được quan tâm, thành viên tích cực, đánh giá gần đây): chỉ gồm bài và trả lời đang hiện công khai,
 * ai xem cũng ra cùng kết quả nên lưu đệm chung 5 phút. Trước đây mỗi lượt xem đọc lại ba danh sách này, mà máy tìm kiếm mở trang
 * cộng đồng theo từng nguyên liệu, nên đây là chỗ tải dữ liệu lặp nhiều nhất. Đăng, sửa, ẩn bài thì làm mới ngay qua nhãn 'forum'.
 */
const cachedSide = sharedCache(async (): Promise<CommunitySide> => {
  const db = createPublicClient()
  const [reviews, posts, replies] = await Promise.all([
    db.from('forum_posts').select('id, rating, subject_kind, subject_name').eq('category', 'review').eq('status', 'visible').order('created_at', { ascending: false }).limit(300),
    db.from('forum_posts')
      .select('id, author_id, category, title, recipe_id, reply_count, created_at, last_activity_at, pinned, author:profiles(display_name), recipe:recipes(category)')
      .eq('status', 'visible').order('last_activity_at', { ascending: false }).limit(100),
    db.from('forum_replies')
      .select('post_id, author_id, created_at, author:profiles(display_name), post:forum_posts(author_id)')
      .eq('status', 'visible')
      // Lời đồng ý ở bài quy tắc không phải là tham gia thảo luận
      .neq('post_id', RULES_POST_ID)
      .gte('created_at', new Date(Date.now() - HOT_DAYS * 86_400_000).toISOString())
      .order('created_at', { ascending: false })
      .limit(500),
  ])
  const error = reviews.error ?? posts.error ?? replies.error
  if (error) throw new Error(error.message) // lỗi thì không được lưu đệm
  return { reviews: reviews.data as ReviewRow[], posts: posts.data as unknown as FeedPost[], replies: replies.data as unknown as FeedReply[] }
}, ['community-side'], { revalidate: 300, tags: ['forum'] })

/** Lỗi thì cột bên để trống, danh sách bài vẫn hiện */
export async function loadCommunitySide(): Promise<CommunitySide> {
  try {
    return await cachedSide()
  } catch (error) {
    console.error(error)
    return { reviews: [], posts: [], replies: [] }
  }
}
