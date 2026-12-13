import Link from 'next/link'
import Icon from '@/components/Icon'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import { CATEGORY, label } from '@/lib/labels'
import { fnLabel } from '@/lib/ingredients'
import { savePantry } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Tủ nguyên liệu', robots: { index: false } }

type Ing = { id: string; name_vi: string; functions: string[] }
type Match = { recipe_id: string; slug: string; title_vi: string; category: string; required: number; have: number; missing: string[] }

export default async function PantryPage() {
  const { supabase, user } = await getViewer()
  if (!user) redirect('/login?next=/my/pantry')
  const [{ data: ingData }, { data: mine }, { data: matchData }] = await Promise.all([
    supabase.from('ingredients').select('id, name_vi, functions').eq('status', 'approved').neq('id', 'ing_aqua').order('name_vi'),
    supabase.from('my_pantry').select('ingredient_id'),
    supabase.rpc('pantry_matches', { p_max_missing: 3 }),
  ])
  const ings = (ingData ?? []) as Ing[]
  const have = new Set(((mine ?? []) as { ingredient_id: string }[]).map((r) => r.ingredient_id))
  const matches = (matchData ?? []) as Match[]
  const ready = matches.filter((m) => m.required === m.have)
  const almost = matches.filter((m) => m.required !== m.have)

  // Nhóm theo chức năng chính (chức năng đầu tiên) cho dễ tìm
  const groups = new Map<string, Ing[]>()
  for (const i of ings) {
    const g = i.functions[0] ?? 'other'
    groups.set(g, [...(groups.get(g) ?? []), i])
  }

  return (
    <>
      <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/my">Của tôi</Link><span aria-hidden="true">/</span><span>Tủ nguyên liệu</span></nav>
      <header className="page-head">
      <h1>Tủ nguyên liệu</h1>
      <p className="lead">
        Đánh dấu nguyên liệu bạn đang có, OpenCosmetic sẽ gợi ý công thức làm được ngay hoặc chỉ thiếu vài thứ. Nước cất coi như luôn có;
        nguyên liệu tuỳ chọn không tính. Chỉ bạn thấy tủ của mình.
      </p>
      </header>
      <Flash />

      <div className="layout-side">
      <div>
        <div className="section-head"><h2>Nguyên liệu của tôi</h2><span className="count-pill">{have.size}</span></div>
        <form action={savePantry} className="pantry-form">
          {[...groups.entries()].map(([g, list]) => (
            <fieldset key={g} className="card pantry-group">
              <legend>{g === 'other' ? 'Khác' : fnLabel(g)}</legend>
              <div className="check-chips">
                {list.map((i) => (
                  <label key={i.id} className="check-chip">
                    <input type="checkbox" name="ing" value={i.id} defaultChecked={have.has(i.id)} /> <span>{i.name_vi}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          <div className="sticky-save"><button className="btn pill" type="submit"><Icon name="inventory_2" /> Lưu tủ nguyên liệu</button></div>
        </form>
      </div>

      <aside className="side-panel" id="goi-y">
        <div className="card panel">
          <h3 className="aside-title"><Icon name="verified" /> Làm được ngay <span className="count-pill small-pill">{ready.length}</span></h3>
          {ready.length === 0 ? (
            <p className="muted small">{have.size === 0 ? 'Đánh dấu nguyên liệu để xem gợi ý.' : 'Chưa có công thức nào đủ nguyên liệu.'}</p>
          ) : (
            <ul className="tool-list">{ready.map((m) => <li key={m.recipe_id}><Link href={`/recipes/${m.slug}`}><strong>{m.title_vi}</strong><span className="small muted">{label(CATEGORY, m.category)}</span></Link></li>)}</ul>
          )}
        </div>
        {have.size > 0 && (
          <div className="card panel">
            <h3 className="aside-title"><Icon name="add_circle" /> Thiếu 1–3 nguyên liệu <span className="count-pill small-pill">{almost.length}</span></h3>
            {almost.length === 0 ? (
              <p className="muted small">Không có.</p>
            ) : (
              <ul className="tool-list">
                {almost.map((m) => (
                  <li key={m.recipe_id}>
                    <Link href={`/recipes/${m.slug}`}><strong>{m.title_vi}</strong><span className="small muted">Có {m.have}/{m.required} · thiếu: {m.missing.join(', ')}</span></Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </aside>
      </div>
    </>
  )
}
