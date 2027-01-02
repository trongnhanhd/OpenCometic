import Link from '@/components/Link'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import Icon from '@/components/Icon'
import { formatVnd, isFuture } from '@/lib/labels'
import { autoConfirm, showCode } from '@/lib/payment'
import { ConfirmForm } from '@/components/admin/ConfirmDialog'
import PayButton from '@/components/pay/PayButton'
import PlanCards, { type PlanTier } from '@/components/pro/PlanCards'
import PlanTable from '@/components/PlanTable'
import PromoBanner from '@/components/PromoBanner'
import { PLAN_CAPS, PLAN_NAME, PLAN_SUCCESS, onSale, paypalHref, usdPrice, type LabelQuota, type Quote } from '@/lib/plans'
import RefundBox from '@/components/refund/RefundBox'
import { loadRefunds } from '@/lib/refunds'
import { paypalReady } from '@/lib/paypal'
import { bestQuotes, cleanCode, vnDate } from '@/lib/promotions'
import { cancelPremiumOrder } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Các gói Miễn phí, Pro và Business',
  description: 'So sánh ba gói của OpenCosmetic: Miễn phí để học và làm mẻ đầu tiên, Pro cho người pha đều, Business cho người bán hàng. Trả theo năm rẻ hơn theo tháng.',
  alternates: { canonical: '/nang-cap' },
}

type Plan = { id: string; months: number; price_vnd: number; tier: string; /** chưa đặt thì gói không bán qua PayPal */ price_usd?: number | null }
type Order = { id: string; plan_id: string; months: number; price_vnd: number; payment_code: string; status: string; created_at: string; code?: string | null; discount_vnd?: number; discount_label?: string | null; cancel_reason?: string | null }
const ORDER_STATUS: Record<string, string> = { pending: 'Chờ thanh toán', paid: 'Đã kích hoạt', cancelled: 'Đã huỷ' }

const FAQ: [string, string][] = [
  ['Gói có tự gia hạn, tự trừ tiền không?', 'Không. Bạn trả tiền từng lần. Hết hạn mà không gia hạn thì tài khoản về gói Miễn phí.'],
  ['Đang còn hạn thì mua thêm được không?', 'Gói đang dùng chỉ mua tiếp được sau khi hết hạn. Đang dùng Pro thì vẫn lên Business được bất cứ lúc nào.'],
  ['Hết hạn thì dữ liệu có mất không?', 'Không. Công thức, hồ sơ da và nhật ký mẻ vẫn còn. Bộ kit đang bán tạm ẩn, hồ sơ PIF chỉ xem được cho tới khi bạn gia hạn.'],
  ['Đang dùng Pro mà lên Business thì sao?', 'Business gồm mọi quyền của Pro. Hạn Pro còn lại không mất, thời gian mới được cộng thêm vào.'],
]

