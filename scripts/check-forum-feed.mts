// Kiểm tra danh sách bài cộng đồng: thời gian thân thiện, tóm tắt bài công thức, chủ đề và thành viên nổi bật. Chạy: node scripts/check-forum-feed.mts
import assert from 'node:assert/strict'
import { activeMembers, excerpt, hotPosts, isLibraryPost, libraryIntro, libraryTitle, relTime, type FeedPost, type FeedReply } from '../lib/forum-feed.ts'

const now = Date.parse('2026-12-25T08:00:00Z')
const ago = (h: number) => new Date(now - h * 3_600_000).toISOString()

for (const [h, want] of [
  [-1, 'vừa xong'], [0, 'vừa xong'], [1 / 60, '1 phút trước'], [0.99, '59 phút trước'], [1, '1 giờ trước'], [23.9, '23 giờ trước'], [24, '1 ngày trước'],
  [5 * 24, '5 ngày trước'], [29 * 24, '29 ngày trước'], [30 * 24, '1 tháng trước'], [364 * 24, '12 tháng trước'], [365 * 24, '1 năm trước'],
] as const) assert.equal(relTime(ago(h), now), want, `${h} giờ`)
assert.equal(relTime('không phải ngày', now), '')

const body = 'Nước cân bằng dưỡng ẩm.\n\nNhóm: Chăm sóc da · Độ khó: Dễ\nHợp với: da dầu.\n\nThành phần:\n• Pha A (Pha nước): Nước cất'
assert.equal(excerpt(libraryIntro(body)), 'Nước cân bằng dưỡng ẩm.')
assert.equal(excerpt(libraryIntro('Chỉ có câu giới thiệu.')), 'Chỉ có câu giới thiệu.')
assert.equal(excerpt(libraryIntro('Thành phần:\n• Pha A: Nước')), '')
assert.equal(excerpt('a'.repeat(300)).length, 218)

const post = (id: number, o: Partial<FeedPost> = {}): FeedPost => ({
  id, author_id: 'an', category: 'question', title: `Bài ${id}`, recipe_id: null, reply_count: 0, created_at: ago(24), last_activity_at: ago(id),
  author: { display_name: 'An' }, recipe: null, ...o,
})
const lib = (id: number, category: string) => post(id, { author_id: 'bbt', category: 'recipe', title: `Công thức mở: CT ${id}`, recipe_id: `r${id}`, reply_count: 5, recipe: { category }, author: { display_name: 'Ban biên tập' } })
const reply = (post_id: number, author_id: string, owner: string, h = 2): FeedReply => ({ post_id, author_id, created_at: ago(h), author: { display_name: author_id }, post: { author_id: owner } })

assert.ok(isLibraryPost(lib(1, 'lip_care')))
assert.ok(!isLibraryPost(post(1, { category: 'recipe', recipe_id: 'r1', title: 'Mẻ toner của mình bị đục' })), 'bài thành viên viết về công thức giữ nguyên tóm tắt')
assert.equal(libraryTitle('Công thức mở: Toner'), 'Toner')

// Mẹo biên tập do chính tác giả viết không làm bài thành "đang được quan tâm"
const own = [1, 2, 3].map((id) => reply(id, 'bbt', 'bbt'))
const libs = [lib(1, 'lip_care'), lib(2, 'lip_care'), lib(3, 'hair_care')]
assert.deepEqual(hotPosts(libs, own).map((x) => [x.id, x.people]), [[1, 0], [3, 0]], 'mỗi nhóm một bài')
assert.deepEqual(activeMembers(libs, own, now), [])
assert.deepEqual(hotPosts([...libs, post(9)], own)[0].id, 9, 'bài thành viên đứng trước bài từ thư viện')

// Nhiều người trả lời xếp trên một người trả lời nhiều lần
const talk = [reply(2, 'binh', 'bbt'), reply(2, 'chi', 'bbt'), reply(3, 'binh', 'bbt'), reply(3, 'binh', 'bbt'), reply(3, 'binh', 'bbt')]
assert.deepEqual(hotPosts(libs, talk).map((x) => [x.id, x.people, x.replies]), [[2, 2, 2], [3, 1, 3]], 'có trao đổi thật thì không chèn bài khác')
assert.deepEqual(hotPosts([post(9, { pinned: true }), ...libs], [...own, reply(9, 'binh', 'an')]).map((x) => x.id), [1, 3], 'bài ghim không vào phần gợi ý')
assert.equal(hotPosts(Array.from({ length: 9 }, (_, i) => post(i + 1)), []).length, 5)

const m = activeMembers([post(9), post(10, { created_at: ago(24 * 8) })], [...talk, reply(9, 'an', 'an'), reply(1, 'dung', 'bbt', 24 * 8)], now)
assert.deepEqual(m.map((x) => [x.id, x.posts, x.replies]), [['binh', 0, 4], ['an', 1, 0], ['chi', 0, 1]], 'chỉ tính 7 ngày, bỏ trả lời bài của mình')
console.log('Danh sách bài cộng đồng: đạt.')
