import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import UserLink from '@/components/UserLink'
import { fmtTime } from '@/lib/forum'
import { SUPPLIER_SELECT, type Supplier } from '@/lib/suppliers'
import { moderateSupplier } from '@/app/suppliers/actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Duyệt cửa hàng' }

export default async function AdminSuppliersPage() {
  const { supabase, user, isStaff } = await getViewer()
  if (!user) redirect('/login?next=/admin/suppliers')
  if (!isStaff) return <p className="error">Trang này chỉ dành cho ban quản trị.</p>
  const { data } = await supabase.from('suppliers').select(`${SUPPLIER_SELECT}, author:profiles(display_name)`).eq('status', 'pending').order('created_at')
  const items = (data ?? []) as unknown as (Supplier & { author: { display_name: string } | null })[]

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
      {items.length === 0 && <p className="muted">Không có cửa hàng nào chờ duyệt.</p>}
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
