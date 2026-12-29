import Link from '@/components/Link'
import Icon from '@/components/Icon'
import { CATEGORY, PRODUCT_TYPE, label } from '@/lib/labels'
import type { SimilarRecipe } from '@/lib/similar-recipes'
import { categoryIcon } from '@/lib/tile-icons'

/** Tầng 3: công thức tự làm có nhiều hoạt chất và nền chính trùng với nhãn vừa phân tích */
export default function SimilarRecipes({ recipes, names }: { recipes: SimilarRecipe[]; names: Record<string, string> }) {
  if (!recipes.length) return <p className="small muted">Chưa có công thức nào trên OpenCosmetic trùng từ hai chất chính của nhãn này.</p>
  return (
    <>
      <p className="muted small">
        {recipes.length} công thức có nhiều hoạt chất và nền chính trùng nhất, không tính nước, chất bảo quản và chất tạo đặc. Trùng thành phần không có nghĩa là cùng tỷ lệ hay cùng hiệu quả.
      </p>
      <ul className="plain-list sim-list">
        {recipes.map((r) => (
          <li key={r.id} className="card sim-card">
            <div className="sim-top">
              <Icon name={categoryIcon(r.category)} />
              <div>
                <h3><Link href={`/recipes/${r.slug}`}>{r.title_vi}</Link></h3>
                <p className="small muted">{label(CATEGORY, r.category)} · {label(PRODUCT_TYPE, r.product_type)}{r.visibility === 'premium' && ' · Công thức Pro'}</p>
              </div>
            </div>
            <p className="small sim-count"><strong>Trùng {r.matched_count}/{r.query_count} chất chính</strong> <span className="muted">trong {r.recipe_count} chất của công thức</span></p>
            <div className="sim-bar" aria-hidden="true"><span style={{ width: `${r.match_pct}%` }} /></div>
            <p className="small"><span className="muted">Có:</span> {r.matched_names.join(', ')}</p>
            {r.missing_ids.length > 0 && <p className="small muted">Không có: {r.missing_ids.map((id) => names[id] ?? id).join(', ')}</p>}
            <Link className="btn pill small-btn sim-open" href={`/lab?recipe=${encodeURIComponent(r.slug)}`} prefetch={false}><Icon name="science" /> Mở trong Phòng pha chế</Link>
          </li>
        ))}
      </ul>
    </>
  )
}
