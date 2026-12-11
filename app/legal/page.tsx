import Link from 'next/link'
import { getViewer } from '@/lib/supabase/server'
import { LEGAL_DISCLAIMER, LIMITS_STATUS, type LegalRegion } from '@/lib/legal'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Pháp lý mỹ phẩm theo khu vực',
  description: 'Tra cứu điều kiện đưa mỹ phẩm ra thị trường, ghi nhãn và giới hạn thành phần tại Mỹ, EU, ASEAN, Trung Quốc, Hàn Quốc và Việt Nam.',
}

export default async function LegalPage() {
  const { supabase, user, isPremium } = await getViewer()
  const { data } = await supabase.from('legal_regions').select('*').order('position')
  const regions = (data ?? []) as LegalRegion[]

  return (
    <>
      <h1>Pháp lý mỹ phẩm theo khu vực</h1>
      <p>
        Tóm tắt quy định của 6 thị trường: khung pháp lý, cơ quan quản lý, thủ tục đưa sản phẩm ra thị trường, yêu cầu ghi nhãn và quy tắc
        về thành phần. Trên mỗi công thức, thành viên premium bấm <strong>Tra cứu pháp lý</strong> để đối chiếu từng thành phần với giới hạn
        của từng khu vực.
      </p>
      <p className="notice small">{LEGAL_DISCLAIMER}</p>

      {!isPremium && (
        <div className="card paywall">
          <strong>Tra cứu pháp lý dành cho thành viên premium.</strong>
          <p className="small">Bạn đang xem danh sách khu vực. Nội dung chi tiết và tra cứu theo từng công thức mở khi bạn có gói premium.</p>
          {user ? <Link className="btn" href="/premium#goi">Đăng ký premium</Link> : <Link className="btn" href="/login?next=/legal">Đăng nhập</Link>}
        </div>
      )}

      <div className="legal-regions">
        {regions.map((g) => (
          <section key={g.code} id={g.code.toLowerCase()} className="card legal-region">
            <h2 style={{ marginTop: 0 }}>{g.name_vi}</h2>
            <p className="small"><strong>Khung pháp lý:</strong> {g.framework_vi}</p>
            {isPremium ? (
              <>
                <p className="small"><strong>Cơ quan quản lý:</strong> {g.authority_vi}</p>
                <p className="small"><strong>Đưa sản phẩm ra thị trường:</strong> {g.market_entry_vi}</p>
                <p className="small"><strong>Ghi nhãn:</strong> {g.labeling_vi}</p>
                <p className="small"><strong>Thành phần:</strong> {g.ingredient_rules_vi}</p>
                <p className="small"><strong>Dữ liệu giới hạn trên OpenCosmetic:</strong> {LIMITS_STATUS[g.limits_status]}.{g.limits_note_vi && <> {g.limits_note_vi}</>}</p>
                <p className="muted small" style={{ marginBottom: 0 }}>
                  Nguồn:{' '}
                  {g.source_urls.map((u, i) => (
                    <span key={u}>{i > 0 && ' · '}<a href={u} target="_blank" rel="noopener noreferrer">{new URL(u).hostname}</a></span>
                  ))}
                  {' · '}rà soát ngày {new Date(g.reviewed_on).toLocaleDateString('vi-VN')}
                </p>
              </>
            ) : (
              <p className="muted small" style={{ marginBottom: 0 }}>Thủ tục, ghi nhãn, quy tắc thành phần và nguồn văn bản: dành cho thành viên premium.</p>
            )}
          </section>
        ))}
      </div>
    </>
  )
}
