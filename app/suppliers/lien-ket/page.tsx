import type { Metadata } from 'next'
import Link from 'next/link'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import Icon from '@/components/Icon'
import { fmtTime } from '@/lib/forum'
import { CLAIM_STATUS, host } from '@/lib/suppliers'
import { submitClaim, withdrawClaim } from '../partner-actions'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Cửa hàng liên kết',
  description: 'Chủ cửa hàng nguyên liệu mỹ phẩm có gói Pro liên kết với OpenCosmetic: quản lý trang cửa hàng, đăng bảng giá niêm yết, xem lượt khách bấm sang.',
  alternates: { canonical: '/suppliers/lien-ket' },
}

type Claim = { id: number; supplier_id: number; verify_code: string; status: string; review_note: string | null; created_at: string; supplier: { name: string; url: string | null } | null }
type Shop = { id: number; name: string; url: string | null; owner_id: string | null }

export default async function PartnerProgramPage({ searchParams }: { searchParams: Promise<{ ch?: string }> }) {
  const sp = await searchParams
  const { supabase, user, isPremium } = await getViewer()
  const [{ data: shopRows }, { data: claimRows }, { data: ownRows }, { data: waitRows }, { count: partnerCount }] = await Promise.all([
    user ? supabase.from('suppliers').select('id, name, url, owner_id').eq('status', 'visible').is('owner_id', null).order('name').limit(500) : Promise.resolve({ data: [] }),
    user ? supabase.from('supplier_claims').select('id, supplier_id, verify_code, status, review_note, created_at, supplier:suppliers(name, url)').eq('user_id', user.id).order('created_at', { ascending: false }).limit(20) : Promise.resolve({ data: [] }),
    user ? supabase.from('suppliers').select('id, name').eq('owner_id', user.id) : Promise.resolve({ data: [] }),
    user ? supabase.from('suppliers').select('id, name').eq('created_by', user.id).eq('status', 'pending').order('created_at') : Promise.resolve({ data: [] }),
    supabase.from('partner_suppliers').select('supplier_id', { count: 'exact', head: true }),
  ])
  const shops = (shopRows ?? []) as Shop[]
  const claims = (claimRows ?? []) as unknown as Claim[]
  const own = (ownRows ?? []) as { id: number; name: string }[]
  const waiting = (waitRows ?? []) as { id: number; name: string }[]
  const pendingFor = new Set(claims.filter((c) => c.status === 'pending').map((c) => c.supplier_id))
  const chosen = shops.some((s) => String(s.id) === sp.ch) ? sp.ch : ''

  return (
    <div className="layout-side">
      <article>
        <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/suppliers">Nơi mua nguyên liệu</Link><span aria-hidden="true">/</span><span>Cửa hàng liên kết</span></nav>
        <header className="page-head">
          <h1>Cửa hàng liên kết</h1>
          <p className="lead">
            Bạn bán nguyên liệu làm mỹ phẩm? Thành viên <Link href="/nang-cap#goi">gói Pro</Link> liên kết được cửa hàng của mình trong danh bạ
            để tự quản lý thông tin, đăng bảng giá niêm yết kèm link mua và xem có bao nhiêu người bấm sang cửa hàng.
            Hiện có {partnerCount ?? 0} cửa hàng liên kết.
          </p>
        </header>
        <Flash />

        <section className="detail-section">
          <h2>Cửa hàng liên kết được gì</h2>
          <ul className="tight-list">
            <li><strong>Huy hiệu “Cửa hàng liên kết”</strong> trên trang cửa hàng, danh bạ và bảng nơi mua của từng nguyên liệu.</li>
            <li><strong>Bảng giá niêm yết</strong> do chính bạn cập nhật: giá theo từng cỡ gói, còn hàng hay không, link thẳng tới sản phẩm trên website hoặc Shopee, Lazada, Tiki, Sendo, TikTok Shop.</li>
            <li><strong>Hiện ở trang đi chợ của công thức</strong> khi nguyên liệu chưa có báo giá của cộng đồng.</li>
            <li><strong>Thống kê lượt bấm</strong> sang cửa hàng và từng sản phẩm trong 30 ngày (ẩn danh, không lưu ai bấm).</li>
            <li><strong>Tự sửa thông tin</strong>: tên, khu vực, giao hàng, liên hệ, cam kết có COA.</li>
          </ul>
        </section>

        <section className="detail-section">
          <h2>Nguyên tắc</h2>
          <ul className="tight-list">
            <li>Dành cho thành viên gói Pro, không thu thêm phí. OpenCosmetic không nhận hoa hồng từ link trên trang cửa hàng, không bán vị trí.</li>
            <li>Gói Pro hết hạn thì huy hiệu, bảng giá và thống kê tạm ẩn; gia hạn là hiện lại, không mất dữ liệu.</li>
            <li>Liên kết không đẩy cửa hàng lên đầu: thứ tự vẫn theo khu vực, giá và đánh giá của cộng đồng.</li>
            <li>Báo giá và đánh giá của cộng đồng vẫn độc lập. Chủ cửa hàng không báo giá hay đánh giá cửa hàng mình.</li>
            <li>Giá niêm yết phải là giá thật đang bán. Ban quản trị ẩn dòng giá sai và gỡ liên kết nếu vi phạm nhiều lần.</li>
            <li>Website của cửa hàng là căn cứ xác minh nên chỉ ban quản trị đổi được.</li>
          </ul>
        </section>

        <section className="detail-section">
          <h2>Cách liên kết</h2>
          <ol className="tight-list">
            <li>Đăng ký <Link href="/nang-cap#goi">gói Pro</Link> nếu chưa có.</li>
            <li>Tìm cửa hàng của bạn trong <Link href="/suppliers">danh bạ</Link>. Chưa có thì <Link href="/suppliers#gui">gửi cửa hàng</Link> và chờ duyệt.</li>
            <li>Gửi yêu cầu liên kết ở khung bên cạnh. Bạn nhận một <strong>mã xác minh</strong> dạng <code>oc-xxxxxxxxxx</code>.</li>
            <li>Đặt mã lên website (chân trang hoặc trang giới thiệu) hoặc đăng lên trang bán hàng chính thức, rồi ghi chỗ đặt mã vào yêu cầu.</li>
            <li>Ban quản trị kiểm tra và duyệt, thường trong 1–2 ngày. Bạn nhận thông báo và vào được trang quản lý cửa hàng.</li>
          </ol>
        </section>

        {user && claims.length > 0 && (
          <section className="detail-section">
            <div className="section-head"><h2 id="yeu-cau">Yêu cầu của bạn</h2><span className="count-pill">{claims.length}</span></div>
            <ul className="forum-list">
              {claims.map((c) => (
                <li key={c.id} className="card">
                  <div className="chips"><span className={`chip${c.status === 'approved' ? ' mint' : c.status === 'rejected' ? ' danger' : ''}`}>{CLAIM_STATUS[c.status]}</span></div>
                  <strong><Link href={`/suppliers/${c.supplier_id}`}>{c.supplier?.name ?? `Cửa hàng ${c.supplier_id}`}</Link></strong>
                  <div className="small muted">Gửi {fmtTime(c.created_at)}</div>
                  {c.status === 'pending' && (
                    <>
                      <p className="small m-0">Mã xác minh: <code className="mono">{c.verify_code}</code>. Đặt mã này lên {c.supplier?.url ? host(c.supplier.url) : 'website hoặc trang bán hàng'} để ban quản trị kiểm tra.</p>
                      <form action={withdrawClaim} className="row-actions">
                        <input type="hidden" name="id" value={c.id} />
                        <button className="btn secondary pill small-btn" type="submit">Rút yêu cầu</button>
                      </form>
                    </>
                  )}
                  {c.review_note && <p className="small prewrap m-0">Ghi chú của ban quản trị: {c.review_note}</p>}
                  {c.status === 'approved' && own.some((o) => o.id === c.supplier_id) && <Link className="small" href={`/suppliers/${c.supplier_id}/quan-ly`}>Vào trang quản lý</Link>}
                </li>
              ))}
            </ul>
          </section>
        )}
      </article>

      <aside className="side-panel">
        {own.length > 0 && (
          <div className="card panel tonal">
            <h3 className="aside-title"><Icon name="storefront" /> Cửa hàng bạn quản lý</h3>
            <ul className="tight-list m-0">
              {own.map((o) => <li key={o.id}><Link href={`/suppliers/${o.id}/quan-ly`}>{o.name}</Link></li>)}
            </ul>
          </div>
        )}
        <div className="card panel" id="gui-yeu-cau">
          <h3 className="aside-title"><Icon name="verified" /> Gửi yêu cầu liên kết</h3>
          {waiting.length > 0 && (
            <p className="status-card small"><Icon name="history" /><span>{waiting.map((w, i) => <span key={w.id}>{i > 0 && ', '}<Link href={`/suppliers/${w.id}`}>{w.name}</Link></span>)} đang chờ điều hành viên duyệt. Duyệt xong bạn nhận thông báo rồi gửi yêu cầu liên kết ở đây.</span></p>
          )}
          {!user ? (
            <p className="small m-0"><Link href="/login?next=/suppliers/lien-ket">Đăng nhập</Link> để liên kết cửa hàng của bạn.</p>
          ) : !isPremium ? (
            <>
              <p className="small">Liên kết cửa hàng dành cho thành viên gói Pro.</p>
              <Link className="btn pill block" href="/nang-cap#goi">Nâng cấp Pro</Link>
            </>
          ) : shops.length === 0 ? waiting.length > 0 ? null : (
            <p className="small m-0">Chưa có cửa hàng nào chờ liên kết. <Link href="/suppliers#gui">Gửi cửa hàng của bạn</Link> trước.</p>
          ) : (
            <form action={submitClaim} className="stack">
              <label className="field">Cửa hàng *
                <select name="supplier_id" required defaultValue={chosen}>
                  <option value="" disabled>Chọn cửa hàng của bạn…</option>
                  {shops.map((s) => <option key={s.id} value={s.id} disabled={pendingFor.has(s.id)}>{s.name}{s.url ? ` (${host(s.url)})` : ''}{pendingFor.has(s.id) ? ' · đang chờ' : ''}</option>)}
                </select>
              </label>
              <label className="field">Bạn sẽ đặt mã xác minh ở đâu? *
                <textarea name="proof" required minLength={10} maxLength={1000} rows={3} placeholder="Ví dụ: chân trang website, trang Giới thiệu, bài ghim trên fanpage chính thức (ghi link)…" />
              </label>
              <label className="field">Liên hệ để xác minh *
                <input name="contact" required minLength={5} maxLength={120} placeholder="Email theo tên miền cửa hàng, Zalo hoặc số điện thoại" />
              </label>
              <p className="small muted m-0">Chỉ ban quản trị thấy cách liên hệ này.</p>
              <button className="btn pill block" type="submit">Gửi yêu cầu</button>
            </form>
          )}
        </div>
      </aside>
    </div>
  )
}
