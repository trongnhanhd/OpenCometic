import type { Metadata } from 'next'
import Link from '@/components/Link'
import Icon from '@/components/Icon'
import { profileInsights, traitNeeds } from '@/lib/ingredient-match'
import { MAIN_GROUPS, RANK_GROUPS, avoidCodes, recommendRecipes } from '@/lib/skin-rank'
import { loadSkin, skinQuery, type SkinParams } from '@/lib/skin-match-load'
import { goalsOf } from '@/lib/skin-quiz'
import type { Catalog } from '@/lib/skin-optimize'
import { buildSkeleton, skinConflicts } from '@/lib/skin-research'
import { verdictClass } from '@/lib/skin'
import { categoryIcon } from '@/lib/tile-icons'
import { CATEGORY, CONCERN, SKIN_TYPE, label } from '@/lib/labels'
import ConflictList from '@/components/match/ConflictList'
import { LabBar } from '@/components/match/LabAdd'
import { FeedbackChart, NeedsChart } from '@/components/match/MatchViews'
import RankCards from '@/components/match/RankCards'
import SkinQuiz from '@/components/match/SkinQuiz'
import OpenOnHash from '@/components/OpenOnHash'
import SkinPlan from '@/components/SkinPlan'
import SkinTexture from '@/components/skin/SkinTexture'
import TabStrip from '@/components/TabStrip'
import { SIGNAL, signalText } from '@/lib/feedback-insight'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Nguyên liệu hợp với làn da của bạn',
  description: 'Chọn loại da, mục tiêu và chất cần tránh để xếp hạng nguyên liệu theo làn da của bạn, kèm lý do, và gợi ý 6 công thức hợp da đạt quy định Việt Nam.',
  alternates: { canonical: '/skin-match' },
}

type SP = SkinParams & { nhom?: string; xem?: string; sl?: string }
const PAGE = 30
const PER_GROUP = 6
/** Câu cuối của mọi lý do công thức; trang đã nói một lần cho cả danh sách */
const VN_NOTE = '. Đạt kiểm tra giới hạn thành phần của Việt Nam'

