import type { Metadata } from 'next'
import { headers } from 'next/headers'
import AdConsent from '@/components/campaign/AdConsent'
import Gift from '@/components/campaign/Gift'
import LeadForm from '@/components/campaign/LeadForm'
import NextSteps, { type YearPlan } from '@/components/campaign/NextSteps'
import Icon from '@/components/Icon'
import JsonLd from '@/components/JsonLd'
import Link from '@/components/Link'
import { CAMPAIGN_PATH, FAQ, SAMPLE_SLUG, SEGMENTS, arrivalOf, cleanAnswers, isSegment, segmentFromLink, zaloHref } from '@/lib/campaign'
import { loadCampaignSettings, loadFormulaCards, loadGift } from '@/lib/campaign-load'
import { planDeal } from '@/lib/plans'
import { bestQuotes, loadPromos, promoLine } from '@/lib/promotions'
import { getViewer } from '@/lib/supabase/server'
import { SITE_URL } from '@/lib/supabase/env'
import { sourceOf } from '@/lib/ux-events'

export const dynamic = 'force-dynamic'
const TITLE = 'Nhận công thức mỹ phẩm hợp với bạn, miễn phí'
const DESCRIPTION = 'Trả lời vài câu, xem ngay một công thức mỹ phẩm có đủ tỷ lệ từng chất, số gam cho một mẻ nhỏ và cách làm. Miễn phí, không cần thẻ.'
export const metadata: Metadata = {
  title: TITLE, description: DESCRIPTION, alternates: { canonical: CAMPAIGN_PATH },
  openGraph: { title: TITLE, description: DESCRIPTION, url: CAMPAIGN_PATH },
}

type Search = { nhom?: string; /** câu trả lời ghi sẵn, theo khoá của từng câu hỏi */ da?: string; sp?: string; xong?: string; utm_source?: string; utm_campaign?: string; ttclid?: string; fbclid?: string; gclid?: string }

async function yearPlan(): Promise<YearPlan | null> {
  const { supabase, user } = await getViewer()
  const [{ data }, quotes, promos] = await Promise.all([
    supabase.from('premium_plans').select('id, months, price_vnd, tier').eq('active', true).neq('tier', 'business').in('months', [1, 12]), user ? bestQuotes(supabase) : null, loadPromos(),
  ])
  const of = (n: number) => data?.find((p) => p.months === n)
  const year = of(12), month = of(1)
  const q = year && quotes?.get(year.id)
  return year ? { price: q?.price_vnd ?? year.price_vnd, list: year.price_vnd, promo: user ? (q?.discount_vnd ? q.label : null) : promoLine(promos), months: 12, pct: planDeal(month && { list: month.price_vnd, months: 1 }, { list: year.price_vnd, months: 12 })?.pct ?? 0 } : null
}

export default async function CampaignPage({ searchParams }: { searchParams: Promise<Search> }) {
  const [sp, h, { supabase, user, profile, isPremium }] = await Promise.all([searchParams, headers(), getViewer()])
  const [cards, sample, settings, plan, { data: mine }] = await Promise.all([
    loadFormulaCards(), loadGift(SAMPLE_SLUG), loadCampaignSettings(), yearPlan(),
    user ? supabase.from('campaign_leads').select('segment, answers, formula, name').eq('user_id', user.id).order('created_at', { ascending: false }).limit(1).maybeSingle() : { data: null },
  ])
  const segment = segmentFromLink(sp.nhom)
  const preset = segment ? cleanAnswers(segment, sp).answers : {}
  const query = new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (typeof v === 'string' ? [[k, v]] : [])))
  const arrival = arrivalOf(sourceOf(h.get('referer') ?? '', new URL(SITE_URL).hostname, `?${query}`, h.get('user-agent') ?? ''))
  // Bấm liên kết trong thư thay vì gõ mã: trang mở lại từ đầu, nên hiện luôn công thức vừa nhận
  const got = sp.xong && mine && isSegment(mine.segment) ? { segment: mine.segment, name: mine.name as string, skin: (mine.answers as { da?: string }).da, gift: await loadGift(mine.formula, SEGMENTS.personal_user.questions[0].options.find((o) => o.code === (mine.answers as { da?: string }).da && o.code !== 'chua-ro')?.code) } : null
  const zaloLine = settings.zalo && <a className="btn secondary pill" href={zaloHref(settings.zalo)} target="_blank" rel="noopener"><Icon name="chat_bubble_outline" /> Nhắn Zalo</a>

  if (got?.gift) {
    return (
      <div className="cp-page">
        <div className="cp-result" id="cong-thuc">
          <h1>Công thức của {got.name} đây</h1>
          <p className="ok cp-done m-0" role="status"><Icon name="check_circle" /> <span>Đã giữ công thức trong tài khoản {user!.email}. Xem lại ở trang <Link href="/my">Của tôi</Link>.</span></p>
          <Gift gift={got.gift} skin={got.skin} />
          <NextSteps segment={got.segment} plan={plan} zalo={settings.zalo} premium={isPremium} verified />
          <p className="small"><Link href={CAMPAIGN_PATH}>Nhận công thức khác</Link></p>
        </div>
      </div>
    )
  }
  const example = sample && (
    <section aria-labelledby="vi-du" className="cp-before">
      <h2 id="vi-du">Bạn sẽ nhận được như thế này</h2>
      <details className="cp-sample" open={arrival.sample}>
        <summary>{sample.name}: {sample.count} chất, {sample.steps.length} bước</summary>
        <Gift gift={sample} />
      </details>
    </section>
  )
  return (
    <div className="cp-page">
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } })) }} />
      <header className="cp-hero cp-before">
        <h1>{segment ? SEGMENTS[segment].title : TITLE}</h1>
        <p className="lead">{arrival.lead}</p>
        {arrival.zalo && zaloLine}
      </header>
      <LeadForm segment={segment} preset={preset} cards={cards} plan={plan} zalo={settings.zalo} premium={isPremium} account={user?.email ? { email: user.email, name: profile?.display_name ?? '' } : null} />
      {settings.tiktok_pixel && <AdConsent pixel={settings.tiktok_pixel} />}
      <ul className="cp-facts cp-before">
        <li><Icon name="science" /> <span><strong>Đủ tỷ lệ và số gam</strong> cho một mẻ nhỏ, kèm từng bước làm</span></li>
        <li><Icon name="verified" /> <span><strong>Đã đối chiếu giới hạn</strong> dùng của từng chất và ghi rõ điều cần tránh</span></li>
        <li><Icon name="payments" /> <span><strong>Miễn phí</strong>, không cần thẻ, không cần tải ứng dụng</span></li>
      </ul>
      {example}
      <section aria-labelledby="hoi-dap" className="cp-faq">
        <h2 id="hoi-dap">Câu hỏi thường gặp</h2>
        {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
      </section>
      <div className="cp-end cp-before">
        <a className="btn pill" href="#nhan">Nhận công thức của tôi</a>
        {!arrival.zalo && zaloLine}
      </div>
    </div>
  )
}
