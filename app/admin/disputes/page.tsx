import Link from 'next/link'
import { redirect } from 'next/navigation'
import DisputeBody from '@/components/DisputeBody'
import Flash from '@/components/Flash'
import UserLink from '@/components/UserLink'
import { decideDispute } from '@/app/kits/dispute-actions'
import { DISPUTE_SELECT, type Dispute } from '@/lib/disputes'
import { KIT_REQUEST_STATUS, PAY_SHORT, orderTotal } from '@/lib/kits'
import { daysSince, formatVnd } from '@/lib/labels'
import { getViewer } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Khiếu nại đơn hàng' }

type Row = Dispute & {
  order: {
    id: number; user_id: string; quantity: number; unit_price_vnd: number | null; ship_fee_vnd: number | null; discount_vnd: number; payment: string | null; status: string; tracking_code: string | null
    buyer: { display_name: string } | null
    kit: { id: number; title: string; seller_id: string; seller: { display_name: string } | null }
  }
}
const SELECT = `${DISPUTE_SELECT}, order:kit_requests!inner(id, user_id, quantity, unit_price_vnd, ship_fee_vnd, discount_vnd, payment, status, tracking_code, buyer:profiles!kit_requests_user_id_fkey(display_name), kit:recipe_kits!inner(id, title, seller_id, seller:profiles!recipe_kits_seller_id_fkey(display_name)))`

export default async function AdminDisputesPage() {
  const { supabase, user, isStaff } = await getViewer()
  if (!user) redirect('/login?next=/admin/disputes')
  if (!isStaff) return <p className="error">Trang này chỉ dành cho điều hành viên và quản trị viên.</p>
  const [{ data: openRows }, { data: doneRows }] = await Promise.all([
    supabase.from('kit_disputes').select(SELECT).eq('status', 'open').order('created_at').limit(100),
    supabase.from('kit_disputes').select(SELECT).eq('status', 'resolved').order('decided_at', { ascending: false }).limit(30),
  ])
  const open = (openRows ?? []) as unknown as Row[]
  const closed = (doneRows ?? []) as unknown as Row[]

  const card = (d: Row) => {
    const { order: o } = d
    const waited = Math.floor(daysSince(d.created_at))
    return (
      <li key={d.id} className="card stack">
        <div>
          <strong>Đơn #{o.id}</strong> · <Link href={`/kits/${o.kit.id}`}>{o.kit.title}</Link> <span className="chip">{KIT_REQUEST_STATUS[o.status]}</span>
          <div className="small muted">
            Người mua <UserLink id={o.user_id} name={o.buyer?.display_name} /> · Người bán <UserLink id={o.kit.seller_id} name={o.kit.seller?.display_name} /> · {formatVnd(orderTotal(o).total)}
            {o.payment && ` · ${PAY_SHORT[o.payment]}`}{o.tracking_code && ` · Vận đơn ${o.tracking_code}`}
          </div>
        </div>
        <DisputeBody d={d} />
        {d.status === 'open' && (
          <>
            <p className="small muted m-0">{d.seller_reply ? 'Người bán đã trả lời.' : `Người bán chưa trả lời, đã ${waited < 1 ? 'gửi hôm nay' : `chờ ${waited} ngày`}. Nên chờ ít nhất 3 ngày.`}</p>
            <form action={decideDispute} className="stack">
              <input type="hidden" name="id" value={d.id} /><input type="hidden" name="back" value="/admin/disputes" />
              <label className="field"><span>Lý do, gửi cho cả hai bên</span><textarea name="decision" rows={2} required maxLength={1000} /></label>
              <div className="row-actions">
                <button className="btn pill small-btn" type="submit" name="outcome" value="nguoi-mua">Người mua đúng</button>
                <button className="btn secondary pill small-btn" type="submit" name="outcome" value="nguoi-ban">Người bán đúng</button>
              </div>
            </form>
          </>
        )}
      </li>
    )
  }

  return (
    <>
      <header className="page-head">
        <h1>Khiếu nại đơn hàng</h1>
        <p className="lead">Người mua đúng thì đơn thành hoàn hàng, hoa hồng chưa trả bị huỷ và người bán được báo phải hoàn tiền. Quyết định không đổi lại được.</p>
      </header>
      <Flash />
      {open.length === 0 ? <p className="muted">Không có khiếu nại nào đang chờ.</p> : <ul className="forum-list">{open.map(card)}</ul>}
      {closed.length > 0 && <section className="detail-section"><h2>Đã kết thúc</h2><ul className="forum-list">{closed.map(card)}</ul></section>}
    </>
  )
}
