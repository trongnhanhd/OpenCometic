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
      <p><Link href="/my">← Của tôi</Link></p>
      <header className="page-head">
        <h1>Nhật ký mẻ</h1>
        <p className="lead">
          Ghi lại mẻ của bạn sau 1, 4 và 12 tuần: có tách lớp, đổi mùi, đổi màu, mốc không, pH bao nhiêu. Nhật ký của mọi người được
          tổng hợp thành mục “Độ ổn định từ cộng đồng” trên trang công thức. Thêm mẻ mới bằng nút “Tôi đã làm thử” trên trang công thức.
        </p>
      </header>
      <Flash />
      {dueTotal > 0 && <p className="notice">Có {dueTotal} lần theo dõi đã tới hạn, đánh dấu bên dưới.</p>}
      {makes.length === 0 && (
        <div className="empty-state">
          <Icon name="history" />
          <p>Bạn chưa ghi mẻ nào.</p>
        </div>
      )}
      {makes.map((m) => {
        const list = checks.get(m.id) ?? []
        const due = dueWeeks(m.made_on, list.map((c) => c.week))
        const next = due[0] ?? CHECK_WEEKS.find((w) => !list.some((c) => c.week === w)) ?? null
        return (
          <section key={m.id} id={`me-${m.id}`} className="card batch-card">
            <h3 style={{ margin: 0 }}>
              {m.recipe ? <Link href={`/recipes/${m.recipe.slug}`}>{m.recipe.title_vi}</Link> : m.recipe_id}
            </h3>
            <p className="small muted" style={{ margin: '0.2rem 0' }}>
              Làm ngày {new Date(`${m.made_on}T00:00:00Z`).toLocaleDateString('vi-VN', { timeZone: 'UTC' })}
              {m.batch_g ? ` · ${m.batch_g} g` : ''}
              {m.ph_measured != null ? ` · pH lúc làm ${String(m.ph_measured).replace('.', ',')}` : ''}
              {due.length > 0 && <> · <strong>tới hạn theo dõi tuần {due.join(', ')}</strong></>}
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
            {m.note && <p className="small prewrap" style={{ margin: '0.2rem 0' }}>{m.note}</p>}
            {list.length > 0 && (
              <ul className="small">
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
              <form action={saveCheck} className="row small" style={{ gap: '0.6rem', flexWrap: 'wrap', alignItems: 'flex-end', marginTop: '0.4rem' }}>
                <input type="hidden" name="make_id" value={m.id} />
                <label>Tuần<br /><input name="week" type="number" min={0} max={104} defaultValue={next ?? 1} style={{ width: '5rem' }} /></label>
                <label>Ngày<br /><input name="checked_on" type="date" max={today} defaultValue={today} /></label>
                <label><input type="checkbox" name="separated" /> Tách lớp</label>
                <label><input type="checkbox" name="smell_changed" /> Đổi mùi</label>
                <label><input type="checkbox" name="color_changed" /> Đổi màu</label>
                <label><input type="checkbox" name="mold" /> Có mốc</label>
                {m.recipe?.contains_water && <label>pH<br /><input name="ph" inputMode="decimal" style={{ width: '5rem' }} /></label>}
                <label style={{ flex: '1 1 14rem' }}>Ghi chú<br /><input name="note" maxLength={1000} style={{ width: '100%' }} /></label>
                <button className="btn small-btn" type="submit">Lưu</button>
              </form>
              <p className="muted small" style={{ margin: '0.3rem 0 0' }}>Ghi lại cùng tuần sẽ thay bản cũ. Có mốc thì bỏ sản phẩm, không dùng tiếp.</p>
            </details>
            <form action={deleteMake} style={{ marginTop: '0.4rem' }}>
              <input type="hidden" name="id" value={m.id} />
              <button className="linkish small" type="submit">Xoá mẻ này</button>
            </form>
          </section>
        )
      })}
    </>
  )
}
