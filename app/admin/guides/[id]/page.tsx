import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import UserLink from '@/components/UserLink'
import { fmtTime } from '@/lib/forum'
import { deleteGuide, deleteRange, restoreRevision, saveGuide, saveRange } from '../actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Sửa hướng dẫn nguyên liệu' }

type Guide = {
  role_vi: string; ph_min: number | null; ph_max: number | null; ph_note_vi: string | null; add_phase_vi: string | null
  pairs_with: string[]; pairs_note_vi: string | null; avoid_vi: string | null; protection_vi: string | null; notes_vi: string | null; source_urls: string[]
}
type Range = { id: string; effect_vi: string; min_pct: number; max_pct: number; note_vi: string | null; source_url: string | null; position: number }
type Revision = {
  id: number; table_name: string; row_id: string; op: string; old_row: Record<string, unknown> | null; new_row: Record<string, unknown> | null
  actor_id: string | null; created_at: string; actor: { display_name: string } | null
}

const OP: Record<string, string> = { insert: 'thêm', update: 'sửa', delete: 'xoá' }
const FIELD: Record<string, string> = {
  role_vi: 'vai trò', ph_min: 'pH thấp', ph_max: 'pH cao', ph_note_vi: 'ghi chú pH', add_phase_vi: 'thêm vào', pairs_with: 'kết hợp với',
  pairs_note_vi: 'ghi chú kết hợp', avoid_vi: 'cần tránh', protection_vi: 'bảo vệ', notes_vi: 'ghi chú', source_urls: 'nguồn',
  effect_vi: 'tác dụng', min_pct: '% thấp', max_pct: '% cao', note_vi: 'ghi chú', source_url: 'nguồn', position: 'thứ tự',
}

function changed(r: Revision) {
  if (!r.old_row || !r.new_row) return ''
  return Object.keys(r.new_row)
    .filter((k) => JSON.stringify(r.new_row![k]) !== JSON.stringify(r.old_row![k]))
    .map((k) => FIELD[k] ?? k)
    .join(', ')
}

