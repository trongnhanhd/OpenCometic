import Link from 'next/link'
import { redirect } from 'next/navigation'
import Icon from '@/components/Icon'
import { hostOf } from '@/components/legal/AnalysisView'
import { getViewer } from '@/lib/supabase/server'
import { LEGAL_DISCLAIMER, LIMITS_STATUS, REGION_CODES, type LegalRegion } from '@/lib/legal'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Quy định mỹ phẩm 6 khu vực',
  description:
    'Tóm tắt quy định mỹ phẩm tại Việt Nam, ASEAN, EU, Hoa Kỳ, Trung Quốc và Hàn Quốc: cơ quan quản lý, thủ tục đưa ra thị trường, ghi nhãn, quy tắc thành phần.',
  alternates: { canonical: '/legal' },
}

type SP = { f?: string; pt?: string; kv?: string | string[]; ph?: string; recipe?: string }

/**
 * Tóm tắt quy định theo khu vực. Phân tích danh sách INCI đã chuyển sang /giai-ma-nhan:
 * đường dẫn cũ /legal?f=… hoặc ?recipe=… được chuyển tiếp nguyên tham số.
 */
export default async function LegalPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  if (sp.f || sp.recipe) {
    const q = new URLSearchParams()
    if (sp.f) q.set('f', sp.f)
    if (sp.recipe) q.set('recipe', sp.recipe)
    if (sp.pt) q.set('pt', sp.pt)
    if (sp.ph) q.set('ph', sp.ph)
    const k = [sp.kv ?? []].flat()[0]
    if (k) q.set('kv', k)
    redirect(`/giai-ma-nhan?${q.toString()}#ket-qua`)
  }
  const { supabase, isPremium } = await getViewer()
  const { data } = await supabase.from('legal_regions').select('*').order('position')
  const regions = (data ?? []) as LegalRegion[]
  const picked = [sp.kv ?? []].flat().find((c) => REGION_CODES.includes(c))
  const kv = [picked ?? 'VN']

  return (
    <>
      <header className="page-head">
        <span className="chip doc-eyebrow"><Icon name="gavel" /> Nguyên liệu, an toàn</span>
        <h1>Quy định mỹ phẩm 6 khu vực</h1>
        <p className="lead">
          Cơ quan quản lý, thủ tục đưa sản phẩm ra thị trường, ghi nhãn và quy tắc thành phần tại Việt Nam, ASEAN, EU, Hoa Kỳ, Trung Quốc và Hàn Quốc.
        </p>
      </header>
      <p className="notice small legal-disclaimer"><Icon name="warning" /> <span>{LEGAL_DISCLAIMER}</span></p>
      <div className="card status-card on legal-cta">
        <Icon name="biotech" />
        <span>
          <strong>Muốn kiểm tra một danh sách INCI hay nhãn sản phẩm?</strong> Dùng <Link href="/giai-ma-nhan">Phân tích thành phần mỹ phẩm</Link>: ước lượng tỷ lệ,
          chất cấm, lời quảng cáo và giới hạn theo khu vực.
        </span>
      </div>

      <div className="section-head legal-regions-head" id="khu-vuc"><h2>Tóm tắt pháp lý theo khu vực</h2></div>
      <nav className="chips region-tabs" aria-label="Chọn khu vực">
        {regions.map((g) => {
          const q = new URLSearchParams({ kv: g.code })
          return g.code === kv[0] ? (
            <span key={g.code} className="chip big active" aria-current="true">{g.name_vi}</span>
          ) : (
            <Link key={g.code} className="chip big" href={`/legal?${q.toString()}#khu-vuc`}>{g.name_vi}</Link>
          )
        })}
      </nav>
      <div className="legal-regions">
        {regions.filter((g) => g.code === kv[0]).map((g) => (
          <section key={g.code} id={g.code.toLowerCase()} className="card legal-region">
            <header className="legal-region-head">
              <h3>{g.name_vi}</h3>
              <p className="muted small">{g.framework_vi}</p>
              <span className={`chip ${g.limits_status === 'verified' ? 'mint' : ''}`}><Icon name="verified" /> {LIMITS_STATUS[g.limits_status]}</span>
            </header>
            {isPremium ? (
              <>
                <dl className="legal-facts">
                  <div><dt><Icon name="gavel" /> Cơ quan quản lý</dt><dd>{g.authority_vi}</dd></div>
                  <div><dt><Icon name="storefront" /> Đưa sản phẩm ra thị trường</dt><dd>{g.market_entry_vi}</dd></div>
                  <div><dt><Icon name="edit" /> Ghi nhãn</dt><dd>{g.labeling_vi}</dd></div>
                  <div><dt><Icon name="science" /> Thành phần</dt><dd>{g.ingredient_rules_vi}</dd></div>
                </dl>
                {g.limits_note_vi && <p className="small legal-limits-note"><strong>Dữ liệu giới hạn trên OpenCosmetic:</strong> {g.limits_note_vi}</p>}
                <p className="muted small guide-src">
                  Nguồn:{' '}
                  {g.source_urls.map((u, i) => (
                    <span key={u}>{i > 0 && ' · '}<a href={u} target="_blank" rel="noopener noreferrer">{hostOf(u)}</a></span>
                  ))}
                  {' · '}rà soát ngày {new Date(g.reviewed_on).toLocaleDateString('vi-VN')}
                </p>
              </>
            ) : (
              <p className="muted small guide-src">Thủ tục, ghi nhãn, quy tắc thành phần và nguồn văn bản: dành cho thành viên Pro.</p>
            )}
          </section>
        ))}
      </div>
    </>
  )
}
