import Link from '@/components/Link'
import Icon from '@/components/Icon'
import { CATEGORY, DIFFICULTY, PRODUCT_TYPE, label } from '@/lib/labels'
import { regionName } from '@/lib/legal'
import { vialShape } from '@/lib/vial'
import type { VialArt } from '@/lib/vial-load'
import type { RecipeCard } from '@/lib/api/recipes.service'
import MadeLink from '../made/MadeLink'
import SkinMatchBadge from '../skin/SkinMatchBadge'
import Vial from './Vial'
import { Star } from '@/components/Stars'

/** Thẻ công thức trong thư viện: hình lọ phân lớp và tên dẫn vào công thức, hai nút dưới cùng để mua. */
export default function RecipeTile({ recipe: r, art, skinType }: { recipe: RecipeCard; /** Lớp chất và cây trong hình */ art?: VialArt; /** Loại da đã dùng để chấm: của bộ lọc hoặc của người xem */ skinType?: string }) {
  return (
    <article className="recipe-tile">
      {/* Hình cũng là lối vào công thức; tên bên dưới đã là liên kết nên hình ẩn với trình đọc màn hình và phím Tab */}
      <Link className="tile-pic" data-cat={r.category} href={`/recipes/${r.slug}`} tabIndex={-1} aria-hidden="true"><Vial layers={art?.layers ?? []} plants={art?.plants} shape={vialShape(r.title, r.category, r.productType === 'rinse_off')} /></Link>
      <div className="tile-text">
        <h3><Link className="title" href={`/recipes/${r.slug}`}>{r.title}</Link></h3>
        <p className="tile-meta">{label(CATEGORY, r.category)} · {label(PRODUCT_TYPE, r.productType)} · {label(DIFFICULTY, r.difficulty)}</p>
        {r.description && <p className="tile-desc">{r.description}</p>}
        <div className="tile-notes">
          {(r.rating.average !== null || r.makeCount > 0) && (
            <p className="tile-meta">
              {r.rating.average !== null && <><Star /> {r.rating.average.toFixed(1).replace('.', ',')} ({r.rating.count} đánh giá)</>}
              {r.rating.average !== null && r.makeCount > 0 && ' · '}
              {r.makeCount > 0 && <>{r.makeCount} lượt làm thử</>}
            </p>
          )}
          {r.regions.length > 0 && <p className="tile-meta"><Icon name="verified" /> Đạt quy định {r.regions.map(regionName).join(', ')}</p>}
          {r.allergens.length > 0 && <p className="tile-meta tile-allergen"><Icon name="warning" /> Dị ứng: {r.allergens.join(', ')}</p>}
          {/* Khách lọc theo loại da mà chưa chọn da của mình thì có skinFit thay cho skinMatch */}
          <SkinMatchBadge match={r.skinMatch ?? (r.skinFit && { score: r.skinFit.score, warning: null })} category={r.category} skinType={skinType} />
        </div>
      </div>
      <div className="tile-foot">
        <Link className="btn secondary small" href={`/recipes/${r.slug}/mua`} prefetch={false} data-login="cost" data-next={`/recipes/${r.slug}/mua`} aria-label={`Xem giá và bộ kit của ${r.title}`}>Giá và bộ kit</Link>
        <MadeLink className="btn secondary small" href={`/recipes/${r.slug}/dat-lam`} name={r.title} />
      </div>
    </article>
  )
}
