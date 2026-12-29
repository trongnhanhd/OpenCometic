import Link from '@/components/Link'
import type { Metadata } from 'next'
import Icon from '@/components/Icon'
import GentleTile from '@/components/recipes/GentleTile'
import TemplateBrowser from '@/components/recipes/TemplateBrowser'
import TemplateTile from '@/components/recipes/TemplateTile'
import { TEMPLATE_CATEGORIES } from '@/lib/formula-templates'
import { GENTLE_LIST, filterGentle } from '@/lib/gentle-list'
import type { RawParams } from '@/lib/library-filters'
import { getViewer } from '@/lib/supabase/server'
import { gentleHref, parseTemplateFilters } from '@/lib/template-filters'
import { TEMPLATE_CATEGORY_KEYS } from '@/lib/template-list'
import { loadTemplateIngredients } from '@/lib/template-load'

export const metadata: Metadata = {
  title: 'Công thức dịu nhẹ',
  description: `${GENTLE_LIST.length} công thức mỹ phẩm nhẹ cho trời nóng ẩm: không hương liệu, không chất từ lúa mì, ít dầu. Có số gam từng chất, pH và các bước pha.`,
  alternates: { canonical: '/mau-cong-thuc/ban-diu' },
}

/** Mỗi lần hiện thêm bao nhiêu công thức, bằng thư viện mở */
const PAGE = 12
const CATEGORIES = TEMPLATE_CATEGORY_KEYS.filter((c) => GENTLE_LIST.some((x) => x.category === c)).map((key) => ({ key, label: TEMPLATE_CATEGORIES[key].label }))

export default async function GentlePage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const sp = await searchParams
  const { q, loai } = parseTemplateFilters(sp)
  const filters = { q, loai, muc: '', xem: '' } as const
  const [{ isPremium }, ings] = await Promise.all([getViewer(), loadTemplateIngredients()])
  const found = filterGentle(filters)
  const shown = found.slice(0, Math.max(PAGE, Number(sp.n) || 0))
  const pro = found.filter((x) => x.pro).length
  return (
    <>
      <header className="page-head">
        <h1>Công thức dịu nhẹ</h1>
        <p className="lead">Bản nhẹ của các mẫu quen thuộc: không hương liệu, không chất từ lúa mì, ít dầu cho trời nóng ẩm. Có sẵn số gam cho một mẻ nhỏ.</p>
      </header>
      <TemplateBrowser filters={filters} gentle categories={CATEGORIES}>
        <div className="template-note">
          <p className="small muted">{[found.length > pro && `${found.length - pro} công thức mở`, pro && `${pro} công thức Pro`].filter(Boolean).join(', ')}</p>
        </div>
        {!found.length && (
          <div className="empty-state">
            <Icon name="search" />
            <p>Không có công thức nào khớp.</p>
            <Link className="btn secondary" href={gentleHref()}>Xem tất cả công thức</Link>
          </div>
        )}
        <h2 className="sr-only">Danh sách công thức</h2>
        <div className="card-grid">
          {shown.map((x) => ('gentle' in x
            ? <GentleTile key={x.slug} formula={x.gentle} ings={ings} pro={x.pro} locked={x.pro && !isPremium} />
            : <TemplateTile key={x.slug} template={x.template} ings={ings} locked={x.pro && !isPremium} />))}
        </div>
        {shown.length < found.length && (
          <p className="home-more">
            <Link className="btn secondary" href={gentleHref(filters, shown.length + PAGE)} scroll={false}>Xem thêm công thức (còn {found.length - shown.length})</Link>
          </p>
        )}
      </TemplateBrowser>
      <p className="muted small">
        Đây là bản trên giấy, chưa pha thử và chưa kiểm nghiệm. Làm mẻ nhỏ, thử mặt trong cánh tay 48 giờ, chỉ tự dùng. Cần khung đầy đủ thì xem <Link href="/mau-cong-thuc">Mẫu công thức</Link>.
      </p>
    </>
  )
}
