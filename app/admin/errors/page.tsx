import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import UserLink from '@/components/UserLink'
import { fmtTime } from '@/lib/forum'
import { resolveError } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Lỗi hệ thống' }

type Report = {
  id: number; kind: string; message: string; digest: string | null; path: string | null; user_agent: string | null
  last_user_id: string | null; count: number; status: string; first_seen: string; last_seen: string; resolved_at: string | null
}

export default async function AdminErrorsPage({ searchParams }: { searchParams: Promise<{ s?: string; k?: string }> }) {
  const sp = await searchParams
  const { supabase, user, isStaff } = await getViewer()
  if (!user) redirect('/login?next=/admin/errors')
  if (!isStaff) return <p className="error">Trang này chỉ dành cho ban quản trị.</p>
  const status = sp.s === 'resolved' ? 'resolved' : 'open'
  let q = supabase.from('error_reports')
    .select('id, kind, message, digest, path, user_agent, last_user_id, count, status, first_seen, last_seen, resolved_at')
    .eq('status', status).order('last_seen', { ascending: false }).limit(200)
  if (sp.k === 'client' || sp.k === 'server') q = q.eq('kind', sp.k)
  const { data } = await q
  const items = (data ?? []) as Report[]
  const day = new Date()
  day.setDate(day.getDate() - 1)
  const lastDay = items.filter((r) => new Date(r.last_seen) > day).length

  return (
    <>
      <header className="page-head">
        <h1>Lỗi hệ thống</h1>
      <p className="lead">
        Lỗi trên trình duyệt người dùng và lỗi máy chủ, gộp theo thông điệp và đường dẫn. Đánh dấu đã xử lý sau khi sửa;
        nếu lỗi xuất hiện lại, nó tự mở lại. Không lưu địa chỉ IP.
      </p>
      </header>
      <Flash />
      <p className="row-actions small">
        <Link href="/admin/errors">Đang mở</Link> · <Link href="/admin/errors?s=resolved">Đã xử lý</Link> ·{' '}
        <Link href={`/admin/errors?s=${status}&k=server`}>Chỉ máy chủ</Link> · <Link href={`/admin/errors?s=${status}&k=client`}>Chỉ trình duyệt</Link>
      </p>
      {status === 'open' && <p className="small">{items.length} lỗi đang mở · {lastDay} lỗi xảy ra trong 24 giờ qua</p>}
      {items.length === 0 && <p className="muted">Không có lỗi nào{status === 'open' ? ' đang mở' : ''}.</p>}
      <ul className="forum-list">
        {items.map((r) => (
          <li key={r.id} className="card">
            <span className="chip">{r.kind === 'server' ? 'máy chủ' : 'trình duyệt'}</span> <strong>{r.count}</strong> lần
            {r.path && <> · <code>{r.path}</code></>}
            <pre className="code small">{r.message}</pre>
            <div className="small muted">
              Lần đầu {fmtTime(r.first_seen)} · gần nhất {fmtTime(r.last_seen)}
              {r.digest && <> · mã {r.digest}</>}
              {r.last_user_id && <> · gặp bởi <UserLink id={r.last_user_id} name="thành viên" /></>}
              {r.user_agent && <div>{r.user_agent}</div>}
            </div>
            <form action={resolveError} className="row-actions">
              <input type="hidden" name="id" value={r.id} />
              <input type="hidden" name="resolved" value={r.status === 'open' ? '1' : '0'} />
              <button className="btn secondary small-btn" type="submit">{r.status === 'open' ? 'Đánh dấu đã xử lý' : 'Mở lại'}</button>
            </form>
          </li>
        ))}
      </ul>
    </>
  )
}
