import Empty from '@/components/Empty'
import Link from '@/components/Link'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import { formatVnd, isFuture } from '@/lib/labels'
import { autoConfirm, paymentConfigured } from '@/lib/payment'
import { emailOutboxKey } from '@/lib/email'
import { paypalReady } from '@/lib/paypal'
import { PLAN_NAME, type PlanKey } from '@/lib/plans'
import { PRO_ASK, proAsk } from '@/lib/pro-upgrade'
import { enableOrderEmails, savePlan } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Giá gói và sao kê' }

type Plan = { id: string; name_vi: string; months: number; price_vnd: number; active: boolean; /** không có khi cơ sở dữ liệu chưa cập nhật */ price_usd?: number | null }
type Member = { id: string; display_name: string; premium_until: string }
type BankTx = {
  id: number; gateway: string | null; transaction_at: string | null; amount_vnd: number; content: string | null
  payment_code: string | null; result: string; note: string | null; premium_order_id: string | null; custom_request_id: string | null; kit_order_id: string | null
}
type LimitStat = { kind: 'limit' | 'ask'; key: string; plan: PlanKey; cap: number | null; people: number; times: number }
type PayPalTx = { id: string; paypal_order_id: string; paypal_capture_id: string | null; amount: number; status: string; note: string | null; created_at: string; order: { payment_code: string } | null }
const PAYPAL_STATUS: Record<string, string> = { CREATED: 'Chờ khách trả', COMPLETED: 'Đã nhận tiền', FAILED: 'Bị từ chối', REFUNDED: 'Đã hoàn tiền' }
const STAT_DAYS = 30
const LIMITS: { key: string; label: string; unit: string }[] = [
  { key: 'labels', label: 'Phân tích nhãn', unit: 'lượt mỗi ngày' },
  { key: 'reviews', label: 'Gửi duyệt công thức', unit: 'lần mỗi ngày' },
  { key: 'skin', label: 'Hồ sơ da', unit: 'hồ sơ' },
  { key: 'kits', label: 'Bộ kit đang bán', unit: 'bộ' },
  { key: 'pif', label: 'Hồ sơ PIF', unit: 'hồ sơ' },
]
const PLANS: PlanKey[] = ['free', 'pro', 'business']
const TX_RESULT: Record<string, string> = { applied: 'Đã tự xác nhận', partial: 'Chưa đủ tiền', review: 'Cần xem' }

