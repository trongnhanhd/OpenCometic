import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import UserLink from '@/components/UserLink'
import { fmtTime } from '@/lib/forum'
import { APPEAL_ENTITY, APPEAL_SELECT, TARGET_STATUS, type Appeal } from '@/lib/appeals'
import { decideAppeal } from '@/app/my/appeals/actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Xét kháng nghị' }

export default async function AdminAppealsPage() {
  const { supabase, user, isAdmin } = await getViewer()
  if (!user) redirect('/login?next=/admin/appeals')
  if (!isAdmin) return <p className="error">Trang này chỉ dành cho quản trị viên.</p>
  const { data } = await supabase
    .from('appeals')
    .select(`${APPEAL_SELECT}, author:profiles!appeals_user_id_fkey(display_name)`)
    .eq('status', 'open')
    .order('created_at')
    .limit(100)
  const items = (data ?? []) as unknown as (Appeal & { author: { display_name: string } | null })[]
  const links = await Promise.all(items.map((a) => supabase.rpc('appeal_link', { p_id: a.id }).then((r) => (r.data as string | null) ?? null)))

  return (
    <>
      <header className="page-head">
        <h1>Xét kháng nghị</h1>
      <p className="lead">
        Đọc nội dung và lý do kháng nghị. Chấp nhận: nội dung bị ẩn được hiện lại; công thức / cảnh báo bị trả về quay lại hàng chờ duyệt.
        Giữ nguyên: nội dung không đổi. Cả hai đều cần ghi lý do để người kháng nghị biết.
      </p>
      </header>
      <Flash />
      {items.length === 0 && <p className="muted">Không có kháng nghị nào đang chờ.</p>}
      <ul className="forum-list">
        {items.map((a, i) => (
          <li key={a.id} className="card">
            <strong>{APPEAL_ENTITY[a.entity_type] ?? a.entity_type}</strong> <span className="chip">{TARGET_STATUS[a.from_status] ?? a.from_status}</span>{' '}
            {links[i] && <Link href={links[i]!}>Xem nội dung</Link>}
            <div className="small muted"><UserLink id={a.user_id} name={a.author?.display_name} /> · {fmtTime(a.created_at)}</div>
            <div className="prewrap small">{a.reason}</div>
            <form action={decideAppeal} className="row-actions">
              <input type="hidden" name="id" value={a.id} />
              <input name="note" required maxLength={1000} placeholder="Lý do quyết định" />
              <button className="btn small-btn" type="submit" name="decision" value="overturn">Chấp nhận</button>
              <button className="btn secondary small-btn" type="submit" name="decision" value="uphold">Giữ nguyên</button>
            </form>
          </li>
        ))}
      </ul>
    </>
  )
}
