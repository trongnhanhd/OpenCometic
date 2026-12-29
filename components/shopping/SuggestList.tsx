import Link from '@/components/Link'
import Icon from '@/components/Icon'
import { getViewer } from '@/lib/supabase/server'
import { MAX_RECIPES, basketHref, setPick, type Basket } from '@/lib/basket'

type Suggest = { slug: string; title: string; why: string }

/** Gợi ý mua nguyên bộ: công thức gần đủ nguyên liệu trong tủ, rồi hợp hồ sơ da, rồi được làm nhiều, rồi dễ làm. */
export default async function SuggestList({ basket }: { basket: Basket }) {
  const { supabase, user, isPremium } = await getViewer()
  const inBasket = new Set(basket.recipes.map((p) => p.key))
  const suggest: Suggest[] = []
  const propose = (x: Suggest) => { if (!inBasket.has(x.slug) && !suggest.some((y) => y.slug === x.slug)) suggest.push(x) }

  const skinMatches = async () => {
    if (!user) return []
    const { data: skin } = await supabase.from('skin_profiles').select('id').order('is_default', { ascending: false }).order('updated_at', { ascending: false }).limit(1).maybeSingle()
    if (!skin) return []
    const { data } = await supabase.rpc('suggest_recipes_for_profile', { p_profile: (skin as { id: number }).id, p_limit: 6 })
    return (data ?? []) as { slug: string; title_vi: string; visibility: string }[]
  }
  const [{ data: matchRows }, skinRows] = await Promise.all([
    user ? supabase.rpc('pantry_matches', { p_max_missing: 3 }) : Promise.resolve({ data: [] }),
    skinMatches(),
  ])
  const near = ((matchRows ?? []) as { slug: string; title_vi: string; have: number; missing: string[] }[]).filter((m) => m.have > 0 && m.missing.length > 0)
  for (const m of near.slice(0, 3)) propose({ slug: m.slug, title: m.title_vi, why: `Tủ của bạn chỉ thiếu ${m.missing.join(', ')}` })
  for (const m of skinRows.filter((x) => x.visibility === 'public' || isPremium).slice(0, 3)) propose({ slug: m.slug, title: m.title_vi, why: 'Hợp hồ sơ da của bạn' })

  if (suggest.length < 5) {
    const { data } = await supabase.from('recipe_stats').select('recipe_id, make_count').gt('make_count', 0).order('make_count', { ascending: false }).order('recipe_id').limit(12)
    const made = (data ?? []) as { recipe_id: string; make_count: number }[]
    const { data: rows } = made.length
      ? await supabase.from('recipes').select('id, slug, title_vi').in('id', made.map((m) => m.recipe_id)).eq('status', 'published').eq('visibility', 'public')
      : { data: [] }
    const byId = new Map(((rows ?? []) as { id: string; slug: string; title_vi: string }[]).map((x) => [x.id, x]))
    for (const m of made) {
      const x = byId.get(m.recipe_id)
      if (x && suggest.length < 5) propose({ slug: x.slug, title: x.title_vi, why: `Đã làm ${m.make_count} mẻ` })
    }
  }
  // Chưa đủ dữ liệu cá nhân thì lấy công thức dễ làm
  if (suggest.length < 4) {
    const { data } = await supabase.from('recipes').select('slug, title_vi').eq('status', 'published').eq('visibility', 'public').eq('difficulty', 'beginner').order('title_vi').limit(12)
    for (const x of (data ?? []) as { slug: string; title_vi: string }[]) if (suggest.length < 5) propose({ slug: x.slug, title: x.title_vi, why: 'Dễ làm, hợp người mới' })
  }

  if (!suggest.length) return <p className="small muted m-0">Chưa có gợi ý mới.</p>
  return (
    <ul className="buy-list">
      {suggest.map((x) => (
        <li key={x.slug}>
          <span className="buy-name"><Link prefetch={false} className="row-title" href={`/recipes/${x.slug}`}>{x.title}</Link><span className="row-sub block">{x.why}</span></span>
          <Link prefetch={false} className="cand-add" href={basketHref({ ...basket, recipes: setPick(basket.recipes, { key: x.slug, g: 100 }, MAX_RECIPES) })} scroll={false} replace title="Thêm mẻ 100 g vào giỏ" aria-label={`Thêm ${x.title} vào giỏ`}><Icon name="add" /></Link>
        </li>
      ))}
    </ul>
  )
}
