import Link from 'next/link'
import Icon from '@/components/Icon'
import Plant from '@/components/Plant'
import { TEMPLATE_CATEGORIES } from '@/lib/formula-templates'
import { OPEN_TEMPLATES, PRO_TEMPLATES, TEMPLATE_CATEGORY_KEYS, proTemplatesHref, searchTemplates, templateCategory } from '@/lib/template-list'
import TemplateList from './TemplateList'
import { TEMPLATE_PLANT } from '@/lib/tile-icons'

/** Công thức ý tưởng dành cho gói Pro: chọn loại sản phẩm hoặc tìm, rồi mới hiện danh sách */
export default function ProTemplates({ q = '', loai }: { q?: string; loai?: string }) {
  const word = q.trim().slice(0, 80)
  const cat = templateCategory(loai)
  const found = searchTemplates(PRO_TEMPLATES, word)
  const groups = TEMPLATE_CATEGORY_KEYS.filter((c) => !cat || c === cat).map((c) => ({ c, list: found.filter((t) => t.category === c) })).filter((g) => g.list.length)
  const total = groups.reduce((n, g) => n + g.list.length, 0)
  return (
    <section id="cong-thuc-pro" aria-labelledby="cong-thuc-pro-h">
      <div className="section-head"><h2 id="cong-thuc-pro-h">Ý tưởng cho khí hậu Việt Nam</h2><span className="count-pill">{PRO_TEMPLATES.length}</span></div>
      <p className="small muted">Công thức khởi điểm, chưa qua kiểm nghiệm. Hãy pha thử mẻ nhỏ và theo dõi trước khi dùng lâu.</p>
      <form method="get" action="/" className="home-search" role="search">
        <input type="hidden" name="tab" value="pro" />
        {cat && <input type="hidden" name="loai" value={cat} />}
        <label className="search-pill">
          <Icon name="search" />
          <input key={word} type="search" name="q" defaultValue={word} maxLength={80} placeholder="Tìm công thức Pro: serum, son, dầu gội…" aria-label="Tìm công thức Pro" />
        </label>
        <button className="btn pill" type="submit">Tìm</button>
      </form>
      {!word && !cat ? (
        <div className="template-cats">
          {groups.map(({ c, list }) => (
            <Link key={c} href={proTemplatesHref({ loai: c })} className="template-card in-bloom" data-cat={TEMPLATE_PLANT[c].cat}>
              <Plant id={TEMPLATE_PLANT[c].plant} />
              <h3>{TEMPLATE_CATEGORIES[c].label}</h3>
              <span className="small muted">{TEMPLATE_CATEGORIES[c].hint}</span>
              <span className="small">{list.length} công thức</span>
            </Link>
          ))}
        </div>
      ) : (
        <>
          <p className="small muted">
            Có {total} công thức{cat ? `: ${TEMPLATE_CATEGORIES[cat].label}` : ''}{word ? `, từ khoá “${word}”` : ''}.{' '}
            <Link href={proTemplatesHref()}>Xem mọi loại sản phẩm</Link>
            {cat && OPEN_TEMPLATES.some((t) => t.category === cat) && <> · <Link href={`/mau-cong-thuc?loai=${cat}`}>Mẫu cơ bản cùng loại, miễn phí</Link></>}
          </p>
          {groups.map(({ c, list }) => (
            <section key={c} className="template-section">
              <h3>{TEMPLATE_CATEGORIES[c].label}</h3>
              <TemplateList list={list} />
            </section>
          ))}
        </>
      )}
    </section>
  )
}
