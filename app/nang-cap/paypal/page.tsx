import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import Link from '@/components/Link'
import { BackLink } from '@/components/NavIcon'
import PayPalCheckoutButton from '@/components/pay/PayPalCheckoutButton'
import { formatVnd, isFuture } from '@/lib/labels'
import { paypalClientId, paypalReady } from '@/lib/paypal'
import { PLAN_NAME, PLAN_SUCCESS, formatUsd, usdPrice, type Quote } from '@/lib/plans'
import { cleanCode } from '@/lib/promotions'
import { getViewer } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Thanh toán bằng PayPal', robots: { index: false } }

type Plan = { id: string; name_vi: string; months: number; price_vnd: number; price_usd?: number | null; tier: 'pro' | 'business' }

/** Trả tiền gói bằng PayPal. Liên kết tới đây dùng thẻ <a>: trang này có quy định tải script riêng, chỉ có hiệu lực khi mở trọn trang (next.config.ts). */
export default async function PayPalPage({ searchParams }: { searchParams: Promise<{ goi?: string; ma?: string }> }) {
  const { goi, ma } = await searchParams
  const code = cleanCode(typeof ma === 'string' ? ma : '')
  const { supabase, user, premiumUntil } = await getViewer()
  if (!user) redirect(`/login?next=${encodeURIComponent(`/nang-cap/paypal?${new URLSearchParams({ goi: String(goi ?? ''), ...(code ? { ma: code } : {}) })}`)}`)
  const [{ data }, { data: quotes }, { data: businessUntil }] = await Promise.all([
    supabase.from('premium_plans').select('*').eq('active', true).eq('id', String(goi ?? '')).maybeSingle(),
    supabase.rpc('quote_premium', { p_code: code || null }),
    supabase.rpc('my_business_until'),
  ])
  const plan = data as Plan | null
  if (!paypalReady() || !plan?.price_usd) redirect('/nang-cap#goi')
  // Cùng luật với create_premium_order: còn hạn gói nào thì không bán thêm gói đó
  if (isFuture(businessUntil as string | null) || (plan.tier !== 'business' && isFuture(premiumUntil))) redirect('/nang-cap#goi')

  const quote = ((quotes ?? []) as Quote[]).find((q) => q.plan_id === plan.id)
  const amount = usdPrice(plan.price_usd, plan.price_vnd, quote?.price_vnd ?? plan.price_vnd)
  const name = `${PLAN_NAME[plan.tier]} ${plan.months} tháng`
  return (
    <>
      <BackLink href="/nang-cap#goi" to="các gói" />
      <header className="page-head">
        <h1>Thanh toán bằng PayPal</h1>
        <p className="lead">Trả bằng ví PayPal hoặc thẻ quốc tế, tính bằng đô la Mỹ.</p>
      </header>
      <section className="card order-card paypal-card" aria-label="Đơn mua gói">
        <div className="order-main">
          <div><strong>{name}</strong>{quote?.discount_vnd ? <div className="small muted">{quote.label}, đã giảm {formatUsd(plan.price_usd - amount)}</div> : null}</div>
          <div className="order-total"><strong>{formatUsd(amount)}</strong></div>
        </div>
        {quote?.error && <p className="notice small m-0">{quote.error}.</p>}
        {!quote?.error && <PayPalCheckoutButton servicePackageId={plan.id} code={code || null} clientId={paypalClientId()} success={PLAN_SUCCESS[plan.tier]} />}
        <p className="small muted m-0">Trả một lần, không tự gia hạn. Gói là dịch vụ số nên không cần địa chỉ giao hàng.</p>
      </section>
      <p className="small paypal-alt">Có tài khoản ngân hàng ở Việt Nam? <Link href="/nang-cap#goi">Chuyển khoản VietQR</Link>, giá {formatVnd(quote?.price_vnd ?? plan.price_vnd)}.</p>
    </>
  )
}
