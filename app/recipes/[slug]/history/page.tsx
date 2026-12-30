import Empty from '@/components/Empty'
import Link from '@/components/Link'
import { notFound } from 'next/navigation'
import { loadRecipePage, recipeForMeta } from '@/lib/recipe-page'
import { RECIPE_STATUS, label } from '@/lib/labels'
import { STAGES, evolution, loadLifecycle, stageIndex } from '@/lib/lifecycle'
import { FeedbackChart } from '@/components/lifecycle/VersionCharts'
import Icon, { type IconName } from '@/components/Icon'
import { Star } from '@/components/Stars'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const r = await recipeForMeta(slug)
  return { title: r ? `Lịch sử phiên bản: ${r.title_vi}` : 'Lịch sử phiên bản' }
}

const date = (s: string | null) => (s ? new Date(s).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) : null)
const days = (a: string, b: string) => Math.max(0, Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000))
const pct = (x: number | null) => (x == null ? '–' : `${x.toLocaleString('vi-VN', { maximumFractionDigits: 2 })}%`)
const STATUS_ICON: Record<string, IconName> = { draft: 'edit', pending_review: 'schedule', published: 'check', rejected: 'close', archived: 'inventory_2' }

export default async function HistoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const { supabase, user, isPremium, isStaff, r } = await loadRecipePage(slug)
  if (!r) notFound()
  const locked = r.visibility === 'premium' && !isPremium && !isStaff && r.author_id !== user?.id
  const versions = await loadLifecycle(supabase, r)
  const recs = versions.map((v) => v.recipe)
  const latest = recs[recs.length - 1]
  const current = [...recs].reverse().find((x) => x.status === 'published') ?? null
  const draftNext = recs.some((x) => x.version > r.version && ['draft', 'pending_review', 'rejected'].includes(x.status))
  const stage = stageIndex(r, draftNext)
  const firstPub = recs.find((x) => x.published_at)?.published_at ?? null
  const totals = versions.reduce((s, v) => ({ makes: s.makes + v.stats.makes, ratings: s.ratings + v.stats.ratings }), { makes: 0, ratings: 0 })
  const evo = locked || !isPremium ? [] : evolution(recs)
  const isAuthor = !!user && r.author_id === user.id

  return (
    <article className="history">
      <nav className="crumbs small" aria-label="Đường dẫn">
        <Link href="/">Công thức</Link><span aria-hidden="true">/</span>
        <Link href={`/recipes/${r.slug}`}>{r.title_vi}</Link><span aria-hidden="true">/</span><span>Lịch sử phiên bản</span>
      </nav>
      <header className="page-head">
        <h1>Lịch sử phiên bản</h1>
        <p className="lead">
          {r.title_vi}: các phiên bản từ lúc soạn tới nay, đổi gì ở mỗi lần, và cộng đồng đánh giá từng phiên bản ra sao.
          {current && current.id !== r.id && <> Phiên bản đang dùng là <Link href={`/recipes/${current.slug}`}>v{current.version}</Link>.</>}
        </p>
      </header>

      <section className="card lc-stages" aria-label="Giai đoạn vòng đời">
        <h2 className="h3-size mt-0">Phiên bản v{r.version} đang ở giai đoạn: {STAGES[stage].label}</h2>
        <ol className="lc-track">
          {STAGES.map((s, i) => (
            <li key={s.id} className={i < stage ? 'done' : i === stage ? 'on' : ''} aria-current={i === stage ? 'step' : undefined}>
              <span className="lc-dot" aria-hidden="true">{i < stage ? <Icon name="check" /> : i + 1}</span>
              <strong>{s.label}</strong>
              <span className="tiny muted">{s.hint}</span>
            </li>
          ))}
        </ol>
        {r.status === 'published' && !draftNext && (
          <p className="small mb-0">
            {isAuthor ? 'Có phản hồi mới hoặc muốn chỉnh công thức? ' : 'Muốn biến tấu công thức này? '}
            <Link href={`/recipes/${r.slug}#cong-cu`}>{isAuthor ? 'Tạo phiên bản mới' : 'Tạo bản phái sinh'}</Link> từ trang công thức; bản đang xuất bản giữ nguyên tới khi bản mới được duyệt.
            {' '}<Link href={`/recipes/${r.slug}/optimize`}>Xem gợi ý cải tiến</Link>.
          </p>
        )}
      </section>

      <div className="kit-stats">
        <div className="card stat-box"><span className="small muted">Số phiên bản</span><strong className="mono">{recs.length}</strong></div>
        <div className="card stat-box"><span className="small muted">Xuất bản lần đầu</span><strong className="mono">{date(firstPub) ?? 'chưa'}</strong></div>
        <div className="card stat-box"><span className="small muted">Lượt làm (mọi phiên bản)</span><strong className="mono">{totals.makes}</strong></div>
        <div className="card stat-box"><span className="small muted">Đánh giá (mọi phiên bản)</span><strong className="mono">{totals.ratings}</strong></div>
      </div>

      <h2>Dòng thời gian</h2>
      <ol className="lc-timeline">
        {[...versions].reverse().map(({ recipe: v, stats, changes }) => (
          <li key={v.id} className={`lc-item st-${v.status}${v.id === r.id ? ' is-here' : ''}`}>
            <div className="lc-node" aria-hidden="true"><Icon name={STATUS_ICON[v.status] ?? 'edit'} /></div>
            <div className="card lc-card">
              <div className="row lc-head">
                <Link className="version-pill mono" href={`/recipes/${v.slug}`}>v{v.version}</Link>
                <span className={`chip status-${v.status}`}><Icon name={STATUS_ICON[v.status] ?? 'edit'} /> {label(RECIPE_STATUS, v.status)}</span>
                {v.id === latest.id && v.status !== 'published' && <span className="small muted">bản mới nhất</span>}
                {current?.id === v.id && <span className="chip status-published">đang dùng</span>}
                {v.id === r.id && <span className="small muted">(bạn đang xem)</span>}
              </div>
              <p className="small muted mt-s mb-0">
                Tạo {date(v.created_at)}
                {v.published_at && <> · xuất bản {date(v.published_at)}</>}
                {v.archived_at && <> · lưu trữ {date(v.archived_at)}</>}
                {v.published_at && v.archived_at && <> · được dùng {days(v.published_at, v.archived_at)} ngày</>}
              </p>
              {v.change_note ? (
                <blockquote className="lc-note">{v.change_note}</blockquote>
              ) : changes ? (
                <p className="small muted">Tác giả chưa ghi lý do thay đổi.</p>
              ) : (
                <p className="small muted">Phiên bản đầu tiên.</p>
              )}
              {changes && (
                <div className="lc-changes">
                  {locked ? (
                    <p className="small muted">Chi tiết thành phần của công thức Pro chỉ dành cho thành viên Pro.</p>
                  ) : !isPremium ? (
                    <p className="small muted">
                      Đổi {changes.items.length} nguyên liệu, {changes.fields.length} thông số, quy trình thêm {changes.stepsAdded} bỏ {changes.stepsRemoved} dòng.
                      {' '}Chi tiết tỷ lệ trước và sau dành cho <Link href="/nang-cap#goi" data-pro="history" aria-haspopup="dialog">thành viên Pro</Link>.
                    </p>
                  ) : changes.items.length === 0 && changes.fields.length === 0 && changes.stepsAdded + changes.stepsRemoved === 0 ? (
                    <p className="small muted">Không đổi thành phần, thông số hay quy trình so với v{v.version - 1}.</p>
                  ) : (
                    <ul className="lc-diff small">
                      {changes.items.map((d) => (
                        <li key={d.ingredientId} className={`d-${d.kind}`}>
                          <span className="lc-sign" aria-hidden="true">{d.kind === 'added' ? '+' : d.kind === 'removed' ? '−' : '~'}</span>
                          <span className="sr-only">{d.kind === 'added' ? 'Thêm' : d.kind === 'removed' ? 'Bỏ' : 'Đổi'}</span>
                          {d.name}{' '}
                          <span className="muted">
                            {d.kind === 'added' ? pct(d.after) : d.kind === 'removed' ? pct(d.before) : d.before !== d.after ? `${pct(d.before)} → ${pct(d.after)}` : `pha ${d.beforePhases.join(', ')} → ${d.afterPhases.join(', ')}`}
                          </span>
                        </li>
                      ))}
                      {changes.fields.map((f) => <li key={f.label} className="d-changed"><span className="lc-sign" aria-hidden="true">~</span>{f.label}: <span className="muted">{f.before} → {f.after}</span></li>)}
                      {changes.stepsAdded + changes.stepsRemoved > 0 && (
                        <li className="d-changed"><span className="lc-sign" aria-hidden="true">~</span>Quy trình: <span className="muted">thêm {changes.stepsAdded}, bỏ {changes.stepsRemoved} dòng</span></li>
                      )}
                    </ul>
                  )}
                  {isPremium && <Link className="small" href={`/recipes/${v.slug}/compare?with=${recs[recs.indexOf(v) - 1]?.slug ?? ''}`}>So sánh chi tiết với v{v.version - 1}</Link>}
                </div>
              )}
              <p className="small mb-0 lc-stats">
                {stats.ratings > 0 ? <><Star /> {stats.stars?.toLocaleString('vi-VN')} từ {stats.ratings} đánh giá</> : 'Chưa có đánh giá'}
                {' · '}{stats.makes} mẻ ghi lại bởi {stats.makers} người
              </p>
            </div>
          </li>
        ))}
      </ol>

      {recs.length > 1 && !locked && !isPremium && (
        <p className="notice small">Bảng tiến hoá tỷ lệ từng nguyên liệu qua {recs.length} phiên bản và so sánh chi tiết giữa các phiên bản dành cho <Link href="/nang-cap#goi" data-pro="history" aria-haspopup="dialog">thành viên Pro</Link>.</p>
      )}
      {recs.length > 1 && evo.length > 0 && (
        <section className="card lc-evo">
          <h2 className="h3-size mt-0">Tiến hoá thành phần</h2>
          <p className="small muted mt-0">Tỷ lệ gộp mọi pha của từng nguyên liệu qua các phiên bản. Màu đậm hơn là tỷ lệ cao hơn trong dòng đó; mũi tên lên, xuống là tăng, giảm so với phiên bản trước.</p>
          <div className="table-scroll">
            <table className="lc-evo-table">
              <thead><tr><th>Nguyên liệu</th>{recs.map((v) => <th key={v.id} className="num">v{v.version}</th>)}</tr></thead>
              <tbody>
                {evo.map((row) => {
                  const max = Math.max(...row.cells.map((c) => c ?? 0), 0.0001)
                  return (
                    <tr key={row.id}>
                      <th scope="row">{row.name}{row.qs && <span className="muted tiny"> (vừa đủ)</span>}</th>
                      {row.cells.map((c, i) => {
                        const prev = i > 0 ? row.cells[i - 1] : undefined
                        const delta = i === 0 ? '' : c == null && prev != null ? ' bỏ' : c != null && prev == null ? ' mới' : c != null && prev != null && c > prev ? 'len' : c != null && prev != null && c < prev ? 'xuong' : ''
                        return (
                          <td key={i} className="num lc-cell" style={{ '--a': c == null ? 0 : 0.06 + 0.3 * (c / max) } as React.CSSProperties}>
                            {c == null ? <Empty /> : pct(c)}{delta && <span className="tiny lc-delta">{delta === 'len' ? <Icon name="arrow_upward" label="tăng" /> : delta === 'xuong' ? <Icon name="arrow_downward" label="giảm" /> : delta}</span>}
                          </td>
                        )
                      })}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {recs.length > 0 && (
        <FeedbackChart points={versions.map((v) => ({ version: v.recipe.version, ratings: v.stats.ratings, makes: v.stats.makes, stars: v.stats.stars, feel: v.stats.feel, stability: v.stats.stability }))} />
      )}
    </article>
  )
}
