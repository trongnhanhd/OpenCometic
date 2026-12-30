import Link from '@/components/Link'
import Icon from '@/components/Icon'
import { TEMPLATE_CATEGORIES } from '@/lib/formula-templates'
import type { GentleFormula } from '@/lib/gentle-formulas'
import { GENTLE_PATH, gentleRows, gentleShape } from '@/lib/gentle-list'
import { gentleCategory, gentleDifficulty } from '@/lib/gentle-library'
import { CATEGORY, DIFFICULTY, label } from '@/lib/labels'
import type { SkinMatch } from '@/lib/skin'
import { rowsArt, type TemplateIngredients } from '@/lib/template-art'
import { TEMPLATE_PLANT } from '@/lib/tile-icons'
import SkinMatchBadge from '../skin/SkinMatchBadge'
import Vial from './Vial'

const vn = (n: number) => String(n).replace('.', ',')

/** Thẻ công thức dịu nhẹ, cùng dáng với thẻ mẫu công thức. `library`: đứng trong thư viện mở, ghi nhóm, độ khó và điểm hợp da như công thức bên cạnh */
export default function GentleTile({ formula: g, ings, pro, locked, library }: {
  formula: GentleFormula; ings: TemplateIngredients; pro?: boolean; /** Công thức Pro chưa mở khoá: lọ kẻ sọc, không lộ tỉ lệ các lớp */ locked?: boolean
  library?: { match: SkinMatch | null; /** Loại da đã dùng để chấm */ skinType?: string }
}) {
  const href = `${GENTLE_PATH}/${g.slug}`
  const art = rowsArt(gentleRows(g), ings)
  return (
    <article className="recipe-tile">
      <Link className="tile-pic" data-cat={TEMPLATE_PLANT[g.category].cat} href={href} prefetch={false} tabIndex={-1} aria-hidden="true">
        <Vial layers={locked ? [] : art.layers} plants={art.plants} shape={gentleShape(g)} />
      </Link>
      <div className="tile-text">
        <h3><Link className="title" href={href} prefetch={false}>{g.name}</Link></h3>
        <p className="tile-meta">{library ? label(CATEGORY, gentleCategory(g)) : TEMPLATE_CATEGORIES[g.category].label} · {g.productType === 'rinse_off' ? 'Rửa trôi' : 'Lưu trên da'}{library && ` · ${label(DIFFICULTY, gentleDifficulty(g))}`}</p>
        <p className="tile-desc">{g.summary}</p>
        <div className="tile-notes">
          <p className="tile-meta">{pro ? <><Icon name="auto_awesome" /> Công thức Pro</> : library ? <><Icon name="spa" /> Bản dịu nhẹ, chưa pha thử</> : <><Icon name="science" /> Mẻ {g.batch} g · {g.ph ? `pH ${vn(g.ph[0])}–${vn(g.ph[1])}` : 'Không nước'}</>}</p>
          {library && <SkinMatchBadge match={library.match} category={gentleCategory(g)} skinType={library.skinType} />}
        </div>
      </div>
      <div className="tile-foot">
        <Link className="btn secondary small" href={href} prefetch={false} aria-label={`Xem công thức: ${g.name}`}>Xem công thức</Link>
      </div>
    </article>
  )
}
