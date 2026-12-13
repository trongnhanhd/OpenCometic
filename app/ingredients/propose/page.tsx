import Link from 'next/link'
import Icon from '@/components/Icon'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import { ING_FUNCTION, ING_PHASE } from '@/lib/ingredients'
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
      <p className="lead">
        Nguyên liệu bạn đề xuất sẽ được điều hành viên đối chiếu tên INCI, công dụng và liều dùng trước khi thêm vào thư viện.
        Hãy kiểm tra thư viện trước để tránh trùng, và kèm nguồn tham khảo (trang nhà cung cấp, CosIng, bài báo khoa học) nếu có.
      </p>
      </header>
      <Flash />
      <div className="layout-side">
      <div>
      {!user ? (
        <div className="empty-state"><Icon name="science" /><p><Link className="btn pill" href="/login?next=/ingredients/propose">Đăng nhập để đề xuất</Link></p></div>
      ) : (
        <form action={proposeIngredient} className="card post-form">
          <div className="form-row">
            <label className="field"><span>Tên tiếng Việt *</span><input name="name_vi" required minLength={2} maxLength={120} /></label>
            <label className="field"><span>Tên tiếng Anh</span><input name="name_en" maxLength={120} /></label>
          </div>
          <label className="field"><span>Tên INCI *</span><input name="inci_name" required minLength={2} maxLength={200} placeholder="Ví dụ: Centella Asiatica Extract" /></label>
          <fieldset className="plain-fieldset">
            <legend>Chức năng</legend>
            <div className="check-chips">
              {Object.entries(ING_FUNCTION).map(([k, v]) => (
                <label key={k} className="check-chip"><input type="checkbox" name="functions" value={k} /> <span>{v}</span></label>
              ))}
            </div>
          </fieldset>
          <div className="form-row three">
            <label className="field"><span>Pha thêm vào</span>
              <select name="phase_hint" defaultValue="">
                <option value="">Không rõ</option>
                {Object.entries(ING_PHASE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label className="field"><span>Liều từ (%)</span><input name="typical_use_min" inputMode="decimal" /></label>
            <label className="field"><span>đến (%)</span><input name="typical_use_max" inputMode="decimal" /></label>
          </div>
          <label className="field"><span>Ghi chú: công dụng, lưu ý an toàn, nơi mua</span><textarea name="notes" maxLength={2000} rows={4} /></label>
          <label className="field"><span>Nguồn tham khảo (liên kết)</span><input name="source_url" type="url" maxLength={500} placeholder="https://" /></label>
          <div className="form-foot"><button className="btn pill" type="submit">Gửi đề xuất</button></div>
        </form>
      )}

      {mine.length > 0 && (
        <>
          <div className="section-head" style={{ marginTop: '2rem' }}><h2>Đề xuất của tôi</h2><span className="count-pill">{mine.length}</span></div>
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
          <h3 className="aside-title"><Icon name="verified" /> Trước khi gửi</h3>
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
