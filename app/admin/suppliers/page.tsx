import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import UserLink from '@/components/UserLink'
import { fmtTime } from '@/lib/forum'
import { SUPPLIER_SELECT, type Supplier } from '@/lib/suppliers'
import { moderateSupplier } from '@/app/suppliers/actions'
import { reviewClaim } from '@/app/suppliers/partner-actions'
import { host } from '@/lib/suppliers'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Duyệt cửa hàng' }

export default async function AdminSuppliersPage() {
  const { supabase, user, isStaff } = await getViewer()
  if (!user) redirect('/login?next=/admin/suppliers')
  if (!isStaff) return <p className="error">Trang này chỉ dành cho ban quản trị.</p>
  // suppliers có hai khoá tới profiles (người gửi, chủ liên kết) nên phải nêu rõ khoá, thiếu thì cả danh sách báo lỗi
  const { data, error } = await supabase.from('suppliers').select(`${SUPPLIER_SELECT}, author:profiles!suppliers_created_by_fkey(display_name)`).eq('status', 'pending').order('created_at')
  const items = (data ?? []) as unknown as (Supplier & { author: { display_name: string } | null })[]
  const { data: claimData, error: claimError } = await supabase.from('supplier_claims')
    .select('id, supplier_id, user_id, verify_code, proof, contact, created_at, supplier:suppliers(name, url, owner_id), author:profiles!supplier_claims_user_id_fkey(display_name)')
    .eq('status', 'pending').order('created_at')
  type Claim = { id: number; supplier_id: number; user_id: string; verify_code: string; proof: string; contact: string; created_at: string; supplier: { name: string; url: string | null; owner_id: string | null } | null; author: { display_name: string } | null }
  const failed = error ?? claimError
  if (failed) console.error(failed)
  const claims = (claimData ?? []) as unknown as Claim[]

  return (
    <>
      <p className="small admin-sublinks"><Link href="/suppliers">Danh bạ cửa hàng</Link></p>
      <header className="page-head">
        <h1>Duyệt cửa hàng</h1>
      <p className="lead">
        Kiểm tra website có thật, đang bán nguyên liệu mỹ phẩm và không phải trang lừa đảo hay liên kết tiếp thị. Ẩn cần ghi lý do để người gửi biết.
      </p>
      </header>
      <Flash />
      {failed && <p className="error">Chưa đọc được hết danh sách chờ duyệt: {failed.message}</p>}
      <section className="detail-section">
        <div className="section-head"><h2 id="lien-ket">Yêu cầu liên kết</h2><span className="count-pill">{claims.length}</span></div>
        <p className="small muted">
          Mở website hoặc trang bán hàng của cửa hàng, tìm đúng mã xác minh ở chỗ người gửi ghi. Không thấy mã thì liên hệ qua cách người gửi để lại
          (ưu tiên email theo tên miền cửa hàng). Từ chối cần ghi lý do.
        </p>
        {!claimError && claims.length === 0 && <p className="muted">Không có yêu cầu liên kết nào chờ duyệt.</p>}
        <ul className="forum-list">
          {claims.map((c) => (
            <li key={c.id} className="card">
              <strong><Link href={`/suppliers/${c.supplier_id}`}>{c.supplier?.name ?? c.supplier_id}</Link></strong>
              {c.supplier?.url && <> · <a href={c.supplier.url} rel="nofollow noopener ugc" target="_blank">{host(c.supplier.url)}</a></>}
              {c.supplier?.owner_id && <span className="chip danger ml-s">Đã có chủ liên kết</span>}
              <div className="small muted">gửi bởi <UserLink id={c.user_id} name={c.author?.display_name} /> · {fmtTime(c.created_at)}</div>
              <div className="small">Mã cần tìm: <code className="mono">{c.verify_code}</code></div>
              <div className="small prewrap">Đặt mã ở: {c.proof}</div>
              <div className="small">Liên hệ: {c.contact}</div>
              <form action={reviewClaim} className="row-actions">
                <input type="hidden" name="id" value={c.id} />
                <input name="note" maxLength={1000} placeholder="Ghi chú (bắt buộc khi từ chối)" />
                <button className="btn small-btn" type="submit" name="decision" value="approve">Duyệt liên kết</button>
                <button className="btn secondary small-btn" type="submit" name="decision" value="reject">Từ chối</button>
              </form>
            </li>
          ))}
        </ul>
      </section>

      <h2>Cửa hàng chờ duyệt</h2>
      {!error && items.length === 0 && <p className="muted">Không có cửa hàng nào chờ duyệt.</p>}
      <ul className="forum-list">
        {items.map((s) => (
          <li key={s.id} className="card">
            <strong><Link href={`/suppliers/${s.id}`}>{s.name}</Link></strong>
            {s.url && <> · <a href={s.url} rel="nofollow noopener ugc" target="_blank">{s.url}</a></>}
            <div className="small muted">
              {[s.city, s.ships_nationwide ? 'giao toàn quốc' : null].filter(Boolean).join(' · ')}
              {s.created_by && <> · gửi bởi <UserLink id={s.created_by} name={s.author?.display_name} /></>} · {fmtTime(s.created_at)}
            </div>
            {s.description && <div className="small prewrap">{s.description}</div>}
            <form action={moderateSupplier} className="row-actions">
              <input type="hidden" name="id" value={s.id} />
              <input name="note" maxLength={1000} placeholder="Lý do (bắt buộc khi ẩn)" />
              <button className="btn small-btn" type="submit" name="status" value="visible">Duyệt</button>
              <button className="btn secondary small-btn" type="submit" name="status" value="hidden">Ẩn</button>
            </form>
          </li>
        ))}
      </ul>
    </>
  )
}
