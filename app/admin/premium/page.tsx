import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import { formatVnd, isFuture } from '@/lib/labels'
import { autoConfirm, paymentConfigured } from '@/lib/payment'
import { emailOutboxKey } from '@/lib/email'
import { enableOrderEmails, savePlan, updatePremiumOrder } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Đơn gói Pro và Business' }

type Order = {
  id: string; plan_id: string; months: number; price_vnd: number; payment_code: string; status: string
  created_at: string; paid_at: string | null; discount_vnd?: number; discount_label?: string | null; member: { display_name: string } | null
}
type Plan = { id: string; name_vi: string; months: number; price_vnd: number; active: boolean }
type Member = { id: string; display_name: string; premium_until: string }
type BankTx = {
  id: number; gateway: string | null; transaction_at: string | null; amount_vnd: number; content: string | null
  payment_code: string | null; result: string; note: string | null; premium_order_id: string | null; custom_request_id: string | null; kit_order_id: string | null
}
const TX_RESULT: Record<string, string> = { applied: 'Đã tự xác nhận', partial: 'Chưa đủ tiền', review: 'Cần xem' }

function OrderAction({ id, action, text, secondary }: { id: string; action: string; text: string; secondary?: boolean }) {
  return (
    <form action={updatePremiumOrder}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="action" value={action} />
      <button className={`btn small${secondary ? ' secondary' : ''}`} type="submit">{text}</button>
    </form>
  )
}

