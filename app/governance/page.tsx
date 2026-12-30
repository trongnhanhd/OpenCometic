import Link from '@/components/Link'
import { RULES_PATH } from '@/lib/rules'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import UserLink from '@/components/UserLink'
import { fmtTime } from '@/lib/forum'
import { NOMINATION_SELECT, NOMINATION_STATUS, VOTE_SELECT, tally, type Nomination, type NominationVote } from '@/lib/nominations'
import { acceptNomination, nominate, vote, withdrawNomination } from './actions'
import DocLayout from '@/components/DocLayout'
import Icon from '@/components/Icon'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Quy chế điều hành',
  description: 'Vai trò trong cộng đồng OpenCosmetic, cách kháng nghị và cách đề cử, bầu điều hành viên.',
  alternates: { canonical: '/governance' },
}

const UUID = /^[0-9a-f-]{36}$/

export default async function GovernancePage({ searchParams }: { searchParams: Promise<{ nominee?: string }> }) {
  const sp = await searchParams
  const { supabase, user, profile } = await getViewer()
  const [{ data: team }, { data: open }, { data: closed }] = await Promise.all([
    supabase.from('profiles').select('id, display_name, role').in('role', ['admin', 'moderator']).order('role').order('display_name'),
    supabase.from('moderator_nominations').select(NOMINATION_SELECT).eq('status', 'open').order('created_at'),
    supabase.from('moderator_nominations').select(NOMINATION_SELECT).neq('status', 'open').order('decided_at', { ascending: false }).limit(20),
  ])
  const openList = (open ?? []) as unknown as Nomination[]
  const closedList = (closed ?? []) as unknown as Nomination[]
  const { data: voteRows } = openList.length
    ? await supabase.from('nomination_votes').select(VOTE_SELECT).in('nomination_id', openList.map((n) => n.id))
    : { data: [] }
  const votes = (voteRows ?? []) as unknown as NominationVote[]

  type Member = { id: string; display_name: string; role: string }
  const target: Member | null = sp.nominee && UUID.test(sp.nominee)
    ? ((await supabase.from('profiles').select('id, display_name, role').eq('id', sp.nominee).maybeSingle()).data as Member | null)
    : null
  const nominee = target && target.id !== user?.id ? target : null
  const canSelfNominate = profile?.role === 'member' && !openList.some((n) => n.nominee_id === user?.id)
  const now = new Date()

  return (
    <DocLayout title="Quy chế điều hành" toc={[{ id: 'vai-tro', label: 'Vai trò' }, { id: 'khang-nghi', label: 'Kháng nghị' }, { id: 'bau-dieu-hanh-vien', label: 'Bầu điều hành viên' }, { id: 'ban-dieu-hanh-hien-tai', label: 'Ban điều hành hiện tại' }, { id: 'de-cu', label: 'Đề cử đang mở' }]}>
        <p className="muted">
          OpenCosmetic do cộng đồng cùng giữ gìn. Trang này nói rõ ai làm gì, quyết định được xem lại thế nào và cách một thành viên trở
          thành điều hành viên. Số liệu kiểm duyệt có ở trang <Link href="/transparency">Minh bạch kiểm duyệt</Link>.
        </p>
        <Flash />

        <h2 id="vai-tro">Vai trò</h2>
        <ul>
          <li><strong>Thành viên</strong>: tạo công thức, báo cáo vi phạm, đề xuất nguyên liệu và bỏ phiếu đề cử. Đọc <Link href={RULES_PATH}>Quy tắc cộng đồng</Link> và bình luận “Đồng ý” một lần thì đăng bài, bình luận và đánh giá.</li>
          <li><strong>Điều hành viên</strong>: duyệt công thức, cảnh báo an toàn, nguyên liệu, ảnh; ẩn nội dung vi phạm và xử lý báo cáo. Mỗi quyết định ẩn hoặc trả về đều phải ghi lý do.</li>
          <li><strong>Quản trị viên</strong>: như điều hành viên, thêm việc cấp vai trò, danh hiệu chuyên gia, xét kháng nghị và quyết định đề cử.</li>
          <li><strong>Chuyên gia</strong>: danh hiệu do quản trị viên cấp cho người có chuyên môn, được thẩm định công thức. Không kèm quyền kiểm duyệt.</li>
        </ul>

        <h2 id="khang-nghi">Kháng nghị</h2>
        <p>
          Nếu nội dung của bạn bị ẩn hoặc trả về, bạn có thể gửi kháng nghị ở <Link href="/my/appeals">Kháng nghị của tôi</Link>.
          Một quản trị viên khác với người ra quyết định ban đầu sẽ xét và ghi lý do.
        </p>

        <h2 id="bau-dieu-hanh-vien">Bầu điều hành viên</h2>
        <ol>
          <li>Thành viên tự ứng cử, hoặc đề cử người khác từ trang hồ sơ của họ, kèm lời giới thiệu.</li>
          <li>Người được đề cử phải nhận lời. Tự ứng cử thì coi như đã nhận lời.</li>
          <li>Đề cử mở 14 ngày. Mọi thành viên bỏ một phiếu ủng hộ hoặc phản đối, có thể kèm nhận xét. Phiếu công khai.</li>
          <li>Quản trị viên xem phiếu và lịch sử đóng góp rồi quyết định. Từ chối phải ghi lý do; 30 ngày sau mới được đề cử lại.</li>
        </ol>

        <h2 id="ban-dieu-hanh-hien-tai">Ban điều hành hiện tại</h2>
        <ul className="chips">
          {(team ?? []).map((m) => (
            <li key={m.id} className="chip"><UserLink id={m.id} name={m.display_name} /> · {m.role === 'admin' ? 'quản trị viên' : 'điều hành viên'}</li>
          ))}
        </ul>

        <h2 id="de-cu">Đề cử đang mở</h2>
        {openList.length === 0 && <p className="muted">Chưa có đề cử nào đang mở.</p>}
        <ul className="forum-list">
          {openList.map((n) => {
            const t = tally(votes, n.id)
            const mine = t.votes.find((v) => v.voter_id === user?.id)
            const closedVoting = new Date(n.closes_at) < now
            const self = n.nominee_id === n.nominated_by
            return (
              <li key={n.id} id={`de-cu-${n.id}`} className="card">
                <strong><UserLink id={n.nominee_id} name={n.nominee?.display_name} /></strong>{' '}
                <span className="chip">{n.accepted ? 'đã nhận lời' : 'chờ nhận lời'}</span>
                <div className="small muted">
                  {self ? 'Tự ứng cử' : <>Đề cử bởi <UserLink id={n.nominated_by} name={n.nominator?.display_name} /></>} · {fmtTime(n.created_at)} ·{' '}
                  {closedVoting ? 'đã hết hạn bỏ phiếu, chờ quản trị viên' : `bỏ phiếu đến ${new Date(n.closes_at).toLocaleDateString('vi-VN')}`}
                </div>
                <div className="prewrap">{n.statement}</div>
                <p className="small"><strong>{t.support}</strong> ủng hộ · <strong>{t.oppose}</strong> phản đối</p>
                {t.votes.some((v) => v.comment) && (
                  <ul className="small">
                    {t.votes.filter((v) => v.comment).map((v) => (
                      <li key={v.voter_id}><Icon name={v.support ? 'thumb_up' : 'thumb_down'} label={v.support ? 'Đồng ý' : 'Không đồng ý'} /> <UserLink id={v.voter_id} name={v.voter?.display_name} />: {v.comment}</li>
                    ))}
                  </ul>
                )}
                {user && user.id !== n.nominee_id && !closedVoting && (
                  <form action={vote} className="row-actions">
                    <input type="hidden" name="id" value={n.id} />
                    <input name="comment" maxLength={500} placeholder="Nhận xét (không bắt buộc)" defaultValue={mine?.comment ?? ''} />
                    <button className={mine?.support === true ? 'btn small' : 'btn secondary small'} type="submit" name="support" value="yes">Ủng hộ</button>
                    <button className={mine?.support === false ? 'btn small' : 'btn secondary small'} type="submit" name="support" value="no">Phản đối</button>
                    {mine && <button className="btn secondary small" type="submit" name="support" value="remove">Rút phiếu</button>}
                  </form>
                )}
                {user?.id === n.nominee_id && !n.accepted && (
                  <form action={acceptNomination} className="row-actions">
                    <input type="hidden" name="id" value={n.id} />
                    <button className="btn small" type="submit">Nhận lời đề cử</button>
                  </form>
                )}
                {user && (user.id === n.nominee_id || user.id === n.nominated_by) && (
                  <form action={withdrawNomination} className="row-actions">
                    <input type="hidden" name="id" value={n.id} />
                    <button className="btn secondary small" type="submit">{user.id === n.nominee_id && !self ? 'Từ chối đề cử' : 'Rút đề cử'}</button>
                  </form>
                )}
              </li>
            )
          })}
        </ul>

        {!user && <p><Link href="/login?next=/governance">Đăng nhập</Link> để ứng cử, đề cử hoặc bỏ phiếu.</p>}
        {user && nominee && (
          nominee.role === 'member' ? (
            <form action={nominate} className="card">
              <h3>Đề cử {nominee.display_name}</h3>
              <input type="hidden" name="nominee_id" value={nominee.id} />
              <textarea name="statement" required minLength={20} maxLength={2000} rows={4}
                placeholder="Vì sao bạn nghĩ người này phù hợp: đóng góp, cách ứng xử, thời gian có thể dành cho việc duyệt…" />
              <button className="btn" type="submit">Gửi đề cử</button>
            </form>
          ) : <p className="muted">{nominee.display_name} đã ở trong ban điều hành.</p>
        )}
        {user && !nominee && canSelfNominate && (
          <form action={nominate} className="card">
            <h3>Ứng cử điều hành viên</h3>
            <textarea name="statement" required minLength={20} maxLength={2000} rows={4}
              placeholder="Giới thiệu bản thân: kinh nghiệm làm mỹ phẩm, mảng bạn muốn giúp duyệt, thời gian bạn có mỗi tuần…" />
            <button className="btn" type="submit">Gửi đơn ứng cử</button>
            <p className="small muted">Muốn đề cử người khác? Mở trang hồ sơ của họ và bấm “Đề cử làm điều hành viên”.</p>
          </form>
        )}

        {closedList.length > 0 && (
          <>
            <h2 id="de-cu-da-dong">Đề cử đã đóng</h2>
            <ul className="small">
              {closedList.map((n) => (
                <li key={n.id} id={`de-cu-${n.id}`}>
                  <UserLink id={n.nominee_id} name={n.nominee?.display_name} />: {NOMINATION_STATUS[n.status] ?? n.status}
                  {n.decided_at && <> · {fmtTime(n.decided_at)}</>}
                  {n.decision_note && <> · <span className="muted">{n.decision_note}</span></>}
                </li>
              ))}
            </ul>
          </>
        )}
    </DocLayout>
  )
}
