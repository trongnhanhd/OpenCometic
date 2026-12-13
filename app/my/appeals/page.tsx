import Link from 'next/link'
import Icon from '@/components/Icon'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import { fmtTime } from '@/lib/forum'
import { APPEAL_ENTITY, APPEAL_SELECT, APPEAL_STATUS, TARGET_STATUS, type Appeal } from '@/lib/appeals'
import { submitAppeal, withdrawAppeal } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Kháng nghị', robots: { index: false } }

type Item = { entity_type: string; entity_id: string; status: string; title: string; link: string; created_at: string }

export default async function MyAppealsPage() {
  const { supabase, user } = await getViewer()
  if (!user) redirect('/login?next=/my/appeals')
  const [{ data: itemData }, { data: appealData }] = await Promise.all([
    supabase.rpc('my_appealable'),
    supabase.from('appeals').select(APPEAL_SELECT).eq('user_id', user.id).order('created_at', { ascending: false }).limit(50),
  ])
  const items = (itemData ?? []) as Item[]
  const appeals = (appealData ?? []) as Appeal[]
  const open = new Set(appeals.filter((a) => a.status === 'open').map((a) => `${a.entity_type}:${a.entity_id}`))

  return (
    <>
      <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/my">Của tôi</Link><span aria-hidden="true">/</span><span>Kháng nghị</span></nav>
      <header className="page-head">
      <h1>Kháng nghị</h1>
      <p className="lead">
        Nếu bạn cho rằng nội dung của mình bị ẩn hoặc bị trả về không đúng, hãy gửi kháng nghị kèm lý do. Một quản trị viên (không phải người ra
        quyết định ban đầu, khi có thể) sẽ xem xét. Với công thức và cảnh báo bị trả về, cách nhanh nhất thường là sửa theo ghi chú rồi gửi lại.
      </p>
      </header>
      <Flash />

      <div className="section-head"><h2>Nội dung đang bị ẩn hoặc trả về</h2><span className="count-pill">{items.length}</span></div>
      {items.length === 0 && <div className="empty-state"><Icon name="verified" /><p>Bạn không có nội dung nào bị ẩn hay bị trả về.</p></div>}
      <ul className="forum-list">
        {items.map((i) => {
          const key = `${i.entity_type}:${i.entity_id}`
          return (
            <li key={key} className="card admin-item">
              <div className="chips" style={{ margin: 0 }}><span className="chip">{APPEAL_ENTITY[i.entity_type] ?? i.entity_type}</span> <span className="chip danger">{TARGET_STATUS[i.status] ?? i.status}</span></div>
              <h3 className="admin-item-title"><Link href={i.link}>{i.title}</Link></h3>
              <div className="small muted">{fmtTime(i.created_at)}</div>
              {open.has(key) ? (
                <p className="small"><span className="chip mint">Đã gửi kháng nghị, đang chờ xét</span></p>
              ) : (
                <details className="skin-edit appeal-box">
                  <summary><Icon name="gavel" /> Kháng nghị</summary>
                  <form action={submitAppeal} className="skin-form">
                    <input type="hidden" name="entity_type" value={i.entity_type} />
                    <input type="hidden" name="entity_id" value={i.entity_id} />
                    <textarea name="reason" required minLength={20} maxLength={2000} rows={3} placeholder="Vì sao quyết định chưa đúng? Bạn đã sửa gì (nếu có)?" />
                    <div><button className="btn pill" type="submit">Gửi kháng nghị</button></div>
                  </form>
                </details>
              )}
            </li>
          )
        })}
      </ul>

      <div className="section-head appeal-history"><h2 id="lich-su">Kháng nghị đã gửi</h2><span className="count-pill">{appeals.length}</span></div>
      {appeals.length === 0 && <p className="muted">Chưa có kháng nghị nào.</p>}
      <ul className="forum-list">
        {appeals.map((a) => (
          <li key={a.id} className="card admin-item">
            <div className="chips" style={{ margin: 0 }}><span className="chip">{APPEAL_ENTITY[a.entity_type] ?? a.entity_type}</span> <span className={`chip${a.status === 'open' ? '' : ' mint'}`}>{APPEAL_STATUS[a.status] ?? a.status}</span> <span className="small muted">gửi {fmtTime(a.created_at)}</span></div>
            <div className="report-lines prewrap">{a.reason}</div>
            {a.decision_note && <div className="small"><strong>Phản hồi:</strong> {a.decision_note}</div>}
            {a.status === 'open' && (
              <form action={withdrawAppeal}>
                <input type="hidden" name="id" value={a.id} />
                <button className="btn secondary pill small-btn" type="submit">Rút kháng nghị</button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </>
  )
}
