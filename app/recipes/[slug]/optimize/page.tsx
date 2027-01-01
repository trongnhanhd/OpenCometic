import Link from '@/components/Link'
import { notFound } from 'next/navigation'
import Icon, { type IconName } from '@/components/Icon'
import { loadApproved } from '@/lib/approved-ingredients'
import { loadRecipePage, recipeForMeta } from '@/lib/recipe-page'
import { GOALS, SENSORY, absorption, sensory, structure, type OptInput, type OptItem } from '@/lib/optimize'
import { AGES, CLIMATES, HABITS, bandsFor, ctxFromProfile, ctxQuery, ctxText, parseCtx, skinFactor, type Ctx, type Habit } from '@/lib/optimize-ctx'
import { allFindings, labParam, sortFindings, structureLinks, suggestions, summary } from '@/lib/optimize-plan'
import { applyEdits, encodeEdits, nextPct, parseEdits, withEdit } from '@/lib/optimize-edit'
import { PermeationChart, SensoryChart, StructureChart } from '@/components/optimize/OptimizeCharts'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const r = await recipeForMeta(slug)
  return { title: r ? `Tối ưu công thức: ${r.title_vi}` : 'Tối ưu công thức', robots: { index: false } }
}

const vn = (x: number, d = 2) => x.toLocaleString('vi-VN', { maximumFractionDigits: d })
const LEVEL = {
  serious: { icon: 'error', label: 'Cần sửa', cls: 'sev-serious' },
  warning: { icon: 'warning', label: 'Nên sửa', cls: 'sev-warning' },
  info: { icon: 'lightbulb', label: 'Gợi ý', cls: 'sev-info' },
  good: { icon: 'check_circle', label: 'Đạt', cls: 'sev-good' },
} as const

type SP = { goal?: string; climate?: string; age?: string; habits?: string; s?: string; e?: string }