export default async function AdminPremium() {
  const { supabase, user, isAdmin } = await getViewer()
  if (!user) redirect('/login?next=/admin/premium')
  if (!isAdmin) return <p className="error">Trang này chỉ dành cho quản trị viên.</p>

  const [{ data: plans }, { data: members }, { data: txs }, { data: statRows, error: statError }, { data: paypalRows }] = await Promise.all([
    supabase.from('premium_plans').select('*').order('position'),
    supabase.rpc('premium_members'),
    supabase.from('bank_transactions')
      .select('id, gateway, transaction_at, amount_vnd, content, payment_code, result, note, premium_order_id, custom_request_id, kit_order_id')
      .order('created_at', { ascending: false }).limit(30),
    supabase.rpc('plan_limit_stats', { p_days: STAT_DAYS }),
    supabase.from('payment_transactions').select('id, paypal_order_id, paypal_capture_id, amount, status, note, created_at, order:premium_orders(payment_code)').order('created_at', { ascending: false }).limit(30),
  ])
  const stats = (statRows ?? []) as LimitStat[]
  const asks = stats.filter((x) => x.kind === 'ask').sort((a, b) => b.people - a.people || b.times - a.times)
  const emailKey = emailOutboxKey()
  const { data: emailReady } = emailKey ? await supabase.rpc('email_outbox_ready', { p_key: emailKey }) : { data: false }
  const txList = (txs ?? []) as BankTx[]
  const paypalList = (paypalRows ?? []) as unknown as PayPalTx[]
  const planList = (plans ?? []) as Plan[]
  const memberList = (members ?? []) as Member[]

  return (
    <>
      <header className="page-head">
        <h1>Giá gói và sao kê</h1>
        <p className="lead">Tiền vào qua SePay, hạn gói của thành viên và giá bán; đơn mua gói nằm ở trang <Link href="/admin/don-hang?loai=goi">Đơn hàng</Link>.</p>
      </header>
      <Flash />
      {!paymentConfigured() && (
        <p className="notice small">
          Chưa cấu hình tài khoản nhận tiền nên trang Premium chưa hiện mã QR. Đặt NEXT_PUBLIC_PAYMENT_BANK_ID, NEXT_PUBLIC_PAYMENT_ACCOUNT_NO,
          NEXT_PUBLIC_PAYMENT_ACCOUNT_NAME ở nơi chạy trang.
        </p>
      )}

      {!emailReady && (
        <div className="notice small">
          {emailKey ? (
            <form action={enableOrderEmails}>
              <p>Khoá Resend đã có nhưng email thông báo đơn chưa bật.</p>
              <button className="btn small" type="submit">Bật email thông báo</button>
            </form>
          ) : (
            <p className="m-0">Chưa gửi email thông báo đơn. Đặt RESEND_API_KEY ở nơi chạy trang, triển khai lại rồi quay lại trang này để bật.</p>
          )}
        </div>
      )}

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
                <td>{t.transaction_at ? new Date(t.transaction_at).toLocaleString('vi-VN') : <Empty />}</td>
                <td>{t.gateway ?? <Empty />}</td>
                <td className="num">{formatVnd(t.amount_vnd)}</td>
                <td>{t.content}</td>
                <td>{t.custom_request_id ? <a href={`/exclusive/${t.custom_request_id}`}>{t.payment_code}</a> : t.kit_order_id ? <a href={`/cua-toi/don-hang/${t.kit_order_id}`}>{t.payment_code}</a> : t.payment_code ?? <Empty />}</td>
                <td><span className={`chip${t.result === 'applied' ? ' mint' : t.result === 'review' ? ' danger' : ''}`}>{TX_RESULT[t.result] ?? t.result}</span>{t.note && <div className="muted">{t.note}</div>}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}

      <h2 id="paypal">Giao dịch PayPal gần đây</h2>
      {!paypalReady() && <p className="muted small">Chưa bật PayPal. Cách bật nằm ở docs/PAYPAL.md trong mã nguồn.</p>}
      {paypalList.length === 0 ? <p className="muted">Chưa có giao dịch nào.</p> : (
        <div className="table-wrap data-table"><table className="small">
          <thead><tr><th>Thời gian</th><th className="num">Số tiền</th><th>Mã đơn</th><th>Mã PayPal</th><th>Kết quả</th></tr></thead>
          <tbody>
            {paypalList.map((t) => (
              <tr key={t.id}>
                <td>{new Date(t.created_at).toLocaleString('vi-VN')}</td>
                <td className="num">${Number(t.amount).toFixed(2)}</td>
                <td>{t.order?.payment_code ?? <Empty />}</td>
                <td>{t.paypal_capture_id ?? t.paypal_order_id}</td>
                <td><span className={`chip${t.note && t.status === 'COMPLETED' ? ' danger' : t.status === 'COMPLETED' ? ' mint' : ''}`}>{PAYPAL_STATUS[t.status] ?? t.status}</span>{t.note && <div className="muted">{t.note}</div>}</td>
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

      <h2 id="gioi-han">Người dùng chạm giới hạn nào</h2>
      <p className="muted small">{STAT_DAYS} ngày qua, tính theo gói đang dùng, không tính ban quản trị. Dùng để quyết định nâng hay hạ con số của từng gói.</p>
      {statError ? <p className="error" role="alert">Chưa đọc được số liệu.</p> : (
        <>
          <div className="table-wrap data-table report-table"><table className="small">
            <thead><tr><th>Giới hạn</th>{PLANS.map((p) => <th key={p}>{PLAN_NAME[p]}</th>)}</tr></thead>
            <tbody>
              {LIMITS.map((l) => (
                <tr key={l.key}>
                  <td><strong>{l.label}</strong><div className="row-sub">{l.unit}</div></td>
                  {PLANS.map((p) => {
                    const x = stats.find((r) => r.kind === 'limit' && r.key === l.key && r.plan === p)
                    return <td key={p} data-label={PLAN_NAME[p]}>{x ? <>{x.people > 0 ? <strong>{x.people} người</strong> : <span className="muted">Chưa ai</span>}<div className="row-sub">chạm mức {x.cap}</div></> : <Empty />}</td>
                  })}
                </tr>
              ))}
            </tbody>
          </table></div>
          <h3>Tính năng Pro được bấm nhiều nhất</h3>
          {asks.length === 0 ? <p className="muted">Chưa có thành viên Miễn phí nào mở hộp nâng cấp.</p> : (
            <ul className="link-rows small">
              {asks.map((x) => <li key={x.key}><span>{PRO_ASK[proAsk(x.key)].first}</span><strong>{x.people} người</strong></li>)}
            </ul>
          )}
        </>
      )}

      <h2 id="gia">Gói và giá</h2>
      <div className="tiers">
        {planList.map((p) => (
          <form key={p.id} action={savePlan} className="card plan-edit">
            <input type="hidden" name="id" value={p.id} />
            <label className="field"><span>Tên gói ({p.months} tháng)</span><input name="name_vi" defaultValue={p.name_vi} required /></label>
            <label className="field"><span>Giá (đồng)</span><input name="price_vnd" type="number" min={1000} step={1000} defaultValue={p.price_vnd} required /></label>
            {p.price_usd !== undefined && <label className="field"><span>Giá PayPal (USD), để trống thì không bán qua PayPal</span><input name="price_usd" type="number" inputMode="decimal" min={1} step={0.01} defaultValue={p.price_usd ?? ''} /></label>}
            <label className="check"><input type="checkbox" name="active" defaultChecked={p.active} /> Đang bán</label>
            <button className="btn small" type="submit">Lưu gói</button>
          </form>
        ))}
      </div>
    </>
  )
}
