import Link from '@/components/Link'
import Icon from '@/components/Icon'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import ProposeNames from '@/components/ingredients/ProposeNames'
import { PROPOSAL_SELECT, PROPOSAL_STATUS, type Proposal } from '@/lib/proposals'
import { fmtTime } from '@/lib/forum'
import { proposeIngredient, withdrawProposal } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Đề xuất nguyên liệu mới' }

export default async function ProposePage() {
  const { supabase, user } = await getViewer()
  const { data } = user
    ? await supabase.from('ingredient_proposals').select(PROPOSAL_SELECT).eq('user_id', user.id).order('created_at', { ascending: false }).limit(50)
    : { data: [] }
  const mine = (data ?? []) as Proposal[]

  return (
    <>
      <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/ingredients">Nguyên liệu</Link><span aria-hidden="true">/</span><span>Đề xuất</span></nav>
      <header className="page-head">
      <h1>Đề xuất nguyên liệu mới</h1>
      <p className="lead">Hãy tìm trong thư viện trước để tránh trùng, và kèm nguồn tham khảo để điều hành viên đối chiếu tên INCI, công dụng và liều.</p>
      </header>
      <Flash />
      <div className="layout-side">
      <div>
      {!user ? (
        <div className="empty-state"><Icon name="science" /><p><Link className="btn pill" href="/login?next=/ingredients/propose">Đăng nhập để đề xuất</Link></p></div>
      ) : (
        <form action={proposeIngredient} className="card post-form">
          <ProposeNames>
            <label className="field"><span>Ghi chú: công dụng, lưu ý an toàn, nơi mua</span><textarea name="notes" maxLength={2000} rows={4} /></label>
          </ProposeNames>
          <div className="form-foot"><button className="btn pill" type="submit">Gửi đề xuất</button></div>
        </form>
      )}

      {mine.length > 0 && (
        <>
          <div className="section-head mt-l"><h2>Đề xuất của tôi</h2><span className="count-pill">{mine.length}</span></div>
          <div className="table-wrap data-table"><table>
            <thead><tr><th>Nguyên liệu</th><th>Trạng thái</th><th>Gửi</th><th></th></tr></thead>
            <tbody>
              {mine.map((p) => (
                <tr key={p.id}>
                  <td>
                    {p.ingredient_id ? <Link href={`/ingredients/${p.ingredient_id}`}>{p.name_vi}</Link> : p.name_vi}
                    <div className="small muted">{p.inci_name}</div>
                    {p.review_note && <div className="small"><span className="muted">Ghi chú duyệt:</span> {p.review_note}</div>}
                  </td>
                  <td><span className={`chip${p.status === 'approved' ? ' mint' : p.status === 'rejected' ? ' danger' : ''}`}>{PROPOSAL_STATUS[p.status] ?? p.status}</span></td>
                  <td className="small">{fmtTime(p.created_at)}</td>
                  <td>
                    {p.status === 'pending' && (
                      <form action={withdrawProposal}><input type="hidden" name="id" value={p.id} /><button className="linkish" type="submit">Rút</button></form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </>
      )}
      </div>
      <aside className="side-panel">
        <div className="card panel tonal">
          <h2 className="aside-title"><Icon name="verified" /> Trước khi gửi</h2>
          <ul className="small rules-list">
            <li>Tìm trong <Link href="/ingredients">thư viện</Link> để tránh trùng.</li>
            <li>Ghi đúng tên INCI theo nhãn hoặc CosIng.</li>
            <li>Kèm liều dùng và nguồn tham khảo nếu có.</li>
            <li>Điều hành viên đối chiếu trước khi thêm vào thư viện.</li>
          </ul>
        </div>
      </aside>
      </div>
    </>
  )
}
