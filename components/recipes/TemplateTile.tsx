import Link from '@/components/Link'
import Icon from '@/components/Icon'
import { fmtPct } from '@/lib/analyze'
import { TEMPLATE_CATEGORIES, type FormulaTemplate } from '@/lib/formula-templates'
import { templateArt, templateShape, type TemplateIngredients } from '@/lib/template-art'
import { isProTemplate } from '@/lib/template-list'
import { TEMPLATE_PLANT } from '@/lib/tile-icons'
import MadeLink from '../made/MadeLink'
import Vial from './Vial'

const range = (a: number, b: number) => (a === b ? fmtPct(a) : `${fmtPct(a)}–${fmtPct(b)}`).replace(/%/g, '')

/** Thẻ mẫu công thức, cùng dáng với thẻ trong thư viện mở. Loại không nên tự làm không có hình lọ và không có nút Đặt làm. */
export default function TemplateTile({ template: t, ings, locked }: { template: FormulaTemplate; ings: TemplateIngredients; /** Công thức Pro chưa mở khoá: lọ kẻ sọc, không lộ tỉ lệ các lớp */ locked?: boolean }) {
  const href = `/mau-cong-thuc/${t.slug}`
  const open = t.notRecommended ? 'Xem lý do' : isProTemplate(t) ? 'Xem công thức' : 'Xem mẫu'
  const art = templateArt(t, ings)
  return (
    <article className="recipe-tile">
      <Link className={t.notRecommended ? 'tile-pic tile-stop' : 'tile-pic'} data-cat={t.notRecommended ? undefined : TEMPLATE_PLANT[t.category].cat} href={href} prefetch={false} tabIndex={-1} aria-hidden="true">
        {t.notRecommended ? <Icon name="error" /> : <Vial layers={locked ? [] : art.layers} plants={art.plants} shape={templateShape(t)} />}
      </Link>
      <div className="tile-text">
        <h3><Link className="title" href={href} prefetch={false}>{t.name}</Link></h3>
        {t.notRecommended
          ? <p className="tile-meta tile-allergen"><Icon name="warning" /> Không nên tự làm</p>
          : <p className="tile-meta">{TEMPLATE_CATEGORIES[t.category].label} · {t.productType === 'rinse_off' ? 'Rửa trôi' : 'Lưu trên da'} · {t.level}</p>}
        <p className="tile-desc">{t.summary}</p>
        {!t.notRecommended && <div className="tile-notes"><p className="tile-meta"><Icon name="science" /> {t.phases.length} pha · {t.ph ? `pH ${range(t.ph[0], t.ph[1])}` : 'Không nước'}</p></div>}
      </div>
      <div className="tile-foot">
        <Link className="btn secondary small" href={href} prefetch={false} aria-label={`${open}: ${t.name}`}>{open}</Link>
        {!t.notRecommended && <MadeLink className="btn secondary small" href={`${href}/dat-lam`} name={t.name} />}
      </div>
    </article>
  )
}
