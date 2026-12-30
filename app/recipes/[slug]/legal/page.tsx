import Empty from '@/components/Empty'
import Link from '@/components/Link'
import Icon from '@/components/Icon'
import { notFound } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import { LEGAL_DISCLAIMER, LEGAL_STATUS, LIMITS_STATUS, regionVerdict, type LegalRegion, type LegalRow } from '@/lib/legal'
import { PRODUCT_TYPE, label } from '@/lib/labels'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Tra cứu pháp lý công thức' }

export default async function RecipeLegalPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const { supabase, user, isPremium } = await getViewer()
  const { data: r } = await supabase.from('recipes').select('id, slug, title_vi, product_type, contains_water, inci_label').eq('slug', slug).maybeSingle()
  if (!r) notFound()

  if (!isPremium) {
    return (
      <article>
        <nav className="crumbs small" aria-label="Đường dẫn"><Link href={`/recipes/${r.slug}`}>{r.title_vi}</Link><span aria-hidden="true">/</span><span>Pháp lý</span></nav>
        <header className="page-head"><span className="chip ai doc-eyebrow"><Icon name="gavel" /> Pro</span><h1>Tra cứu pháp lý</h1><p className="lead">{r.title_vi}</p></header>
        <div className="card paywall">
          <strong>Tra cứu pháp lý dành cho thành viên Pro.</strong>
          <p className="small">
            Đối chiếu từng thành phần bị giới hạn (chất bảo quản, chất gây dị ứng hương liệu…) với quy định của Mỹ, EU, ASEAN, Trung Quốc,
            Hàn Quốc và Việt Nam, kèm thủ tục đưa sản phẩm ra thị trường và yêu cầu ghi nhãn của từng nơi.
          </p>
          {user ? <Link className="btn" href="/nang-cap#goi" data-pro="legal" aria-haspopup="dialog">Nâng cấp Pro</Link> : <Link className="btn" href={`/login?next=/recipes/${r.slug}/legal`}>Đăng nhập</Link>}
        </div>
      </article>
    )
  }

  const [{ data: regionData }, { data: rowData, error }] = await Promise.all([
    supabase.from('legal_regions').select('*').order('position'),
    supabase.rpc('legal_check', { p_recipe_id: r.id }),
  ])
  const regions = (regionData ?? []) as LegalRegion[]
  const rows = (rowData ?? []) as LegalRow[]

  return (
    <article>
      <nav className="crumbs small" aria-label="Đường dẫn"><Link href={`/recipes/${r.slug}`}>{r.title_vi}</Link><span aria-hidden="true">/</span><span>Pháp lý</span></nav>
      <header className="page-head">
      <h1>Tra cứu pháp lý</h1>
      <p className="lead">{r.title_vi}</p>
      <div className="chips"><Link className="chip big" href="/legal#khu-vuc"><Icon name="explore" /> Pháp lý theo khu vực</Link><Link className="chip big" href={`/giai-ma-nhan?recipe=${r.slug}#khoang-toi-uu`}><Icon name="tune" /> Phân tích khoảng tối ưu</Link></div>
      </header>
      <p className="muted small">
        Loại sản phẩm: {label(PRODUCT_TYPE, r.product_type)}{r.contains_water ? ' · chứa nước' : ''}. Nhãn INCI: {(r.inci_label as string[]).join(', ')}.
      </p>
      <p className="notice small">{LEGAL_DISCLAIMER}</p>
      {error && <p className="error">{error.message}</p>}

      <div className="table-wrap data-table"><table className="legal-summary">
        <thead><tr><th>Khu vực</th><th>Kết luận về thành phần</th><th>Dữ liệu giới hạn</th></tr></thead>
        <tbody>
          {regions.map((g) => {
            const v = regionVerdict(rows.filter((x) => x.region_code === g.code))
            return (
              <tr key={g.code}>
                <td><a href={`#${g.code.toLowerCase()}`}>{g.name_vi}</a></td>
                <td><span className={`verdict ${v.cls}`}>{v.text}</span></td>
                <td className="muted">{LIMITS_STATUS[g.limits_status]}</td>
              </tr>
            )
          })}
        </tbody>
      </table></div>

      {regions.map((g) => {
        const list = rows.filter((x) => x.region_code === g.code)
        const v = regionVerdict(list)
        return (
          <section key={g.code} id={g.code.toLowerCase()} className="card legal-region">
            <h2 className="legal-region-title">{g.name_vi} <span className={`verdict ${v.cls}`}>{v.text}</span></h2>
            {list.length === 0 ? (
              <p className="small">Công thức không có chất bảo quản, chất gây dị ứng hay thành phần nào có giới hạn trong dữ liệu của khu vực này.</p>
            ) : (
              <div className="table-wrap data-table"><table>
                <thead><tr><th>Thành phần</th><th className="num">Trong công thức</th><th className="num">Tối đa</th><th>Tham chiếu</th><th>Kết quả</th></tr></thead>
                <tbody>
                  {list.map((x, i) => (
                    <tr key={i} className={`legal-${x.status}`}>
                      <td>{x.ingredient_name}<div className="muted">{x.inci_name}</div></td>
                      <td className="num">
                        {Number(x.percentage)}%
                        {x.basis === 'as_acid' && x.effective_pct != null && <div className="muted">≈ {Number(x.effective_pct)}% axit</div>}
                      </td>
                      <td className="num">{x.max_pct != null ? `${Number(x.max_pct)}%${x.basis === 'as_acid' ? ' (axit)' : ''}` : <Empty />}</td>
                      <td>{x.ref ?? <Empty />}</td>
                      <td><strong>{LEGAL_STATUS[x.status]}</strong><div>{x.message_vi}</div></td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            )}
            <details className="skin-edit legal-more">
              <summary>Thủ tục đưa ra thị trường và ghi nhãn tại {g.name_vi}</summary>
              <p className="small"><strong>Khung pháp lý:</strong> {g.framework_vi}</p>
              <p className="small"><strong>Cơ quan quản lý:</strong> {g.authority_vi}</p>
              <p className="small"><strong>Đưa sản phẩm ra thị trường:</strong> {g.market_entry_vi}</p>
              <p className="small"><strong>Ghi nhãn:</strong> {g.labeling_vi}</p>
              <p className="small"><strong>Thành phần:</strong> {g.ingredient_rules_vi}</p>
              {g.limits_note_vi && <p className="small"><strong>Dữ liệu giới hạn:</strong> {g.limits_note_vi}</p>}
              <p className="muted small">
                Nguồn:{' '}
                {g.source_urls.map((u, i) => (
                  <span key={u}>{i > 0 && ' · '}<a href={u} target="_blank" rel="noopener noreferrer">{new URL(u).hostname}</a></span>
                ))}
              </p>
            </details>
          </section>
        )
      })}
      <p className="muted small">
        Kết luận chỉ xét giới hạn nồng độ của những thành phần có trong dữ liệu OpenCosmetic. Đạt về thành phần chưa có nghĩa là được phép bán:
        vẫn cần hoàn tất thủ tục công bố / đăng ký, ghi nhãn và điều kiện sản xuất của từng thị trường.
      </p>
    </article>
  )
}
