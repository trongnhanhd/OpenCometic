import Link from 'next/link'
import type { SupabaseClient } from '@supabase/supabase-js'
import Icon from '@/components/Icon'

type Rated = { rating_avg: number; rating_count: number; recipe: { id: string; slug: string; title_vi: string } }
type Usage = { ingredient_id: string; recipe_count: number }
const vn1 = (n: number) => n.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

/**
 * Bảng xếp hạng gọn trong thư viện mở: công thức theo điểm sao trung bình (hoà thì nhiều đánh giá hơn đứng trước),
 * nguyên liệu theo số công thức đang xuất bản có dùng.
 */
export default async function RankStrip({ supabase }: { supabase: SupabaseClient }) {
  const [{ data: ratedData }, { data: usageData }] = await Promise.all([
    supabase.from('recipe_facets').select('rating_avg, rating_count, recipe:recipes!inner(id, slug, title_vi)').eq('is_pro', false).not('rating_avg', 'is', null)
      .order('rating_avg', { ascending: false, nullsFirst: false }).order('rating_count', { ascending: false }).order('title_vi').order('recipe_id').limit(10),
    supabase.from('ingredient_usage').select('ingredient_id, recipe_count').order('recipe_count', { ascending: false }).order('ingredient_id').limit(10),
  ])
  const rated = (ratedData ?? []) as unknown as Rated[]
  const usage = (usageData ?? []) as Usage[]
  const { data: ingData } = usage.length ? await supabase.from('ingredients').select('id, name_vi').in('id', usage.map((u) => u.ingredient_id)) : { data: [] }
  const ingName = new Map(((ingData ?? []) as { id: string; name_vi: string }[]).map((i) => [i.id, i.name_vi]))
  const maxUse = Math.max(1, ...usage.map((u) => u.recipe_count))

  type Row = { key: string; href: string; name: string; sub: string; value: string; pct: number }
  const boards: { key: string; title: string; hint: string; icon: 'favorite' | 'biotech'; rows: Row[] }[] = [
    {
      key: 'cong-thuc', title: 'Hạng công thức', hint: 'Điểm ★ trung bình', icon: 'favorite',
      rows: rated.map(({ recipe: r, ...s }) => ({ key: r.id, href: `/recipes/${r.slug}`, name: r.title_vi, sub: `${s.rating_count} đánh giá`, value: `${vn1(Number(s.rating_avg))} ★`, pct: (Number(s.rating_avg) / 5) * 100 })),
    },
    {
      key: 'nguyen-lieu', title: 'Hạng nguyên liệu', hint: 'Số công thức có dùng', icon: 'biotech',
      rows: usage.map((u) => ({ key: u.ingredient_id, href: `/ingredients/${encodeURIComponent(u.ingredient_id)}`, name: ingName.get(u.ingredient_id) ?? u.ingredient_id, sub: '', value: `${u.recipe_count} công thức`, pct: (u.recipe_count / maxUse) * 100 })),
    },
  ]
  const list = (rows: Row[], from: number) => (
    <ol className="rank-mini" start={from + 1}>
      {rows.map((r, i) => (
        <li key={r.key} title={`${r.name}: ${r.value}${r.sub ? `, ${r.sub}` : ''}`}>
          <span className={`rank-no${from + i < 3 ? ' podium' : ''}`}>{from + i + 1}</span>
          <Link href={r.href} className="rank-mini-name">{r.name}{r.sub && <span className="tiny muted"> · {r.sub}</span>}</Link>
          <span className="rank-mini-bar" aria-hidden="true"><i style={{ width: `${Math.max(4, r.pct)}%` }} /></span>
          <span className="rank-mini-val">{r.value}</span>
        </li>
      ))}
    </ol>
  )
  return (
    <section className="rank-strip" id="xep-hang" aria-label="Xếp hạng">
      {boards.filter((b) => b.rows.length > 0).map((b) => (
        <div key={b.key} className={`card rank-mini-card r-${b.key}`}>
          <div className="rank-mini-head"><Icon name={b.icon} /><strong>{b.title}</strong><span className="tiny muted">{b.hint}</span></div>
          {list(b.rows.slice(0, 5), 0)}
          {b.rows.length > 5 && <details className="rank-more"><summary>Xem tới hạng {b.rows.length}</summary>{list(b.rows.slice(5), 5)}</details>}
        </div>
      ))}
    </section>
  )
}
