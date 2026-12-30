import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import NextSteps from '@/components/campaign/NextSteps'
import Flash from '@/components/Flash'
import Icon from '@/components/Icon'
import Link from '@/components/Link'
import ClientDesk from '@/components/workspace/ClientDesk'
import MakerDesk from '@/components/workspace/MakerDesk'
import { CAMPAIGN_PATH, MAKER_DESK, SEGMENTS, WORKSPACE_PATH, campaignHref, isClient, segmentFromLink, type Answers } from '@/lib/campaign'
import { loadCampaignSettings, loadYearPlan } from '@/lib/campaign-load'
import { GENTLE_PATH, gentleBySlug } from '@/lib/gentle-list'
import { getViewer } from '@/lib/supabase/server'
import { CLIENT_DESK, makerFromAnswers, type Workspace } from '@/lib/workspace'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Bàn làm việc', robots: { index: false } }

type Lead = { segment: string; answers: Answers; formula: string | null; name: string; phone: string | null }

/** Nơi khách từ phễu quay lại: công thức đã nhận, yêu cầu công thức riêng, việc nên làm tiếp. Chuyên gia, xưởng có phần riêng ở ?vai=chuyen-gia. */
export default async function WorkspacePage({ searchParams }: { searchParams: Promise<{ vai?: string; nhom?: string }> }) {
  const [sp, { supabase, user, isPremium }] = await Promise.all([searchParams, getViewer()])
  const wantsMaker = sp.vai === 'chuyen-gia'
  if (!user) redirect(`/login?next=${encodeURIComponent(wantsMaker ? MAKER_DESK : WORKSPACE_PATH)}`)
  const [{ data, error }, { data: leadRows }] = await Promise.all([
    supabase.rpc('workspace'), supabase.from('campaign_leads').select('segment, answers, formula, name, phone').eq('user_id', user.id).order('created_at', { ascending: false }).limit(20),
  ])
  if (error || !data) {
    console.error(`workspace: ${error?.message}`)
    return <><header className="page-head"><h1>Bàn làm việc</h1></header><p className="error">Chưa mở được bàn làm việc. Tải lại trang để thử lại.</p></>
  }
  const ws = data as Workspace
  const leads = (leadRows ?? []) as Lead[]
  const mine = leads.find((l) => isClient(l.segment)), applied = leads.find((l) => l.segment === 'maker')
  const isMaker = !!ws.maker || !!applied
  // Chưa là khách ở phễu nhưng có hồ sơ chuyên gia thì mở thẳng phần chuyên gia
  const maker = wantsMaker || (isMaker && !mine)
  const segment = isClient(mine?.segment) ? mine.segment : null

  const [settings, plan, { data: recipes }] = await Promise.all([
    loadCampaignSettings(), !maker && segment && !isPremium ? loadYearPlan(supabase) : null,
    maker && ws.sent.some((x) => x.client) ? supabase.from('recipes').select('id, title_vi').eq('author_id', user.id).order('updated_at', { ascending: false }).limit(200) : { data: [] },
  ])
  const formulas = [...new Set(leads.flatMap((l) => l.formula ?? []))].flatMap((slug) => gentleBySlug(slug) ?? [])
  return (
    <div className="cp-page ws">
      <header className="cp-hero">
        <h1>Bàn làm việc</h1>
        <p className="lead">{maker ? 'Hồ sơ của bạn, yêu cầu của khách đang chờ, và các đề xuất bạn đã gửi.' : segment ? CLIENT_DESK[segment].lead : 'Nơi giữ công thức bạn đã nhận và yêu cầu công thức riêng.'}</p>
      </header>
      <div id="thong-bao"><Flash /></div>
      {isMaker && mine && (
        <nav className="ux-filter" aria-label="Vai của bạn"><span className="segmented">
          <Link href={WORKSPACE_PATH} aria-current={!maker ? 'true' : undefined}>Yêu cầu của tôi</Link><Link href={MAKER_DESK} aria-current={maker ? 'true' : undefined}>Nhận yêu cầu</Link>
        </span></nav>
      )}
      {maker ? (
        <MakerDesk data={ws} draft={applied ? { ...makerFromAnswers(applied.answers), name: applied.name, phone: applied.phone ?? '' } : {}} only={segmentFromLink(sp.nhom) ?? undefined} recipes={recipes ?? []} />
      ) : segment ? (
        <>
          <ClientDesk segment={segment} orders={ws.orders} makers={ws.makers} premium={isPremium} phone={mine?.phone ?? null} />
          {formulas.length > 0 && (
            <section className="ws-part" aria-labelledby="da-nhan">
              <h2 id="da-nhan">Công thức đã nhận</h2>
              <ul className="ws-got">{formulas.map((g) => <li key={g.slug}><Link className="card cp-free" href={`${GENTLE_PATH}/${g.slug}`}><strong>{g.name} <Icon name="arrow_forward" /></strong><span className="small muted">Mẻ {g.batch} g, đủ số gam và từng bước</span></Link></li>)}</ul>
              <p className="small m-0"><Link href={CAMPAIGN_PATH}>Nhận công thức khác</Link></p>
            </section>
          )}
          <NextSteps segment={segment} plan={plan} zalo={settings.zalo} premium={isPremium} desk />
          {!isMaker && <p className="small m-0">Bạn là chuyên gia hoặc xưởng? <Link href={campaignHref('maker')}>Đăng ký nhận yêu cầu của khách</Link></p>}
        </>
      ) : (
        <div className="cp-next-more">
          <Link className="card cp-free" href={CAMPAIGN_PATH}><strong>Nhận công thức miễn phí <Icon name="arrow_forward" /></strong><span className="small muted">Trả lời vài câu trước, rồi gửi được yêu cầu công thức riêng ở đây.</span></Link>
          <Link className="card cp-free" href={campaignHref('maker')}><strong>{SEGMENTS.maker.label} <Icon name="arrow_forward" /></strong><span className="small muted">{SEGMENTS.maker.hint}.</span></Link>
        </div>
      )}
    </div>
  )
}
