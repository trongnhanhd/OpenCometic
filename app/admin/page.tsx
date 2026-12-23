import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import { readAll } from '@/lib/read-all'
import Flash from '@/components/Flash'
import Icon, { type IconName } from '@/components/Icon'
import { RECIPE_STATUS, SEVERITY, WARNING_CATEGORY, WARNING_STATUS, label } from '@/lib/labels'
import { SAME_FORMULA_PCT, duplicateReason, type Duplicate } from '@/lib/duplicates'
import { reviewWarning, setExpert, setRecipeStatus, setRole } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Kiểm duyệt' }

type Search = { wstatus?: string }

export default async function AdminPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams
  const { supabase, user, profile, isStaff, isAdmin } = await getViewer()
  if (!user) redirect('/login?next=/admin')
  if (!isStaff) {
    return (
      <div>
        <h1>Kiểm duyệt</h1>
        <p className="error">Trang này chỉ dành cho điều hành viên và quản trị viên.</p>
      </div>
    )
  }

  const wstatus = sp.wstatus ?? 'open'
  let wq = supabase
    .from('safety_warnings')
    .select('id, scope, target_id, severity, category, text_vi, status, created_by, created_by_name, created_at, review_note, creator:profiles!safety_warnings_created_by_fkey(display_name)')
    .order('severity')
    .order('created_at')
  if (wstatus === 'open') wq = wq.in('status', ['pending_review', 'needs_changes'])
  else if (wstatus !== 'all') wq = wq.eq('status', wstatus)

  const { count: openReports } = await supabase.from('content_reports').select('id', { count: 'exact', head: true }).eq('status', 'open')
  const { count: pendingProposals } = await supabase.from('ingredient_proposals').select('id', { count: 'exact', head: true }).eq('status', 'pending')
  const { count: pendingSubs } = await supabase.from('ingredient_substitutes').select('id', { count: 'exact', head: true }).eq('status', 'pending')
  const { count: openAppeals } = await supabase.from('appeals').select('id', { count: 'exact', head: true }).eq('status', 'open')
  const [{ count: pendingSupplierRows }, { count: pendingClaims }] = await Promise.all([
    supabase.from('suppliers').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('supplier_claims').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
  ])
  const pendingSuppliers = (pendingSupplierRows ?? 0) + (pendingClaims ?? 0)
  const { count: pendingPosts } = await supabase.from('forum_posts').select('id', { count: 'exact', head: true }).eq('status', 'pending')
  const { count: openWarnings } = await supabase.from('safety_warnings').select('id', { count: 'exact', head: true }).in('status', ['pending_review', 'needs_changes'])
  const { count: openNominations } = await supabase.from('moderator_nominations').select('id', { count: 'exact', head: true }).eq('status', 'open')
  const { count: pendingPhotos } = await supabase.from('recipe_photos').select('id', { count: 'exact', head: true }).eq('status', 'pending')
  const [{ data: recipes }, { data: warnings }, { data: events }, { data: ingredients }, { data: profiles }] = await Promise.all([
    supabase.from('recipes').select('id, slug, title_vi, status, version, updated_at, visibility').order('title_vi'),
    wq,
    supabase
      .from('moderation_events')
      .select('id, entity_type, entity_id, from_status, to_status, note, created_at, actor:profiles(display_name)')
      .order('created_at', { ascending: false })
      .limit(25),
    readAll<{ id: string; name_vi: string }>((a, b) => supabase.from('ingredients').select('id, name_vi').order('id').range(a, b)),
    isAdmin ? supabase.from('profiles').select('id, display_name, role, created_at, expert_title').order('created_at') : Promise.resolve({ data: [] }),
  ])

  // Một lần gọi cho mọi công thức chưa xuất bản (thay vì một lần cho mỗi công thức)
  const [{ data: blockerRows }, { data: dupRows }] = await Promise.all([
    supabase.rpc('recipe_publish_blockers_all'),
    supabase.rpc('recipe_duplicates_all'),
  ])
  const dupsOf = new Map<string, Duplicate[]>()
  for (const d of (dupRows ?? []) as (Duplicate & { recipe_id: string })[]) dupsOf.set(d.recipe_id, [...(dupsOf.get(d.recipe_id) ?? []), d])
  const blockers = new Map<string, string[]>(
    ((blockerRows ?? []) as { recipe_id: string; blockers: string[] }[]).map((b) => [b.recipe_id, b.blockers ?? []]),
  )
  // Công thức chờ duyệt lên đầu, bản có thể trùng trước tiên, để bấm ô tổng quan là gặp ngay việc cần làm; phần còn lại giữ thứ tự tên
  const urgency = (r: { id: string; status: string }) => (r.status === 'pending_review' ? (dupsOf.has(r.id) ? 2 : 1) : 0)
  const recipeRows = [...(recipes ?? [])].sort((a, b) => urgency(b) - urgency(a))
  const pendingRecipes = recipeRows.filter((r) => r.status === 'pending_review').length
  const pendingDups = recipeRows.filter((r) => r.status === 'pending_review' && dupsOf.has(r.id)).length
  const recipeById = new Map((recipes ?? []).map((r) => [r.id, r]))
  const ingName = new Map((ingredients ?? []).map((i) => [i.id, i.name_vi]))

  type W = {
    id: string; scope: string; target_id: string | null; severity: string; category: string; text_vi: string; status: string
    created_by: string | null; created_by_name: string | null; created_at: string; review_note: string | null
    creator: { display_name: string } | null
  }
  type E = { id: number; entity_type: string; entity_id: string; from_status: string | null; to_status: string; note: string | null; created_at: string; actor: { display_name: string } | null }
  const sevRank: Record<string, number> = { danger: 0, warning: 1, info: 2 }
  const wl = ((warnings ?? []) as unknown as W[]).sort((a, b) => sevRank[a.severity] - sevRank[b.severity])

  function target(w: W) {
    if (w.scope === 'global') return 'Chung (mọi công thức)'
    if (w.scope === 'ingredient') return `Nguyên liệu: ${ingName.get(w.target_id!) ?? w.target_id}`
    const r = recipeById.get(w.target_id!)
    return r ? <>Công thức: <Link href={`/recipes/${r.slug}`}>{r.title_vi}</Link></> : `Công thức: ${w.target_id}`
  }

  const warningById = new Map(wl.map((w) => [w.id, w]))

  // Mỗi ô dẫn thẳng tới danh sách cần xử lý; mục nằm trong trang này dùng neo
  const queues: { href: string; title: string; hint: string; icon: IconName; count: number | null; admin?: boolean }[] = [
    { href: '#cong-thuc', title: 'Công thức', hint: 'chờ duyệt', icon: 'menu_book', count: pendingRecipes },
    { href: wstatus === 'open' ? '#canh-bao' : '/admin#canh-bao', title: 'Cảnh báo an toàn', hint: 'cần xử lý', icon: 'gavel', count: openWarnings },
    { href: '/admin/reports', title: 'Báo cáo vi phạm', hint: 'đang mở', icon: 'warning', count: openReports },
    { href: '/admin/photos', title: 'Ảnh thành phẩm', hint: 'chờ duyệt', icon: 'face', count: pendingPhotos },
    { href: !pendingProposals && pendingSubs ? '/admin/ingredients#thay-the' : '/admin/ingredients', title: 'Đề xuất nguyên liệu', hint: 'chờ duyệt', icon: 'science', count: (pendingProposals ?? 0) + (pendingSubs ?? 0) },
    { href: !pendingSupplierRows && pendingClaims ? '/admin/suppliers#lien-ket' : '/admin/suppliers', title: 'Cửa hàng', hint: 'chờ duyệt, liên kết', icon: 'storefront', count: pendingSuppliers },
    { href: '/admin/community', title: 'Tin luật, tin tức', hint: 'chờ đối chiếu nguồn', icon: 'forum', count: pendingPosts },
    { href: '/admin/appeals', title: 'Kháng nghị', hint: 'đang chờ', icon: 'history', count: openAppeals, admin: true },
    { href: '/admin/nominations', title: 'Đề cử điều hành viên', hint: 'đang mở', icon: 'groups', count: openNominations, admin: true },
  ]

  return (
    <div>
      <header className="page-head">
        <h1>Kiểm duyệt</h1>
        <p className="lead">
          Bạn đang đăng nhập với vai trò <span className="chip mint">{profile?.role}</span>. Mọi lần chuyển trạng thái đều được ghi vào lịch sử bên dưới.
        </p>
      </header>
      <Flash />
      <nav className="tile-grid queue-grid" aria-label="Việc cần xử lý">
        {queues.filter((q) => !q.admin || isAdmin).map((q) => {
          const cls = `shortcut${q.count ? ' has-count' : ''}`
          const body = (
            <>
              <Icon name={q.icon} />
              <span><strong>{q.title}</strong><span className="small muted">{q.count ? `${q.count} ${q.hint}` : q.count === 0 ? 'Không có việc chờ' : q.hint}</span></span>
              {!!q.count && <span className="queue-count" aria-hidden="true">{q.count}</span>}
            </>
          )
          return q.href.startsWith('#')
            ? <a key={q.title} className={cls} href={q.href}>{body}</a>
            : <Link key={q.title} className={cls} href={q.href}>{body}</Link>
        })}
      </nav>

      <section className="admin-section">
      <div className="section-head"><h2 id="cong-thuc">Công thức</h2><span className="count-pill">{(recipes ?? []).length}</span></div>
      <p className="muted small">Nút “Xuất bản” chỉ bật khi mọi cảnh báo nguy hiểm liên quan đã được duyệt. Cơ sở dữ liệu cũng tự chặn nếu chưa đủ điều kiện.{pendingDups > 0 && <> <strong>{pendingDups} công thức chờ duyệt có thể trùng</strong> với công thức khác, được xếp lên đầu bảng.</>} Trùng nghĩa là cùng tên hoặc giống từ {SAME_FORMULA_PCT}% thành phần, không tính nước.</p>
      <div className="table-wrap data-table"><table>
        <thead><tr><th>Công thức</th><th>Trạng thái</th><th>Cảnh báo chặn xuất bản</th><th>Thao tác</th></tr></thead>
        <tbody>
          {recipeRows.map((r) => {
            const b = blockers.get(r.id) ?? []
            const dups = dupsOf.get(r.id) ?? []
            return (
              <tr key={r.id} id={r.id}>
                <td><Link href={`/recipes/${r.slug}`}>{r.title_vi}</Link>{r.visibility === 'exclusive' && <> <span className="chip ai">Độc quyền</span></>}{r.visibility === 'premium' && <> <span className="chip mint">Pro</span></>}<div className="muted small">{r.id} · v{r.version}</div>
                  {dups.length > 0 && (
                    <span className="chips m-0 dup-chips">
                      {dups.slice(0, 3).map((d) => (
                        <Link key={d.id} className="chip warn" href={`/recipes/${r.slug}/compare?with=${d.slug}`} title={`${d.title_vi} (${label(RECIPE_STATUS, d.status)}${d.author_name ? `, ${d.author_name}` : ''}). Bấm để so sánh.`}>
                          <Icon name="content_copy" /> {d.title_vi}: {duplicateReason(d)}
                        </Link>
                      ))}
                      {dups.length > 3 && <span className="chip">và {dups.length - 3} công thức khác</span>}
                    </span>
                  )}
                </td>
                <td><span className={`chip status-${r.status}`}>{label(RECIPE_STATUS, r.status)}</span></td>
                <td className="small">{b.length ? (
                  <span className="chips m-0">
                    {b.map((id) => {
                      const w = warningById.get(id)
                      return w
                        ? <a key={id} className="chip danger" href={`#${id}`} title={w.text_vi}><Icon name="warning" /> {label(WARNING_CATEGORY, w.category)}</a>
                        : <span key={id} className="chip danger">{id}</span>
                    })}
                  </span>
                ) : <span className="muted">Không còn</span>}</td>
                <td>
                  <form action={setRecipeStatus} className="row">
                    <input type="hidden" name="id" value={r.id} />
                    <input name="note" placeholder="Ghi chú cho tác giả (cần sửa gì)" aria-label="Ghi chú cho tác giả" title="Tác giả thấy ghi chú này trên trang công thức" className="input-m" />
                    {r.status !== 'published' && (
                      <button className="btn small" name="status" value="published" disabled={b.length > 0}>Xuất bản</button>
                    )}
                    {r.status === 'published' && <button className="btn secondary small" name="status" value="pending_review">Gỡ xuống</button>}
                    {r.status !== 'rejected' && <button className="btn secondary small" name="status" value="rejected">Trả về để sửa</button>}
                    {r.status !== 'archived' && <button className="btn secondary small" name="status" value="archived">Lưu trữ</button>}
                  </form>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table></div>
      </section>

      <section className="admin-section">
      <div className="section-head"><h2 id="canh-bao">Cảnh báo an toàn</h2><span className="count-pill">{wl.length}</span></div>
      <form method="get" className="row filter-row">
        <select name="wstatus" defaultValue={wstatus} aria-label="Lọc cảnh báo theo trạng thái">
          <option value="open">Cần xử lý (chờ duyệt, cần sửa)</option>
          <option value="approved">Đã duyệt</option>
          <option value="rejected">Từ chối</option>
          <option value="all">Tất cả</option>
        </select>
        <button className="btn secondary pill small-btn" type="submit"><Icon name="tune" /> Lọc</button>
      </form>
      {wl.length === 0 && <p className="muted">Không có cảnh báo nào trong mục này.</p>}
      {wl.map((w) => {
        const own = w.created_by === user.id
        return (
          <div key={w.id} id={w.id} className={`warning admin-warning ${w.severity}`}>
            <div className="meta">
              {label(SEVERITY, w.severity)} · {label(WARNING_CATEGORY, w.category)} · {label(WARNING_STATUS, w.status)}
            </div>
            <div className="small">{target(w)} · <span className="muted">{w.id} · tạo bởi {w.creator?.display_name ?? w.created_by_name ?? 'không rõ'}</span></div>
            <p className="m-xs">{w.text_vi}</p>
            {w.review_note && <p className="small muted">Ghi chú duyệt: {w.review_note}</p>}
            <form action={reviewWarning} className="row">
              <input type="hidden" name="id" value={w.id} />
              <input name="note" placeholder="Ghi chú cho người tạo (tuỳ chọn)" className="grow-input" />
              <button className="btn small" name="status" value="approved" disabled={own || w.status === 'approved'} title={own ? 'Không thể tự duyệt cảnh báo của mình' : ''}>Duyệt</button>
              <button className="btn secondary small" name="status" value="needs_changes">Cần sửa</button>
              <button className="btn danger small" name="status" value="rejected">Từ chối</button>
              {w.status !== 'pending_review' && <button className="btn secondary small" name="status" value="pending_review">Đưa về chờ duyệt</button>}
            </form>
          </div>
        )
      })}

      </section>

      <section className="admin-section">
      <div className="section-head"><h2>Lịch sử kiểm duyệt gần đây</h2></div>
      <div className="table-wrap data-table"><table>
        <thead><tr><th>Thời gian</th><th>Đối tượng</th><th>Chuyển</th><th>Người thực hiện</th><th>Ghi chú</th></tr></thead>
        <tbody>
          {((events ?? []) as unknown as E[]).map((e) => (
            <tr key={e.id} className="small">
              <td>{new Date(e.created_at).toLocaleString('vi-VN')}</td>
              <td>{e.entity_type} {e.entity_id}</td>
              <td>{e.from_status ?? '–'} → {e.to_status}</td>
              <td>{e.actor?.display_name ?? '–'}</td>
              <td>{e.note}</td>
            </tr>
          ))}
          {(events ?? []).length === 0 && <tr><td colSpan={5} className="muted">Chưa có.</td></tr>}
        </tbody>
      </table></div>
      </section>

      {isAdmin && (
        <>
          <section className="admin-section">
          <div className="section-head"><h2 id="thanh-vien">Thành viên và vai trò</h2><span className="count-pill">{(profiles ?? []).length}</span></div>
          <div className="table-wrap data-table"><table>
            <thead><tr><th>Tên hiển thị</th><th>Vai trò</th><th>Danh hiệu chuyên gia</th></tr></thead>
            <tbody>
              {(profiles ?? []).map((p) => (
                <tr key={p.id}>
                  <td>{p.display_name}<div className="muted small">{p.id}</div></td>
                  <td>
                    <form action={setRole} className="row">
                      <input type="hidden" name="id" value={p.id} />
                      <select name="role" defaultValue={p.role} aria-label="Vai trò thành viên">
                        <option value="member">Thành viên</option>
                        <option value="moderator">Điều hành viên</option>
                        <option value="admin">Quản trị viên</option>
                      </select>
                      <button className="btn secondary small" type="submit">Lưu</button>
                    </form>
                  </td>
                  <td>
                    <form action={setExpert} className="row">
                      <input type="hidden" name="id" value={p.id} />
                      <input name="expert_title" defaultValue={(p as { expert_title?: string | null }).expert_title ?? ''} maxLength={80} placeholder="Ví dụ: Dược sĩ (để trống = không)" />
                      <button className="btn secondary small" type="submit">Lưu</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
          </section>
        </>
      )}
    </div>
  )
}
