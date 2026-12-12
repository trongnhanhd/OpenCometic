import Link from 'next/link'
import { getViewer } from '@/lib/supabase/server'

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

  const recipeLink = (id: string) => {
    const r = recipes.get(id)
    return r ? <Link href={`/recipes/${r.slug}`}>{r.title_vi}</Link> : id
  }
  const ingLink = (id: string) => {
    const i = ings.get(id)
    return <Link href={`/ingredients/${encodeURIComponent(id)}`}>{i?.name_vi ?? id}</Link>
  }
  const empty = <p className="muted small">Chưa đủ dữ liệu. Hãy đánh giá và ghi “đã làm thử” để bảng xếp hạng có số liệu.</p>

  return (
    <>
      <h1>Bảng xếp hạng</h1>
      <p className="muted">
        Tính từ đánh giá và lượt làm thử của thành viên, chỉ gồm công thức đã xuất bản và đánh giá đang hiện. Công thức cần ít nhất{' '}
        {MIN_RATINGS} đánh giá mới được xếp hạng theo sao.
      </p>
      <div className="top-grid">
        <section className="card">
          <h2>Đánh giá cao nhất</h2>
          {topRated.length ? <ol>{topRated.map((s) => <li key={s.recipe_id}>{recipeLink(s.recipe_id)} <span className="muted small">· {fmt(s.avg_stars)}★ ({s.rating_count} đánh giá)</span></li>)}</ol> : empty}
        </section>
        <section className="card">
          <h2>Được làm thử nhiều nhất</h2>
          {mostMade.length ? <ol>{mostMade.map((s) => <li key={s.recipe_id}>{recipeLink(s.recipe_id)} <span className="muted small">· {s.make_count} mẻ</span></li>)}</ol> : empty}
        </section>
        <section className="card">
          <h2>Nguyên liệu được ưa chuộng</h2>
          {ingStats.length ? <ol>{ingStats.map((s) => <li key={s.ingredient_id}>{ingLink(s.ingredient_id)} <span className="muted small">· {fmt(s.avg_stars)}★ ({s.review_count} đánh giá)</span></li>)}</ol> : empty}
        </section>
        <section className="card">
          <h2>Nguyên liệu dùng nhiều nhất</h2>
          {usage.length ? <ol>{usage.map((u) => <li key={u.ingredient_id}>{ingLink(u.ingredient_id)} <span className="muted small">· {u.recipe_count} công thức</span></li>)}</ol> : empty}
        </section>
      </div>
    </>
  )
}
