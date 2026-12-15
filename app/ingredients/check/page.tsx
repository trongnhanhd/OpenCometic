import Link from 'next/link'
import { TRAY_MAX, trayString } from '@/lib/tray'
import Icon from '@/components/Icon'
import { getViewer } from '@/lib/supabase/server'
import { fnLabel } from '@/lib/ingredients'
import { pairings, phWindow, structureNotes, type CompatGuide, type CompatIng } from '@/lib/compat'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Kiểm tra kết hợp nguyên liệu',
  description: 'Chọn các nguyên liệu định dùng chung để xem khoảng pH chung, cặp nên dùng cùng, điều cần tránh và giới hạn nồng độ.',
  alternates: { canonical: '/ingredients/check' },
}

const ING = /^ing_[a-z0-9_]+$/
type Limit = { ingredient_id: string; jurisdiction: string; product_type: string; max_pct: number }
type Range = { ingredient_id: string; effect_vi: string; min_pct: number; max_pct: number }
type Guide = CompatGuide & { role_vi: string }

const LEVEL: Record<string, string> = { danger: 'error-text', warning: 'warn-text', info: 'muted' }

export default async function CheckPage({ searchParams }: { searchParams: Promise<{ i?: string | string[] }> }) {
  const sp = await searchParams
  const picked = [...new Set((Array.isArray(sp.i) ? sp.i : sp.i ? [sp.i] : []).filter((x) => ING.test(x)))].slice(0, 20)
  const { supabase, isPremium } = await getViewer()
  const { data: allData } = await supabase
    .from('ingredients')
    .select('id, name_vi, functions, phase_hint, typical_use_min, typical_use_max')
    .eq('status', 'approved')
    .order('name_vi')
  const all = (allData ?? []) as CompatIng[]
  const byId = new Map(all.map((i) => [i.id, i]))
  const chosen = picked.map((id) => byId.get(id)).filter(Boolean) as CompatIng[]
  const ids = chosen.map((i) => i.id)
  const name = (id: string) => byId.get(id)?.name_vi ?? id

  const [{ data: guideData }, { data: rangeData }, { data: limitData }] = ids.length
    ? await Promise.all([
        isPremium
          ? supabase.from('ingredient_guides').select('ingredient_id, role_vi, ph_min, ph_max, pairs_with, avoid_vi, add_phase_vi, pairs_note_vi').in('ingredient_id', ids)
          : Promise.resolve({ data: [] }),
        isPremium
          ? supabase.from('ingredient_effect_ranges').select('ingredient_id, effect_vi, min_pct, max_pct').in('ingredient_id', ids).order('position')
          : Promise.resolve({ data: [] }),
        supabase.from('regulatory_limits').select('ingredient_id, jurisdiction, product_type, max_pct').in('ingredient_id', ids),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }]
  const guides = (guideData ?? []) as Guide[]
  const ranges = (rangeData ?? []) as Range[]
  const limits = (limitData ?? []) as Limit[]
  const ph = phWindow(guides)
  const { good, suggest } = pairings(ids, guides)
  const notes = structureNotes(chosen)
  const href = (list: string[]) => `/ingredients/check?${list.map((x) => `i=${x}`).join('&')}`

  return (
    <>
      <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/ingredients">Nguyên liệu</Link><span aria-hidden="true">/</span><span>Kiểm tra kết hợp</span></nav>
      <header className="page-head">
      <h1>Kiểm tra kết hợp nguyên liệu</h1>
      <p className="lead">
        Chọn các nguyên liệu bạn định dùng chung (tối đa 20). Công cụ kiểm tra cấu trúc công thức và giới hạn pháp lý cho mọi người;
        khoảng pH chung, cặp nên dùng cùng, điều cần tránh và nồng độ theo tác dụng dành cho thành viên Pro.
        Đây là gợi ý ban đầu, không thay cho thử nghiệm độ ổn định và thử thách vi sinh.
      </p>
      </header>

      <div className="layout-side check-layout">
      <div className="check-results">
      {chosen.length === 0 && (
        <div className="empty-state"><Icon name="compare_arrows" /><p>Chọn ít nhất một nguyên liệu ở khung bên để xem kết quả kiểm tra.</p></div>
      )}

      {chosen.length > 0 && (
        <>
          <div className="section-head"><h2>Đã chọn</h2><span className="count-pill">{chosen.length}</span></div>
          <ul className="chips ing-chips">
            {chosen.map((i) => (
              <li key={i.id} className="chip big">
                <Link href={`/ingredients/${i.id}`}>{i.name_vi}</Link>{' '}
                <Link className="chip-x" href={href(ids.filter((x) => x !== i.id))} aria-label={`Bỏ ${i.name_vi}`}>×</Link>
              </li>
            ))}
          </ul>

          <section className="card panel check-card">
          <h2 className="aside-title"><Icon name="science" /> Cấu trúc công thức</h2>
          {notes.length === 0 ? <p className="ok">Không thấy thiếu thành phần cấu trúc nào.</p> : (
            <ul className="check-notes">{notes.map((n) => <li key={n.text} className={LEVEL[n.level]}>{n.text}</li>)}</ul>
          )}
          </section>

          <section className="check-section">
          <div className="section-head"><h2>Nồng độ</h2></div>
          <div className="table-wrap data-table"><table>
            <thead><tr><th>Nguyên liệu</th><th>Thường dùng</th><th>Giới hạn pháp lý (tối đa)</th>{isPremium && <th>Theo tác dụng</th>}</tr></thead>
            <tbody>
              {chosen.map((i) => {
                const lim = limits.filter((l) => l.ingredient_id === i.id)
                return (
                  <tr key={i.id}>
                    <td>{i.name_vi}</td>
                    <td>{i.typical_use_min != null || i.typical_use_max != null ? `${i.typical_use_min ?? '?'}–${i.typical_use_max ?? '?'}%` : '—'}</td>
                    <td className="small">
                      {lim.length ? lim.map((l) => `${l.jurisdiction} ${l.max_pct}%${l.product_type !== 'all' ? (l.product_type === 'leave_on' ? ' (lưu trên da)' : ' (rửa trôi)') : ''}`).join('; ') : '—'}
                    </td>
                    {isPremium && (
                      <td className="small">
                        {ranges.filter((r) => r.ingredient_id === i.id).map((r) => `${r.effect_vi}: ${r.min_pct}–${r.max_pct}%`).join('; ') || '—'}
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table></div>
          </section>

          {!isPremium ? (
            <div className="card tonal cta-strip">
              <Icon name="auto_awesome" />
              <p className="fw-normal">
                <strong>Khoảng pH chung, cặp nên dùng cùng, điều cần tránh và pha thêm vào</strong> dựa trên hướng dẫn nguyên liệu của
                ban biên tập, dành cho thành viên Pro.
              </p>
              <Link className="btn pill" href="/nang-cap">Xem gói Pro</Link>
            </div>
          ) : (
            <div className="check-premium">
              <section className="card panel check-card">
              <h2 className="aside-title"><Icon name="biotech" /> Khoảng pH</h2>
              {ph.kind === 'none' && <p className="muted">Chưa có nguyên liệu nào được ghi khoảng pH hiệu quả.</p>}
              {ph.kind === 'ok' && <p className="ok">Khoảng pH chung: <strong>{ph.min}–{ph.max}</strong> (từ {ph.from.map(name).join(', ')}).</p>}
              {ph.kind === 'conflict' && (
                <p className="error">
                  Xung đột pH: {name(ph.high.id)} cần pH ≥ {ph.high.min} nhưng {name(ph.low.id)} chỉ hiệu quả tới pH {ph.low.max}.
                  Cân nhắc thay một trong hai, hoặc tách thành hai sản phẩm.
                </p>
              )}
              </section>

              {good.length > 0 && (
                <section className="card panel check-card">
                  <h2 className="aside-title"><Icon name="thumb_up" /> Kết hợp tốt</h2>
                  <ul className="chips">{good.map(([a, b]) => <li key={a + b} className="chip mint">{name(a)} + {name(b)}</li>)}</ul>
                </section>
              )}
              {suggest.size > 0 && (
                <section className="card panel check-card">
                  <h2 className="aside-title"><Icon name="add_circle" /> Nên cân nhắc thêm</h2>
                  <ul className="rules-list">
                    {[...suggest].map(([id, by]) => (
                      <li key={id}>
                        <Link href={href([...ids, id])}>{name(id)}</Link> <span className="small muted">(gợi ý từ hướng dẫn của {by.map(name).join(', ')})</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <div className="section-head"><h2>Lưu ý từng nguyên liệu</h2></div>
              {guides.length === 0 && <p className="muted">Chưa có hướng dẫn cho các nguyên liệu đã chọn.</p>}
              <dl className="guide-list">
                {chosen.filter((i) => guides.some((g) => g.ingredient_id === i.id)).map((i) => {
                  const g = guides.find((x) => x.ingredient_id === i.id)!
                  return (
                    <div key={i.id} className="guide-item">
                      <dt><Link href={`/ingredients/${i.id}`}>{i.name_vi}</Link> <span className="small muted">· {g.role_vi}</span></dt>
                      <dd className="small">
                        {g.add_phase_vi && <div>Thêm vào: {g.add_phase_vi}</div>}
                        {g.avoid_vi && <div className="warn-text">Cần tránh: {g.avoid_vi}</div>}
                        {g.pairs_note_vi && <div>Kết hợp: {g.pairs_note_vi}</div>}
                      </dd>
                    </div>
                  )
                })}
              </dl>
            </div>
          )}
        </>
      )}
      </div>

      <aside className="side-panel">
      <form method="get" className="card panel review-form">
        <h2 className="aside-title"><Icon name="tune" /> Chọn nguyên liệu</h2>
        <label className="field">
          <span>Nguyên liệu <span className="muted">(giữ Ctrl / ⌘ để chọn nhiều, tối đa 20)</span></span>
          <select name="i" multiple size={14} defaultValue={ids} className="multi-select">
            {all.map((i) => <option key={i.id} value={i.id}>{i.name_vi}{i.functions[0] ? ` · ${fnLabel(i.functions[0])}` : ''}</option>)}
          </select>
        </label>
        <div className="manage-grid">
          <button className="btn pill" type="submit">Kiểm tra</button>
          {ids.length > 0 && <Link className="btn secondary pill" href="/ingredients/check">Chọn lại</Link>}
          {ids.length > 0 && <Link className="btn secondary pill" href={`/ingredients?tray=${trayString(ids.filter((x) => x !== 'ing_aqua').slice(0, TRAY_MAX))}#khay`}><Icon name="science" /> Cho vào khay để pha</Link>}
        </div>
      </form>
      </aside>
      </div>
    </>
  )
}