export default async function SkinMatchPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const { supabase, user, isPremium, data, profiles, saved, p, fb, rank, avoiding, who } = await loadSkin(sp)
  const head = (
    <header className="page-head">
      <h1>Nguyên liệu hợp với làn da của bạn</h1>
      <p className="lead">Chọn loại da, mục tiêu và chất cần tránh để xếp hạng nguyên liệu và công thức cho riêng bạn, kèm lý do.</p>
    </header>
  )
  if (!p)
    return (
      <article className="skin-match">
        {head}
        <section className="card match-pick"><SkinQuiz value={null} loggedIn={!!user} ready={false} /></section>
      </article>
    )

  const quiz = { st: p.skin_type, c: goalsOf(p.concerns), av: avoidCodes(p), pref: p.preferences, sens: p.sensitivity, cz: p.climate_zone ?? '', avt: p.allergies ?? '' }
  const insight = profileInsights(p)
  const fbFlags = fb ? fb.ingredients.filter((x) => x.signal === 'suspect' || x.dose) : []
  const fbWeak = fb ? fb.ingredients.filter((x) => x.signal === 'suspect_weak') : []
  const fbRows = fb ? [...fb.ingredients.filter((x) => x.signal !== 'ok').slice(0, 12), ...fb.ingredients.filter((x) => x.signal === 'ok').slice(0, 6)] : []

  const group = RANK_GROUPS.find((g) => g.code === sp.nhom) ?? RANK_GROUPS[0]
  const worst = sp.xem === 'tranh'
  const limit = Math.min(300, Math.max(PAGE, Math.round(Number(sp.sl) / PAGE) * PAGE || PAGE))
  // Tab Tổng hợp: vài chất đứng đầu của từng nhóm chính. Lấy dư để bù những chất bị hồ sơ loại thêm
  const overview = group.filter === null && !worst
  const shown = overview ? RANK_GROUPS.filter((g) => MAIN_GROUPS.includes(g.code)).sort((a, b) => MAIN_GROUPS.indexOf(a.code) - MAIN_GROUPS.indexOf(b.code)) : [group]
  const [recipes, ...ranked] = await Promise.all([recommendRecipes(supabase, p), ...shown.map((g) => rank(g.filter, overview ? PER_GROUP * 2 : limit, worst))])

  // Chất thuộc hai nhóm (kẽm hyaluronat vừa là hoạt chất vừa giữ ẩm) chỉ hiện ở nhóm đầu tiên của tab Tổng hợp
  const seen = new Set<string>()
  const cards = ranked.map((r) => r && (overview ? r.items.filter((m) => !seen.has(m.ing.id)).slice(0, PER_GROUP).map((m) => { seen.add(m.ing.id); return m }) : r.items))

  const skin = skinQuery(sp)
  // Giữ nguyên thông tin da khi đổi nhóm, đổi chiều xếp hạng hoặc xem thêm
  const view = (o: { nhom?: string; xem?: string; sl?: number }) => {
    const q = new URLSearchParams(skin)
    const nhom = o.nhom ?? group.code; const xem = o.xem ?? (worst ? 'tranh' : '')
    if (nhom !== RANK_GROUPS[0].code) q.set('nhom', nhom)
    if (xem) q.set('xem', xem)
    if (o.sl) q.set('sl', String(o.sl))
    return `/skin-match${q.size ? `?${q}` : ''}#xep-hang`
  }
  // Khung công thức chỉ dựng được khi biết ít nhất một vấn đề da
  const planned = p.concerns.some((c) => c !== 'other')
  const cat: Catalog = new Map(planned ? data.ingredients.map((i) => [i.id, { ...i, name: i.name_vi }]) : [])
  const mapHref = `/skin-match/ban-do${skin.size ? `?${skin}` : ''}`

  return (
    <article className="skin-match">
      {head}
      <details className="card match-pick quiz-bar" key={JSON.stringify(quiz)}>
        <summary>
          <span className="quiz-now">
            <Icon name="face" />
            <strong>{saved ? saved.name : label(SKIN_TYPE, p.skin_type)}</strong>
            {saved && <span className="chip">{label(SKIN_TYPE, p.skin_type)}</span>}
            {p.concerns.map((c) => <span key={c} className="chip">{label(CONCERN, c)}</span>)}
            {avoiding.map((x) => <span key={x} className="chip quiz-avoid"><Icon name="flag" /> {x}</span>)}
          </span>
          <span className="btn secondary pill small-btn"><Icon name="tune" /> Đổi lựa chọn</span>
        </summary>
        <SkinQuiz value={quiz} loggedIn={!!user} profileId={saved?.id} ready />
      </details>
      {profiles.length > 1 && (
        <nav className="row match-side small" aria-label="Hồ sơ da">
          {profiles.map((x) => <Link key={x.id} className={`chip${x.id === saved?.id ? ' active' : ''}`} href={`/skin-match?hs=${x.id}`} aria-current={x.id === saved?.id ? 'true' : undefined}><Icon name="face" /> {x.name}</Link>)}
        </nav>
      )}
      <p className="small quiz-insight" id="ket-qua">
        <strong>Nền nên chọn:</strong> {insight.base}. <span className="muted">{insight.points.join('; ').replace(/^./, (c) => c.toUpperCase())}.</span>{' '}
        <Link href={`/nen${skin.size ? `?${skin}` : ''}#ket-qua`}>So các dạng nền khác</Link>
      </p>

      <section id="xep-hang" className="match-rank">
        <h2>Xếp hạng nguyên liệu</h2>
        <TabStrip className="group-tabs small" label="Nhóm nguyên liệu" current={group.code}>
          {RANK_GROUPS.map((g) => <Link key={g.code} href={view({ nhom: g.code })} scroll={false} aria-current={g.code === group.code ? 'true' : undefined}>{g.name}</Link>)}
        </TabStrip>
        <nav className="row match-side small" aria-label="Chiều xếp hạng">
          <Link className={`chip${worst ? '' : ' active'}`} href={view({ xem: '' })} scroll={false} aria-current={worst ? undefined : 'true'}><Icon name="verified" /> Hợp nhất</Link>
          <Link className={`chip${worst ? ' active' : ''}`} href={view({ xem: 'tranh' })} scroll={false} aria-current={worst ? 'true' : undefined}><Icon name="flag" /> Nên tránh</Link>
        </nav>
        <LabBar profileId={saved?.id} />
        {shown.map((g, n) => {
          const items = cards[n]
          return (
            <section key={g.code} className="rank-group">
              {overview && <div className="row rank-group-head"><h3>{g.name}</h3><Link className="small" href={view({ nhom: g.code })} scroll={false}>Xem cả nhóm</Link></div>}
              {!items ? <p className="notice small">Chưa tải được xếp hạng. Hãy tải lại trang sau ít phút.</p>
                : items.length === 0 ? <p className="small muted">{worst ? 'Không có nguyên liệu nào cần tránh trong nhóm này.' : 'Không có nguyên liệu nào phù hợp trong nhóm này.'}</p>
                  : <RankCards items={items} />}
              {!overview && ranked[n]?.more && limit < 300 && <Link className="more-btn" href={view({ sl: limit + PAGE })} scroll={false}><Icon name="add_circle" /> Xem thêm</Link>}
            </section>
          )
        })}
        <p className="small muted">Điểm 0–100, 50 là trung tính: điểm gốc theo loại da, cộng khi giúp đúng mục tiêu, trừ khi dễ bít tắc, dễ kích ứng hoặc trùng chất cần tránh. Một công thức tốt cần đủ chức năng, nên hãy kiểm tra lại trong Phòng pha chế.</p>
      </section>

      {recipes && (
        <section aria-labelledby="cong-thuc-hop">
          <h2 id="cong-thuc-hop">Công thức hợp với bạn</h2>
          {recipes.length === 0 ? (
            <p className="small muted">Chưa có công thức nào vừa hợp làn da này vừa không chứa chất bạn cần tránh.</p>
          ) : (
            <>
              <p className="small muted">{recipes.length} công thức điểm cao nhất{avoiding.length > 0 && ', không chứa chất bạn cần tránh'}, đều đạt kiểm tra giới hạn thành phần của Việt Nam.</p>
              <ul className="plain-list sim-list skin-recipes">
                {recipes.map((x) => (
                  <li key={x.recipe_id} className="card sim-card">
                    <div className="sim-top">
                      <Icon name={categoryIcon(x.category)} />
                      <div>
                        <h3><Link href={`/recipes/${x.slug}#loai-da`}>{x.title_vi}</Link></h3>
                        <p className="small muted">{label(CATEGORY, x.category)}{x.visibility === 'premium' && ' · Công thức Pro'}</p>
                      </div>
                    </div>
                    <p className="mb-0"><span className={`chip ${verdictClass(x.match_score)}`}>{x.verdict} · {x.match_score}</span></p>
                    <p className="small">{x.reason_vi.replace(VN_NOTE, '')}.</p>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}

      <section id="khung">
        <OpenOnHash prefix="khung" />
        <details className="card skin-plan-fold">
          <summary><h2><Icon name="science" /> Tự pha cho làn da này</h2><span className="small muted">Hoạt chất nên dùng, liều, khung công thức 100 g và kết cấu dự kiến</span></summary>
          <SkinPlan p={p} profileId={saved?.id} />
          {planned && <SkinTexture p={p} sk={buildSkeleton(p)} cat={cat} profileId={saved?.id} />}
        </details>
      </section>

      <section aria-labelledby="cong-cu-pro">
        <h2 id="cong-cu-pro">Công cụ Pro ✦ cho làn da này</h2>
        {isPremium ? (
          <div className="skin-pro">
            <div className="card skin-pro-map">
              <h3><Icon name="download" /> Bản đồ nguyên liệu của bạn</h3>
              <p className="small">Một bản in gọn: nguyên liệu nên dùng theo nhóm, liều, chất cần tránh, cặp hoạt chất không pha chung và công thức hợp nhất.</p>
              <Link className="btn pill" href={mapHref}><Icon name="download" /> Xuất bản đồ (PDF)</Link>
            </div>
            <details className="card skin-pro-conflicts">
              <summary><h3><Icon name="warning" /> Cảnh báo xung đột hoạt chất theo da bạn</h3></summary>
              <ConflictList c={skinConflicts(p)} />
            </details>
          </div>
        ) : (
          <div className="card paywall">
            <strong><Icon name="lock" /> Dành cho gói Pro ✦</strong>
            <ul className="small">
              <li>Xuất bản đồ nguyên liệu cá nhân hoá ra PDF: chất nên dùng, liều, chất cần tránh, công thức hợp nhất</li>
              <li>Cảnh báo xung đột hoạt chất theo loại da: cặp không pha chung, chất nên loại, chất cần thận trọng</li>
            </ul>
            <p className="row wrap-row m-0">
              <Link className="btn pill" href="/nang-cap#goi" data-pro="skin" aria-haspopup="dialog">Nâng cấp Pro</Link>
              {!user && <Link className="btn secondary pill" href={`/login?next=${encodeURIComponent(`/skin-match${skin.size ? `?${skin}` : ''}`)}`}>Đã có gói Pro? Đăng nhập</Link>}
            </p>
          </div>
        )}
      </section>

      {saved && fb && (
        <section className="fb-insight" id="phan-hoi">
          <h2>Học từ phản hồi của bạn</h2>
          {fb.totals.good + fb.totals.bad === 0 ? (
            <p className="small">
              Chưa có công thức nào được ghi <strong>hợp</strong> hoặc <strong>không hợp</strong> cho hồ sơ “{saved.name}”{fb.totals.neutral > 0 && <> (có {fb.totals.neutral} ghi “bình thường”)</>}.
              {' '}Khi dùng thử một công thức, mở trang công thức, ở mục hợp với hồ sơ da bấm Hợp hoặc Không hợp. Có vài phản hồi, trang này sẽ chỉ ra nguyên liệu nghi gây không hợp và trừ điểm chúng trong xếp hạng.
            </p>
          ) : (
            <>
              <p className="small">
                Bạn đã ghi {fb.totals.good} công thức hợp, {fb.totals.bad} không hợp{fb.totals.neutral > 0 && <> và {fb.totals.neutral} bình thường</>} cho hồ sơ “{saved.name}”.
                {isPremium && <>{' '}So nguyên liệu giữa hai nhóm cho thấy:</>}
              </p>
              {!isPremium && (
                <p className="notice small">
                  So sánh nguyên liệu giữa công thức hợp và không hợp, chỉ ra nguyên liệu nghi gây kích ứng và tự trừ điểm chúng trong xếp hạng là công cụ dành cho{' '}
                  <Link href="/nang-cap#goi" data-pro="skin" aria-haspopup="dialog">thành viên Pro ✦</Link>. Phản hồi của bạn vẫn được lưu đầy đủ.
                </p>
              )}
              {isPremium && fb.traits.length > 0 && (
                <p className="small">
                  <strong>Đặc tính hay gặp ở công thức không hợp:</strong>{' '}
                  {fb.traits.map((t, i) => <span key={t.code}>{i > 0 && '; '}{t.label.toLowerCase()} ({t.bad}/{fb.totals.bad} công thức không hợp, {t.good}/{fb.totals.good} công thức hợp)</span>)}.
                </p>
              )}
              {isPremium && fbFlags.length > 0 && (
                <ul className="fb-flags small">
                  {fbFlags.map((x) => (
                    <li key={x.id}>
                      <span className={`fb-sig fb-${x.dose ? 'mixed' : x.signal}`}><span aria-hidden="true">{x.dose ? '~' : SIGNAL[x.signal].icon}</span> {x.dose ? 'Có thể do liều' : SIGNAL[x.signal].label}</span>
                      {' '}<Link href={`/ingredients/${x.id}`}>{x.name}</Link>: {signalText(x)}.
                    </li>
                  ))}
                </ul>
              )}
              {isPremium && fbWeak.length > 0 && (
                <p className="small">
                  <span className="fb-sig fb-suspect_weak"><span aria-hidden="true">!</span> {SIGNAL.suspect_weak.label}</span>{' '}
                  (chỉ có trong 1 công thức không hợp, cần thêm phản hồi để biết):{' '}
                  {fbWeak.map((x, i) => <span key={x.id}>{i > 0 && ', '}<Link href={`/ingredients/${x.id}`}>{x.name}</Link></span>)}.
                </p>
              )}
              {isPremium && !fbFlags.length && !fbWeak.length && <p className="small">Chưa có nguyên liệu nào chỉ xuất hiện ở công thức không hợp.</p>}
              {isPremium && fbRows.length > 0 && <FeedbackChart rows={fbRows} />}
              {isPremium && <p className="small muted">
                Ít phản hồi thì đây chỉ là tín hiệu, không phải kết luận: một công thức không hợp có thể do cách bảo quản, liều hay thời tiết.
                Xếp hạng ở trên đã tính phản hồi này: nghi ngờ rõ bị trừ 15 điểm và không xếp cao hơn mức Cân nhắc, nghi ngờ yếu trừ 5 điểm, có vẻ hợp cộng 3 điểm.
                Muốn chắc hơn, hãy thử nguyên liệu nghi ngờ riêng lẻ trên vùng da nhỏ trong 48 giờ.
              </p>}
            </>
          )}
        </section>
      )}

      <NeedsChart needs={traitNeeds(data, p)} who={who} />
      <p className="small muted mt-l">Phương pháp và nguồn: <Link href="/skin-research">Nghiên cứu hồ sơ da</Link>. Đây là gợi ý tham khảo cho người tự làm mỹ phẩm, không phải chẩn đoán; da đang tổn thương hoặc bệnh da cần gặp bác sĩ da liễu.</p>
    </article>
  )
}
