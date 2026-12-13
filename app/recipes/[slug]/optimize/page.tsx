import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import { loadRecipe } from '@/lib/recipes'
import { GOALS, SENSORY, TARGET, absorption, checks, labParam, sensory, suggestions, type Goal, type OptInput, type OptItem } from '@/lib/optimize'
import { PermeationChart, SensoryChart } from '@/components/optimize/OptimizeCharts'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const { supabase } = await getViewer()
  const r = await loadRecipe(supabase, slug)
  return { title: r ? `Tối ưu công thức: ${r.title_vi}` : 'Tối ưu công thức', robots: { index: false } }
}

const vn = (x: number, d = 2) => x.toLocaleString('vi-VN', { maximumFractionDigits: d })
const LEVEL = {
  serious: { icon: '✕', label: 'Cần sửa', cls: 'sev-serious' },
  warning: { icon: '!', label: 'Nên sửa', cls: 'sev-warning' },
  info: { icon: 'i', label: 'Gợi ý', cls: 'sev-info' },
  good: { icon: '✓', label: 'Đạt', cls: 'sev-good' },
} as const

export default async function OptimizePage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ goal?: string; s?: string }> }) {
  const { slug } = await params
  const sp = await searchParams
  const { supabase, user, isPremium, isStaff } = await getViewer()
  const r = await loadRecipe(supabase, slug)
  if (!r) notFound()
  const back = (
    <nav className="crumbs small" aria-label="Đường dẫn">
      <Link href="/recipes">Công thức</Link><span aria-hidden="true">/</span>
      <Link href={`/recipes/${r.slug}`}>{r.title_vi}</Link><span aria-hidden="true">/</span><span>Tối ưu</span>
    </nav>
  )
  if (r.visibility === 'premium' && !isPremium && !isStaff && r.author_id !== user?.id) {
    return <article>{back}<h1>Tối ưu công thức</h1><p>Phân tích thành phần của công thức premium chỉ dành cho thành viên premium. <Link href="/premium#goi">Đăng ký premium</Link></p></article>
  }

  const { data: ings } = await supabase.from('ingredients').select('id, name_vi, functions, phase_hint, typical_use_min, typical_use_max')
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
  const inp: OptInput = {
    items: [...merged.values()], product_type: r.product_type, contains_water: r.contains_water,
    ph: r.ph_min != null || r.ph_max != null ? [Number(r.ph_min ?? r.ph_max), Number(r.ph_max ?? r.ph_min)] : null,
  }
  const goal: Goal = GOALS.some((g) => g.id === sp.goal) ? (sp.goal as Goal) : 'balanced'
  const goalLabel = GOALS.find((g) => g.id === goal)!.label
  const sens = sensory(inp)
  const cs = checks(inp)
  const abs = absorption(inp)
  const sugg = suggestions(inp, goal, cat)
  const pro = isPremium
  const picked = pro ? sugg.find((s) => s.id === sp.s) ?? null : null
  const rows = SENSORY.map((s) => ({ key: s.key, label: s.label, hint: s.hint, value: sens[s.key], target: TARGET[goal][s.key] ?? null, drivers: sens.drivers[s.key] ?? [], after: picked ? picked.after[s.key] : undefined }))
  const order = { serious: 0, warning: 1, info: 2, good: 3 }
  const sorted = [...cs].sort((a, b) => order[a.level] - order[b.level])
  const isAuthor = !!user && r.author_id === user.id
  const ph = inp.ph ? `&ph=${(inp.ph[0] + inp.ph[1]) / 2}` : ''
  const q = (extra: Record<string, string>) => `?${new URLSearchParams({ goal, ...extra })}`

  return (
    <article className="optimize">
      {back}
      <header className="page-head">
        <h1>Tối ưu công thức</h1>
        <p className="lead">
          {r.title_vi} (v{r.version}, dạng {sens.form.toLowerCase()}): kiểm tra đủ chức năng chưa, ước lượng cảm giác trên da, xem hoạt chất có thấm được không,
          và thử các gợi ý sửa sẵn trong phòng pha chế.
        </p>
        <p className="small muted">Số liệu cảm quan là ước lượng từ đặc tính nguyên liệu, giúp so sánh các phương án; hãy làm mẻ nhỏ để kiểm chứng.</p>
      </header>

      <nav className="row goal-pick" aria-label="Mục tiêu cảm giác">
        <span className="small muted">Mục tiêu:</span>
        {GOALS.map((g) => (
          <Link key={g.id} href={q({ goal: g.id })} className={`chip big${g.id === goal ? ' on' : ''}`} aria-current={g.id === goal ? 'true' : undefined} title={g.hint}>{g.label}</Link>
        ))}
      </nav>

      <section className="card opt-checks">
        <h2 className="h3-size mt-0">Đủ chức năng chưa?</h2>
        <ul className="opt-check-list">
          {sorted.map((c) => (
            <li key={c.id} className={LEVEL[c.level].cls}>
              <span className="opt-badge"><span aria-hidden="true">{LEVEL[c.level].icon}</span> {LEVEL[c.level].label}</span>
              <div><strong className="small">{c.role}</strong><p className="small mt-0 mb-0">{c.text}{c.fix && <> <span className="muted">→ {c.fix}</span></>}</p></div>
            </li>
          ))}
        </ul>
      </section>

      <SensoryChart rows={rows} goalLabel={goalLabel} afterLabel={picked ? `Sau “${picked.title}”` : undefined} />

      <section className="opt-suggest">
        <h2>Gợi ý cải tiến</h2>
        {sugg.length === 0 ? (
          <p className="empty-state">Công thức đã khớp mục tiêu “{goalLabel}” và đủ chức năng cơ bản. Thử đổi mục tiêu ở trên để xem hướng cải tiến khác.</p>
        ) : (
          <>
          {!pro && (
            <p className="notice small">
              Bạn thấy {sugg.length} hướng cải tiến. Thay đổi cụ thể (thêm, bớt bao nhiêu %), điểm cảm giác trước và sau, và nút mở phương án trong phòng pha chế
              dành cho thành viên premium. {user ? <Link href="/premium#goi">Đăng ký premium</Link> : <Link href={`/login?next=/recipes/${r.slug}/optimize`}>Đăng nhập</Link>}
            </p>
          )}
          <div className="opt-sugg-grid">
            {sugg.map((s) => {
              if (!pro) return (
                <div key={s.id} className="card opt-sugg">
                  <h3 className="mt-0">{s.title} <span className="mega-pro" title="Premium">✦</span></h3>
                  <p className="small muted mt-0 mb-0">{s.why}</p>
                </div>
              )
              const moved = SENSORY.filter((k) => Math.abs(s.after[k.key] - s.before[k.key]) >= 0.3)
              return (
                <div key={s.id} className={`card opt-sugg${picked?.id === s.id ? ' on' : ''}`}>
                  <h3 className="mt-0">{s.title}</h3>
                  <p className="small muted mt-0">{s.why}</p>
                  <ul className="small opt-changes">{s.changes.map((c) => <li key={c}>{c}</li>)}</ul>
                  {moved.length > 0 && (
                    <ul className="tiny opt-moves">
                      {moved.map((k) => (
                        <li key={k.key}>{k.label}: <span className="mono">{vn(s.before[k.key], 1)} → {vn(s.after[k.key], 1)}</span> {s.after[k.key] > s.before[k.key] ? '▲' : '▼'}</li>
                      ))}
                    </ul>
                  )}
                  <div className="row small">
                    <Link href={q({ s: s.id }) + '#cam-giac'} scroll={false}>Xem trên biểu đồ</Link>
                    <Link href={`/lab?f=${encodeURIComponent(labParam(s.items))}&pt=${r.product_type}${ph}&recipe=${r.slug}`}>Thử trong phòng pha chế</Link>
                  </div>
                </div>
              )
            })}
          </div>
          </>
        )}
        {isAuthor && r.status === 'published' && <p className="small">Ưng một phương án? <Link href={`/recipes/${r.slug}#cong-dong`}>Tạo phiên bản mới</Link> rồi ghi lý do vào “Ghi chú thay đổi”.</p>}
      </section>

      <h2>Khả năng thấm của hoạt chất</h2>
      {abs.actives.length === 0 ? (
        <p className="empty-state">Công thức không có hoạt chất trong bảng tra (niacinamide, axit, vitamin…).</p>
      ) : (
        <>
          <PermeationChart actives={abs.actives} />
          <div className="card opt-abs">
            <ul className="opt-abs-list">
              {abs.actives.map((a) => (
                <li key={a.id}>
                  <strong className="small">{a.name} {vn(a.pct)}%</strong>
                  <p className="small mt-0 mb-0">{a.verdict}</p>
                  {a.freeAcid != null && (
                    <div className="small">
                      Ở pH {vn((inp.ph![0] + inp.ph![1]) / 2, 1)}, {vn(a.freeAcid * 100, 0)}% ở dạng axit tự do (dạng thấm và có tác dụng tẩy da chết).
                      <div className="bullet-track opt-acid" role="img" aria-label={`${vn(a.freeAcid * 100, 0)}% dạng axit tự do`}><span className="sense-fill" style={{ width: `${Math.max(1, a.freeAcid * 100)}%` }} /></div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
            <p className="small mb-0">
              <strong>Nền công thức:</strong>{' '}
              {abs.enhancers.length ? `có chất hỗ trợ thấm (${abs.enhancers.join(', ')})` : 'không có chất hỗ trợ thấm rõ rệt'}
              {abs.occlusive ? '; lớp khoá ẩm (bơ, sáp) làm lớp sừng ngậm nước hơn nên hoạt chất ưa nước thấm tốt hơn.' : '.'}
            </p>
          </div>
        </>
      )}
      <p className="small muted mt-l">
        Nguồn: phương trình Potts–Guy (1992) ước lượng hệ số thấm qua da từ khối lượng phân tử và logP; quy tắc 500 Da (Bos & Meinardi, 2000); số liệu phân tử theo PubChem.
        Xem thêm <Link href={`/recipes/${r.slug}/history`}>lịch sử phiên bản</Link>.
      </p>
    </article>
  )
}
