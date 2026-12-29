import Link from '@/components/Link'
import Icon from '@/components/Icon'
import { TEMPLATE_CATEGORIES } from '@/lib/formula-templates'
import { featuredWeek } from '@/lib/featured-pro'
import { proTemplatesHref } from '@/lib/template-filters'
import { PRO_TEMPLATES } from '@/lib/template-list'
import { TEMPLATE_ICON } from '@/lib/tile-icons'

const picks = () => featuredWeek().flatMap((slug) => PRO_TEMPLATES.filter((t) => t.slug === slug))

/** Bốn Công thức Pro của tuần trên trang chủ. Tên và tóm tắt ai cũng xem được, tỷ lệ và cách làm nằm trong gói Pro. */
export function ProStrip() {
  return (
    <section className="pro-strip" aria-labelledby="pro-tuan">
      <div className="section-head">
        <h2 id="pro-tuan"><Icon name="auto_awesome" /> Công thức Pro nổi bật tuần này</h2>
        <Link className="small" href={proTemplatesHref()}>Xem cả {PRO_TEMPLATES.length} công thức</Link>
      </div>
      <ul>
        {picks().map((t) => (
          <li key={t.slug}>
            <Link prefetch={false} href={`/mau-cong-thuc/${t.slug}`} className="card">
              <Icon name={TEMPLATE_ICON[t.category]} className="tile-icon" />
              <strong>{t.name}</strong>
              <span className="small muted">{TEMPLATE_CATEGORIES[t.category].label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Bản gọn cho cột bên trang cộng đồng */
export function ProAside() {
  return (
    <div className="card forum-side">
      <h2><Icon name="auto_awesome" /> Công thức Pro nổi bật</h2>
      <ol className="hot-list">
        {picks().slice(0, 3).map((t) => (
          <li key={t.slug}>
            <Link prefetch={false} href={`/mau-cong-thuc/${t.slug}`}>{t.name}</Link>
            <span className="tiny muted">{TEMPLATE_CATEGORIES[t.category].label}</span>
          </li>
        ))}
      </ol>
      <p className="small"><Link href={proTemplatesHref()}>Xem cả {PRO_TEMPLATES.length} công thức</Link></p>
    </div>
  )
}
