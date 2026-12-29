import Link from '@/components/Link'
import Icon from '@/components/Icon'
import { postHref, type Post } from '@/lib/blog'
import { minutes } from '@/lib/blog/markup'

/** Danh sách bài đọc thêm, đặt ở trang nguyên liệu, công thức và trang chủ */
export default function ReadMore({ posts, title, all }: { posts: Post[]; title: string; /** có liên kết tới trang blog */ all?: boolean }) {
  if (!posts.length) return null
  return (
    <section className="read-more" aria-labelledby="doc-them">
      <h2 id="doc-them"><Icon name="menu_book" /> {title}</h2>
      <ul>
        {posts.map((p) => (
          <li key={p.slug}><Link href={postHref(p)} prefetch={false}><strong>{p.title}</strong><span className="small muted">{minutes(p.body)} phút đọc</span></Link></li>
        ))}
      </ul>
      {all && <Link className="btn secondary small" href="/blog" prefetch={false}>Xem tất cả bài viết</Link>}
    </section>
  )
}
