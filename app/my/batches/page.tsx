import Link from 'next/link'
import Icon from '@/components/Icon'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import { CHECK_SELECT, CHECK_WEEKS, checkSummary, dueWeeks, type MakeCheck } from '@/lib/batches'
import { deleteMake, saveCheck } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Nhật ký mẻ', robots: { index: false } }

type Make = { id: number; recipe_id: string; batch_g: number | null; ph_measured: number | null; note: string | null; made_on: string; recipe: { slug: string; title_vi: string; contains_water: boolean } | null }

export default async function BatchesPage() {
  const { supabase, user } = await getViewer()
  if (!user) redirect('/login?next=/my/batches')
  const { data } = await supabase
    .from('recipe_makes')
    .select('id, recipe_id, batch_g, ph_measured, note, made_on, recipe:recipes(slug, title_vi, contains_water)')
    .eq('user_id', user.id)
    .order('made_on', { ascending: false })
    .limit(100)
  const makes = (data ?? []) as unknown as Make[]
  const { data: checkData } = makes.length
    ? await supabase.from('make_checks').select(CHECK_SELECT).in('make_id', makes.map((m) => m.id)).order('week')
    : { data: [] }
  const checks = new Map<number, MakeCheck[]>()
  for (const c of (checkData ?? []) as MakeCheck[]) checks.set(c.make_id, [...(checks.get(c.make_id) ?? []), c])
  const today = new Date().toISOString().slice(0, 10)
  const dueTotal = makes.reduce((n, m) => n + dueWeeks(m.made_on, (checks.get(m.id) ?? []).map((c) => c.week)).length, 0)

  return (
    <>
      <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/my">Của tôi</Link><span aria-hidden="true">/</span><span>Nhật ký mẻ</span></nav>
      <header className="page-head">
        <h1>Nhật ký mẻ</h1>
        <p className="lead">
          Ghi lại mẻ của bạn sau 1, 4 và 12 tuần: có tách lớp, đổi mùi, đổi màu, mốc không, pH bao nhiêu. Nhật ký của mọi người được
          tổng hợp thành mục “Độ ổn định từ cộng đồng” trên trang công thức. Thêm mẻ mới bằng nút “Tôi đã làm thử” trên trang công thức.
        </p>
      </header>
      <Flash />
      {dueTotal > 0 && <p className="status-card due-card"><Icon name="notifications" /><span>Có {dueTotal} lần theo dõi đã tới hạn, đánh dấu bên dưới.</span></p>}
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
            <h3 className="m-0">
              {m.recipe ? <Link href={`/recipes/${m.recipe.slug}`}>{m.recipe.title_vi}</Link> : m.recipe_id}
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
              <p className="muted small batch-meta">Ghi lại cùng tuần sẽ thay bản cũ. Có mốc thì bỏ sản phẩm, không dùng tiếp.</p>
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