export default async function UpgradePage({ searchParams }: { searchParams: Promise<{ ma?: string; don?: string; ky?: string; huy?: string }> }) {
  const { ma: raw, don, ky, huy } = await searchParams
  const code = cleanCode(typeof raw === 'string' ? raw : '')
  const { supabase, user, isStaff, isPremium, premiumUntil } = await getViewer()
  const count = { count: 'exact', head: true } as const
  const none = Promise.resolve({ data: null, count: 0 })
  const [{ data: plans }, { data: orders }, { data: quoteRows }, auto, { data: businessRow }, { data: labelRow }, { count: skins }, { count: kits }, { count: pifs }, refunds] = await Promise.all([
    supabase.from('premium_plans').select('*').eq('active', true).order('months'),
    user ? supabase.from('premium_orders').select('*').eq('member_id', user.id).order('created_at', { ascending: false }).limit(10) : none,
    user && code ? supabase.rpc('quote_premium', { p_code: code }) : none,
    // Không gõ mã: tự chọn mã đang quảng bá có lợi nhất
    user && !code ? bestQuotes(supabase) : null,
    user ? supabase.rpc('my_business_until') : none,
    user ? supabase.rpc('my_label_quota') : none,
    user ? supabase.from('skin_profiles').select('id', count).eq('user_id', user.id) : none,
    user ? supabase.from('recipe_kits').select('id', count).eq('seller_id', user.id).eq('status', 'open') : none,
    user ? supabase.from('pif_dossiers').select('id', count).eq('owner_id', user.id) : none,
    user ? loadRefunds(supabase) : null,
  ])
  const quoteList = (quoteRows ?? []) as Quote[]
  const quotes = auto ?? new Map(quoteList.map((q) => [q.plan_id, { ...q, code: q.error ? null : code }]))
  const applied = quoteList.some((q) => !q.error)
  const planList = (plans ?? []) as Plan[]
  const orderList = (orders ?? []) as Order[]
  const pending = orderList.filter((o) => o.status === 'pending')
  const history = orderList.filter((o) => o.status !== 'pending')
  const planOf = new Map(planList.map((p) => [p.id, p]))
  const paypal = paypalReady()
  const usdOf = (p: Plan | undefined) => (paypal && p?.price_usd) || null
  const nameOf = (o: Order) => `${o.plan_id.startsWith('business') || planOf.get(o.plan_id)?.tier === 'business' ? PLAN_NAME.business : PLAN_NAME.pro} ${o.months} tháng`

  const businessUntil = businessRow as string | null
  const business = isFuture(businessUntil)
  // Tính theo gói đã mua, nên ban quản trị có mua gói cũng thấy gói của mình
  const pro = isFuture(premiumUntil)
  const tierOf = (key: 'pro' | 'business'): PlanTier => ({
    key,
    included: key === 'pro' && business,
    until: key === 'business' ? (business ? vnDate(businessUntil!) : null) : pro && !business ? vnDate(premiumUntil!) : null,
    options: planList.filter((p) => (p.tier === 'business') === (key === 'business')).map((p) => {
      const q = quotes.get(p.id)
      return { id: p.id, months: p.months, list: p.price_vnd, price: q?.price_vnd ?? p.price_vnd, promo: q?.discount_vnd ? q.label : null, error: applied ? (q?.error ?? null) : null, code: q?.code || null, usd: usdOf(p) && usdPrice(usdOf(p)!, p.price_vnd, q?.price_vnd ?? p.price_vnd) }
    }),
  })
  const tiers = [tierOf('pro'), tierOf('business')].filter((t) => t.options.length > 0 || !!t.until)
  const selling = tiers.some(onSale)
  // Đơn còn chờ của gói đang có thì không mời trả tiền nữa
  const owned = (o: Order) => business || (pro && planOf.get(o.plan_id)?.tier !== 'business' && !o.plan_id.startsWith('business'))
  // Đã có bộ kit hoặc đã là Pro thì bước tiếp theo hợp lý là Business
  const suggest = business || isStaff ? null : (pro || (kits ?? 0) > 0) && tiers.some((t) => t.key === 'business') ? 'business' : 'pro'
  const quota = labelRow as LabelQuota | null
  const used = Math.min(quota?.used ?? 0, quota?.limit ?? Infinity)

  return (
    <>
      <Flash />
      <header className="page-head plan-head">
        <h1>Chọn gói hợp với bạn</h1>
        <p className="lead">Bắt đầu miễn phí. Lên Pro khi pha đều, lên Business khi bán hàng.</p>
        {user && (
          <p className="small muted m-0">
            {isStaff ? 'Bạn thuộc ban quản trị nên dùng được mọi tính năng.'
              : business ? <>Bạn đang dùng <strong>Business</strong>.</>
                : pro ? <>Bạn đang dùng <strong>Pro</strong>: hôm nay {used}/{PLAN_CAPS.labels.pro} lượt phân tích, bán {kits ?? 0}/{PLAN_CAPS.kits.pro} bộ kit, {pifs ?? 0}/{PLAN_CAPS.pif.pro} hồ sơ PIF.</>
                  : <>Bạn đang dùng gói <strong>Miễn phí</strong>: hôm nay đã phân tích {used}/{PLAN_CAPS.labels.free} nhãn, có {skins ?? 0}/{PLAN_CAPS.skin.free} hồ sơ da.</>}
          </p>
        )}
      </header>

      {pending.length > 0 && (
        <section id="don" className="plan-section" aria-label="Đơn chờ thanh toán">
          {pending.map((o) => {
            const shop = planOf.get(o.plan_id)?.tier === 'business'
            return (
              <div key={o.id} className="card order-card mb-m">
                <div className="order-top"><div><strong>{showCode(o.payment_code)}</strong><div className="small muted">{nameOf(o)}</div></div><span className="chip">Chờ thanh toán</span></div>
                <div className="order-main"><p className="small m-0">{owned(o) ? 'Gói của bạn đang còn hạn nên không cần trả đơn này.' : o.discount_vnd ? `${o.discount_label}, đã giảm ${formatVnd(o.discount_vnd)}.` : autoConfirm() ? 'Gói tự kích hoạt khi tiền về.' : 'Ban quản trị kích hoạt khi nhận được tiền.'}</p><div className="order-total"><strong>{formatVnd(o.price_vnd)}</strong></div></div>
                <div className="row-actions">
                  {!owned(o) && <PayButton small code={o.payment_code} amount={o.price_vnd} openNow={o.id === don} title={nameOf(o)}
                    success={PLAN_SUCCESS[shop ? 'business' : 'pro']} />}
                  {!owned(o) && usdOf(planOf.get(o.plan_id)) && <a className="btn secondary small" href={paypalHref(o.plan_id, o.code)}>Trả bằng PayPal</a>}
                  <ConfirmForm action={cancelPremiumOrder} ask={{ title: `Huỷ đơn ${showCode(o.payment_code)}?`, text: 'Nếu bạn đã chuyển khoản, đừng huỷ. Hãy gửi ảnh biên lai trong hộp thanh toán.', yes: 'Huỷ đơn', danger: true }}>
                    <input type="hidden" name="id" value={o.id} />
                    <button className="btn secondary danger small" type="submit">Huỷ đơn</button>
                  </ConfirmForm>
                </div>
              </div>
            )
          })}
        </section>
      )}

      {/* Mã đã trừ thẳng vào giá trên thẻ thì khỏi mời dùng mã nữa */}
      {!user && !code && <PromoBanner always />}

      <section id="goi" className="plan-section" aria-label="Các gói">
        {tiers.length > 0
          ? <PlanCards key={`${code}-${ky ?? ''}`} tiers={tiers} startCycle={Number(ky) || null} loggedIn={!!user} code={code} suggest={suggest} free={!!user && !isPremium && !isStaff} />
          : <p className="notice">Các gói trả phí đang tạm ngừng bán.</p>}
        {selling && <p className="small muted plan-note">
          Chuyển khoản bằng mã VietQR, {autoConfirm() ? 'gói tự kích hoạt khi tiền về' : 'ban quản trị kích hoạt khi nhận được tiền'}.
          {planList.some(usdOf) && ' Ở nước ngoài thì trả bằng PayPal hoặc thẻ quốc tế.'}
          {' '}Công thức Pro để tự làm cho bản thân, <Link href="/terms#cong-thuc-premium-va-doc-quyen">không chia sẻ lại</Link>.
        </p>}
        {selling && <details className="plan-code" open={!!raw}>
          <summary className="small">Có mã giảm giá hoặc mã giới thiệu?</summary>
          <form className="promo-form" method="get" action="/nang-cap#goi">
            <label className="field"><span className="sr-only">Mã giảm giá hoặc mã giới thiệu</span>
              <input name="ma" defaultValue={code} maxLength={24} autoComplete="off" autoCapitalize="characters" placeholder="Nhập mã" />
            </label>
            <button className="btn secondary" type="submit">Áp dụng</button>
            {code && <Link className="small" href="/nang-cap#goi">Bỏ mã</Link>}
          </form>
          {raw && !code && <p className="error" role="alert">Mã gồm 4 đến 20 chữ không dấu hoặc số.</p>}
          {code && !user && <p className="notice small">Mã {code} được kiểm tra sau khi bạn đăng nhập.</p>}
          {code && user && !applied && quoteList.length > 0 && <p className="error" role="alert">{quoteList[0].error}.</p>}
        </details>}
      </section>

      <details id="so-sanh" className="plan-section plan-compare">
        <summary className="btn secondary">So sánh chi tiết ba gói</summary>
        <PlanTable />
      </details>

      <section className="plan-section plan-faq">
        <h2>Câu hỏi thường gặp</h2>
        {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
      </section>

      {history.length > 0 && (
        <details id={pending.length ? undefined : 'don'} className="plan-section plan-history" open={!!huy}>
          <summary>Đơn đã xử lý ({history.length})</summary>
          <ul className="link-rows small">
            {history.map((o) => (
              <li key={o.id}>
                <span>{nameOf(o)}<span className="muted"> · {vnDate(o.created_at)} · {showCode(o.payment_code)}</span></span>
                <span>{formatVnd(o.price_vnd)} <span className={`chip${o.status === 'paid' ? ' mint' : ''}`}>{ORDER_STATUS[o.status] ?? o.status}</span></span>
                {o.cancel_reason && <span className="muted">Lý do huỷ: {o.cancel_reason}</span>}
                <RefundBox refund={refunds?.get(o.payment_code)} open={huy === o.payment_code} />
              </li>
            ))}
          </ul>
        </details>
      )}

      <p className="small plan-note"><Icon name="share" /> <Link href="/my/gioi-thieu">Giới thiệu bạn bè dùng Pro để nhận hoa hồng</Link></p>
    </>
  )
}
