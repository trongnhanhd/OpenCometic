import Link from 'next/link'
import { getViewer } from '@/lib/supabase/server'
import Icon, { type IconName } from '@/components/Icon'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Bảng xếp hạng',
  description: 'Công thức được đánh giá cao, được làm thử nhiều nhất và nguyên liệu được cộng đồng OpenCosmetic ưa chuộng.',
}

type Stat = { recipe_id: string; avg_stars: number | null; rating_count: number; make_count: number }
type Rec = { id: string; slug: string; title_vi: string }
type IngStat = { ingredient_id: string; review_count: number; avg_stars: number | null }
type Usage = { ingredient_id: string; recipe_count: number }
type Ing = { id: string; name_vi: string; inci_name: string }

const MIN_RATINGS = 2
const fmt = (n: number | null) => (n == null ? '–' : Number(n).toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 }))

export default async function TopPage() {
  const { supabase } = await getViewer()
  const { data: recData } = await supabase.from('recipes').select('id, slug, title_vi').eq('status', 'published').eq('visibility', 'public')
  const recipes = new Map(((recData ?? []) as Rec[]).map((r) => [r.id, r]))
  const [{ data: statData }, { data: ingStatData }, { data: usageData }] = await Promise.all([
    recipes.size ? supabase.from('recipe_stats').select('recipe_id, avg_stars, rating_count, make_count').in('recipe_id', [...recipes.keys()]) : Promise.resolve({ data: [] }),
    supabase.from('ingredient_review_stats').select('ingredient_id, review_count, avg_stars'),
    supabase.from('ingredient_usage').select('ingredient_id, recipe_count').order('recipe_count', { ascending: false }).limit(10),
  ])
  const stats = (statData ?? []) as Stat[]
  const topRated = stats
    .filter((s) => s.rating_count >= MIN_RATINGS && s.avg_stars != null)
    .sort((a, b) => Number(b.avg_stars) - Number(a.avg_stars) || b.rating_count - a.rating_count)
    .slice(0, 10)
  const mostMade = stats.filter((s) => s.make_count > 0).sort((a, b) => b.make_count - a.make_count).slice(0, 10)
  const ingStats = ((ingStatData ?? []) as IngStat[])
    .filter((s) => s.review_count >= 1 && s.avg_stars != null)
    .sort((a, b) => Number(b.avg_stars) - Number(a.avg_stars) || b.review_count - a.review_count)
    .slice(0, 10)
  const usage = (usageData ?? []) as Usage[]
  const ingIds = [...new Set([...ingStats.map((s) => s.ingredient_id), ...usage.map((u) => u.ingredient_id)])]
  const { data: ingData } = ingIds.length ? await supabase.from('ingredients').select('id, name_vi, inci_name').in('id', ingIds) : { data: [] }
  const ings = new Map(((ingData ?? []) as Ing[]).map((i) => [i.id, i]))

  const recipeName = (id: string) => recipes.get(id)?.title_vi ?? id
  const recipeHref = (id: string) => { const r = recipes.get(id); return r ? `/recipes/${r.slug}` : '#' }
  const ingName = (id: string) => ings.get(id)?.name_vi ?? id
  const ingSub = (id: string) => ings.get(id)?.inci_name
  const ingHref = (id: string) => `/ingredients/${encodeURIComponent(id)}`

  type Row = { key: string; href: string; name: string; sub?: string; value: string; unit: string }
  const boards: { title: string; hint: string; icon: IconName; rows: Row[] }[] = [
    { title: 'Đánh giá cao nhất', hint: `Ít nhất ${MIN_RATINGS} đánh giá`, icon: 'favorite',
      rows: topRated.map((s) => ({ key: s.recipe_id, href: recipeHref(s.recipe_id), name: recipeName(s.recipe_id), sub: `${s.rating_count} đánh giá`, value: fmt(s.avg_stars), unit: '★' })) },
    { title: 'Được làm thử nhiều nhất', hint: 'Theo lượt “đã làm thử”', icon: 'science',
      rows: mostMade.map((s) => ({ key: s.recipe_id, href: recipeHref(s.recipe_id), name: recipeName(s.recipe_id), value: String(s.make_count), unit: 'mẻ' })) },
    { title: 'Nguyên liệu được ưa chuộng', hint: 'Theo điểm đánh giá', icon: 'thumb_up',
      rows: ingStats.map((s) => ({ key: s.ingredient_id, href: ingHref(s.ingredient_id), name: ingName(s.ingredient_id), sub: `${s.review_count} đánh giá`, value: fmt(s.avg_stars), unit: '★' })) },
    { title: 'Nguyên liệu dùng nhiều nhất', hint: 'Số công thức có dùng', icon: 'biotech',
      rows: usage.map((u) => ({ key: u.ingredient_id, href: ingHref(u.ingredient_id), name: ingName(u.ingredient_id), sub: ingSub(u.ingredient_id), value: String(u.recipe_count), unit: 'công thức' })) },
  ]

  return (
    <>
      <header className="page-head">
        <h1>Bảng xếp hạng</h1>
        <p className="lead">
          Tính từ đánh giá và lượt làm thử của thành viên, chỉ gồm công thức đã xuất bản và đánh giá đang hiện. Công thức cần ít nhất{' '}
          {MIN_RATINGS} đánh giá mới được xếp hạng theo sao.
        </p>
      </header>
      <div className="top-grid">
        {boards.map((b) => (
          <section key={b.title} className="card rank-card">
            <div className="panel-head">
              <span className="spark" aria-hidden="true"><Icon name={b.icon} /></span>
              <div><h2>{b.title}</h2><p className="small muted">{b.hint}</p></div>
            </div>
            {b.rows.length ? (
              <ol className="rank-list">
                {b.rows.map((r, i) => (
                  <li key={r.key}>
                    <span className={`rank-no${i < 3 ? ' podium' : ''}`}>{i + 1}</span>
                    <Link href={r.href} className="rank-name"><strong>{r.name}</strong>{r.sub && <span className="small muted">{r.sub}</span>}</Link>
                    <span className="rank-val"><b>{r.value}</b> {r.unit}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="muted small">Chưa đủ dữ liệu. Hãy đánh giá và ghi “đã làm thử” để bảng xếp hạng có số liệu.</p>
            )}
          </section>
        ))}
      </div>
    </>
  )
}
