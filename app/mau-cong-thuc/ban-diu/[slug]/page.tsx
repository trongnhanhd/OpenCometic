import Link from '@/components/Link'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Icon from '@/components/Icon'
import JsonLd from '@/components/JsonLd'
import MotionToggle from '@/components/MotionToggle'
import ProtectedContent from '@/components/ProtectedContent'
import Vial, { VialKey } from '@/components/recipes/Vial'
import PrintButton from '@/app/recipes/[slug]/print/PrintButton'
import { fmtPct } from '@/lib/analyze'
import { TEMPLATE_CATEGORIES } from '@/lib/formula-templates'
import { GENTLE_PATH, baseTemplate, gentleBySlug, gentleItems, gentleLabHref, gentleRows, gentleShape, isProGentle } from '@/lib/gentle-list'
import { viewerMark } from '@/lib/protect'
import { breadcrumbLd, howToLd } from '@/lib/seo'
import { getViewer } from '@/lib/supabase/server'
import { rowsArt } from '@/lib/template-art'
import { gentleHref } from '@/lib/template-filters'
import { loadTemplateIngredients } from '@/lib/template-load'
import { TEMPLATE_PLANT } from '@/lib/tile-icons'

export const dynamic = 'force-dynamic'
type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = gentleBySlug((await params).slug)
  return g ? { title: `Công thức ${g.name}`, description: g.summary, alternates: { canonical: `${GENTLE_PATH}/${g.slug}` } } : { title: 'Không tìm thấy công thức' }
}

const vn = (n: number, d = 2) => n.toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d })
const num = (n: number) => String(n).replace('.', ',')

