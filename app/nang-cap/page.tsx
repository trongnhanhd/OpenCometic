import Link from 'next/link'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import Icon from '@/components/Icon'
import { PREMIUM_LICENSE_NAME, formatVnd, isFuture } from '@/lib/labels'
import { PAYMENT, autoConfirm, paymentConfigured, transferMemo, vietQrUrl } from '@/lib/payment'
import PaymentWatcher from '@/components/PaymentWatcher'
import CopyText from '@/components/CopyText'
import { cancelPremiumOrder, subscribePremium } from './actions'
import PromoBanner from '@/components/PromoBanner'
import { cleanCode } from '@/lib/promotions'
import PlanTable from '@/components/PlanTable'
import { PLAN_HIGHLIGHTS } from '@/lib/features'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Nâng cấp gói: Miễn phí và Pro',
  description: 'So sánh gói Miễn phí và gói Pro của OpenCosmetic: công thức do ban biên tập soạn, công cụ tối ưu, học từ phản hồi da, pháp lý.',
  alternates: { canonical: '/nang-cap' },
}

type Plan = { id: string; name_vi: string; months: number; price_vnd: number; tier: string }
type Order = { id: string; plan_id: string; months: number; price_vnd: number; payment_code: string; status: string; created_at: string; paid_at: string | null; discount_vnd?: number; discount_label?: string | null }
type Quote = { plan_id: string; price_vnd: number; discount_vnd: number; label: string | null; error: string | null }
const ORDER_STATUS: Record<string, string> = { pending: 'Chờ thanh toán', paid: 'Đã kích hoạt', cancelled: 'Đã huỷ' }

