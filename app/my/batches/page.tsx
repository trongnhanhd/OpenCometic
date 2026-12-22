import Link from 'next/link'
import Icon from '@/components/Icon'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import { CHECK_SELECT, CHECK_WEEKS, checkSummary, dueWeeks, type MakeCheck } from '@/lib/batches'
import { loadMakeChoices } from '@/lib/batch-choices'
import { daysSince, dueDays, type SampleCode } from '@/lib/stability'
import { addMake, deleteMake, saveCheck } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Nhật ký mẻ', robots: { index: false } }

type Make = { id: number; recipe_id: string; batch_g: number | null; ph_measured: number | null; note: string | null; made_on: string; recipe: { slug: string; title_vi: string; contains_water: boolean } | null }

export default async function BatchesPage({ searchParams }: { searchParams: Promise<{ recipe?: string }> }) {
  const sp = await searchParams
  const { supabase, user } = await getViewer()
  if (!user) redirect('/login?next=/my/batches')
  const { data } = await supabase
    .from('recipe_makes')
    .select('id, recipe_id, batch_g, ph_measured, note, made_on, recipe:recipes(slug, title_vi, contains_water)')
    .eq('user_id', user.id)
    .order('made_on', { ascending: false })
    .limit(100)
  const makes = (data ?? []) as unknown as Make[]
  const { library: choices, shared } = await loadMakeChoices(supabase, user.id)
  // Mở từ trang công thức (“Thêm vào nhật ký mẻ”): điền sẵn công thức
  const presetShared = shared.find((c) => c.id === sp.recipe)?.id ?? ''
  const presetLib = presetShared ? '' : choices.find((c) => c.id === sp.recipe)?.label ?? ''
  const { data: checkData } = makes.length
    ? await supabase.from('make_checks').select(CHECK_SELECT).in('make_id', makes.map((m) => m.id)).order('week')
    : { data: [] }
  const checks = new Map<number, MakeCheck[]>()
  for (const c of (checkData ?? []) as MakeCheck[]) checks.set(c.make_id, [...(checks.get(c.make_id) ?? []), c])
  const today = new Date().toISOString().slice(0, 10)

  // Thử ổn định nhanh: mốc ngày đã tới mà lọ chưa ghi
  const { data: planRows } = makes.length
    ? await supabase.from('stability_plans').select('make_id, started_on, stability_samples(code, stability_checks(day))').in('make_id', makes.map((m) => m.id))
    : { data: [] }
  type PlanRow = { make_id: number; started_on: string; stability_samples: { code: SampleCode; stability_checks: { day: number }[] }[] }
  const plans = new Map(((planRows ?? []) as PlanRow[]).map((p) => [p.make_id, p]))
  const stabDue = new Map<number, string[]>()
  for (const p of plans.values()) {
    const e = daysSince(p.started_on)
    const list = p.stability_samples.flatMap((s) => dueDays(s.code, s.stability_checks.map((c) => c.day), e).map((d) => `lọ ${s.code} ngày ${d}`))
    if (list.length) stabDue.set(p.make_id, list)
  }
  const todayList = makes.flatMap((m) => {
    const w = dueWeeks(m.made_on, (checks.get(m.id) ?? []).map((c) => c.week)).map((x) => `tuần ${x}`)
    const items = [...(stabDue.get(m.id) ?? []), ...w]
    return items.length ? [{ m, items }] : []
  })

  return (
    <>
      <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/my">Của tôi</Link><span aria-hidden="true">/</span><span>Nhật ký mẻ</span></nav>
      <header className="page-head">
        <div className="head-row">
          <h1 className="m-0">Nhật ký mẻ</h1>
          <a className="btn pill" href="#them-me"><Icon name="add_circle" /> Thêm mẻ</a>
        </div>
        <p className="lead">
          Ghi lại mẻ của bạn sau 1, 4 và 12 tuần: có tách lớp, đổi mùi, đổi màu, mốc không, pH bao nhiêu. Nhật ký của mọi người được
          tổng hợp thành mục “Độ ổn định từ cộng đồng” trên trang công thức. Thêm mẻ ngay tại đây (chọn công thức đã làm), hoặc bằng nút “Ghi mẻ này” ở cuối chế độ làm từng bước, kèm tuỳ chọn chia mẻ để thử ổn định nhanh.
        </p>
      </header>
      <Flash />
      <section className="card panel mb-m" id="them-me" aria-labelledby="them-me-h">
        <h2 id="them-me-h" className="aside-title"><Icon name="add_circle" /> Thêm mẻ</h2>
        <form action={addMake} className="add-make">
          <datalist id="recipe-options">{choices.map((c) => <option key={c.id} value={c.label} />)}</datalist>
          <div className="make-source">
            <label className="field"><span>Công thức trong Thư viện công thức</span>
              <input name="recipe" list="recipe-options" autoComplete="off" placeholder="Gõ tên công thức rồi chọn trong gợi ý" maxLength={300} defaultValue={presetLib} />
            </label>
            {shared.length > 0 && (
              <>
                <span className="small muted make-or">hoặc</span>
                <label className="field"><span>Công thức được chia sẻ với bạn ({shared.length})</span>
                  <select name="shared" defaultValue={presetShared}>
                    <option value="">Không chọn</option>
                    {shared.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                  </select>
                </label>
              </>
            )}
          </div>
          <div className="batch-fields">
            <label className="field"><span>Ngày làm</span><input name="made_on" type="date" max={today} defaultValue={today} /></label>
            <label className="field"><span>Khối lượng mẻ (g)</span><input name="batch_g" inputMode="decimal" className="input-xs" /></label>
            <label className="field"><span>pH lúc làm</span><input name="ph" inputMode="decimal" className="input-xs" /></label>
            <label className="field grow"><span>Ghi chú</span><input name="note" maxLength={2000} placeholder="Đổi gì so với công thức, cảm nhận ban đầu…" /></label>
          </div>
          <div className="row wrap-row">
            <button className="btn pill small-btn" type="submit"><Icon name="add_circle" /> Thêm vào nhật ký</button>
            <Link className="btn secondary pill small-btn" href="/recipes"><Icon name="search" /> Tìm trong Thư viện công thức</Link>
          </div>
        </form>
        <p className="tiny muted m-0">
          Chọn công thức từ Thư viện công thức{shared.length > 0 ? ' hoặc công thức được chia sẻ riêng cho bạn' : ''}. Trên trang mỗi công thức cũng có nút “Thêm vào nhật ký mẻ”.
          Chỉ ghi được mẻ của công thức đã xuất bản; công thức nháp của bạn: xuất bản xong rồi ghi mẻ.
        </p>
      </section>
      {todayList.length > 0 && (
        <section className="status-card due-card today-card" aria-label="Hôm nay cần kiểm tra">
          <Icon name="notifications" />
          <div>
            <strong>Hôm nay cần kiểm tra</strong>
            <ul className="today-list small">
              {todayList.map(({ m, items }) => (
                <li key={m.id}><Link href={`/my/batches/${m.id}`}>{m.recipe?.title_vi ?? m.recipe_id} ({new Date(`${m.made_on}T00:00:00Z`).toLocaleDateString('vi-VN', { timeZone: 'UTC' })})</Link>: {items.join(', ')}</li>
              ))}
            </ul>
          </div>
        </section>
      )}
      {makes.length === 0 && (
        <div className="empty-state">
          <Icon name="history" />
          <p>Bạn chưa ghi mẻ nào.</p>
        </div>
      )}
      {makes.length > 0 && <h2 className="sr-only">Các mẻ đã ghi</h2>}
      {makes.map((m) => {
        const list = checks.get(m.id) ?? []
        const due = dueWeeks(m.made_on, list.map((c) => c.week))
        const next = due[0] ?? CHECK_WEEKS.find((w) => !list.some((c) => c.week === w)) ?? null
        return (
          <section key={m.id} id={`me-${m.id}`} className="card batch-card">
            <h3 className="m-0 row wrap-row">
              <Icon name="menu_book" className="tile-icon" />
              <Link href={`/my/batches/${m.id}`}>{m.recipe ? m.recipe.title_vi : m.recipe_id}</Link>
              {plans.has(m.id) && <span className="chip mint"><Icon name="science" /> Thử nhanh</span>}
            </h3>
            <p className="small muted batch-meta">
              Làm ngày {new Date(`${m.made_on}T00:00:00Z`).toLocaleDateString('vi-VN', { timeZone: 'UTC' })}
              {m.batch_g ? ` · ${m.batch_g} g` : ''}
              {m.ph_measured != null ? ` · pH lúc làm ${String(m.ph_measured).replace('.', ',')}` : ''}
              {due.length > 0 && <> <span className="chip danger">Tới hạn tuần {due.join(', ')}</span></>}
            </p>
            <ol className="week-track" aria-label="Các mốc theo dõi">
              {CHECK_WEEKS.map((w) => {
                const done = list.find((c) => c.week === w)
                const state = done ? (done.mold || done.separated ? 'bad' : 'done') : due.includes(w) ? 'due' : 'todo'
                return (
                  <li key={w} className={state}>
                    <span className="dot">{done ? <Icon name={state === 'bad' ? 'warning' : 'verified'} fill /> : w}</span>
                    <span className="small">Tuần {w}</span>
                    <span className="small muted">{done ? 'Đã ghi' : state === 'due' ? 'Tới hạn' : 'Sắp tới'}</span>
                  </li>
                )
              })}
            </ol>
            {m.note && <p className="small prewrap batch-meta">{m.note}</p>}
            {list.length > 0 && (
              <ul className="small batch-log">
                {list.map((c) => (
                  <li key={c.id}>
                    <strong>Tuần {c.week}</strong> ({new Date(`${c.checked_on}T00:00:00Z`).toLocaleDateString('vi-VN', { timeZone: 'UTC' })}): {checkSummary(c)}
                    {c.note && <> – {c.note}</>}
                  </li>
                ))}
              </ul>
            )}
            <details open={due.length > 0}>
              <summary className="small">Ghi nhật ký</summary>
              <form action={saveCheck} className="batch-check-form small">
                <input type="hidden" name="make_id" value={m.id} />
                <div className="batch-fields">
                  <label className="field"><span>Tuần</span><input name="week" type="number" min={0} max={104} defaultValue={next ?? 1} className="input-xs" /></label>
                  <label className="field"><span>Ngày</span><input name="checked_on" type="date" max={today} defaultValue={today} /></label>
                  {m.recipe?.contains_water && <label className="field"><span>pH</span><input name="ph" inputMode="decimal" className="input-xs" /></label>}
                  <label className="field grow"><span>Ghi chú</span><input name="note" maxLength={1000} /></label>
                </div>
                <div className="check-chips">
                  <label className="check-chip"><input type="checkbox" name="separated" /><span>Tách lớp</span></label>
                  <label className="check-chip"><input type="checkbox" name="smell_changed" /><span>Đổi mùi</span></label>
                  <label className="check-chip"><input type="checkbox" name="color_changed" /><span>Đổi màu</span></label>
                  <label className="check-chip"><input type="checkbox" name="mold" /><span>Có mốc</span></label>
                  <button className="btn pill small-btn" type="submit">Lưu</button>
                </div>
              </form>
              <p className="muted small batch-meta">Ghi lại cùng tuần sẽ thay bản cũ. Thấy nấm mốc thì bỏ sản phẩm, không dùng tiếp.</p>
            </details>
            <form action={deleteMake} className="batch-delete">
              <input type="hidden" name="id" value={m.id} />
              <button className="btn secondary pill small-btn danger-btn" type="submit"><Icon name="delete" /> Xoá mẻ này</button>
            </form>
          </section>
        )
      })}
    </>
  )
}
