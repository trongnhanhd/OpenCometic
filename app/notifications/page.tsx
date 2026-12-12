import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import { fmtTime } from '@/lib/forum'
import { clearRead, markAllRead, openNotification } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Thông báo', robots: { index: false } }

type N = { id: number; kind: string; title: string; body: string | null; link: string | null; read_at: string | null; created_at: string }

const KIND: Record<string, string> = { moderation: 'Kiểm duyệt', comment: 'Bình luận', reply: 'Trả lời', review: 'Đánh giá', report: 'Báo cáo', follow: 'Theo dõi' }

export default async function NotificationsPage() {
  const { supabase, user } = await getViewer()
  if (!user) redirect('/login?next=/notifications')
  const { data } = await supabase
    .from('notifications')
    .select('id, kind, title, body, link, read_at, created_at')
    .order('created_at', { ascending: false })
    .limit(100)
  const items = (data ?? []) as N[]
  const unread = items.filter((n) => !n.read_at).length

  return (
    <>
      <h1>Thông báo</h1>
      <Flash />
      <div className="row-actions">
        {unread > 0 && <form action={markAllRead}><button className="btn small-btn" type="submit">Đánh dấu đã đọc tất cả ({unread})</button></form>}
        {items.length > unread && <form action={clearRead}><button className="btn secondary small-btn" type="submit">Xoá thông báo đã đọc</button></form>}
      </div>
      {items.length === 0 && (
        <p className="muted">
          Chưa có thông báo. Bạn sẽ được báo khi công thức, cảnh báo hay bài viết của bạn được duyệt hoặc trả về, khi có người bình luận,
          trả lời, đánh giá nội dung của bạn, và khi báo cáo của bạn được xử lý.
        </p>
      )}
      <ul className="notif-list">
        {items.map((n) => (
          <li key={n.id} className={`card notif${n.read_at ? '' : ' unread'}`}>
            <div className="small muted">{KIND[n.kind] ?? n.kind} · {fmtTime(n.created_at)}{!n.read_at && <> · <strong>mới</strong></>}</div>
            {n.link ? (
              <form action={openNotification}>
                <input type="hidden" name="id" value={n.id} />
                <input type="hidden" name="link" value={n.link} />
                <button className="linkish notif-title" type="submit">{n.title}</button>
              </form>
            ) : (
              <div className="notif-title">{n.title}</div>
            )}
            {n.body && <div className="small prewrap">{n.body}</div>}
          </li>
        ))}
      </ul>
    </>
  )
}