export default async function UpgradePage({ searchParams }: { searchParams: Promise<{ ma?: string; don?: string }> }) {
  const { ma: raw, don } = await searchParams
  const code = cleanCode(typeof raw === 'string' ? raw : '')
  const { supabase, user, isStaff, isPremium, premiumUntil } = await getViewer()
  const [{ data: plans }, { data: orders }, { data: quoteRows }, { data: businessRow }] = await Promise.all([
    supabase.from('premium_plans').select('id, name_vi, months, price_vnd, tier').eq('active', true).order('position'),
    user
      ? supabase.from('premium_orders').select('*')
          .eq('member_id', user.id).order('created_at', { ascending: false }).limit(10)
      : Promise.resolve({ data: [] }),
    user ? supabase.rpc('quote_premium', { p_code: code || null }) : Promise.resolve({ data: [] }),
    user ? supabase.rpc('my_business_until') : Promise.resolve({ data: null }),
  ])
  const quotes = new Map(((quoteRows ?? []) as Quote[]).map((q) => [q.plan_id, q]))
  const applied = [...quotes.values()].some((q) => !q.error)
  const here = `/nang-cap${code ? `?ma=${code}` : ''}#goi`
  const loginHref = `/login?next=${encodeURIComponent(here)}`
  const planList = (plans ?? []) as Plan[]
  const orderList = (orders ?? []) as Order[]
  const planName = new Map(planList.map((p) => [p.id, p.name_vi]))
  const pending = orderList.filter((o) => o.status === 'pending')
  // Đơn vừa tạo: mở hộp mã QR
  const fresh = pending.find((o) => o.id === don)
  const until = premiumUntil ? new Date(premiumUntil) : null
  const active = isPremium && !isStaff

  const businessUntil = businessRow as string | null
  const business = isFuture(businessUntil)
  const proPlans = planList.filter((p) => p.tier !== 'business')
  const businessPlans = planList.filter((p) => p.tier === 'business')
  const cheapest = (list: Plan[]) => list.reduce<Plan | null>((b, p) => (!b || p.price_vnd / p.months < b.price_vnd / b.months ? p : b), null)
  const bestPlan = cheapest(proPlans)
  const bestBusiness = cheapest(businessPlans)

  const priceGrid = (list: Plan[], renew: boolean) => {
    const best = cheapest(list)
    return (
          <div className="price-grid">
            {list.map((p) => {
              const q = quotes.get(p.id)
              const pay = q?.price_vnd ?? p.price_vnd
              return (
              <div key={p.id} className={`price-card${best?.id === p.id && list.length > 1 ? ' best' : ''}`}>
                {best?.id === p.id && list.length > 1 && <span className="price-flag">Tiết kiệm nhất</span>}
                <strong className="price-name">{p.name_vi}</strong>
                <div className="price-value">{formatVnd(pay)}</div>
                {q && q.discount_vnd > 0 && (
                  <p className="price-off small"><s className="muted"><span className="sr-only">Giá gốc </span>{formatVnd(p.price_vnd)}</s> <span className="chip mint">{q.label}, giảm {formatVnd(q.discount_vnd)}</span></p>
                )}
                {applied && q?.error && <p className="small muted">{q.error}.</p>}
                <p className="muted small">{p.months > 1 ? `≈ ${formatVnd(Math.round(pay / p.months))} / tháng` : 'Gia hạn theo tháng'}</p>
                {user ? (
                  <form action={subscribePremium}>
                    <input type="hidden" name="plan_id" value={p.id} />
                    {code && q && !q.error && <input type="hidden" name="code" value={code} />}
                    <button className={`btn pill${best?.id === p.id ? '' : ' secondary'}`} type="submit">{renew ? 'Gia hạn' : 'Nâng cấp'}</button>
                  </form>
                ) : (
                  <Link className="btn pill secondary" href={loginHref}>Đăng nhập để nâng cấp</Link>
                )}
              </div>
              )
            })}
          </div>
    )
  }

  return (
    <>
      <Flash />
      <header className="page-head premium-head">
        <span className="chip ai doc-eyebrow"><Icon name="auto_awesome" /> Nâng cấp gói</span>
        <h1>{bestBusiness ? 'Miễn phí, Pro hay Business?' : 'Miễn phí hay Pro?'}</h1>
        <p className="lead">
          Gói Miễn phí đủ để học, tự phối và làm mỹ phẩm an toàn. Gói Pro thêm công thức do ban biên tập soạn và các công cụ nâng cao
          cho người làm thường xuyên.{bestBusiness && ' Gói Business dành cho cửa hàng muốn chạy khuyến mãi và tiếp thị liên kết.'}
        </p>
      </header>

      {user && (isStaff || until) && (
        <div className={`status-card${active || isStaff ? ' on' : ''}`}>
          <Icon name={active || isStaff ? 'verified' : 'payments'} />
          <div>
            {isStaff
              ? 'Bạn thuộc ban quản trị nên xem được đầy đủ mọi công thức Pro.'
              : active
                ? <>Gói Pro của bạn còn hạn đến <strong>{until!.toLocaleDateString('vi-VN')}</strong>. Gia hạn bất cứ lúc nào, thời gian được cộng dồn.</>
                : until
                  ? <>Gói Pro của bạn đã hết hạn ngày {until.toLocaleDateString('vi-VN')}.</>
                  : 'Bạn chưa có gói Pro.'}
          </div>
        </div>
      )}

      <PromoBanner always />

      <section id="cac-goi" className="plan-duo" aria-label="Các gói">
        <div className="card plan-card">
          <div className="plan-card-head">
            <h2>Miễn phí</h2>
            <div className="plan-price">0 đ <span className="small muted">mãi mãi</span></div>
            <p className="small muted mt-0">Cho mọi người. Đăng nhập để lưu công thức, hồ sơ da và xưởng của bạn.</p>
          </div>
          <ul className="plan-feats">
            {PLAN_HIGHLIGHTS.free.map((h) => <li key={h.title}><Icon name="check_circle" /><span><strong>{h.title}</strong>: {h.text}</span></li>)}
          </ul>
          <div className="plan-cta">
            {!user
              ? <Link className="btn pill secondary" href="/login?next=/nang-cap">Tạo tài khoản miễn phí</Link>
              : isPremium
                ? <span className="chip">Luôn có sẵn trong gói Pro</span>
                : <span className="chip mint"><Icon name="check_circle" /> Gói hiện tại của bạn</span>}
          </div>
        </div>
        <div className="card plan-card pro">
          <span className="price-flag">Đầy đủ nhất</span>
          <div className="plan-card-head">
            <h2>Pro <span aria-hidden="true">✦</span></h2>
            <div className="plan-price">
              {bestPlan ? <>từ {formatVnd(Math.round(bestPlan.price_vnd / bestPlan.months))} <span className="small muted">/ tháng</span></> : <span className="small muted">Chưa mở bán</span>}
            </div>
            <p className="small muted mt-0">Mọi thứ trong gói Miễn phí, thêm:</p>
          </div>
          <ul className="plan-feats">
            {PLAN_HIGHLIGHTS.pro.map((h) => <li key={h.title}><Icon name="auto_awesome" /><span><strong>{h.title}</strong>: {h.text}</span></li>)}
          </ul>
          <div className="plan-cta">
            {active
              ? <span className="chip mint"><Icon name="verified" /> Gói hiện tại, còn hạn đến {until!.toLocaleDateString('vi-VN')}</span>
              : isStaff
                ? <span className="chip mint"><Icon name="verified" /> Ban quản trị dùng đầy đủ</span>
                : <a className="btn pill" href="#goi">Nâng cấp Pro</a>}
          </div>
        </div>
        {bestBusiness && (
          <div className="card plan-card">
            <div className="plan-card-head">
              <h2>Business</h2>
              <div className="plan-price">từ {formatVnd(Math.round(bestBusiness.price_vnd / bestBusiness.months))} <span className="small muted">/ tháng</span></div>
              <p className="small muted mt-0">Cho cửa hàng. Mọi thứ trong gói Pro, thêm:</p>
            </div>
            <ul className="plan-feats">
              {PLAN_HIGHLIGHTS.business.map((h) => <li key={h.title}><Icon name="storefront" /><span><strong>{h.title}</strong>: {h.text}</span></li>)}
            </ul>
            <div className="plan-cta">
              {business || isStaff
                ? <Link className="btn pill secondary" href="/my/cua-hang">Quản lý cửa hàng</Link>
                : <a className="btn pill secondary" href="#business">Chọn Business</a>}
            </div>
          </div>
        )}
      </section>

      <section id="goi" className="premium-section">
        <div className="section-head"><h2>{active ? 'Gia hạn gói Pro' : 'Chọn thời hạn gói Pro'}</h2></div>
        <form className="promo-form" method="get" action="/nang-cap#goi">
          <label className="field"><span>Mã giảm giá hoặc mã giới thiệu</span>
            <input name="ma" defaultValue={code} maxLength={24} autoComplete="off" autoCapitalize="characters" placeholder="Nhập mã nếu có" />
          </label>
          <button className="btn secondary pill" type="submit">Áp dụng</button>
          {code && <Link className="small" href="/nang-cap#goi">Bỏ mã</Link>}
        </form>
        {raw && !code && <p className="error" role="alert">Mã gồm 4 đến 20 chữ không dấu hoặc số.</p>}
        {code && !user && <p className="notice small">Mã {code} sẽ được kiểm tra sau khi bạn <Link href={loginHref}>đăng nhập</Link>.</p>}
        {code && user && !applied && quotes.size > 0 && <p className="error" role="alert">{[...quotes.values()][0].error}.</p>}
        <div>
          {priceGrid(proPlans, active)}
        </div>
        <p className="small muted">
          {autoConfirm()
            ? 'Thanh toán bằng chuyển khoản ngân hàng qua mã QR; gói tự kích hoạt khi tiền về.'
            : 'Thanh toán bằng chuyển khoản ngân hàng; ban quản trị xác nhận khi nhận được tiền (thường trong một ngày làm việc).'}
          {' '}Công thức Pro dùng theo điều khoản “{PREMIUM_LICENSE_NAME}”: tự làm cho bản thân, không chia sẻ lại công thức.
        </p>
      </section>

      {businessPlans.length > 0 && (
        <section id="business" className="premium-section">
          <div className="section-head"><h2>{business ? 'Gia hạn gói Business' : 'Chọn thời hạn gói Business'}</h2></div>
          {business && <p className="small muted">Gói Business của bạn còn hạn đến {new Date(businessUntil!).toLocaleDateString('vi-VN')}, thời gian được cộng dồn.</p>}
          {priceGrid(businessPlans, business)}
          <p className="small muted">Gói Business cộng cả hạn Pro. Mã giảm giá ở trên cũng áp dụng nếu mã dùng được cho gói này.</p>
        </section>
      )}

      <section id="so-sanh" className="premium-section">
        <div className="section-head"><h2>So sánh chi tiết</h2></div>
        <p className="small muted">Phần lõi (thư viện công thức mở, phòng pha chế, gợi ý theo làn da, mua và chia sẻ nguyên liệu, xưởng của tôi) miễn phí cho mọi người. Gói Pro thêm nội dung do ban biên tập soạn và công cụ pháp lý.</p>
        <PlanTable />
      </section>

      {user && orderList.length > 0 && (
        <section id="don" className="premium-section">
          <div className="section-head"><h2>Đơn đăng ký của bạn</h2><span className="count-pill">{orderList.length}</span></div>
          {autoConfirm() && (
            <PaymentWatcher
              table="premium_orders"
              orders={orderList.map((o) => ({ id: o.id, state: o.status === 'pending' || o.status === 'paid' ? o.status : 'other' }))}
              done="Đã nhận tiền, gói của bạn đã kích hoạt."
              popupFor={fresh?.id}
              popup={fresh && (
                <>
                  <h2>{planName.get(fresh.plan_id) ?? 'Nâng cấp gói'}</h2>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="pay-qr" src={vietQrUrl(fresh.price_vnd, fresh.payment_code)} alt={`Mã QR chuyển khoản ${formatVnd(fresh.price_vnd)}`} width={260} height={260} />
                  <strong className="pay-sum">{formatVnd(fresh.price_vnd)}</strong>
                  <dl className="kv pay-kv">
                    <dt>Số tài khoản</dt><dd><CopyText text={PAYMENT.accountNo} /></dd>
                    <dt>Nội dung</dt><dd><CopyText text={transferMemo(fresh.payment_code)} /></dd>
                  </dl>
                </>
              )}
            />
          )}
          {pending.map((o) => (
            <div key={o.id} className="card pay-card">
              {paymentConfigured() && (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="pay-qr" src={vietQrUrl(o.price_vnd, o.payment_code)} alt={`Mã QR chuyển khoản ${formatVnd(o.price_vnd)}`} width={220} height={220} />
              )}
              <div className="pay-main">
                <span className="chip">Chờ thanh toán</span>
                <h3>{planName.get(o.plan_id) ?? o.plan_id}: chuyển {formatVnd(o.price_vnd)}</h3>
                {!!o.discount_vnd && <p className="small m-0">{o.discount_label}: đã giảm {formatVnd(o.discount_vnd)}</p>}
                {paymentConfigured() ? (
                  <dl className="kv pay-kv">
                    <dt>Số tài khoản</dt><dd><strong>{PAYMENT.accountNo}</strong>{PAYMENT.accountName && <> ({PAYMENT.accountName})</>}</dd>
                    <dt>Số tiền</dt><dd><strong>{formatVnd(o.price_vnd)}</strong></dd>
                    <dt>Nội dung</dt><dd><code>{transferMemo(o.payment_code)}</code></dd>
                  </dl>
                ) : (
                  <p className="small">Ban quản trị sẽ gửi thông tin chuyển khoản. Khi chuyển, ghi nội dung <code>{o.payment_code}</code>.</p>
                )}
                <p className="small muted">
                  Quét mã bằng ứng dụng ngân hàng, hoặc chuyển tay với đúng số tiền và nội dung trên.
                  {autoConfirm() && ' Gói tự kích hoạt trong khoảng một phút sau khi tiền về, trang này tự cập nhật.'}
                </p>
                <form action={cancelPremiumOrder}>
                  <input type="hidden" name="id" value={o.id} />
                  <button className="btn secondary pill small-btn danger-btn" type="submit">Huỷ đơn này</button>
                </form>
              </div>
            </div>
          ))}
          <div className="table-wrap data-table">
            <table>
              <thead><tr><th>Ngày</th><th>Gói</th><th className="num">Số tiền</th><th>Nội dung CK</th><th>Trạng thái</th></tr></thead>
              <tbody>
                {orderList.map((o) => (
                  <tr key={o.id}>
                    <td className="mono small">{new Date(o.created_at).toLocaleDateString('vi-VN')}</td>
                    <td>{planName.get(o.plan_id) ?? `${o.months} tháng`}</td>
                    <td className="num">{formatVnd(o.price_vnd)}{!!o.discount_vnd && <div className="small muted">giảm {formatVnd(o.discount_vnd)}</div>}</td>
                    <td><code>{o.payment_code}</code></td>
                    <td><span className={`chip${o.status === 'paid' ? ' mint' : ''}`}>{ORDER_STATUS[o.status] ?? o.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <div className="card tonal cta-strip">
        <Icon name="auto_awesome" />
        <p>Giới thiệu bạn bè dùng Pro để nhận hoa hồng, xem danh sách công thức Pro, bộ tiêu chuẩn biên soạn, hoặc đặt công thức thiết kế riêng theo hồ sơ da.</p>
        <Link className="btn pill secondary" href="/my/gioi-thieu">Giới thiệu</Link>
        <Link className="btn pill secondary" href="/?tab=pro">Công thức Pro</Link>
        <Link className="btn pill secondary" href="/?tab=pro&dat=1#dat-thiet-ke">Đặt thiết kế</Link>
      </div>
    </>
  )
}
