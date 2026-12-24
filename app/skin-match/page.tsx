import type { Metadata } from 'next'
import Link from 'next/link'
import Icon from '@/components/Icon'
import { getViewer } from '@/lib/supabase/server'
import { loadLabData } from '@/lib/lab-load'
import { TIER, judgeRow, profileInsights, traitNeeds } from '@/lib/ingredient-match'
import { RANK_GROUPS, avoidCodes, rankIngredients, recommendRecipes } from '@/lib/skin-rank'
import { verdictClass } from '@/lib/skin'
import { categoryIcon } from '@/lib/tile-icons'
import type { ProfileInput } from '@/lib/skin-research'
import { AVOID, CATEGORY, CLIMATE_ZONE, CONCERN, CONCERN_SHORT, PREFERENCE, PREFERENCE_AVOID, PREFERENCE_SHORT, SENSITIVITY, SKIN_TYPE, label } from '@/lib/labels'
import { SKIN_PROFILE_COLUMNS, type SkinProfile } from '@/components/SkinProfileFields'
import { FeedbackChart, MatchList, NeedsChart, type MatchRow } from '@/components/match/MatchViews'
import { SIGNAL, loadFeedbackInsight, signalText } from '@/lib/feedback-insight'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Nguyên liệu hợp với làn da của bạn',
  description: 'Xếp hạng nguyên liệu nên dùng và nên tránh theo làn da của bạn, kèm lý do, và gợi ý 6 công thức hợp da đạt quy định Việt Nam.',
  alternates: { canonical: '/skin-match' },
}

type SP = { hs?: string; st?: string; sens?: string; c?: string | string[]; pref?: string | string[]; cz?: string; av?: string | string[]; avt?: string; nhom?: string; xem?: string; sl?: string }
const arr = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? [v] : [])
const PAGE = 30
/** Câu cuối của mọi lý do công thức; trang đã nói một lần cho cả danh sách */
const VN_NOTE = '. Đạt kiểm tra giới hạn thành phần của Việt Nam'
const vn = (x: number) => x.toLocaleString('vi-VN', { maximumFractionDigits: 2 })