export default async function AdminPremium() {
  const { supabase, user, isStaff, isAdmin } = await getViewer()
  if (!user) redirect('/login?next=/admin/premium')
  if (!isStaff) return <p className="error">Trang này chỉ dành cho điều hành viên và quản trị viên.</p>

  const [{ data: pending }, { data: recent }, { data: plans }, { data: members }, { data: txs }] = await Promise.all([
    supabase.from('premium_orders').select('*, member:profiles!premium_orders_member_id_fkey(display_name)')
      .eq('status', 'pending').order('created_at'),
    supabase.from('premium_orders').select('*, member:profiles!premium_orders_member_id_fkey(display_name)')
      .neq('status', 'pending').order('created_at', { ascending: false }).limit(20),
    supabase.from('premium_plans').select('id, name_vi, months, price_vnd, active').order('position'),
    supabase.rpc('premium_members'),
    supabase.from('bank_transactions')
      .select('id, gateway, transaction_at, amount_vnd, content, payment_code, result, note, premium_order_id, custom_request_id, kit_order_id')
      .order('created_at', { ascending: false }).limit(30),
  ])
  const emailKey = emailOutboxKey()
  const { data: emailReady } = emailKey ? await supabase.rpc('email_outbox_ready', { p_key: emailKey }) : { data: false }
  const txList = (txs ?? []) as BankTx[]
  const pendingList = (pending ?? []) as unknown as Order[]
  const recentList = (recent ?? []) as unknown as Order[]
  const planList = (plans ?? []) as Plan[]
  const memberList = (members ?? []) as Member[]
  const planName = new Map(planList.map((p) => [p.id, p.name_vi]))

  return (
    <>
      <header className="page-head">
        <h1>Đơn gói Pro và Business</h1>
        <p className="lead">Xác nhận thanh toán chuyển khoản và theo dõi hạn gói Pro của thành viên.</p>
      </header>
      <Flash />
      {!paymentConfigured() && (
        <p className="notice small">
          Chưa cấu hình tài khoản nhận tiền nên trang Premium chưa hiện mã QR. Đặt NEXT_PUBLIC_PAYMENT_BANK_ID, NEXT_PUBLIC_PAYMENT_ACCOUNT_NO,
          NEXT_PUBLIC_PAYMENT_ACCOUNT_NAME trên Vercel.
        </p>
      )}

      {isAdmin && !emailReady && (
        <div className="notice small">
          {emailKey ? (
            <form action={enableOrderEmails}>
              <p>Khoá Resend đã có trên Vercel nhưng email thông báo đơn chưa bật.</p>
              <button className="btn small" type="submit">Bật email thông báo</button>
            </form>
          ) : (
            <p className="m-0">Chưa gửi email thông báo đơn. Đặt RESEND_API_KEY trên Vercel, triển khai lại rồi quay lại trang này để bật.</p>
          )}
        </div>
      )}

      <h2>Chờ xác nhận thanh toán ({pendingList.length})</h2>
      {pendingList.length === 0 ? <p className="muted">Không có đơn nào đang chờ.</p> : (
        <div className="table-wrap data-table"><table>
          <thead><tr><th>Ngày</th><th>Thành viên</th><th>Gói</th><th className="num">Số tiền</th><th>Nội dung CK</th><th /></tr></thead>
          <tbody>
            {pendingList.map((o) => (
              <tr key={o.id}>
                <td>{new Date(o.created_at).toLocaleString('vi-VN')}</td>
                <td>{o.member?.display_name ?? '–'}</td>
                <td>{planName.get(o.plan_id) ?? `${o.months} tháng`}</td>
                <td className="num">{formatVnd(o.price_vnd)}{!!o.discount_vnd && <div className="muted small">{o.discount_label}, giảm {formatVnd(o.discount_vnd)}</div>}</td>
                <td><strong>{o.payment_code}</strong></td>
                <td className="row">
                  <OrderAction id={o.id} action="confirm_paid" text="Đã nhận tiền" />
                  <OrderAction id={o.id} action="cancel" text="Huỷ" secondary />
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
      <p className="muted small">Chỉ bấm “Đã nhận tiền” sau khi thấy giao dịch có đúng số tiền và nội dung chuyển khoản trong tài khoản ngân hàng.</p>

      <h2 id="giao-dich">Giao dịch SePay gần đây</h2>
      {!autoConfirm() && (
        <p className="muted small">Chưa bật SePay (NEXT_PUBLIC_SEPAY_ENABLED=1). Khi bật, mỗi khoản tiền vào được ghi ở đây và đơn đủ tiền tự xác nhận.</p>
      )}
      {txList.length === 0 ? <p className="muted">Chưa có giao dịch nào.</p> : (
        <div className="table-wrap data-table"><table className="small">
          <thead><tr><th>Thời gian</th><th>Ngân hàng</th><th className="num">Số tiền</th><th>Nội dung</th><th>Mã đơn</th><th>Kết quả</th></tr></thead>
          <tbody>
            {txList.map((t) => (
              <tr key={t.id}>
                <td>{t.transaction_at ? new Date(t.transaction_at).toLocaleString('vi-VN') : '–'}</td>
                <td>{t.gateway ?? '–'}</td>
                <td className="num">{formatVnd(t.amount_vnd)}</td>
                <td>{t.content}</td>
                <td>{t.custom_request_id ? <a href={`/exclusive/${t.custom_request_id}`}>{t.payment_code}</a> : t.kit_order_id ? <a href={`/my/orders/${t.kit_order_id}`}>{t.payment_code}</a> : t.payment_code ?? '–'}</td>
                <td><span className={`chip${t.result === 'applied' ? ' mint' : t.result === 'review' ? ' danger' : ''}`}>{TX_RESULT[t.result] ?? t.result}</span>{t.note && <div className="muted">{t.note}</div>}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}

      <h2>Thành viên Pro ({memberList.filter((m) => isFuture(m.premium_until)).length} còn hạn)</h2>
      {memberList.length === 0 ? <p className="muted">Chưa có thành viên Pro.</p> : (
        <div className="table-wrap data-table"><table className="small">
          <thead><tr><th>Thành viên</th><th>Hạn đến</th><th>Trạng thái</th></tr></thead>
          <tbody>
            {memberList.map((m) => (
              <tr key={m.id}>
                <td>{m.display_name}</td>
                <td>{new Date(m.premium_until).toLocaleDateString('vi-VN')}</td>
                <td>{isFuture(m.premium_until) ? 'Còn hạn' : 'Hết hạn'}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}

      <h2 id="gia">Gói và giá</h2>
      {isAdmin ? (
        <div className="tiers">
          {planList.map((p) => (
            <form key={p.id} action={savePlan} className="card plan-edit">
              <input type="hidden" name="id" value={p.id} />
              <label className="field"><span>Tên gói ({p.months} tháng)</span><input name="name_vi" defaultValue={p.name_vi} required /></label>
              <label className="field"><span>Giá (đồng)</span><input name="price_vnd" type="number" min={1000} step={1000} defaultValue={p.price_vnd} required /></label>
              <label className="check"><input type="checkbox" name="active" defaultChecked={p.active} /> Đang bán</label>
              <button className="btn small" type="submit">Lưu</button>
            </form>
          ))}
        </div>
      ) : (
        <ul>{planList.map((p) => <li key={p.id}>{p.name_vi}: {formatVnd(p.price_vnd)}{!p.active && ' (ngừng bán)'}</li>)}</ul>
      )}

      <h2>Đơn đã xử lý gần đây</h2>
      {recentList.length === 0 ? <p className="muted">Chưa có.</p> : (
        <div className="table-wrap data-table"><table className="small">
          <thead><tr><th>Ngày</th><th>Thành viên</th><th>Gói</th><th className="num">Số tiền</th><th>Nội dung CK</th><th>Kết quả</th></tr></thead>
          <tbody>
            {recentList.map((o) => (
              <tr key={o.id}>
                <td>{new Date(o.created_at).toLocaleDateString('vi-VN')}</td>
                <td>{o.member?.display_name ?? '–'}</td>
                <td>{planName.get(o.plan_id) ?? `${o.months} tháng`}</td>
                <td className="num">{formatVnd(o.price_vnd)}{!!o.discount_vnd && <div className="muted small">{o.discount_label}, giảm {formatVnd(o.discount_vnd)}</div>}</td>
                <td>{o.payment_code}</td>
                <td>{o.status === 'paid' ? `Đã kích hoạt ${o.paid_at ? new Date(o.paid_at).toLocaleDateString('vi-VN') : ''}` : 'Đã huỷ'}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
    </>
  )
}
