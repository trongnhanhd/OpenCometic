import Link from '@/components/Link'
import type { SupabaseClient } from '@supabase/supabase-js'
import Icon from '@/components/Icon'
import { getTopIngredients } from '@/lib/api/ingredients.service'

type Rated = { rating_avg: number; rating_count: number; recipe: { id: string; slug: string; title_vi: string } }
const vn1 = (n: number) => n.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

/**
 * Bảng xếp hạng gọn trong thư viện mở: công thức theo điểm sao trung bình (hoà thì nhiều đánh giá hơn đứng trước),
 * nguyên liệu theo số công thức đang xuất bản có dùng (lưu đệm 2 giờ, chung nguồn với /api/ingredients/top).
 */
export default async function RankStrip({ supabase }: { supabase: SupabaseClient }) {
  const [{ data: ratedData }, usage] = await Promise.all([
    supabase.from('recipe_facets').select('rating_avg, rating_count, recipe:recipes!inner(id, slug, title_vi)').eq('is_pro', false).not('rating_avg', 'is', null)
      .order('rating_avg', { ascending: false, nullsFirst: false }).order('rating_count', { ascending: false }).order('title_vi').order('recipe_id').limit(10),
    // Lỗi thì ẩn bảng nguyên liệu, không làm hỏng cả trang chủ
    getTopIngredients().then((t) => t.items, (e) => { console.error(e); return [] }),
  ])
  const rated = (ratedData ?? []) as unknown as Rated[]
  const maxUse = Math.max(1, ...usage.map((u) => u.recipeCount))

  type Row = { key: string; href: string; name: string; sub: string; value: string; pct: number; /** Liên kết nhỏ cạnh tên */ buy?: string }
  const boards: { key: string; title: string; hint: string; icon: 'favorite' | 'biotech'; rows: Row[] }[] = [
    {
      key: 'cong-thuc', title: 'Hạng công thức', hint: 'Điểm ★ trung bình', icon: 'favorite',
      rows: rated.map(({ recipe: r, ...s }) => ({ key: r.id, href: `/recipes/${r.slug}`, name: r.title_vi, sub: `${s.rating_count} đánh giá`, value: `${vn1(Number(s.rating_avg))} ★`, pct: (Number(s.rating_avg) / 5) * 100 })),
    },
    {
      key: 'nguyen-lieu', title: 'Hạng nguyên liệu', hint: 'Số công thức có dùng', icon: 'biotech',
      rows: usage.map((u) => ({ key: u.id, href: `/ingredients/${encodeURIComponent(u.id)}`, name: u.name, sub: '', value: `${u.recipeCount} công thức`, pct: (u.recipeCount / maxUse) * 100, buy: `/ingredients/${encodeURIComponent(u.id)}#noi-mua` })),
    },
  ]
  const list = (rows: Row[], from: number) => (
    <ol className="rank-mini" start={from + 1}>
      {rows.map((r, i) => (
        <li key={r.key} title={`${r.name}: ${r.value}${r.sub ? `, ${r.sub}` : ''}`}>
          <span className={`rank-no${from + i < 3 ? ' podium' : ''}`}>{from + i + 1}</span>
          <span className="rank-mini-cell">
            <Link href={r.href} className="rank-mini-name">{r.name}{r.sub && <span className="tiny muted"> · {r.sub}</span>}</Link>
            {r.buy && <Link href={r.buy} prefetch={false} className="rank-mini-buy" aria-label={`Tra cứu & Mua ${r.name}`}>Tra cứu &amp; Mua</Link>}
          </span>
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
