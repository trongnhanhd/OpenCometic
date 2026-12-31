import { redirect } from 'next/navigation'
import AutoSubmitSearch from '@/components/AutoSubmitSearch'
import FindBar, { FindCount } from '@/components/FindBar'
import Flash from '@/components/Flash'
import Link from '@/components/Link'
import { Pager } from '@/components/NavIcon'
import MemberList from '@/components/admin/MemberList'
import { GROUPS, type MemberPage } from '@/lib/member-tasks'
import { getViewer } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Thành viên' }

const PER = 20

export default async function AdminMembers({ searchParams }: { searchParams: Promise<{ nhom?: string; q?: string; trang?: string }> }) {
  const sp = await searchParams
  const { supabase, user, isAdmin } = await getViewer()
  if (!user) redirect('/login?next=/admin/thanh-vien')
  if (!isAdmin) return <p className="error">Trang này chỉ dành cho quản trị viên.</p>
  const group = GROUPS.find((g) => g.key === sp.nhom) ?? GROUPS[0]
  const q = (sp.q ?? '').trim().slice(0, 80)
  const page = Math.min(Math.max(Math.trunc(Number(sp.trang)) || 1, 1), 10_000)
  const { data, error } = await supabase.rpc('admin_members', { p_group: group.key, p_q: q || null, p_page: page, p_per: PER })
  const { counts = {}, rows = [] } = (data ?? {}) as Partial<MemberPage>
  const total = counts[group.key] ?? 0
  const href = (nhom: string, trang = 1, find = q) => {
    const u = new URLSearchParams({ ...(nhom !== 'tat-ca' && { nhom }), ...(find && { q: find }), ...(trang > 1 && { trang: String(trang) }) })
    return `/admin/thanh-vien${u.size ? `?${u}` : ''}`
  }
  return (
    <>
      <header className="page-head">
        <h1>Thành viên</h1>
        <p className="lead">Ai có khiếu nại hoặc đang chờ tiền thì đứng trên cùng, để càng lâu càng lên cao. Quản trị viên nằm ở trang <Link href="/admin/quan-tri-vien">Quản trị viên</Link>.</p>
      </header>
      <Flash />
      <FindBar action="/admin/thanh-vien">
        {group.key !== 'tat-ca' && <input type="hidden" name="nhom" value={group.key} />}
        <AutoSubmitSearch value={q} maxLength={80} placeholder="Tìm tên hoặc email" />
      </FindBar>
      <nav className="chips mb-m" aria-label="Lọc theo nhóm">
        {GROUPS.map((g) => (
          <Link key={g.key} className={`chip${g.key === group.key ? ' active' : ''}`} aria-current={g.key === group.key ? 'page' : undefined} href={href(g.key)}>
            {g.label}{!!counts[g.key] && ` (${counts[g.key].toLocaleString('vi-VN')})`}
          </Link>
        ))}
      </nav>
      {error ? <p className="error">Chưa đọc được danh sách thành viên. Tải lại trang để thử lại.</p> : (
        <>
          <FindCount total={total} noun="thành viên" on={!!q || group.key !== 'tat-ca'} reset="/admin/thanh-vien" />
          {rows.length === 0 ? <p className="empty-state">{q ? 'Không tìm thấy thành viên nào.' : group.empty}</p> : <MemberList members={rows} group={group.key} back={href(group.key, page)} />}
          <Pager page={page} pages={Math.ceil(total / PER)} href={(n) => href(group.key, n)} total={total} per={PER} noun="thành viên" />
        </>
      )}
    </>
  )
}
