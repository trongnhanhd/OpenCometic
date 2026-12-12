import Link from 'next/link'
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
      <p><Link href="/my">← Trang của tôi</Link></p>
      <h1>Tủ nguyên liệu</h1>
      <p className="muted">
        Đánh dấu nguyên liệu bạn đang có, OpenCosmetic sẽ gợi ý công thức làm được ngay hoặc chỉ thiếu vài thứ. Nước cất coi như luôn có;
        nguyên liệu tuỳ chọn không tính. Chỉ bạn thấy tủ của mình.
      </p>
      <Flash />

      <section id="goi-y">
        <h2>Làm được ngay ({ready.length})</h2>
        {ready.length === 0 ? (
          <p className="muted small">{have.size === 0 ? 'Đánh dấu nguyên liệu bên dưới để xem gợi ý.' : 'Chưa có công thức nào đủ nguyên liệu.'}</p>
        ) : (
          <ul>{ready.map((m) => <li key={m.recipe_id}><Link href={`/recipes/${m.slug}`}>{m.title_vi}</Link> <span className="muted small">· {label(CATEGORY, m.category)}</span></li>)}</ul>
        )}
        {have.size > 0 && (
          <>
            <h2>Thiếu 1–3 nguyên liệu ({almost.length})</h2>
            {almost.length === 0 ? (
              <p className="muted small">Không có.</p>
            ) : (
              <ul>
                {almost.map((m) => (
                  <li key={m.recipe_id}>
                    <Link href={`/recipes/${m.slug}`}>{m.title_vi}</Link>{' '}
                    <span className="muted small">· có {m.have}/{m.required} · thiếu: {m.missing.join(', ')}</span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>

      <h2>Nguyên liệu của tôi ({have.size})</h2>
      <form action={savePantry}>
        {[...groups.entries()].map(([g, list]) => (
          <fieldset key={g} className="card" style={{ marginBottom: '0.8rem' }}>
            <legend>{g === 'other' ? 'Khác' : fnLabel(g)}</legend>
            <div className="checks" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem 1rem' }}>
              {list.map((i) => (
                <label key={i.id} className="small">
                  <input type="checkbox" name="ing" value={i.id} defaultChecked={have.has(i.id)} /> {i.name_vi}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
        <button className="btn" type="submit">Lưu tủ nguyên liệu</button>
      </form>
    </>
  )
}