export default async function GentleFormulaPage({ params }: Props) {
  const g = gentleBySlug((await params).slug)
  if (!g) notFound()
  const { supabase, user, profile, isStaff, isPremium } = await getViewer()
  const pro = isProGentle(g)
  const path = `${GENTLE_PATH}/${g.slug}`
  const crumbs = (
    <nav className="crumbs small no-print" aria-label="Đường dẫn">
      <Link href="/mau-cong-thuc">Mẫu công thức</Link><span aria-hidden="true">/</span><Link href={GENTLE_PATH}>Dịu nhẹ</Link><span aria-hidden="true">/</span>
      <Link href={gentleHref({ loai: g.category })}>{TEMPLATE_CATEGORIES[g.category].label}</Link><span aria-hidden="true">/</span><span>{g.name}</span>
    </nav>
  )
  if (pro && !isPremium) {
    return (
      <>
        {crumbs}
        <header className="page-head">
          <span className="chip doc-eyebrow"><Icon name="auto_awesome" /> Công thức Pro</span>
          <h1>{g.name}</h1>
          <p className="lead">{g.summary}</p>
        </header>
        <div className="card paywall">
          <p className="mt-0">Đây là bản dịu nhẹ của một Công thức Pro. Thành viên Pro xem được số gam từng chất, pH, các bước pha và mở thẳng trong phòng pha chế.</p>
          {user ? <Link className="btn" href="/nang-cap#goi" data-pro="recipe" aria-haspopup="dialog">Nâng cấp Pro</Link> : <Link className="btn" href={`/login?next=${path}`}>Đăng nhập để nâng cấp Pro</Link>}
        </div>
        <p className="small"><Link href={GENTLE_PATH}><Icon name="arrow_back" /> Xem các công thức dịu nhẹ miễn phí</Link></p>
      </>
    )
  }
  const items = gentleItems(g)
  const [{ data }, ings] = await Promise.all([
    supabase.from('ingredients').select('id, name_vi').in('id', items.map((x) => x[0])),
    loadTemplateIngredients(),
  ])
  const names = new Map(((data ?? []) as { id: string; name_vi: string }[]).map((i) => [i.id, i.name_vi]))
  const nameOf = ([id, , name]: (typeof items)[number]) => name ?? names.get(id) ?? ings[id]?.inci ?? id
  const art = rowsArt(gentleRows(g), ings)
  const base = baseTemplate(g)
  const from = base ? { href: `/mau-cong-thuc/${base.slug}`, label: 'Mẫu gốc', title: base.name }
    : 'recipe' in g.from ? { href: `/recipes/${g.from.recipe}`, label: 'Công thức gốc', title: g.from.title }
      : 'read' in g.from ? { href: g.from.read, label: 'Đọc thêm', title: g.from.title } : null
  const page = (
    <>
      <JsonLd data={breadcrumbLd([['Mẫu công thức', '/mau-cong-thuc'], ['Dịu nhẹ', GENTLE_PATH], [g.name, path]])} />
      {!pro && (
        <JsonLd data={howToLd({
          name: `Cách làm ${g.name}`, description: g.summary, path, steps: g.steps.map((text) => ({ text })), tools: [],
          supplies: items.map((x) => ({ name: nameOf(x), amount: fmtPct(x[1]) })),
        })} />
      )}
      {crumbs}
      <header className="recipe-hero">
        <div className="recipe-hero-text">
          <span className="chip doc-eyebrow"><Icon name={pro ? 'auto_awesome' : 'spa'} /> {pro ? 'Công thức Pro, bản dịu nhẹ' : 'Công thức dịu nhẹ'}</span>
          <h1>{g.name}</h1>
          <p className="lead">{g.summary}</p>
          <div className="chips">
            <span className="chip">{g.productType === 'rinse_off' ? 'Rửa trôi' : 'Lưu trên da'}</span>
            <span className="chip">{g.ph ? `pH ${num(g.ph[0])}–${num(g.ph[1])}` : 'Không đo pH'}</span>
            <span className="chip">Dùng trong {g.pao} tháng</span>
          </div>
          <div className="row wrap-row no-print template-actions">
            <Link className="btn" href={gentleLabHref(g)}><Icon name="science" /> Mở trong phòng pha chế</Link>
            <PrintButton className="btn secondary" />
          </div>
        </div>
        {art.layers.length > 0 && (
          <figure className="recipe-hero-pic" data-cat={TEMPLATE_PLANT[g.category].cat}>
            <Vial layers={art.layers} plants={art.plants} shape={gentleShape(g)} live />
            <figcaption><strong>Trong công thức</strong><VialKey layers={art.layers} /></figcaption>
            <MotionToggle corner />
          </figure>
        )}
      </header>

      <article className="card template-doc">
        <p className="notice mt-0"><Icon name="warning" /> <span>Bản trên giấy, chưa pha thử và chưa kiểm nghiệm. Làm mẻ nhỏ, thử mặt trong cánh tay 48 giờ, chỉ tự dùng, không bán.</span></p>
        <h2 className="analyze-h3">Cân cho mẻ {g.batch} g</h2>
        <div className="table-wrap weigh">
          <table className="small">
            <thead><tr><th>Chất</th><th className="num">Gam</th><th className="num">%</th></tr></thead>
            {g.phases.map((p) => (
              <tbody key={p.name}>
                <tr><th colSpan={3} scope="rowgroup">{p.name}</th></tr>
                {p.items.map((x) => (
                  <tr key={x[0]}>
                    <td><Link className="ing-name-link" href={`/ingredients/${x[0]}`}>{nameOf(x)}</Link></td>
                    <td className="num">{vn((x[1] * g.batch) / 100)}</td>
                    <td className="num">{fmtPct(x[1])}</td>
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>

        <h2 className="analyze-h3">Cách pha</h2>
        <ol>{g.steps.map((x, i) => <li key={x} id={`buoc-${i + 1}`}>{x}</li>)}</ol>

        <h2 className="analyze-h3">Cách dùng</h2>
        <p>{g.use}</p>
        {g.caution && <p><strong>Lưu ý:</strong> {g.caution}</p>}

        <h2 className="analyze-h3">Khác bản gốc</h2>
        <p>{g.change}</p>
        {from && <p className="small no-print">{from.label}: <Link href={from.href}>{from.title}</Link></p>}
      </article>
      <p className="small no-print mt-l"><Link href={gentleHref({ loai: g.category })}><Icon name="arrow_back" /> Công thức dịu nhẹ cùng loại</Link></p>
    </>
  )
  // Bản Pro: chặn sao chép, đóng dấu chìm tên người xem như mẫu gốc
  return pro && !isStaff ? <ProtectedContent owner={viewerMark(user, profile)} allowPrint>{page}</ProtectedContent> : page
}
