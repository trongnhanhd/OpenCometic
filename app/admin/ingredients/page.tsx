import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import UserLink from '@/components/UserLink'
import { ING_PHASE, fnLabel } from '@/lib/ingredients'
import { PROPOSAL_SELECT, suggestIngredientId, type Proposal } from '@/lib/proposals'
import { fmtTime } from '@/lib/forum'
import { reviewProposal } from '@/app/ingredients/propose/actions'
import { moderateSubstituteAction } from '@/app/ingredients/substitute-actions'
import { SUBSTITUTE_SELECT, type Substitute } from '@/lib/substitutes'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Đề xuất nguyên liệu' }

export default async function AdminIngredientsPage() {
  const { supabase, user, isStaff } = await getViewer()
  if (!user) redirect('/login?next=/admin/ingredients')
  if (!isStaff) return <p className="error">Trang này chỉ dành cho điều hành viên và quản trị viên.</p>
  const { data } = await supabase
    .from('ingredient_proposals')
    .select(`${PROPOSAL_SELECT}, author:profiles!ingredient_proposals_user_id_fkey(display_name)`)
    .eq('status', 'pending')
    .order('created_at')
    .limit(100)
  const { data: subData } = await supabase.from('ingredient_substitutes').select(SUBSTITUTE_SELECT).eq('status', 'pending').order('created_at').limit(100)
  const subs = (subData ?? []) as unknown as Substitute[]
  const items = (data ?? []) as unknown as (Proposal & { author: { display_name: string } | null })[]

  return (
    <>
      <header className="page-head">
        <h1>Đề xuất nguyên liệu</h1>
      <p className="lead">
        Đối chiếu tên INCI với CosIng, kiểm tra công dụng và liều dùng theo nguồn. Duyệt sẽ thêm nguyên liệu vào thư viện (trạng thái đã duyệt)
        với mã bạn đặt; giới hạn pháp lý và cảnh báo thêm sau ở Table Editor. Từ chối cần ghi lý do để người đề xuất biết.
      </p>
      </header>
      <Flash />
      {items.length === 0 && <p className="muted">Không có đề xuất nào đang chờ.</p>}
      <ul className="forum-list">
        {items.map((p) => (
          <li key={p.id} className="card">
            <h3 style={{ margin: '0 0 0.2rem' }}>{p.name_vi} <span className="muted small">· {p.inci_name}{p.name_en ? ` · ${p.name_en}` : ''}</span></h3>
            <p className="small muted" style={{ margin: 0 }}>
              <UserLink id={p.user_id} name={p.author?.display_name} /> · {fmtTime(p.created_at)} ·{' '}
              <a href={`https://ec.europa.eu/growth/tools-databases/cosing/search?keyword=${encodeURIComponent(p.inci_name)}`} target="_blank" rel="noopener noreferrer">Tra CosIng</a>
            </p>
            <p className="small" style={{ margin: '0.3rem 0' }}>
              {p.functions.length > 0 && <>Chức năng: {p.functions.map(fnLabel).join(', ')}. </>}
              {p.phase_hint && <>{ING_PHASE[p.phase_hint]}. </>}
              {(p.typical_use_min != null || p.typical_use_max != null) && <>Liều: {p.typical_use_min ?? '?'}–{p.typical_use_max ?? '?'}%. </>}
              {p.source_url && <>Nguồn: <a href={p.source_url} target="_blank" rel="nofollow ugc noopener noreferrer">{p.source_url}</a></>}
            </p>
            {p.notes && <p className="small prewrap">{p.notes}</p>}
            <form action={reviewProposal} className="row-actions">
              <input type="hidden" name="id" value={p.id} />
              <label className="small">Mã <input name="ingredient_id" defaultValue={suggestIngredientId(p.inci_name)} pattern="ing_[a-z0-9_]+" style={{ width: '14rem' }} /></label>
              <input name="note" placeholder="Ghi chú (bắt buộc khi từ chối)" maxLength={1000} />
              <button className="btn small-btn" type="submit" name="decision" value="approve">Thêm vào thư viện</button>
              <button className="btn secondary small-btn" type="submit" name="decision" value="reject">Từ chối</button>
            </form>
          </li>
        ))}
      </ul>

      <h2 id="thay-the">Gợi ý nguyên liệu thay thế</h2>
      <p className="muted small">Kiểm tra hai nguyên liệu thật sự cùng vai trò, ghi chú nêu rõ tỉ lệ và khác biệt. Ẩn cần ghi lý do.</p>
      {subs.length === 0 && <p className="muted">Không có gợi ý nào đang chờ.</p>}
      <ul className="forum-list">
        {subs.map((s) => (
          <li key={s.id} className="card">
            <strong>
              <Link href={`/ingredients/${s.ingredient_id}`}>{s.a?.name_vi ?? s.ingredient_id}</Link> ⇄{' '}
              <Link href={`/ingredients/${s.substitute_id}`}>{s.b?.name_vi ?? s.substitute_id}</Link>
            </strong>
            <p className="small prewrap" style={{ margin: '0.3rem 0' }}>{s.note}</p>
            <p className="small muted" style={{ margin: 0 }}><UserLink id={s.user_id} name={s.author?.display_name} /> · {fmtTime(s.created_at)}</p>
            <form action={moderateSubstituteAction} className="row-actions">
              <input type="hidden" name="id" value={s.id} />
              <input type="hidden" name="back" value="admin" />
              <input name="note" placeholder="Lý do (bắt buộc khi ẩn)" maxLength={500} />
              <button className="btn small-btn" type="submit" name="status" value="visible">Duyệt</button>
              <button className="btn secondary small-btn" type="submit" name="status" value="hidden">Ẩn</button>
            </form>
          </li>
        ))}
      </ul>
    </>
  )
}
