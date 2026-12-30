import type { Metadata } from 'next'
import Link from '@/components/Link'
import { redirect } from 'next/navigation'
import Flash from '@/components/Flash'
import Icon from '@/components/Icon'
import ShareButtons from '@/components/ShareButtons'
import { formatVnd } from '@/lib/labels'
import { PAYOUT_STATUS, SETTINGS_SELECT, commissionState, vnDate, type PromoSettings } from '@/lib/promotions'
import { SITE_URL } from '@/lib/supabase/env'
import { getViewer } from '@/lib/supabase/server'
import { requestPayout, setCode } from './actions'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Giới thiệu bạn bè', robots: { index: false } }

type Mine = { code: string; commission_pct: number; people: number; holding_vnd: number; available_vnd: number; requested_vnd: number; paid_vnd: number }
type Commission = { id: number; base_vnd: number; pct: number; amount_vnd: number; status: string; available_at: string; payout_id: number | null; void_reason: string | null; created_at: string }
type Payout = { id: number; amount_vnd: number; bank_name: string | null; account_no: string | null; account_name: string | null; status: string; note: string | null; created_at: string }

export default async function ReferralPage() {
  const { supabase, user, profile, isStaff } = await getViewer()
  if (!user) redirect('/login?next=/my/gioi-thieu')
  const [{ data: setRow }, { data: mineRows }, { data: comRows }, { data: payRows }] = await Promise.all([
    supabase.from('promo_settings').select(SETTINGS_SELECT).maybeSingle(),
    supabase.rpc('my_referral'),
    supabase.from('referral_commissions').select('id, base_vnd, pct, amount_vnd, status, available_at, payout_id, void_reason, created_at').eq('referrer_id', user.id).order('created_at', { ascending: false }).limit(50),
    supabase.from('referral_payouts').select('id, amount_vnd, bank_name, account_no, account_name, status, note, created_at').eq('member_id', user.id).order('created_at', { ascending: false }).limit(20),
  ])
  const s = setRow as PromoSettings | null
  const me = ((mineRows ?? []) as Mine[])[0]
  const commissions = (comRows ?? []) as Commission[]
  const payouts = (payRows ?? []) as Payout[]
  const expert = !!profile?.expert_title
  const open = payouts.some((p) => p.status === 'requested')
  const last = payouts[0]
  const url = me ? `${SITE_URL}/nang-cap?ma=${me.code}` : ''

  return (
    <>
      <header className="page-head">
        <h1>Giới thiệu bạn bè</h1>
        <p className="lead">Người mới nhập mã của bạn được giảm giá gói Pro, bạn nhận hoa hồng khi đơn được thanh toán.</p>
      </header>
      <Flash />
      {!s || !me ? (
        <p className="notice">Phần giới thiệu tạm thời chưa mở được. Hãy thử lại sau.</p>
      ) : (
        <>
          {!s.referral_enabled && <p className="notice">Chương trình giới thiệu đang tạm đóng nên mã chưa dùng được. Hoa hồng đã có vẫn rút được như thường.</p>}
          <div className="ref-grid">
            <section className="card panel stack">
              <h2>Mã của bạn</h2>
              <p className="ref-code">{me.code}</p>
              {s.referral_enabled && <ShareButtons url={url} title="Gói Pro OpenCosmetic" text={`Nhập mã ${me.code} để được giảm ${s.referee_discount_pct}% lần mua Pro đầu tiên`} label="Chia sẻ mã giới thiệu" />}
              {(expert || isStaff) && (
                <form action={setCode} className="promo-form">
                  <label className="field"><span>Đặt mã dễ nhớ</span><input name="code" required minLength={4} maxLength={24} defaultValue={me.code} autoComplete="off" /></label>
                  <button className="btn secondary" type="submit">Đổi mã</button>
                </form>
              )}
            </section>
            <section className="card panel stack">
              <h2>Quyền lợi</h2>
              <dl className="kv">
                <dt>Người dùng mã</dt><dd>Giảm {s.referee_discount_pct}% lần mua Pro đầu tiên</dd>
                <dt>{isStaff ? 'Ban quản trị' : expert ? 'Chuyên gia' : 'Bạn'}</dt><dd>Hoa hồng {me.commission_pct}% số tiền đơn đó</dd>
                {expert && !isStaff && <><dt>Bạn mua Pro</dt><dd>Tự động giảm {s.expert_discount_pct}%</dd></>}
                <dt>Rút tiền</dt><dd>Sau {s.hold_days} ngày, từ {formatVnd(s.min_payout_vnd)}</dd>
              </dl>
              <p className="small muted">Mỗi người mua tính hoa hồng một lần. Hãy nói rõ bạn được hưởng hoa hồng khi giới thiệu. Xem <Link href="/terms#cong-thuc-premium-va-doc-quyen">điều khoản</Link>.</p>
            </section>
          </div>

          <dl className="hero-stats mb-l">
            <div><dt>Người đã mua</dt><dd>{me.people}</dd></div>
            <div><dt>Đang chờ</dt><dd>{formatVnd(me.holding_vnd)}</dd></div>
            <div><dt>Rút được</dt><dd>{formatVnd(me.available_vnd)}</dd></div>
            {me.requested_vnd > 0 && <div><dt>Đang rút</dt><dd>{formatVnd(me.requested_vnd)}</dd></div>}
            <div><dt>Đã nhận</dt><dd>{formatVnd(me.paid_vnd)}</dd></div>
          </dl>

          {!open && me.available_vnd >= s.min_payout_vnd && (
            <section className="card panel mb-l">
              <h2>Rút {formatVnd(me.available_vnd)}</h2>
              <form action={requestPayout} className="stack">
                <div className="field-grid">
                  <label className="field"><span>Ngân hàng</span><input name="bank_name" required minLength={2} maxLength={80} defaultValue={last?.bank_name ?? ''} /></label>
                  <label className="field"><span>Số tài khoản</span><input name="account_no" required inputMode="numeric" maxLength={40} autoComplete="off" defaultValue={last?.account_no ?? ''} /></label>
                  <label className="field"><span>Chủ tài khoản</span><input name="account_name" required minLength={2} maxLength={80} defaultValue={last?.account_name ?? ''} /></label>
                </div>
                <p className="small muted m-0">Chỉ quản trị viên thấy thông tin này để chuyển khoản. Khoản chi có thể bị khấu trừ thuế theo quy định.</p>
                <button className="btn" type="submit">Gửi yêu cầu rút</button>
              </form>
            </section>
          )}

          {payouts.length > 0 && (
            <section className="mb-l">
              <h2>Lần rút tiền</h2>
              <div className="table-wrap data-table"><table>
                <thead><tr><th>Ngày</th><th className="num">Số tiền</th><th>Tài khoản</th><th>Trạng thái</th></tr></thead>
                <tbody>{payouts.map((p) => (
                  <tr key={p.id}><td>{vnDate(p.created_at)}</td><td className="num">{formatVnd(p.amount_vnd)}</td><td>{p.bank_name} {p.account_no}</td>
                    <td><span className={`chip${p.status === 'paid' ? ' mint' : p.status === 'rejected' ? ' danger' : ''}`}>{PAYOUT_STATUS[p.status]}</span>{p.note && <div className="small muted">{p.note}</div>}</td></tr>
                ))}</tbody>
              </table></div>
            </section>
          )}

          <section>
            <h2>Hoa hồng</h2>
            {commissions.length === 0 ? (
              <div className="empty-state"><Icon name="share" /><p>Chưa có hoa hồng nào.</p><p className="small">Gửi liên kết cho người quan tâm để bắt đầu.</p></div>
            ) : (
              <div className="table-wrap data-table"><table>
                <thead><tr><th>Ngày</th><th className="num">Đơn</th><th className="num">Hoa hồng</th><th>Trạng thái</th></tr></thead>
                <tbody>{commissions.map((c) => {
                  const st = commissionState({ ...c, in_payout: c.payout_id != null })
                  return (
                    <tr key={c.id}><td>{vnDate(c.created_at)}</td><td className="num">{formatVnd(c.base_vnd)}</td><td className="num">{formatVnd(c.amount_vnd)} <span className="small muted">({c.pct}%)</span></td>
                      <td><span className={`chip${st.chip}`}>{st.text}</span>{c.void_reason && <div className="small muted">{c.void_reason}</div>}</td></tr>
                  )
                })}</tbody>
              </table></div>
            )}
          </section>
        </>
      )}
    </>
  )
}
