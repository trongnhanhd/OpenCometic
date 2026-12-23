import type { Metadata } from 'next'
import Link from 'next/link'
import Icon, { type IconName } from '@/components/Icon'
import { getViewer } from '@/lib/supabase/server'
import { loadLabData } from '@/lib/lab-load'
import { GROUPS } from '@/lib/lab'
import { TIER, matchIngredients, profileInsights, traitNeeds } from '@/lib/ingredient-match'
import type { ProfileInput } from '@/lib/skin-research'
import { CLIMATE_ZONE, CONCERN, CONCERN_SHORT, PREFERENCE, PREFERENCE_SHORT, SENSITIVITY, SKIN_TYPE, label } from '@/lib/labels'
import { SKIN_PROFILE_COLUMNS, type SkinProfile } from '@/components/SkinProfileFields'
import { FeedbackChart, MatchList, NeedsChart, type MatchRow } from '@/components/match/MatchViews'
import { SIGNAL, loadFeedbackInsight, signalText } from '@/lib/feedback-insight'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Nguyên liệu hợp với làn da của bạn',
  description: 'Phân tích hồ sơ da và xếp hạng nguyên liệu nên dùng, dùng được và nên tránh, kèm lý do và mức dùng.',
  alternates: { canonical: '/skin-match' },
}

type SP = { hs?: string; st?: string; sens?: string; c?: string | string[]; pref?: string | string[]; cz?: string }
const arr = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? [v] : [])
const vn = (x: number) => x.toLocaleString('vi-VN', { maximumFractionDigits: 2 })
export const TIER_ICON: Record<string, IconName> = { top: 'verified', good: 'check_circle', maybe: 'help', avoid: 'close' }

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
    allergies: null, pregnant_or_nursing: false, age_group: null,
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
  const matches = matchIngredients(data, p, fbMap)
  const rows: MatchRow[] = matches.map((m) => ({
    id: m.ing.id, name: m.ing.name_vi, inci: m.ing.inci, group: m.group, score: m.score, tier: m.tier,
    tierLabel: TIER[m.tier].label, tierIcon: TIER[m.tier].icon, usePct: m.usePct,
    range: m.ing.typical_min != null || m.ing.typical_max != null ? `${vn(m.ing.typical_min ?? 0)}–${vn(m.ing.typical_max ?? m.ing.typical_min ?? 0)}%` : 'vừa đủ',
    pros: m.pros, cons: m.cons, concerns: m.concerns, note: m.note,
  }))
  const count = (t: string) => rows.filter((r) => r.tier === t).length
  const top = rows.filter((r) => r.tier === 'top').slice(0, 6)
  // Chỉ gửi xuống trình duyệt phần đầu mỗi nhóm: thư viện có hàng nghìn nguyên liệu
  const shown = GROUPS.flatMap((g) => {
    const inGroup = rows.filter((r) => r.group === g.code)
    return [...inGroup.filter((r) => r.tier !== 'avoid').slice(0, 60), ...inGroup.filter((r) => r.tier === 'avoid').slice(0, 30)]
  })
  const labQuery = saved ? `&hs=${saved.id}` : ''

  return (
    <article className="skin-match">
      <header className="page-head">
        <h1>Nguyên liệu hợp với làn da của bạn</h1>
        <p className="lead">Chấm {rows.length} nguyên liệu theo hồ sơ da của bạn, xếp thành nên dùng, dùng được, cân nhắc và nên tránh. Chọn vài nguyên liệu để mở thẳng trong phòng pha chế.</p>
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
            <fieldset><legend>Ưu tiên</legend>
              <div className="check-chips">
                {Object.entries(PREFERENCE_SHORT).map(([k, v]) => <label key={k} className="check-chip" title={PREFERENCE[k]}><input type="checkbox" name="pref" value={k} defaultChecked={p.preferences.includes(k)} /><span>{v}</span></label>)}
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
        <div className="tier-bar" role="img" aria-label={`Trong ${rows.length} nguyên liệu: ${(['top', 'good', 'maybe', 'avoid'] as const).map((t) => `${count(t)} ${TIER[t].label.toLowerCase()}`).join(', ')}`}>
          {(['top', 'good', 'maybe', 'avoid'] as const).map((t) => (
            <span key={t} className={`tier-seg mtier-${t}`} style={{ width: `${(count(t) / Math.max(1, rows.length)) * 100}%` }} />
          ))}
        </div>
        <ul className="tier-key">
          {(['top', 'good', 'maybe', 'avoid'] as const).map((t) => (
            <li key={t} className={`mtier-${t}`}><Icon name={TIER_ICON[t]} /> {TIER[t].label} <strong className="mono">{count(t)}</strong></li>
          ))}
        </ul>
      </section>

      {top.length > 0 && (
        <div className="top-picks">
          <span className="small muted">Nổi bật cho bạn</span>
          {top.map((r) => <Link key={r.id} className="chip" href={`/ingredients/${r.id}`}>{r.name} <strong className="mono">{r.score}</strong></Link>)}
          <Link className="mini-act" href={`/ingredients?tray=${encodeURIComponent(top.map((r) => r.id.replace(/^ing_/, '')).join(','))}#khay`}
            title={`Cho cả ${top.length} vào khay nguyên liệu`} aria-label={`Cho cả ${top.length} vào khay nguyên liệu`}><Icon name="inventory_2" /></Link>
        </div>
      )}

      <NeedsChart needs={needs} who={who} />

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

      <h2>Xếp hạng nguyên liệu</h2>
      <p className="small muted">Điểm 0–100 là mức hợp da khi dùng riêng nguyên liệu ở mức thường dùng, tính bằng cùng mô hình với phòng pha chế; dầu được cộng trừ thêm theo độ nhờn và khí hậu. Một công thức tốt cần đủ chức năng, nên hãy kiểm tra lại trong phòng pha chế.</p>
      <MatchList groups={GROUPS.filter((g) => g.code !== 'base' || rows.some((r) => r.group === 'base')).map((g) => ({ code: g.code, name: g.name }))} rows={shown} labQuery={labQuery} />
      <p className="small muted mt-l">Phương pháp và nguồn: <Link href="/skin-research">Nghiên cứu hồ sơ da</Link>. Đây là gợi ý tham khảo cho người tự làm mỹ phẩm, không phải chẩn đoán; da đang tổn thương hoặc bệnh da cần gặp bác sĩ da liễu.</p>
    </article>
  )
}
