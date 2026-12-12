import Link from 'next/link'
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
      <p><Link href="/ingredients">← Thư viện nguyên liệu</Link></p>
      <h1>Đề xuất nguyên liệu mới</h1>
      <p className="muted">
        Nguyên liệu bạn đề xuất sẽ được điều hành viên đối chiếu tên INCI, công dụng và liều dùng trước khi thêm vào thư viện.
        Hãy kiểm tra thư viện trước để tránh trùng, và kèm nguồn tham khảo (trang nhà cung cấp, CosIng, bài báo khoa học) nếu có.
      </p>
      <Flash />
      {!user ? (
        <p><Link className="btn" href="/login?next=/ingredients/propose">Đăng nhập để đề xuất</Link></p>
      ) : (
        <form action={proposeIngredient} className="card stack" style={{ maxWidth: '40rem' }}>
          <label>Tên tiếng Việt *<br /><input name="name_vi" required minLength={2} maxLength={120} style={{ width: '100%' }} /></label>
          <label>Tên INCI *<br /><input name="inci_name" required minLength={2} maxLength={200} placeholder="Ví dụ: Centella Asiatica Extract" style={{ width: '100%' }} /></label>
          <label>Tên tiếng Anh<br /><input name="name_en" maxLength={120} style={{ width: '100%' }} /></label>
          <fieldset>
            <legend>Chức năng</legend>
            <div className="chips">
              {Object.entries(ING_FUNCTION).map(([k, v]) => (
                <label key={k} className="chip"><input type="checkbox" name="functions" value={k} /> {v}</label>
              ))}
            </div>
          </fieldset>
          <label>Pha thêm vào<br />
            <select name="phase_hint" defaultValue="">
              <option value="">Không rõ</option>
              {Object.entries(ING_PHASE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <div className="row" style={{ gap: '0.6rem', flexWrap: 'wrap' }}>
            <label>Liều thường dùng từ (%)<br /><input name="typical_use_min" inputMode="decimal" style={{ width: '8rem' }} /></label>
            <label>đến (%)<br /><input name="typical_use_max" inputMode="decimal" style={{ width: '8rem' }} /></label>
          </div>
          <label>Ghi chú: công dụng, lưu ý an toàn, nơi mua<br /><textarea name="notes" maxLength={2000} rows={4} style={{ width: '100%' }} /></label>
          <label>Nguồn tham khảo (liên kết)<br /><input name="source_url" type="url" maxLength={500} placeholder="https://" style={{ width: '100%' }} /></label>
          <div><button className="btn" type="submit">Gửi đề xuất</button></div>
        </form>
      )}

      {mine.length > 0 && (
        <>
          <h2>Đề xuất của tôi</h2>
          <table>
            <thead><tr><th>Nguyên liệu</th><th>Trạng thái</th><th>Gửi</th><th></th></tr></thead>
            <tbody>
              {mine.map((p) => (
                <tr key={p.id}>
                  <td>
                    {p.ingredient_id ? <Link href={`/ingredients/${p.ingredient_id}`}>{p.name_vi}</Link> : p.name_vi}
                    <div className="small muted">{p.inci_name}</div>
                    {p.review_note && <div className="small"><span className="muted">Ghi chú duyệt:</span> {p.review_note}</div>}
                  </td>
                  <td>{PROPOSAL_STATUS[p.status] ?? p.status}</td>
                  <td className="small">{fmtTime(p.created_at)}</td>
                  <td>
                    {p.status === 'pending' && (
                      <form action={withdrawProposal}><input type="hidden" name="id" value={p.id} /><button className="linkish" type="submit">Rút</button></form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </>
  )
}
