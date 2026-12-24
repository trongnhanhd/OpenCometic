import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import Flash from '@/components/Flash'
import Icon from '@/components/Icon'
import LedgerDownload from '@/components/LedgerDownload'
import ShareButtons from '@/components/ShareButtons'
import { autoConfirmAt, openPayments, reportUntil } from '@/lib/commissions'
import { formatVnd } from '@/lib/labels'
import { vnDate } from '@/lib/promotions'
import { AFFILIATE_DAYS, SHOP_COMMISSION_SELECT, shopCommissionState, type ShopCommission } from '@/lib/shops'
import { SITE_URL } from '@/lib/supabase/env'
import { getViewer } from '@/lib/supabase/server'
import { answerPayment, joinShop } from './actions'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Tiếp thị liên kết', robots: { index: false } }

type Shop = {
  owner_id: string; shop: string; open: boolean; commission_pct: number; hold_days: number; terms: string | null; kits: number; paid_vnd: number; overdue: number
  code: string | null; status: string | null; payout_info: string | null; clicks: number | null; orders: number; holding_vnd: number; due_vnd: number; sent_vnd: number; received_vnd: number
  own_rate: boolean; kit_rates: { id: number; title: string; pct: number }[] | null
}

function KitRates({ s }: { s: Shop }) {
  if (!s.kit_rates?.length) return null
  return <p className="small m-0">Mức riêng: {s.kit_rates.map((k, i) => <span key={k.id}>{i > 0 && ', '}<Link href={`/kits/${k.id}`}>{k.title}</Link> {k.pct}%</span>)}.</p>
}

function PayoutForm({ s, submit }: { s: Shop; submit: string }) {
  return (
    <form action={joinShop} className="promo-form m-0">
      <input type="hidden" name="owner_id" value={s.owner_id} />
      <label className="field"><span>Nhận hoa hồng qua</span><input name="payout_info" required minLength={8} maxLength={200} defaultValue={s.payout_info ?? ''} autoComplete="off" placeholder="Ngân hàng, số tài khoản, tên chủ" /></label>
      <button className="btn secondary pill" type="submit">{submit}</button>
    </form>
  )
}

