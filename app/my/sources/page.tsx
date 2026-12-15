import Link from 'next/link'
import { redirect } from 'next/navigation'
import Icon from '@/components/Icon'
import Flash from '@/components/Flash'
import { getViewer } from '@/lib/supabase/server'
import { RESEARCH_PROMPTS, SOURCE_KIND, SOURCE_SELECT, SOURCE_STAGE, costPer100g, sourceExpiry, type MySource } from '@/lib/sources'
import { trayString } from '@/lib/tray'
import { PRICE_STAT_SELECT, cheapestByIngredient, per100g, type PriceStat } from '@/lib/suppliers'
import { addSource, deleteSource, updateSource } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Nguồn nguyên liệu riêng', robots: { index: false } }

type Ing = { id: string; name_vi: string }
type SP = { ing?: string; stage?: string }

const vnd = (n: number) => `${Math.round(n).toLocaleString('vi-VN')} đ`
const fmtD = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('vi-VN', { timeZone: 'UTC' })

function SourceFields({ s, ings, ing }: { s?: MySource; ings: Ing[]; ing?: string | null }) {
  return (
    <>
      <div className="form-row">
        <label className="field"><span>Tên nguồn *</span><input name="name" required maxLength={120} defaultValue={s?.name ?? ''} placeholder="Ví dụ: Dầu ngâm hoa cúc, Trà xanh Thái Nguyên" /></label>
        <label className="field"><span>Tương đương nguyên liệu trong thư viện</span>
          <select name="ingredient_id" defaultValue={s?.ingredient_id ?? ing ?? ''}>
            <option value="">Chưa có, hoặc chưa biết</option>
            {ings.map((i) => <option key={i.id} value={i.id}>{i.name_vi}</option>)}
          </select>
        </label>
      </div>
      <div className="form-row">
        <label className="field"><span>Loại nguồn</span>
          <select name="kind" defaultValue={s?.kind ?? 'bought'}>
            {Object.entries(SOURCE_KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label className="field"><span>Trạng thái</span>
          <select name="stage" defaultValue={s?.stage ?? 'researching'}>
            {Object.entries(SOURCE_STAGE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
      </div>
      <label className="field"><span>Lấy ở đâu</span><input name="origin_note" maxLength={500} defaultValue={s?.origin_note ?? ''} placeholder="Nhà cung cấp, chợ, vùng trồng, lô hàng…" /></label>
      <label className="field"><span>Cách làm hoặc quy trình</span>
        <textarea name="method" rows={4} maxLength={4000} defaultValue={s?.method ?? ''} placeholder="Nguyên liệu thô, dung môi, tỷ lệ, nhiệt độ, thời gian, cách lọc…" />
      </label>
      <label className="field"><span>Ghi chú tìm hiểu</span>
        <textarea name="research" rows={5} maxLength={4000} defaultValue={s?.research ?? (s ? '' : RESEARCH_PROMPTS.map((p) => `- ${p}: `).join('\n'))} />
      </label>
      <label className="field"><span>Tài liệu tham khảo (mỗi liên kết cách nhau bằng dấu cách hoặc xuống dòng, tối đa 10)</span>
        <textarea name="links" rows={2} maxLength={5000} defaultValue={(s?.links ?? []).join('\n')} placeholder="https://…" />
      </label>
      <div className="form-row">
        <label className="field"><span>Chi phí một mẻ (đ)</span><input name="cost_vnd" inputMode="numeric" defaultValue={s?.cost_vnd ?? ''} placeholder="120.000" /></label>
        <label className="field"><span>Thu được (g)</span><input name="yield_g" inputMode="decimal" defaultValue={s?.yield_g ?? ''} /></label>
      </div>
      <div className="form-row">
        <label className="field"><span>Ngày làm hoặc mua</span><input name="made_on" type="date" defaultValue={s?.made_on ?? ''} /></label>
        <label className="field"><span>Dùng được bao nhiêu ngày</span><input name="shelf_life_days" inputMode="numeric" defaultValue={s?.shelf_life_days ?? ''} /></label>
      </div>
    </>
  )
}

export default async function MySourcesPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const { supabase, user } = await getViewer()
  if (!user) redirect('/login?next=/my/sources')
  const [{ data: ingData }, { data: srcData, error }] = await Promise.all([
    supabase.from('ingredients').select('id, name_vi').eq('status', 'approved').neq('id', 'ing_aqua').order('name_vi'),
    supabase.from('my_ingredient_sources').select(SOURCE_SELECT).order('updated_at', { ascending: false }),
  ])
  const linked = [...new Set(((srcData ?? []) as MySource[]).map((x) => x.ingredient_id).filter((x): x is string => !!x))]
  const { data: priceData } = linked.length ? await supabase.from('supplier_price_stats').select(PRICE_STAT_SELECT).in('ingredient_id', linked) : { data: [] }
  const market = cheapestByIngredient((priceData ?? []) as PriceStat[])
  // Các mẻ đã dùng từng nguồn, kèm kết quả theo dõi (tách lớp, mốc…) để so nguồn
  const srcIds = ((srcData ?? []) as MySource[]).map((x) => x.id)
  const { data: useData } = srcIds.length
    ? await supabase.from('make_ingredient_sources').select('source_id, make:recipe_makes(id, made_on, recipe:recipes(title_vi))').in('source_id', srcIds)
    : { data: [] }
  type MakeRef = { id: number; made_on: string; recipe: { title_vi: string } | null }
  type Use = { source_id: number; make: MakeRef | null }
  const uses = ((useData ?? []) as unknown as Use[]).filter((u) => u.make)
  // Đối chứng: mẻ dùng hàng mua ở cửa hàng cho cùng nguyên liệu
  const { data: boughtData } = linked.length
    ? await supabase.from('make_ingredient_sources').select('ingredient_id, supplier:suppliers(name), make:recipe_makes(id, made_on, recipe:recipes(title_vi))').in('ingredient_id', linked).not('supplier_id', 'is', null)
    : { data: [] }
  type Bought = { ingredient_id: string; supplier: { name: string } | null; make: MakeRef | null }
  const bought = ((boughtData ?? []) as unknown as Bought[]).filter((b) => b.make)
  const makeIds = [...new Set([...uses.map((u) => u.make!.id), ...bought.map((b) => b.make!.id)])]
  const { data: chkData } = makeIds.length
    ? await supabase.from('make_checks').select('make_id, week, separated, smell_changed, color_changed, mold').in('make_id', makeIds)
    : { data: [] }
  type Chk = { make_id: number; week: number; separated: boolean; smell_changed: boolean; color_changed: boolean; mold: boolean }
  const verdict = new Map<number, { weeks: number; bad: string[] }>()
  for (const c of (chkData ?? []) as Chk[]) {
    const v = verdict.get(c.make_id) ?? { weeks: 0, bad: [] }
    v.weeks = Math.max(v.weeks, c.week)
    for (const [k, t] of [['mold', 'mốc'], ['separated', 'tách lớp'], ['smell_changed', 'đổi mùi'], ['color_changed', 'đổi màu']] as const)
      if (c[k] && !v.bad.includes(t)) v.bad.push(t)
    verdict.set(c.make_id, v)
  }
  const boughtOf = (ing: string | null) => (ing ? bought.filter((b) => b.ingredient_id === ing) : [])
  const usesOf = (id: number) => uses.filter((u) => u.source_id === id).map((u) => u.make!).sort((a, b) => b.made_on.localeCompare(a.made_on))
  const ings = (ingData ?? []) as Ing[]
  const Verdict = ({ id }: { id: number }) => {
    const v = verdict.get(id)
    if (!v) return <span className="muted">chưa ghi theo dõi</span>
    return v.bad.length ? <span className="warn-text">{v.bad.join(', ')} (đến tuần {v.weeks})</span> : <span className="ok-text">ổn đến tuần {v.weeks}</span>
  }
  const nameOf = new Map(ings.map((i) => [i.id, i.name_vi]))
  const all = (srcData ?? []) as MySource[]
  const stage = sp.stage && sp.stage in SOURCE_STAGE ? sp.stage : null
  const list = stage ? all.filter((s) => s.stage === stage) : all
  const preIng = sp.ing && nameOf.has(sp.ing) ? sp.ing : null
  const count = (k: string) => all.filter((s) => s.stage === k).length
  // Nguồn đang dùng hoặc đang thử đã nối với thư viện → đưa thẳng vào khay công thức
  const usable = [...new Set(all.filter((s) => s.ingredient_id && (s.stage === 'in_use' || s.stage === 'testing')).map((s) => s.ingredient_id!))]

  return (
    <>
      <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/my">Của tôi</Link><span aria-hidden="true">/</span><span>Nguồn nguyên liệu riêng</span></nav>
      <header className="page-head">
        <h1>Nguồn nguyên liệu riêng</h1>
        <p className="lead">
          Sổ tay cho nguyên liệu bạn tự tìm nguồn hoặc tự làm: mua ở đâu, cách chiết hay ngâm, ghi chú tìm hiểu, tài liệu, giá vốn và hạn dùng.
          Nối mỗi nguồn với nguyên liệu tương đương trong thư viện để dùng nó khi lên công thức. Chỉ bạn thấy sổ này.
        </p>
      </header>
      <Flash />

      <div className="layout-side">
        <div>
          <div className="chips mb-m" role="group" aria-label="Lọc theo trạng thái">
            <Link className={`chip big${!stage ? ' active' : ''}`} href="/my/sources">Tất cả ({all.length})</Link>
            {Object.entries(SOURCE_STAGE).map(([k, v]) => (
              <Link key={k} className={`chip big${stage === k ? ' active' : ''}`} href={`/my/sources?stage=${k}`}>{v} ({count(k)})</Link>
            ))}
          </div>

          {error && <p className="error">Không tải được sổ nguồn: {error.message}</p>}
          {!error && list.length === 0 && (
            <div className="empty-state mb-l">
              <Icon name="spa" />
              <p>{all.length ? 'Không có nguồn nào ở trạng thái này.' : 'Sổ còn trống. Thêm nguồn đầu tiên ở mẫu bên dưới.'}</p>
            </div>
          )}

          <div className="stack mb-l">
            {list.map((s) => {
              const c = costPer100g(s)
              const exp = sourceExpiry(s)
              const expired = exp != null && exp < new Date().toISOString().slice(0, 10)
              return (
                <article key={s.id} id={`nguon-${s.id}`} className="card">
                  <div className="section-head">
                    <h3 className="m-0">{s.name}</h3>
                    <span className="row">
                      <span className="chip">{SOURCE_KIND[s.kind] ?? s.kind}</span>
                      <span className={`chip${s.stage === 'in_use' ? ' mint' : ''}`}>{SOURCE_STAGE[s.stage] ?? s.stage}</span>
                    </span>
                  </div>
                  <dl className="facts">
                    {s.ingredient_id && <><dt>Tương đương</dt><dd><Link href={`/ingredients/${s.ingredient_id}`}>{nameOf.get(s.ingredient_id) ?? s.ingredient_id}</Link></dd></>}
                    {s.origin_note && <><dt>Lấy ở đâu</dt><dd>{s.origin_note}</dd></>}
                    {c != null && <><dt>Giá vốn</dt><dd className="mono">{vnd(c)} / 100 g</dd></>}
                    {s.ingredient_id && (() => {
                      const m = market.get(s.ingredient_id)
                      if (!m) return <><dt>Trên thị trường</dt><dd className="small muted">Chưa ai báo giá · <Link href={`/ingredients/${s.ingredient_id}#noi-mua`}>nơi bán</Link></dd></>
                      const mk = m.vndPerG * 100
                      const diff = c != null && mk > 0 ? Math.round(((c - mk) / mk) * 100) : null
                      return (
                        <><dt>Trên thị trường</dt><dd>
                          <span className="mono">từ {per100g(m.vndPerG)} / 100 g</span>
                          {diff != null && <span className={diff <= 0 ? 'ok-text' : 'warn-text'}> · nguồn của bạn {c === 0 ? 'gần như không tốn tiền' : diff <= 0 ? `rẻ hơn ${-diff} %` : `đắt hơn ${diff} %`}</span>}
                          {' · '}<Link href={`/ingredients/${s.ingredient_id}#noi-mua`}>nơi bán</Link>
                        </dd></>
                      )
                    })()}
                    {exp && <><dt>Hạn dùng</dt><dd className={expired ? 'error-text' : undefined}>{fmtD(exp)}{expired ? ' (đã quá hạn)' : ''}</dd></>}
                  </dl>
                  {s.method && <><h4 className="mt-s mb-0">Cách làm</h4><p className="small prewrap m-0">{s.method}</p></>}
                  {s.research && <><h4 className="mt-s mb-0">Ghi chú tìm hiểu</h4><p className="small prewrap m-0">{s.research}</p></>}
                  {usesOf(s.id).length > 0 && (
                    <>
                      <h4 className="mt-s mb-0">Đã dùng trong {usesOf(s.id).length} mẻ</h4>
                      <ul className="small m-0">
                        {usesOf(s.id).map((mk) => {
                          return (
                            <li key={mk.id}>
                              <Link href={`/my/batches/${mk.id}`}>{mk.recipe?.title_vi ?? 'Mẻ'} ({fmtD(mk.made_on)})</Link> · <Verdict id={mk.id} />
                            </li>
                          )
                        })}
                      </ul>
                      {boughtOf(s.ingredient_id).length > 0 && (
                        <>
                          <p className="small muted m-0 mt-s">Đối chứng, mẻ dùng hàng mua:</p>
                          <ul className="small m-0">
                            {boughtOf(s.ingredient_id).map((b) => (
                              <li key={b.make!.id}>
                                <Link href={`/my/batches/${b.make!.id}`}>{b.make!.recipe?.title_vi ?? 'Mẻ'} ({fmtD(b.make!.made_on)})</Link>
                                {b.supplier ? <span className="muted"> · {b.supplier.name}</span> : null} · <Verdict id={b.make!.id} />
                              </li>
                            ))}
                          </ul>
                        </>
                      )}
                    </>
                  )}
                  {s.links.length > 0 && (
                    <ul className="small mt-s">{s.links.map((l) => <li key={l}><a href={l} target="_blank" rel="noopener noreferrer nofollow">{l}</a></li>)}</ul>
                  )}
                  <div className="row-actions">
                    {s.ingredient_id && (s.stage === 'researching' || s.kind === 'bought') && (
                      <Link className="btn secondary pill small-btn" href={`/shopping?d=${encodeURIComponent(`${s.ingredient_id.replace(/^ing_/, '')}:100`)}&dg=30&dn=${encodeURIComponent(`Mua thử: ${s.name}`)}&own=0`}>
                        <Icon name="shopping_cart" /> Mua thử để so sánh
                      </Link>
                    )}
                    {s.ingredient_id && (
                      <Link className="btn secondary pill small-btn" href={`/ingredients?tray=${encodeURIComponent(trayString([s.ingredient_id]))}#khay`}>
                        <Icon name="science" /> Lên công thức với nguồn này
                      </Link>
                    )}
                    <details className="source-edit">
                      <summary className="btn secondary pill small-btn">Sửa</summary>
                      <form action={updateSource} className="card stack mt-s">
                        <input type="hidden" name="id" value={s.id} />
                        <SourceFields s={s} ings={ings} />
                        <button className="btn pill" type="submit">Lưu thay đổi</button>
                      </form>
                    </details>
                    <form action={deleteSource}>
                      <input type="hidden" name="id" value={s.id} />
                      <button className="link-btn small" type="submit">Xoá</button>
                    </form>
                  </div>
                </article>
              )
            })}
          </div>

          <section id="them" aria-labelledby="them-h">
            <h2 id="them-h">Thêm nguồn nguyên liệu</h2>
            <form action={addSource} className="card stack">
              <SourceFields ings={ings} ing={preIng} />
              <button className="btn pill" type="submit"><Icon name="add_circle" /> Thêm vào sổ</button>
            </form>
          </section>
        </div>

        <aside className="side-panel">
          <div className="panel">
            <div className="panel-head">
              <span className="spark"><Icon name="science" /></span>
              <div>
                <h2>Dùng nguồn riêng khi lên công thức</h2>
                <p className="small muted">Nguồn đang thử hoặc đang dùng, đã nối với thư viện</p>
              </div>
            </div>
            {usable.length ? (
              <>
                <p className="small">{usable.map((id) => nameOf.get(id) ?? id).join(', ')}</p>
                <Link className="btn pill block" href={`/ingredients?tray=${encodeURIComponent(trayString(usable))}#khay`}>Cho cả vào khay công thức</Link>
              </>
            ) : (
              <p className="small muted">Chưa có. Đặt trạng thái “Đang thử” hoặc “Đang dùng” và chọn nguyên liệu tương đương để dùng ở đây.</p>
            )}
            <hr />
            <h3>Từ sổ tay ra cộng đồng</h3>
            <ul className="tool-list">
              <li><Link href="/ingredients/propose"><Icon name="add_circle" /> Đề xuất thêm vào thư viện</Link></li>
              <li><Link href="/sharing#dang-tin"><Icon name="share" /> Chia lẻ phần làm dư</Link></li>
              <li><Link href="/community/new?c=active"><Icon name="forum" /> Hỏi kinh nghiệm cộng đồng</Link></li>
              <li><Link href="/suppliers"><Icon name="storefront" /> Tìm nhà cung cấp</Link></li>
            </ul>
            <p className="small muted mt-s">
              Nguyên liệu tự làm chưa qua kiểm nghiệm. Ghi rõ cách làm và theo dõi mẻ ở <Link href="/my/batches">Nhật ký mẻ</Link> trước khi dùng thường xuyên.
            </p>
          </div>
        </aside>
      </div>
    </>
  )
}
