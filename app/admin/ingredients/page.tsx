import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import UserLink from '@/components/UserLink'
import { ING_PHASE, fnLabel } from '@/lib/ingredients'
import { PROPOSAL_SELECT, suggestIngredientId, type Proposal } from '@/lib/proposals'
import { fmtTime } from '@/lib/forum'
import { reviewCustomIngredient, reviewProposal } from '@/app/ingredients/propose/actions'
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
  // Nguyên liệu thành viên tự gõ tên (trình soạn công thức, tủ nguyên liệu)
  const [{ data: customData }, { data: libData }] = await Promise.all([
    supabase.from('ingredients').select('id, name_vi, created_by, author:profiles!ingredients_created_by_fkey(display_name)')
      .eq('status', 'draft').not('created_by', 'is', null).order('name_vi').limit(200),
    supabase.from('ingredients').select('id, name_vi, inci_name').eq('status', 'approved').order('name_vi'),
  ])
  const customs = (customData ?? []) as unknown as { id: string; name_vi: string; created_by: string; author: { display_name: string } | null }[]
  const lib = (libData ?? []) as { id: string; name_vi: string; inci_name: string }[]
  const { data: useData } = customs.length
    ? await supabase.from('recipe_items').select('ingredient_id, recipe:recipes(slug, title_vi)').in('ingredient_id', customs.map((c) => c.id))
    : { data: [] }
  const usedIn = new Map<string, { slug: string; title_vi: string }[]>()
  for (const u of (useData ?? []) as unknown as { ingredient_id: string; recipe: { slug: string; title_vi: string } | null }[]) {
    if (u.recipe) usedIn.set(u.ingredient_id, [...(usedIn.get(u.ingredient_id) ?? []), u.recipe])
  }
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
            <h3 className="mb-xs">{p.name_vi} <span className="muted small">· {p.inci_name}{p.name_en ? ` · ${p.name_en}` : ''}</span></h3>
            <p className="small muted m-0">
              <UserLink id={p.user_id} name={p.author?.display_name} /> · {fmtTime(p.created_at)} ·{' '}
              <a href={`https://ec.europa.eu/growth/tools-databases/cosing/search?keyword=${encodeURIComponent(p.inci_name)}`} target="_blank" rel="noopener noreferrer">Tra CosIng</a>
            </p>
            <p className="small m-xs">
              {p.functions.length > 0 && <>Chức năng: {p.functions.map(fnLabel).join(', ')}. </>}
              {p.phase_hint && <>{ING_PHASE[p.phase_hint]}. </>}
              {(p.typical_use_min != null || p.typical_use_max != null) && <>Liều: {p.typical_use_min ?? '?'}–{p.typical_use_max ?? '?'}%. </>}
              {p.source_url && <>Nguồn: <a href={p.source_url} target="_blank" rel="nofollow ugc noopener noreferrer">{p.source_url}</a></>}
            </p>
            {p.notes && <p className="small prewrap">{p.notes}</p>}
            <form action={reviewProposal} className="row-actions">
              <input type="hidden" name="id" value={p.id} />
              <label className="small">Mã <input name="ingredient_id" defaultValue={suggestIngredientId(p.inci_name)} pattern="ing_[a-z0-9_]+" className="input-l" /></label>
              <input name="note" placeholder="Ghi chú (bắt buộc khi từ chối)" maxLength={1000} />
              <button className="btn small-btn" type="submit" name="decision" value="approve">Thêm vào thư viện</button>
              <button className="btn secondary small-btn" type="submit" name="decision" value="reject">Từ chối</button>
            </form>
          </li>
        ))}
      </ul>

      <h2 id="tu-nhap">Nguyên liệu tự nhập</h2>
      <p className="muted small">
        Tên thành viên gõ khi soạn công thức hoặc thêm vào tủ mà chưa khớp thư viện. Công thức dùng các nguyên liệu này chưa xuất bản được.
        Nếu đã có trong thư viện (sai chính tả, tên khác), gộp vào nguyên liệu đó; nếu là nguyên liệu mới, ghi INCI đã đối chiếu rồi duyệt.
      </p>
      {customs.length === 0 && <p className="muted">Không có nguyên liệu tự nhập nào đang chờ.</p>}
      {customs.length > 0 && (
        <datalist id="lib-ings">
          {lib.map((i) => <option key={i.id} value={i.id}>{i.name_vi} ({i.inci_name})</option>)}
        </datalist>
      )}
      <ul className="forum-list">
        {customs.map((c) => (
          <li key={c.id} className="card">
            <h3 className="mb-xs">{c.name_vi} <span className="muted small mono">· {c.id}</span></h3>
            <p className="small muted m-0">
              <UserLink id={c.created_by} name={c.author?.display_name} /> ·{' '}
              <a href={`https://ec.europa.eu/growth/tools-databases/cosing/search?keyword=${encodeURIComponent(c.name_vi)}`} target="_blank" rel="noopener noreferrer">Tra CosIng</a>
              {(usedIn.get(c.id) ?? []).length > 0 && <> · Dùng trong: {usedIn.get(c.id)!.map((r, i) => <span key={r.slug}>{i > 0 && ', '}<Link href={`/recipes/${r.slug}`}>{r.title_vi}</Link></span>)}</>}
            </p>
            <form action={reviewCustomIngredient} className="row-actions">
              <input type="hidden" name="id" value={c.id} />
              <label className="small">Tên <input name="name_vi" defaultValue={c.name_vi} maxLength={120} /></label>
              <label className="small">INCI <input name="inci" placeholder="Tên INCI đã đối chiếu" maxLength={200} /></label>
              <button className="btn small-btn" type="submit" name="action" value="approve">Duyệt vào thư viện</button>
              <label className="small">Gộp vào <input name="merge_into" list="lib-ings" placeholder="ing_…" pattern="ing_[a-z0-9_]+" className="input-l" /></label>
              <button className="btn secondary small-btn" type="submit" name="action" value="merge">Gộp</button>
              <input name="note" placeholder="Ghi chú (bắt buộc khi từ chối)" maxLength={1000} />
              <button className="btn secondary small-btn" type="submit" name="action" value="reject">Từ chối</button>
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
            <p className="small prewrap m-xs">{s.note}</p>
            <p className="small muted m-0"><UserLink id={s.user_id} name={s.author?.display_name} /> · {fmtTime(s.created_at)}</p>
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
