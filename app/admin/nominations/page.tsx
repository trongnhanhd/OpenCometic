import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import UserLink from '@/components/UserLink'
import { fmtTime } from '@/lib/forum'
import { NOMINATION_SELECT, VOTE_SELECT, tally, type Nomination, type NominationVote } from '@/lib/nominations'
import { decideNomination } from '@/app/governance/actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Đề cử điều hành viên' }

export default async function AdminNominationsPage() {
  const { supabase, user, isAdmin } = await getViewer()
  if (!user) redirect('/login?next=/admin/nominations')
  if (!isAdmin) return <p className="error">Trang này chỉ dành cho quản trị viên.</p>
  const { data } = await supabase.from('moderator_nominations').select(NOMINATION_SELECT).eq('status', 'open').order('closes_at')
  const items = (data ?? []) as unknown as Nomination[]
  const ids = items.map((n) => n.id)
  const nominees = items.map((n) => n.nominee_id)
  const [{ data: voteRows }, { data: recipes }, { data: replies }] = await Promise.all([
    ids.length ? supabase.from('nomination_votes').select(VOTE_SELECT).in('nomination_id', ids) : Promise.resolve({ data: [] }),
    nominees.length ? supabase.from('recipes').select('author_id').eq('status', 'published').in('author_id', nominees) : Promise.resolve({ data: [] }),
    nominees.length ? supabase.from('forum_replies').select('author_id').eq('status', 'visible').in('author_id', nominees) : Promise.resolve({ data: [] }),
  ])
  const votes = (voteRows ?? []) as unknown as NominationVote[]
  const count = (rows: { author_id: string }[] | null, id: string) => (rows ?? []).filter((r) => r.author_id === id).length
  const now = new Date()

  return (
    <>
      <p className="small admin-sublinks"><Link href="/governance">Trang quy chế</Link></p>
      <header className="page-head">
        <h1>Đề cử điều hành viên</h1>
      <p className="lead">
        Xem phiếu của cộng đồng và đóng góp của người được đề cử. Chỉ duyệt được khi người đó đã nhận lời. Từ chối cần ghi lý do;
        người bị từ chối phải chờ 30 ngày mới được đề cử lại.
      </p>
      </header>
      <Flash />
      {items.length === 0 && <p className="muted">Không có đề cử nào đang mở.</p>}
      <ul className="forum-list">
        {items.map((n) => {
          const t = tally(votes, n.id)
          return (
            <li key={n.id} className="card">
              <strong><UserLink id={n.nominee_id} name={n.nominee?.display_name} /></strong>{' '}
              <span className="chip">{n.accepted ? 'đã nhận lời' : 'chờ nhận lời'}</span>{' '}
              <span className="chip">{new Date(n.closes_at) < now ? 'hết hạn bỏ phiếu' : `bỏ phiếu đến ${new Date(n.closes_at).toLocaleDateString('vi-VN')}`}</span>
              <div className="small muted">
                {n.nominee_id === n.nominated_by ? 'Tự ứng cử' : <>Đề cử bởi <UserLink id={n.nominated_by} name={n.nominator?.display_name} /></>} · {fmtTime(n.created_at)}
              </div>
              <div className="prewrap small">{n.statement}</div>
              <p className="small">
                <strong>{t.support}</strong> ủng hộ · <strong>{t.oppose}</strong> phản đối · {count(recipes as { author_id: string }[] | null, n.nominee_id)} công thức đã xuất bản ·{' '}
                {count(replies as { author_id: string }[] | null, n.nominee_id)} trả lời cộng đồng
              </p>
              <form action={decideNomination} className="row-actions">
                <input type="hidden" name="id" value={n.id} />
                <input name="note" maxLength={1000} placeholder="Ghi chú (bắt buộc khi từ chối)" />
                <button className="btn small-btn" type="submit" name="decision" value="approve" disabled={!n.accepted}>Chấp nhận</button>
                <button className="btn secondary small-btn" type="submit" name="decision" value="reject">Từ chối</button>
              </form>
            </li>
          )
        })}
      </ul>
    </>
  )
}
