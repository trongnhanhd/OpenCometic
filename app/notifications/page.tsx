import { redirect } from 'next/navigation'
import Link from '@/components/Link'
import { workTotal } from '@/lib/admin-work'
import { getViewer, loadWork } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import Icon, { type IconName } from '@/components/Icon'
import { fmtTime } from '@/lib/forum'
import { clearRead, markAllRead, openNotification } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Thông báo', robots: { index: false } }

type N = { id: number; kind: string; title: string; body: string | null; link: string | null; read_at: string | null; created_at: string }

const KIND_ICON: Record<string, IconName> = { moderation: 'gavel', comment: 'chat_bubble_outline', reply: 'forum', review: 'thumb_up', report: 'warning', follow: 'person', sharing: 'inventory_2', order: 'local_shipping', group_buy: 'groups', watch: 'notifications', payment: 'payments', reminder: 'history', staff: 'mail' }

const KIND: Record<string, string> = { moderation: 'Kiểm duyệt', comment: 'Bình luận', reply: 'Trả lời', review: 'Đánh giá', report: 'Báo cáo', follow: 'Theo dõi', sharing: 'Chia lẻ', order: 'Đơn hàng', group_buy: 'Mua chung', watch: 'Theo dõi', payment: 'Thanh toán', reminder: 'Báo hẹn', staff: 'Ban quản trị' }

// CSDL gửi tin về đơn hàng và khiếu nại chung loại với tin chia lẻ; đường dẫn mới cho biết là đơn
const kindOf = (n: N) => (n.kind === 'sharing' && /don-hang|\/my\/orders|\/kits\//.test(n.link ?? '') ? 'order' : n.kind)

// Mốc ngày theo giờ Việt Nam (UTC+7), không phụ thuộc múi giờ máy chủ.
function dayMarks() {
  const DAY = 86400000
  const VN = 7 * 3600000
  const start = Math.floor((Date.now() + VN) / DAY) * DAY - VN
  return { startOfToday: new Date(start), weekAgo: start - 6 * DAY }
}

export default async function NotificationsPage() {
  const { supabase, user } = await getViewer()
  if (!user) redirect('/login?next=/notifications')
  const [{ data }, work] = await Promise.all([
    supabase
      .from('notifications')
      .select('id, kind, title, body, link, read_at, created_at')
      .order('created_at', { ascending: false })
      .limit(100),
    loadWork(),
  ])
  // Chỉ ban quản trị có: việc đang chờ, xử lý xong là tự mất khỏi đây
  const todo = (work ?? []).filter((w) => w.count > 0)
  const items = (data ?? []) as N[]
  const unread = items.filter((n) => !n.read_at).length

  const { startOfToday, weekAgo } = dayMarks()
  const groups = [
    { label: 'Hôm nay', items: items.filter((n) => new Date(n.created_at).getTime() >= startOfToday.getTime()) },
    { label: '7 ngày qua', items: items.filter((n) => { const t = new Date(n.created_at).getTime(); return t < startOfToday.getTime() && t >= weekAgo }) },
    { label: 'Trước đó', items: items.filter((n) => new Date(n.created_at).getTime() < weekAgo) },
  ].filter((g) => g.items.length > 0)

  return (
    <div className="narrow-page">
      <header className="page-head">
        <h1>Thông báo</h1>
        <p className="lead">
          {unread > 0 ? <>Bạn có <strong>{unread}</strong> thông báo chưa đọc.</> : 'Bạn đã đọc hết thông báo.'}
        </p>
        {items.length > 0 && (
          <div className="notif-toolbar">
            {unread > 0 && <form action={markAllRead}><button className="btn" type="submit"><Icon name="verified" /> Đánh dấu đã đọc tất cả</button></form>}
            {items.length > unread && <form action={clearRead}><button className="btn secondary" type="submit"><Icon name="delete" /> Xoá thông báo đã đọc</button></form>}
          </div>
        )}
      </header>
      <Flash />
      {!work && <p className="error">Chưa đọc được việc quản trị đang chờ. Tải lại trang để thử lại.</p>}
      {todo.length > 0 && (
        <section className="notif-group" id="viec-can-lam">
          <h2>Việc quản trị cần làm ({workTotal(todo)})</h2>
          <ul className="notif-list notif-work">
            {todo.map((w) => (
              <li key={w.key} className="notif">
                <span className="notif-icon k-moderation" aria-hidden="true"><Icon name={w.icon} /></span>
                <div className="notif-main">
                  <Link className="notif-title" prefetch={false} href={w.href}>{w.title}</Link>
                  <div className="small notif-body">{w.count} {w.hint}</div>
                </div>
                <Icon name="chevron_right" />
              </li>
            ))}
          </ul>
        </section>
      )}
      {items.length === 0 && todo.length === 0 && (
        <div className="empty-state">
          <Icon name="notifications" />
          <p>
            Chưa có thông báo. Bạn sẽ được báo khi công thức, cảnh báo hay bài viết của bạn được duyệt hoặc trả về, khi có người bình luận,
            trả lời, đánh giá nội dung của bạn, khi báo cáo của bạn được xử lý, và khi tới ngày bạn đã hẹn.
          </p>
        </div>
      )}
      {groups.map((g) => (
        <section key={g.label} className="notif-group">
          <h2>{g.label}</h2>
          <ul className="notif-list">
            {g.items.map((n) => (
              <li key={n.id} className={`notif${n.read_at ? '' : ' unread'}`}>
                <span className={`notif-icon k-${n.kind}`} aria-hidden="true"><Icon name={KIND_ICON[kindOf(n)] ?? 'notifications'} /></span>
                <div className="notif-main">
                  <div className="notif-meta">
                    <span>{KIND[kindOf(n)] ?? n.kind}</span><span aria-hidden="true">·</span><span>{fmtTime(n.created_at)}</span>
                    {!n.read_at && <span className="sr-only">chưa đọc</span>}
                  </div>
                  {n.link ? (
                    <form action={openNotification}>
                      <input type="hidden" name="id" value={n.id} />
                      <input type="hidden" name="link" value={n.link} />
                      <button className="linkish notif-title" type="submit">{n.title}</button>
                    </form>
                  ) : (
                    <div className="notif-title">{n.title}</div>
                  )}
                  {n.body && <div className="small prewrap notif-body">{n.body}</div>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
