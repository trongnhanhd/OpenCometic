import Link from 'next/link'
import Icon from '@/components/Icon'
import { CATEGORY, DIFFICULTY, PRODUCT_TYPE, label } from '@/lib/labels'
import { regionName } from '@/lib/legal'
import type { RecipeCard } from '@/lib/api/recipes.service'
import { categoryIcon } from '@/lib/tile-icons'
import MadeLink from '../made/MadeLink'
import SkinMatchBadge from '../skin/SkinMatchBadge'

/** Thẻ công thức trong thư viện. Thẻ nào cũng đủ các phần theo cùng thứ tự: tên, phụ đề tiếng Anh, độ hợp da, mô tả, hai nút. */
export default function RecipeTile({ recipe: r, skinType }: { recipe: RecipeCard; /** Loại da đã dùng để chấm: của bộ lọc hoặc của người xem */ skinType?: string }) {
  return (
    <article className="card recipe-tile">
      <div className="tile-head">
        <Icon name={categoryIcon(r.category)} className="tile-icon" />
        <div>
          <h3><Link className="title" href={`/recipes/${r.slug}`}>{r.title}</Link></h3>
          {r.titleEn && <p className="tile-en" lang="en">{r.titleEn}</p>}
          <div className="tile-meta">{label(CATEGORY, r.category)} · {label(PRODUCT_TYPE, r.productType)} · {label(DIFFICULTY, r.difficulty)}</div>
        </div>
      </div>
      {/* Khách lọc theo loại da mà chưa chọn da của mình thì có skinFit thay cho skinMatch */}
      <SkinMatchBadge match={r.skinMatch ?? (r.skinFit && { score: r.skinFit.score, warning: null })} category={r.category} skinType={skinType} />
      {r.description && <p className="tile-desc">{r.description}</p>}
      {(r.rating.average !== null || r.makeCount > 0) && (
        <p className="small m-0">
          {r.rating.average !== null && <>★ {r.rating.average.toFixed(1)} <span className="muted">({r.rating.count} đánh giá)</span> </>}
          {r.makeCount > 0 && <span className="muted">{r.makeCount} lượt làm thử</span>}
        </p>
      )}
      {(r.allergens.length > 0 || r.regions.length > 0) && (
        <div className="chips">
          {r.allergens.length > 0 && <span className="chip danger">Dị ứng: {r.allergens.join(', ')}</span>}
          {r.regions.length > 0 && <span className="chip"><Icon name="verified" /> {r.regions.map(regionName).join(', ')}</span>}
        </div>
      )}
      <div className="tile-foot">
        <Link className="btn pill small" href={`/recipes/${r.slug}`} aria-label={`Xem công thức ${r.title}`}>Xem công thức</Link>
        <Link className="btn secondary pill small" href={`/recipes/${r.slug}/mua`} prefetch={false} data-login="cost" data-next={`/recipes/${r.slug}/mua`} aria-label={`Xem giá & Bộ kit của ${r.title}`}>Xem giá &amp; Bộ kit</Link>
        <MadeLink className="btn secondary pill small" href={`/recipes/${r.slug}/dat-lam`} name={r.title} />
      </div>
    </article>
  )
}