export default async function SkinMatchPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const { supabase, user, isPremium } = await getViewer()
  const [data, profRes] = await Promise.all([
    loadLabData(),
    user ? supabase.from('skin_profiles').select(SKIN_PROFILE_COLUMNS).order('is_default', { ascending: false }).order('updated_at', { ascending: false }) : null,
  ])
  const profiles = (profRes?.data ?? []) as SkinProfile[]
  const manual = !!sp.st
  const saved = manual ? null : profiles.find((p) => p.id === sp.hs) ?? profiles[0] ?? null
  const p: ProfileInput = saved ?? {
    skin_type: SKIN_TYPE[sp.st ?? ''] ? sp.st! : 'combination',
    sensitivity: SENSITIVITY[sp.sens ?? ''] ? sp.sens! : 'low',
    concerns: arr(sp.c).filter((c) => CONCERN[c]),
    preferences: arr(sp.pref).filter((x) => PREFERENCE[x]),
    avoid_ingredients: arr(sp.av).filter((c) => AVOID[c]),
    allergies: sp.avt?.trim().slice(0, 300) || null, pregnant_or_nursing: false, age_group: null,
    climate_zone: CLIMATE_ZONE[sp.cz ?? ''] ? sp.cz! : null, sun_exposure: null,
  }
  const who = saved ? `hồ sơ “${saved.name}”` : `${label(SKIN_TYPE, p.skin_type).toLowerCase()}, ${label(SENSITIVITY, p.sensitivity).toLowerCase()}`
  const needs = traitNeeds(data, p)
  const insight = profileInsights(p)
  const fb = saved ? await loadFeedbackInsight(supabase, saved.id, data.ingredients, data.traits) : null
  const fbMap = fb && isPremium ? new Map(fb.ingredients.map((x) => [x.id, x])) : undefined
  const fbFlags = fb ? fb.ingredients.filter((x) => x.signal === 'suspect' || x.dose) : []
  const fbWeak = fb ? fb.ingredients.filter((x) => x.signal === 'suspect_weak') : []
  const fbRows = fb ? [...fb.ingredients.filter((x) => x.signal !== 'ok').slice(0, 12), ...fb.ingredients.filter((x) => x.signal === 'ok').slice(0, 6)] : []
  const group = RANK_GROUPS.find((g) => g.code === sp.nhom) ?? RANK_GROUPS[0]
  const worst = sp.xem === 'tranh'
  const limit = Math.min(300, Math.max(PAGE, Math.round(Number(sp.sl) / PAGE) * PAGE || PAGE))
  const [ranked, recipes] = await Promise.all([rankIngredients(supabase, p, { filter: group.filter, limit, worst }), recommendRecipes(supabase, p)])
  const ingOf = new Map(data.ingredients.map((i) => [i.id, i]))
  const rows: MatchRow[] = (ranked ?? []).flatMap((x) => {
    const ing = ingOf.get(x.ingredient_id)
    if (!ing) return []
    const m = judgeRow(x, ing, p, fbMap)
    return [{
      id: ing.id, name: ing.name_vi, inci: ing.inci, score: m.score, tier: m.tier, tierLabel: TIER[m.tier].label, flagged: m.flagged,
      usePct: m.usePct, range: ing.typical_min != null || ing.typical_max != null ? `${vn(ing.typical_min ?? 0)}–${vn(ing.typical_max ?? ing.typical_min ?? 0)}%` : 'vừa đủ',
      reason: m.reason, pros: m.pros, cons: m.cons, note: m.note,
    }]
  }).filter((m) => (worst ? m.tier === 'avoid' || m.tier === 'maybe' : m.tier !== 'avoid'))
    .sort((x, y) => (worst ? x.score - y.score : y.score - x.score))
  const avoiding = [...avoidCodes(p).map((c) => AVOID[c]?.label ?? c), ...(p.allergies ?? '').split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean)]
  // Giữ nguyên thông tin da khi đổi nhóm, đổi chiều xếp hạng hoặc xem thêm
  const view = (o: { nhom?: string; xem?: string; sl?: number }) => {
    const q = new URLSearchParams()
    for (const [k, v] of Object.entries(sp)) if (!['nhom', 'xem', 'sl'].includes(k)) for (const x of arr(v)) q.append(k, x)
    const nhom = o.nhom ?? group.code; const xem = o.xem ?? (worst ? 'tranh' : '')
    if (nhom !== RANK_GROUPS[0].code) q.set('nhom', nhom)
    if (xem) q.set('xem', xem)
    if (o.sl) q.set('sl', String(o.sl))
    return `/skin-match${q.size ? `?${q}` : ''}#xep-hang`
  }
  const labQuery = saved ? `&hs=${saved.id}` : ''

  return (
    <article className="skin-match">
      <header className="page-head">
        <h1>Nguyên liệu hợp với làn da của bạn</h1>
        <p className="lead">Chấm điểm từng nguyên liệu theo làn da, vấn đề da và chất bạn cần tránh, rồi gợi ý công thức hợp nhất. Chọn vài nguyên liệu để mở thẳng trong phòng pha chế.</p>
      </header>

      <section className="card match-pick">
        {profiles.length > 0 && (
          <form method="get" className="match-who small">
            <Icon name="face" className="match-who-ico" />
            <select name="hs" defaultValue={saved?.id ?? ''} aria-label="Hồ sơ da">
              {profiles.map((x) => <option key={x.id} value={x.id}>{x.name}{x.is_default ? ' (mặc định)' : ''}</option>)}
            </select>
            <button className="mini-act" type="submit" title="Chấm lại theo hồ sơ này" aria-label="Chấm lại theo hồ sơ này"><Icon name="monitoring" /></button>
            <Link className="mini-act" href="/my/skin" title="Sửa hồ sơ da" aria-label="Sửa hồ sơ da"><Icon name="edit" /></Link>
          </form>
        )}
        <details open={!profiles.length || manual}>
          <summary className="small"><Icon name="tune" /> {profiles.length ? 'Thử nhanh với thông tin nhập tay' : 'Nhập nhanh thông tin da'}</summary>
          <form method="get" className="match-manual small">
            <label>Loại da <select name="st" defaultValue={p.skin_type}>{Object.entries(SKIN_TYPE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <label>Độ nhạy <select name="sens" defaultValue={p.sensitivity}>{Object.entries(SENSITIVITY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <label>Khí hậu <select name="cz" defaultValue={p.climate_zone ?? ''}><option value="">Không rõ</option>{Object.entries(CLIMATE_ZONE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <fieldset><legend>Vấn đề da</legend>
              <div className="check-chips">
                {Object.entries(CONCERN_SHORT).map(([k, v]) => <label key={k} className="check-chip" title={CONCERN[k]}><input type="checkbox" name="c" value={k} defaultChecked={p.concerns.includes(k)} /><span>{v}</span></label>)}
              </div>
            </fieldset>
            <fieldset><legend>Chất cần tránh</legend>
              <div className="check-chips">
                {Object.entries(AVOID).map(([k, v]) => <label key={k} className="check-chip warn"><input type="checkbox" name="av" value={k} defaultChecked={avoidCodes(p).includes(k)} /><span>{v.label}</span></label>)}
              </div>
              <input name="avt" maxLength={300} defaultValue={p.allergies ?? ''} placeholder="Chất khác, cách nhau bằng dấu phẩy: hoa cúc, dầu mè" aria-label="Chất khác cần tránh" />
            </fieldset>
            <fieldset><legend>Ưu tiên</legend>
              <div className="check-chips">
                {Object.entries(PREFERENCE_SHORT).filter(([k]) => !PREFERENCE_AVOID[k]).map(([k, v]) => <label key={k} className="check-chip" title={PREFERENCE[k]}><input type="checkbox" name="pref" value={k} defaultChecked={p.preferences.includes(k)} /><span>{v}</span></label>)}
              </div>
            </fieldset>
            <button className="mini-act" type="submit" title="Chấm theo thông tin vừa nhập" aria-label="Chấm theo thông tin vừa nhập"><Icon name="monitoring" /></button>
            {!user && <span className="muted"><Link href="/login?next=/my/skin">Đăng nhập</Link> để lưu hồ sơ da đầy đủ (dị ứng, tuổi, mang thai, nắng).</span>}
          </form>
        </details>
      </section>

      <section className="card match-top">
        <h2 className="h3-size mt-0">Tóm tắt hồ sơ da</h2>
        <p className="small mb-0"><strong>Nền nên chọn:</strong> {insight.base}.</p>
        <ul className="small tight-list">{insight.points.map((x) => <li key={x}>{x}</li>)}</ul>
        {p.concerns.length > 0 && (
          <p className="chips m-xs">{p.concerns.map((c) => <span key={c} className="chip">{label(CONCERN, c)}</span>)}</p>
        )}
        {avoiding.length > 0 && <p className="match-avoiding small mb-0"><Icon name="flag" /> <strong>Đang tránh:</strong> {avoiding.join(', ')}.</p>}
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

      {saved && fb && (
        <section className="fb-insight" id="phan-hoi">
          <h2>Học từ phản hồi của bạn</h2>
          {fb.totals.good + fb.totals.bad === 0 ? (
            <p className="small">
              Chưa có công thức nào được ghi <strong>hợp</strong> hoặc <strong>không hợp</strong> cho hồ sơ “{saved.name}”{fb.totals.neutral > 0 && <> (có {fb.totals.neutral} ghi “bình thường”)</>}.
              {' '}Khi dùng thử một công thức, mở trang công thức, ở mục hợp với hồ sơ da bấm Hợp hoặc Không hợp. Có vài phản hồi, trang này sẽ chỉ ra nguyên liệu nghi gây không hợp và trừ điểm chúng trong xếp hạng bên dưới.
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
                  <Link href="/nang-cap#goi">thành viên Pro ✦</Link>. Phản hồi của bạn vẫn được lưu đầy đủ.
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
                Xếp hạng bên dưới đã tính phản hồi này: nghi ngờ rõ bị trừ 15 điểm và không xếp cao hơn mức Cân nhắc, nghi ngờ yếu trừ 5 điểm, có vẻ hợp cộng 3 điểm.
                Muốn chắc hơn, hãy thử nguyên liệu nghi ngờ riêng lẻ trên vùng da nhỏ trong 48 giờ.
              </p>}
            </>
          )}
        </section>
      )}

      <section id="xep-hang" className="match-rank">
        <h2>Xếp hạng nguyên liệu</h2>
        <nav className="group-tabs small" aria-label="Nhóm nguyên liệu">
          {RANK_GROUPS.map((g) => <Link key={g.code} href={view({ nhom: g.code })} scroll={false} aria-current={g.code === group.code ? 'true' : undefined}>{g.name}</Link>)}
        </nav>
        <nav className="row match-side small" aria-label="Chiều xếp hạng">
          <Link className={`chip${worst ? '' : ' mint'}`} href={view({ xem: '' })} scroll={false} aria-current={worst ? undefined : 'true'}><Icon name="verified" /> Hợp nhất</Link>
          <Link className={`chip${worst ? ' mint' : ''}`} href={view({ xem: 'tranh' })} scroll={false} aria-current={worst ? 'true' : undefined}><Icon name="flag" /> Nên tránh</Link>
        </nav>
        {ranked === null ? <p className="notice small">Chưa tải được xếp hạng. Hãy tải lại trang sau ít phút.</p>
          : rows.length === 0 ? <p className="small muted">{worst ? 'Không có nguyên liệu nào cần tránh trong nhóm này.' : 'Không có nguyên liệu nào phù hợp trong nhóm này.'}</p>
            : <MatchList key={`${group.code}${worst}`} rows={rows} labQuery={labQuery} />}
        {ranked && ranked.length >= limit && limit < 300 && (
          <Link className="more-btn" href={view({ sl: limit + PAGE })} scroll={false}><Icon name="add_circle" /> Xem thêm</Link>
        )}
        <p className="small muted">Điểm 0–100, 50 là trung tính: điểm gốc theo loại da, cộng khi giúp đúng vấn đề da, trừ khi dễ bít tắc, dễ kích ứng hoặc trùng chất cần tránh. Một công thức tốt cần đủ chức năng, nên hãy kiểm tra lại trong phòng pha chế.</p>
      </section>
      <NeedsChart needs={needs} who={who} />
      <p className="small muted mt-l">Phương pháp và nguồn: <Link href="/skin-research">Nghiên cứu hồ sơ da</Link>. Đây là gợi ý tham khảo cho người tự làm mỹ phẩm, không phải chẩn đoán; da đang tổn thương hoặc bệnh da cần gặp bác sĩ da liễu.</p>
    </article>
  )
}
