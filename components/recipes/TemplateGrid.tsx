import Link from '@/components/Link'
import Icon from '@/components/Icon'
import Plant from '@/components/Plant'
import { TEMPLATE_CATEGORIES, type FormulaTemplate } from '@/lib/formula-templates'
import { TEMPLATE_CATEGORY_KEYS, filterTemplates } from '@/lib/template-list'
import { NO_TEMPLATE_FILTERS, proTemplatesHref, type TemplateFilters } from '@/lib/template-filters'
import { loadTemplateIngredients } from '@/lib/template-load'
import { TEMPLATE_PLANT } from '@/lib/tile-icons'
import TemplateBrowser from './TemplateBrowser'
import TemplateTile from './TemplateTile'

/** Mỗi lần hiện thêm bao nhiêu mẫu, bằng thư viện mở */
const PAGE = 12

/** Thanh tìm, các thẻ mẫu khớp bộ lọc, nút xem thêm và các nhóm sản phẩm. Dùng cho trang Mẫu công thức và tab Công thức Pro. */
export default async function TemplateGrid({ list, filters, size, href, note, pro, locked }: {
  list: FormulaTemplate[]; filters: TemplateFilters; size: number; href: (f: Partial<TemplateFilters>, size?: number) => string
  /** dòng chữ và nút phía trên các thẻ, theo số mẫu khớp */ note?: (found: FormulaTemplate[]) => React.ReactNode; pro?: boolean; /** chưa mở khoá Pro */ locked?: boolean
}) {
  const ings = await loadTemplateIngredients()
  const found = filterTemplates(list, filters)
  const shown = found.slice(0, Math.max(PAGE, size))
  const inCat = (c: string) => list.filter((t) => t.category === c)
  const cats = TEMPLATE_CATEGORY_KEYS.filter((c) => inCat(c).length)
  const noun = pro ? 'công thức' : 'mẫu'
  const browsing = !filters.q && !filters.loai && !filters.muc && !filters.xem
  return (
    <TemplateBrowser filters={filters} pro={pro} categories={cats.map((key) => ({ key, label: TEMPLATE_CATEGORIES[key].label }))}>
      {note && <div className="template-note">{note(found)}</div>}
      {!found.length && (
        <div className="empty-state">
          <Icon name="search" />
          <p>Không có {noun} nào khớp bộ lọc.</p>
          <Link className="btn secondary" href={href(NO_TEMPLATE_FILTERS)}>Xem tất cả {noun}</Link>
        </div>
      )}
      <h2 className="sr-only">Danh sách {noun}</h2>
      <div className="card-grid">
        {shown.map((t) => <TemplateTile key={t.slug} template={t} ings={ings} locked={locked} />)}
      </div>
      {shown.length < found.length && (
        <p className="home-more">
          <Link className="btn secondary" href={href(filters, shown.length + PAGE)} scroll={false}>Xem thêm {noun} (còn {found.length - shown.length})</Link>
        </p>
      )}
      {browsing && (
        <section className="template-kinds" aria-labelledby="template-kinds-h">
          <h2 id="template-kinds-h"><Icon name="spa" /> Chọn theo loại sản phẩm</h2>
          <div className="template-cats">
            {cats.map((c) => {
              const make = inCat(c).filter((t) => !t.notRecommended).length
              const stop = inCat(c).length - make
              return (
                <Link key={c} id={c} href={pro ? proTemplatesHref({ loai: c }) : href({ loai: c })} className="template-card in-bloom" data-cat={TEMPLATE_PLANT[c].cat}>
                  <Plant id={TEMPLATE_PLANT[c].plant} />
                  <h3>{TEMPLATE_CATEGORIES[c].label}</h3>
                  <span className="small muted">{TEMPLATE_CATEGORIES[c].hint}</span>
                  <span className="small">{[make && `${make} ${noun}`, stop && `${stop} loại không nên tự làm`].filter(Boolean).join(' · ')}</span>
                </Link>
              )
            })}
          </div>
        </section>
      )}
    </TemplateBrowser>
  )
}
