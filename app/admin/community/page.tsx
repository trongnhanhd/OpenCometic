import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import { FORUM_POST_SELECT, FORUM_STATUS, fmtTime, forumLabel, type ForumPost } from '@/lib/forum'
import { moderatePost } from '@/app/community/actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Kiểm duyệt cộng đồng' }

export default async function AdminCommunityPage({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const sp = await searchParams
  const { supabase, user, isStaff } = await getViewer()
  if (!user) redirect('/login?next=/admin/community')
  if (!isStaff) return <p className="error">Trang này chỉ dành cho điều hành viên và quản trị viên.</p>
  const status = sp.s === 'hidden' ? 'hidden' : 'pending'
  const { data } = await supabase.from('forum_posts').select(FORUM_POST_SELECT).eq('status', status).order('created_at').limit(100)
  const posts = (data ?? []) as unknown as ForumPost[]
  return (
    <>
      <p className="small admin-sublinks"><Link href="/community">Cộng đồng</Link></p>
      <header className="page-head">
        <h1>Kiểm duyệt cộng đồng</h1>
      <p className="lead">
        Tin luật và tin tức của thành viên chờ ở đây. Mở nguồn, đối chiếu nội dung với văn bản gốc rồi duyệt; nếu sai hoặc không có nguồn tin cậy thì ẩn và ghi lý do.
      </p>
      </header>
      <Flash />
      <p className="small">
        {status === 'pending' ? <strong>Chờ duyệt</strong> : <Link href="/admin/community">Chờ duyệt</Link>} ·{' '}
        {status === 'hidden' ? <strong>Đã ẩn</strong> : <Link href="/admin/community?s=hidden">Đã ẩn</Link>}
      </p>
      {posts.length === 0 && <p className="muted">Không có bài nào {FORUM_STATUS[status].toLowerCase()}.</p>}
      <ul className="forum-list">
        {posts.map((p) => (
          <li key={p.id} className="card">
            <div className="chips" style={{ margin: 0 }}><span className="chip">{forumLabel(p.category)}</span></div>
            <h3><Link className="title" href={`/community/${p.id}`}>{p.title}</Link></h3>
            <p className="small muted" style={{ margin: 0 }}>
              {p.author?.display_name ?? 'Thành viên'} · {fmtTime(p.created_at)}
              {p.source_url && <> · nguồn: <a href={p.source_url} target="_blank" rel="nofollow ugc noopener noreferrer">{p.source_url}</a></>}
            </p>
            <p className="small prewrap">{p.body.length > 600 ? `${p.body.slice(0, 600)}…` : p.body}</p>
            <form action={moderatePost} className="row-actions">
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="back" value="admin" />
              <input name="note" placeholder="Ghi chú (không bắt buộc)" maxLength={500} />
              <button className="btn small-btn" type="submit" name="status" value="visible">{status === 'hidden' ? 'Hiện lại' : 'Duyệt'}</button>
              {status !== 'hidden' && <button className="btn secondary small-btn" type="submit" name="status" value="hidden">Ẩn</button>}
            </form>
          </li>
        ))}
      </ul>
    </>
  )
}