export default async function AffiliatePage() {
  const { supabase, user } = await getViewer()
  if (!user) redirect('/login?next=/my/tiep-thi')
  const [{ data: rows }, { data: comRows }, { data: paidRows }] = await Promise.all([
    supabase.rpc('affiliate_shops'),
    supabase.from('shop_commissions').select(SHOP_COMMISSION_SELECT).eq('member_id', user.id).order('created_at', { ascending: false }).limit(50),
    supabase.from('shop_commissions').select('owner_id, amount_vnd, note, status, paid_at, denied_at').eq('member_id', user.id).eq('status', 'paid').order('paid_at', { ascending: false }).limit(500),
  ])
  const all = (rows ?? []) as Shop[]
  const mine = all.filter((s) => s.code)
  const others = all.filter((s) => !s.code)
  const commissions = (comRows ?? []) as ShopCommission[]
  const payments = openPayments(paidRows ?? [])
  const nameOf = new Map(all.map((s) => [s.owner_id, s.shop]))
  const sum = (k: 'holding_vnd' | 'due_vnd' | 'received_vnd') => formatVnd(mine.reduce((n, s) => n + Number(s[k]), 0))

  return (
    <>
      <header className="page-head">
        <h1>Tiếp thị liên kết</h1>
        <p className="lead">Chia sẻ bộ kit của cửa hàng bằng liên kết riêng. Khách mua trong {AFFILIATE_DAYS} ngày thì cửa hàng trả hoa hồng cho bạn.</p>
      </header>
      <Flash />

      <p className="small">Muốn gom mọi liên kết vào một địa chỉ? <Link href="/my/trang-rieng">Tạo trang riêng</Link>.</p>

      {mine.length > 0 && (
        <>
          <dl className="hero-stats mb-l">
            <div><dt>Lượt mở</dt><dd>{mine.reduce((n, s) => n + (s.clicks ?? 0), 0)}</dd></div>
            <div><dt>Đơn</dt><dd>{mine.reduce((n, s) => n + s.orders, 0)}</dd></div>
            <div><dt>Đang chờ</dt><dd>{sum('holding_vnd')}</dd></div>
            <div><dt>Tới hạn trả</dt><dd>{sum('due_vnd')}</dd></div>
            <div><dt>Đã nhận</dt><dd>{sum('received_vnd')}</dd></div>
          </dl>
          <section className="mb-l">
            <h2>Cửa hàng của bạn</h2>
            <div className="ref-grid">
              {mine.map((s) => (
                <div key={s.owner_id} className="card panel stack">
                  <h3 className="m-0">{s.shop}</h3>
                  {s.open && s.status === 'active' ? (
                    <>
                      <p className="small m-0">Hoa hồng {s.commission_pct}%{s.own_rate && ' (mức riêng của bạn)'}, {s.clicks} lượt mở, {s.orders} đơn. <Link href={`/kits?ch=${s.owner_id}`}>{s.kits} bộ kit</Link></p>
                      <KitRates s={s} />
                      <ShareButtons url={`${SITE_URL}/tl/${s.code}`} title={s.shop} text={`Bộ kit tự làm mỹ phẩm của ${s.shop}`} label="Chia sẻ liên kết của bạn" />
                      <p className="small muted m-0">Mở trang một bộ kit của cửa hàng để lấy liên kết riêng cho bộ kit đó.</p>
                    </>
                  ) : <p className="notice m-0">{s.status === 'blocked' ? 'Cửa hàng đã ngừng liên kết của bạn.' : 'Cửa hàng đang tạm đóng chương trình.'} Hoa hồng đã ghi vẫn được trả.</p>}
                  {payments.filter((p) => p.owner_id === s.owner_id).map((p) => (
                    <form key={p.paid_at} action={answerPayment} className="notice m-0">
                      <input type="hidden" name="owner_id" value={s.owner_id} /><input type="hidden" name="paid_at" value={p.paid_at} />
                      <p className="mt-0">
                        {vnDate(p.paid_at)}: cửa hàng báo đã chuyển <strong>{formatVnd(p.amount_vnd)}</strong>{p.note && <>, mã giao dịch {p.note}</>}.{' '}
                        {p.received ? `Khoản này đã tự xác nhận. Chưa nhận được thì báo trước ngày ${vnDate(reportUntil(p.paid_at))}.`
                          : !p.denied && `Không trả lời thì tự xác nhận ngày ${vnDate(autoConfirmAt(p.paid_at))}.`}
                      </p>
                      <div className="promo-acts">
                        {!p.received && <button className="btn pill small-btn" type="submit" name="received" value="1">Đã nhận</button>}
                        <button className="btn secondary pill small-btn" type="submit" name="received" value="0">Chưa nhận</button>
                      </div>
                    </form>
                  ))}
                  {s.terms && <p className="small prewrap m-0"><strong>Quy định:</strong> {s.terms}</p>}
                  <PayoutForm s={s} submit="Lưu" />
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      <section className="mb-l">
        <h2>Cửa hàng đang tìm người tiếp thị</h2>
        {others.length === 0 ? (
          <div className="empty-state"><Icon name="storefront" /><p>{mine.length ? 'Chưa có cửa hàng nào khác.' : 'Chưa có cửa hàng nào mở chương trình.'}</p></div>
        ) : (
          <div className="ref-grid">
            {others.map((s) => (
              <div key={s.owner_id} className="card panel stack">
                <h3 className="m-0">{s.shop}</h3>
                <dl className="kv">
                  <dt>Hoa hồng</dt><dd><strong>{s.commission_pct}%</strong> tiền hàng</dd>
                  <dt>Trả sau</dt><dd>{s.hold_days} ngày từ khi khách nhận hàng</dd>
                  <dt>Đang bán</dt><dd><Link href={`/kits?ch=${s.owner_id}`}>{s.kits} bộ kit</Link></dd>
                  <dt>Đã trả</dt><dd>{formatVnd(s.paid_vnd)}{s.overdue > 0 && <span className="chip danger ml-s">{s.overdue} khoản trả chậm</span>}</dd>
                </dl>
                <KitRates s={s} />
                {s.terms && <p className="small prewrap m-0"><strong>Quy định:</strong> {s.terms}</p>}
                <PayoutForm s={s} submit="Tham gia" />
              </div>
            ))}
          </div>
        )}
        <p className="small muted">Chỉ cửa hàng bạn tham gia thấy thông tin nhận tiền. Cửa hàng trả thẳng cho bạn, OpenCosmetic chỉ ghi sổ. Khi chia sẻ, hãy nói rõ bạn được hưởng hoa hồng và không cam kết công dụng điều trị. Xem <Link href="/terms#cua-hang-va-tiep-thi">điều khoản</Link>.</p>
      </section>

      {commissions.length > 0 && (
        <section>
          <h2>Hoa hồng gần đây</h2>
          <div className="table-wrap data-table"><table>
            <thead><tr><th>Ngày</th><th>Cửa hàng</th><th className="num">Hoa hồng</th><th>Trạng thái</th></tr></thead>
            <tbody>{commissions.map((c) => {
              const st = shopCommissionState(c)
              return (
                <tr key={c.id}><td>{vnDate(c.created_at)}</td><td>{nameOf.get(c.owner_id ?? '') ?? 'Cửa hàng đã đóng'}</td>
                  <td className="num">{formatVnd(c.amount_vnd)}<div className="row-sub">{c.pct}% của {formatVnd(c.base_vnd)}</div></td>
                  <td><span className={`chip${st.chip}`}>{st.text}</span>{st.sub && <div className="row-sub">{st.sub}</div>}{c.note && <div className="row-sub">{c.note}</div>}</td></tr>
              )
            })}</tbody>
          </table></div>
          <LedgerDownload role="tiep-thi" />
        </section>
      )}
    </>
  )
}
