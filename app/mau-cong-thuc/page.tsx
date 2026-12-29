import Link from '@/components/Link'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import Icon from '@/components/Icon'
import TemplateGrid from '@/components/recipes/TemplateGrid'
import type { RawParams } from '@/lib/library-filters'
import { filterGentle } from '@/lib/gentle-list'
import { gentleHref, parseTemplateFilters, proTemplatesHref, templatesHref } from '@/lib/template-filters'
import { OPEN_TEMPLATES, PRO_TEMPLATES, filterTemplates } from '@/lib/template-list'

export const metadata: Metadata = {
  title: 'Mẫu công thức',
  description:
    'Khung tài liệu cho từng loại sản phẩm: khí hậu, cách dùng, khoảng % từng pha, hoạt chất, chất bảo quản, pH, cách làm mẫu, dụng cụ, thử ổn định và kiểm vi sinh.',
  alternates: { canonical: '/mau-cong-thuc' },
}

/** Mẫu cơ bản và loại không nên tự làm. Công thức ý tưởng dành cho gói Pro nằm ở tab Công thức Pro. */
export default async function TemplatesPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const sp = await searchParams
  const filters = parseTemplateFilters(sp)
  if (sp.xem === 'y-tuong') redirect(proTemplatesHref(filters))
  const pro = filters.xem ? 0 : filterTemplates(PRO_TEMPLATES, filters).length
  const gentle = filters.xem || filters.muc ? 0 : filterGentle(filters).length
  return (
    <>
      <header className="page-head">
        <h1>Mẫu công thức</h1>
        <p className="lead">Khung % từng pha, pH, cách làm và cách thử cho từng loại sản phẩm, viết cho khí hậu nóng ẩm Việt Nam.</p>
      </header>
      <TemplateGrid list={OPEN_TEMPLATES} filters={filters} size={Number(sp.n) || 0} href={templatesHref} note={(found) => {
        const stop = found.filter((t) => t.notRecommended).length
        return (
          <>
            <p className="small muted">{[found.length > stop && `${found.length - stop} mẫu cơ bản`, stop && `${stop} loại không nên tự làm`].filter(Boolean).join(', ')}</p>
            <div className="row wrap-row">
              {gentle > 0 && <Link className="btn secondary small" href={gentleHref(filters)}><Icon name="spa" /> {gentle} công thức dịu nhẹ</Link>}
              {pro > 0 && <Link className="btn secondary small" href={proTemplatesHref(filters)}><Icon name="auto_awesome" /> Xem {pro} công thức Pro{filters.loai ? ' cùng loại' : ''}</Link>}
            </div>
          </>
        )
      }} />
      <p className="muted small">
        Khoảng % là mức thường gặp trong pha chế thủ công và tài liệu nhà cung cấp, không phải giới hạn pháp lý. Liều tối đa từng chất xem trong
        <Link href="/ingredients"> thư viện nguyên liệu</Link> và <Link href="/legal">quy định 6 khu vực</Link>. Muốn bản nhẹ, không hương liệu, có sẵn số gam thì xem
        <Link href="/mau-cong-thuc/ban-diu"> Công thức dịu nhẹ</Link>.
      </p>
    </>
  )
}
