import Link from '@/components/Link'
import type { RawParams } from '@/lib/library-filters'
import { parseTemplateFilters, proFiltersHref, templatesHref } from '@/lib/template-filters'
import { OPEN_TEMPLATES, PRO_TEMPLATES } from '@/lib/template-list'
import TemplateGrid from './TemplateGrid'

/** Công thức ý tưởng dành cho gói Pro, cùng thanh tìm và thẻ với thư viện mở */
export default function ProTemplates({ params, locked }: { params: RawParams; /** chưa mở khoá Pro */ locked: boolean }) {
  const filters = parseTemplateFilters(params)
  const basic = filters.loai && OPEN_TEMPLATES.some((t) => t.category === filters.loai && !t.notRecommended)
  return (
    <section id="cong-thuc-pro" aria-labelledby="cong-thuc-pro-h">
      <div className="section-head"><h2 id="cong-thuc-pro-h">Ý tưởng cho khí hậu Việt Nam</h2><span className="count-pill">{PRO_TEMPLATES.length}</span></div>
      <p className="small muted">Công thức khởi điểm, chưa qua kiểm nghiệm. Hãy pha thử mẻ nhỏ và theo dõi trước khi dùng lâu.</p>
      <TemplateGrid pro locked={locked} list={PRO_TEMPLATES} filters={{ ...filters, xem: '' }} size={Number(params.n) || 0} href={proFiltersHref} note={(found) => (
        <>
          <p className="small muted">{found.length} công thức</p>
          {basic && <Link className="btn secondary small" href={templatesHref({ loai: filters.loai })}>Mẫu cơ bản cùng loại, miễn phí</Link>}
        </>
      )} />
    </section>
  )
}