export default async function EditGuidePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { supabase, user, isStaff, isAdmin } = await getViewer()
  if (!user) redirect(`/login?next=/admin/guides/${id}`)
  if (!isStaff) return <p className="error">Trang này chỉ dành cho ban quản trị.</p>
  const { data: ing } = await supabase.from('ingredients').select('id, name_vi, inci_name').eq('id', id).maybeSingle()
  if (!ing) notFound()
  const [{ data: g }, { data: r }, { data: revs }] = await Promise.all([
    supabase.from('ingredient_guides').select('role_vi, ph_min, ph_max, ph_note_vi, add_phase_vi, pairs_with, pairs_note_vi, avoid_vi, protection_vi, notes_vi, source_urls').eq('ingredient_id', id).maybeSingle(),
    supabase.from('ingredient_effect_ranges').select('id, effect_vi, min_pct, max_pct, note_vi, source_url, position').eq('ingredient_id', id).order('position'),
    supabase.from('guide_revisions').select('id, table_name, row_id, op, old_row, new_row, actor_id, created_at, actor:profiles(display_name)').eq('ingredient_id', id).order('created_at', { ascending: false }).limit(50),
  ])
  const guide = g as Guide | null
  const ranges = (r ?? []) as Range[]
  const history = (revs ?? []) as unknown as Revision[]
  const ro = !isAdmin

  return (
    <>
      <p className="small admin-sublinks"><Link href="/admin/guides">← Hướng dẫn nguyên liệu</Link> · <Link href={`/ingredients/${id}`}>Trang nguyên liệu</Link></p>
      <header className="page-head">
        <h1>{ing.name_vi}</h1>
      <p className="lead">{ing.inci_name}{ro && ' · Chỉ quản trị viên được sửa; điều hành viên xem và theo dõi lịch sử.'}</p>
      </header>
      <Flash />

      <form action={saveGuide} className="card">
        <h2>Hướng dẫn dùng</h2>
        <input type="hidden" name="ingredient_id" value={id} />
        <fieldset disabled={ro} className="stack">
          <label>Vai trò *<input name="role_vi" required maxLength={500} defaultValue={guide?.role_vi ?? ''} /></label>
          <div className="row-actions">
            <label>pH thấp nhất<input name="ph_min" inputMode="decimal" defaultValue={guide?.ph_min ?? ''} /></label>
            <label>pH cao nhất<input name="ph_max" inputMode="decimal" defaultValue={guide?.ph_max ?? ''} /></label>
          </div>
          <label>Ghi chú pH<textarea name="ph_note_vi" rows={2} defaultValue={guide?.ph_note_vi ?? ''} /></label>
          <label>Thêm vào pha nào, nhiệt độ<textarea name="add_phase_vi" rows={2} defaultValue={guide?.add_phase_vi ?? ''} /></label>
          <label>Nên kết hợp với (mã ing_…, cách nhau bởi dấu phẩy)<input name="pairs_with" defaultValue={(guide?.pairs_with ?? []).join(', ')} /></label>
          <label>Ghi chú kết hợp<textarea name="pairs_note_vi" rows={2} defaultValue={guide?.pairs_note_vi ?? ''} /></label>
          <label>Cần tránh<textarea name="avoid_vi" rows={2} defaultValue={guide?.avoid_vi ?? ''} /></label>
          <label>Bảo vệ / bảo quản<textarea name="protection_vi" rows={2} defaultValue={guide?.protection_vi ?? ''} /></label>
          <label>Ghi chú<textarea name="notes_vi" rows={2} defaultValue={guide?.notes_vi ?? ''} /></label>
          <label>Nguồn (mỗi dòng một đường dẫn https)<textarea name="source_urls" rows={3} defaultValue={(guide?.source_urls ?? []).join('\n')} /></label>
          <div className="row-actions">
            <button className="btn" type="submit">{guide ? 'Lưu thay đổi' : 'Tạo hướng dẫn'}</button>
          </div>
        </fieldset>
        {guide && (guide.source_urls ?? []).length === 0 && <p className="small error">Hướng dẫn này chưa có nguồn.</p>}
      </form>
      {guide && isAdmin && (
        <form action={deleteGuide} className="row-actions">
          <input type="hidden" name="ingredient_id" value={id} />
          <button className="btn secondary small-btn" type="submit">Xoá hướng dẫn</button>
        </form>
      )}

      <h2 id="khoang">Khoảng nồng độ theo tác dụng</h2>
      {ranges.length === 0 && <p className="muted">Chưa có khoảng nào.</p>}
      {[...ranges, null].map((x) => (
        <form key={x?.id ?? 'new'} action={saveRange} className="card">
          <input type="hidden" name="ingredient_id" value={id} />
          {x && <input type="hidden" name="id" value={x.id} />}
          <fieldset disabled={ro} className="row-actions">
            <input name="effect_vi" required maxLength={200} placeholder="Tác dụng" defaultValue={x?.effect_vi ?? ''} />
            <input name="min_pct" required inputMode="decimal" size={5} placeholder="% thấp" defaultValue={x?.min_pct ?? ''} />
            <input name="max_pct" required inputMode="decimal" size={5} placeholder="% cao" defaultValue={x?.max_pct ?? ''} />
            <input name="position" inputMode="numeric" size={3} placeholder="Thứ tự" defaultValue={x?.position ?? ranges.length} />
            <input name="note_vi" maxLength={1000} placeholder="Ghi chú" defaultValue={x?.note_vi ?? ''} />
            <input name="source_url" placeholder="Nguồn https://…" defaultValue={x?.source_url ?? ''} />
            <button className="btn small-btn" type="submit">{x ? 'Lưu' : 'Thêm'}</button>
            {x && <button className="btn secondary small-btn" type="submit" formAction={deleteRange}>Xoá</button>}
          </fieldset>
        </form>
      ))}

      <h2 id="lich-su">Lịch sử sửa</h2>
      {history.length === 0 && <p className="muted">Chưa có lần sửa nào qua giao diện.</p>}
      <ul className="small">
        {history.map((h) => (
          <li key={h.id}>
            {fmtTime(h.created_at)} · {h.actor_id ? <UserLink id={h.actor_id} name={h.actor?.display_name} /> : 'hệ thống'} {OP[h.op] ?? h.op}{' '}
            {h.table_name === 'ingredient_guides' ? 'hướng dẫn' : `khoảng “${String((h.new_row ?? h.old_row)?.effect_vi ?? '')}”`}
            {changed(h) && <span className="muted"> ({changed(h)})</span>}
            {isAdmin && (
              <form action={restoreRevision} style={{ display: 'inline' }}>
                <input type="hidden" name="ingredient_id" value={id} />
                <input type="hidden" name="rev" value={h.id} />{' '}
                <button className="btn secondary small-btn" type="submit">Khôi phục về trước lần này</button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </>
  )
}