export default async function OptimizePage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<SP> }) {
  const { slug } = await params
  const sp = await searchParams
  const { supabase, user, isPremium, isStaff, r } = await loadRecipePage(slug)
  if (!r) notFound()
  const back = (
    <nav className="crumbs small" aria-label="Đường dẫn">
      <Link href="/">Công thức</Link><span aria-hidden="true">/</span>
      <Link href={`/recipes/${r.slug}`}>{r.title_vi}</Link><span aria-hidden="true">/</span><span>Tối ưu</span>
    </nav>
  )
  if (r.visibility === 'premium' && !isPremium && !isStaff && r.author_id !== user?.id) {
    return <article>{back}<h1>Tối ưu công thức</h1><p>Phân tích thành phần của công thức Pro chỉ dành cho thành viên Pro. <Link href="/nang-cap#goi" data-pro="recipe" aria-haspopup="dialog">Nâng cấp Pro</Link></p></article>
  }

  // Điều kiện dùng: lấy sẵn từ hồ sơ da mặc định, người xem đổi được ngay trên trang
  const { data: profile } = user
    ? await supabase.from('skin_profiles').select('id, name, age_group, climate_zone, sun_exposure, preferences')
      .order('is_default', { ascending: false }).order('updated_at', { ascending: false }).limit(1).maybeSingle()
    : { data: null }
  const base = ctxFromProfile(profile as Parameters<typeof ctxFromProfile>[0])
  const ctx: Ctx = parseCtx(sp, base)
  const fromProfile = !!profile && sp.goal == null && sp.climate == null && sp.age == null && sp.habits == null

  const { data: ings } = await loadApproved()
  const cat = new Map((ings ?? []).map((i) => [i.id as string, {
    id: i.id as string, name: i.name_vi as string, functions: (i.functions as string[]) ?? [], phase_hint: i.phase_hint as string | null,
    typical_min: i.typical_use_min == null ? null : Number(i.typical_use_min), typical_max: i.typical_use_max == null ? null : Number(i.typical_use_max),
  }]))
  // Gộp cùng nguyên liệu trên mọi pha
  const merged = new Map<string, OptItem>()
  for (const p of r.phases) for (const it of p.items) {
    const c = cat.get(it.ingredient.id)
    const cur = merged.get(it.ingredient.id)
    if (cur) cur.pct = Math.round((cur.pct + Number(it.percentage)) * 1000) / 1000
    else merged.set(it.ingredient.id, {
      id: it.ingredient.id, name: it.ingredient.name_vi, pct: Number(it.percentage), functions: it.ingredient.functions ?? [],
      phase_hint: it.ingredient.phase_hint ?? null, typical_min: c?.typical_min ?? null, typical_max: c?.typical_max ?? null, is_qs: it.is_qs,
    })
  }
  // Người xem chỉnh tỷ lệ bằng nút − và +: số mới nằm trên địa chỉ trang, công thức gốc không đổi
  const original = new Map([...merged.values()].map((i) => [i.id, i.pct]))
  const edits = parseEdits(sp.e, (id) => original.has(id))
  const inp: OptInput = {
    items: applyEdits([...merged.values()], edits), product_type: r.product_type, contains_water: r.contains_water,
    ph: r.ph_min != null || r.ph_max != null ? [Number(r.ph_min ?? r.ph_max), Number(r.ph_max ?? r.ph_min)] : null,
  }

  const sens = sensory(inp)
  const { bands, notes } = bandsFor(ctx)
  const findings = sortFindings(allFindings(inp, ctx))
  const skin = skinFactor(ctx)
  const abs = absorption(inp, skin)
  const sugg = suggestions(inp, ctx, cat)
  const sum = summary(inp, ctx)
  const pro = isPremium
  const picked = pro ? sugg.find((s) => s.id === sp.s) ?? null : null
  const rows = SENSORY.map((s) => ({
    key: s.key, label: s.label, hint: s.hint, value: sens[s.key], target: bands[s.key] ?? null,
    drivers: sens.drivers[s.key] ?? [], after: picked ? picked.after[s.key] : undefined,
    shiftNote: notes.filter((n) => n.key === s.key).map((n) => n.text).join('; ') || undefined,
    parts: sens.parts[s.key],
  }))
  const isAuthor = !!user && r.author_id === user.id
  const ph = inp.ph ? `&ph=${(inp.ph[0] + inp.ph[1]) / 2}` : ''
  const q = (extra: Partial<Record<string, string>>) =>
    `?${new URLSearchParams({ ...ctxQuery(ctx), ...(sp.s ? { s: sp.s } : {}), ...(edits.size ? { e: encodeEdits(edits) } : {}), ...extra })}`
  /** Địa chỉ trang sau khi bấm − hoặc + ở một nguyên liệu; gợi ý đang mở thì bỏ đi vì tính trên tỷ lệ cũ */
  const stepHref = (id: string, pct: number, dir: -1 | 1) =>
    q({ e: encodeEdits(withEdit(edits, id, nextPct(pct, dir), original.get(id) ?? 0)), s: '' }) + '#tham'
  const editedPct = (id: string) => (edits.has(id) ? original.get(id) ?? null : null)
  const toggleHabit = (h: Habit) => q({ habits: (ctx.habits.includes(h) ? ctx.habits.filter((x) => x !== h) : [...ctx.habits, h]).join(','), s: '' })
  const hasSugg = (id?: string) => !!id && sugg.some((s) => s.id === id)
  // Cùng một lời khuyên về nền thì chỉ nói một lần, ở hoạt chất đầu tiên gặp nó
  const saidTips = new Set<string>()

  /** Một hàng chọn điều kiện: nhãn ngắn bên trái, các lựa chọn dạng chip */
  const pickRow = (icon: IconName, label: string, items: { id: string; label: string; hint: string }[], on: (id: string) => boolean, href: (id: string) => string) => (
    <div className="ctx-row">
      <span className="ctx-label small"><Icon name={icon} /> {label}</span>
      <div className="ctx-chips">
        {items.map((x) => (
          <Link key={x.id} href={href(x.id)} className={`chip${on(x.id) ? ' on' : ''}`} aria-pressed={on(x.id)} title={x.hint} scroll={false} prefetch={false}>{x.label}</Link>
        ))}
      </div>
    </div>
  )

  return (
    <article className="optimize">
      {back}
      <header className="page-head">
        <h1>Tối ưu công thức</h1>
        <p className="lead">{r.title_vi} (v{r.version}, dạng {sens.form.toLowerCase()}): đánh giá theo đúng điều kiện người dùng, kèm gợi ý sửa sẵn để thử ngay.</p>
      </header>

      <section className="card ctx-pick" aria-labelledby="dieu-kien">
        <div className="section-head">
          <h2 id="dieu-kien" className="aside-title m-0"><Icon name="tune" /> Điều kiện sử dụng</h2>
          {fromProfile && <span className="small muted">Theo <Link href="/my/skin">hồ sơ da</Link> của bạn</span>}
        </div>
        {pickRow('spa', 'Mục tiêu', GOALS, (id) => id === ctx.goal, (id) => q({ goal: id, s: '' }))}
        {pickRow('thermostat', 'Khí hậu', CLIMATES, (id) => id === ctx.climate, (id) => q({ climate: id, s: '' }))}
        {pickRow('cake', 'Độ tuổi', AGES, (id) => id === ctx.age, (id) => q({ age: id, s: '' }))}
        {pickRow('directions_run', 'Thói quen', HABITS, (id) => ctx.habits.includes(id as Habit), (id) => toggleHabit(id as Habit))}
      </section>

      <p className={`verdict ${sum.level === 'good' ? 'ok' : 'warn'}`}>
        <Icon name={LEVEL[sum.level].icon} /> {sum.text} <span className="muted">Đang xét cho: {ctxText(ctx)}.</span>
      </p>

      {edits.size > 0 && (
        <p className="notice small opt-edited">
          <Icon name="tune" /> Đang xem bản đã chỉnh tỷ lệ: {[...edits.entries()].map(([id, pct]) => `${merged.get(id)?.name ?? id} ${vn(original.get(id) ?? 0)}% → ${vn(pct)}%`).join('; ')}.
          Công thức gốc không đổi.{' '}
          <Link href={q({ e: '', s: '' })} scroll={false} prefetch={false} replace>Về tỷ lệ gốc</Link>{' · '}
          <Link href={`/lab?f=${encodeURIComponent(labParam(inp.items.map((i) => ({ id: i.id, pct: i.pct }))))}&pt=${r.product_type}${ph}&recipe=${r.slug}`} prefetch={false}>Mở trong phòng pha chế</Link>
        </p>
      )}

      <section className="card opt-checks" aria-labelledby="danh-gia">
        <h2 id="danh-gia" className="h3-size mt-0">Đánh giá ({findings.length})</h2>
        <ul className="opt-check-list">
          {findings.map((c) => (
            <li key={c.id} className={LEVEL[c.level].cls}>
              <span className="opt-badge"><Icon name={LEVEL[c.level].icon} /> {LEVEL[c.level].label}</span>
              <div>
                <strong className="small">{c.role}</strong>
                <p className="small mt-0 mb-0">
                  {c.text}
                  {c.fix && <> <span className="muted"><Icon name="arrow_forward" /> {c.fix}</span></>}
                  {hasSugg(c.sugg) && <> <Link className="small" href={`#sugg-${c.sugg}`}>Xem gợi ý sửa</Link></>}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <StructureChart data={structure(inp)} links={structureLinks(inp)} />

      <SensoryChart rows={rows} goalLabel={ctxText(ctx)} afterLabel={picked ? `Sau “${picked.title}”` : undefined} notes={notes.map((n) => n.text)} />

      <section className="opt-suggest">
        <h2>Gợi ý cải tiến ({sugg.length})</h2>
        {sugg.length === 0 ? (
          <p className="empty-state">Công thức đã đủ chức năng và khớp điều kiện này. Đổi mục tiêu, khí hậu, độ tuổi hay thói quen ở trên để xem hướng cải tiến khác.</p>
        ) : (
          <>
            {!pro && (
              <p className="notice small">
                Bạn thấy {sugg.length} hướng cải tiến. Thay đổi cụ thể (thêm, bớt bao nhiêu %), điểm cảm giác trước và sau, và nút mở phương án trong phòng pha chế
                dành cho thành viên Pro. <Link href="/nang-cap#goi" data-pro="optimize" aria-haspopup="dialog">Nâng cấp Pro</Link>
              </p>
            )}
            <div className="opt-sugg-grid">
              {sugg.map((s) => {
                if (!pro) return (
                  <div key={s.id} id={`sugg-${s.id}`} className="card opt-sugg">
                    <h3 className="mt-0">{s.title} <span className="mega-pro">Pro</span></h3>
                    <p className="small muted mt-0 mb-0">{s.why}</p>
                  </div>
                )
                const moved = SENSORY.filter((k) => Math.abs(s.after[k.key] - s.before[k.key]) >= 0.3)
                return (
                  <div key={s.id} id={`sugg-${s.id}`} className={`card opt-sugg${picked?.id === s.id ? ' on' : ''}`}>
                    <h3 className="mt-0">{s.title}</h3>
                    <p className="small muted mt-0">{s.why}</p>
                    <ul className="small opt-changes">{s.changes.map((c) => <li key={c}>{c}</li>)}</ul>
                    {moved.length > 0 && (
                      <ul className="tiny opt-moves">
                        {moved.map((k) => (
                          <li key={k.key}>{k.label}: <span className="mono">{vn(s.before[k.key], 1)} → {vn(s.after[k.key], 1)}</span> <Icon name={s.after[k.key] > s.before[k.key] ? 'arrow_upward' : 'arrow_downward'} label={s.after[k.key] > s.before[k.key] ? 'tăng' : 'giảm'} /></li>
                        ))}
                      </ul>
                    )}
                    <div className="nav-icons">
                      <Link className="mini-act" href={q({ s: s.id }) + '#cam-giac'} scroll={false} prefetch={false} title="Xem trên biểu đồ cảm giác" aria-label={`Xem “${s.title}” trên biểu đồ`}><Icon name="bar_chart" /></Link>
                      <Link className="mini-act" href={`/lab?f=${encodeURIComponent(labParam(s.items))}&pt=${r.product_type}${s.ph ? `&ph=${(s.ph[0] + s.ph[1]) / 2}` : ph}&recipe=${r.slug}`} prefetch={false} title="Thử trong phòng pha chế" aria-label={`Thử “${s.title}” trong phòng pha chế`}><Icon name="science" /></Link>
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}
        {isAuthor && r.status === 'published' && <p className="small">Ưng một phương án? <Link href={`/recipes/${r.slug}#cong-cu`}>Tạo phiên bản mới</Link> rồi ghi lý do vào “Ghi chú thay đổi”.</p>}
      </section>

      <h2 id="tham">Khả năng thấm của hoạt chất</h2>
      {abs.actives.length === 0 ? (
        <p className="empty-state">Công thức không có hoạt chất trong bảng tra (niacinamide, axit, vitamin, peptide…).</p>
      ) : (
        <>
          <PermeationChart actives={abs.actives} />
          <div className="card opt-abs">
            <p className="small m-0">
              <strong>Nền và điều kiện dùng</strong> nhân lượng thấm ước lượng lên <span className="mono">×{vn(Math.round(abs.vehicle.factor * skin.factor * 100) / 100)}</span>:{' '}
              {[...abs.vehicle.reasons, ...skin.reasons].join('; ') || 'không có yếu tố nào làm tăng hay giảm rõ rệt'}.
            </p>
            <ul className="opt-abs-list mt-s">
              {abs.actives.map((a) => (
                <li key={a.id} className={LEVEL[a.level].cls}>
                  <div className="abs-head">
                    <strong className="small">
                      {a.name} {vn(a.pct)}%{a.label && <span className="muted"> ({a.label})</span>}
                      {editedPct(a.id) != null && <span className="tiny muted"> (gốc {vn(editedPct(a.id)!)}%)</span>}
                    </strong>
                    <span className="pct-step" role="group" aria-label={`Chỉnh tỷ lệ ${a.name}`}>
                      {a.pct > 0 ? (
                        <Link className="mini-act" href={stepHref(a.id, a.pct, -1)} scroll={false} prefetch={false} replace
                          title="Giảm tỷ lệ" aria-label={`Giảm ${a.name}, đang ${vn(a.pct)}%`}><Icon name="remove" /></Link>
                      ) : (
                        <span className="mini-act disabled" aria-hidden="true"><Icon name="remove" /></span>
                      )}
                      <span className="small mono pct-now">{vn(a.pct)}%</span>
                      <Link className="mini-act" href={stepHref(a.id, a.pct, 1)} scroll={false} prefetch={false} replace
                        title="Tăng tỷ lệ" aria-label={`Tăng ${a.name}, đang ${vn(a.pct)}%`}><Icon name="add" /></Link>
                    </span>
                    {a.index != null && <span className="small mono">{a.index}/100 · {vn(a.flux ?? 0, a.flux != null && a.flux < 1 ? 2 : 1)} µg/cm²/giờ</span>}
                  </div>
                  {a.index != null && (
                    <div className="bullet-track opt-acid" role="img" aria-label={`Khả năng vào da ${a.index} trên 100`}><span className="sense-fill" style={{ width: `${Math.max(1, a.index)}%` }} /></div>
                  )}
                  <p className="small mt-0 mb-0">{a.verdict}</p>
                  {a.freeAcid != null && (
                    <p className="small mt-0 mb-0">Ở pH {vn((inp.ph![0] + inp.ph![1]) / 2, 1)}, {vn(a.freeAcid * 100, a.freeAcid < 0.1 ? 1 : 0)}% ở dạng axit tự do (dạng thấm và có tác dụng tẩy da chết).</p>
                  )}
                  {(() => {
                    const tips = a.tips.filter((t) => !saidTips.has(t.text))
                    for (const t of tips) saidTips.add(t.text)
                    return tips.length > 0 && (
                      <ul className="small opt-tips">
                        {tips.map((t) => (
                          <li key={t.text}>{t.text}{hasSugg(t.sugg) && <> <Link href={`#sugg-${t.sugg}`} prefetch={false}>Xem gợi ý sửa</Link></>}</li>
                        ))}
                      </ul>
                    )
                  })()}
                </li>
              ))}
            </ul>
            {abs.unknown.length > 0 && <p className="small muted m-0">Chưa có số liệu phân tử để tính: {abs.unknown.join(', ')}.</p>}
          </div>
        </>
      )}
      <p className="small muted mt-l">
        Cách tính: Potts–Guy (1992) ước lượng hệ số thấm từ khối lượng phân tử và logP; quy tắc 500 Da (Bos & Meinardi, 2000); số liệu phân tử theo PubChem.
        Chất có logP trên 3 được hiệu chỉnh giảm vì phần lớn giữ lại trong lớp sừng. Hệ số nền và điều kiện dùng là ước lượng biên tập, dùng để so sánh phương án
        chứ không phải số đo trên da. Xem thêm <Link href={`/recipes/${r.slug}/history`}>lịch sử phiên bản</Link>.
      </p>
    </article>
  )
}
