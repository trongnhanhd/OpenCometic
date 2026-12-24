import Link from 'next/link'
import { redirect } from 'next/navigation'
import { loadMarketOpen } from '@/lib/market-open'
import { formatVnd } from '@/lib/labels'
import { TO_SHIP } from '@/lib/kit-orders'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import Icon, { type IconName } from '@/components/Icon'
import { setExpert, setRole } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Kiểm duyệt' }

export default async function AdminPage() {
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
  const { count: openDisputes } = await supabase.from('kit_disputes').select('id', { count: 'exact', head: true }).eq('status', 'open')
  const pendingOf = () => supabase.from('recipes').select('id', { count: 'exact', head: true }).eq('status', 'pending_review')
  const [{ count: pendingRecipes }, { count: takenDown }, { data: events }, { data: profiles }] = await Promise.all([
    pendingOf().is('published_at', null),
    pendingOf().not('published_at', 'is', null),
    supabase
      .from('moderation_events')
      .select('id, entity_type, entity_id, from_status, to_status, note, created_at, actor:profiles(display_name)')
      .order('created_at', { ascending: false })
      .limit(25),
    isAdmin ? supabase.from('profiles').select('id, display_name, role, created_at, expert_title').order('created_at') : Promise.resolve({ data: [] }),
  ])
  type E = { id: number; entity_type: string; entity_id: string; from_status: string | null; to_status: string; note: string | null; created_at: string; actor: { display_name: string } | null }

  // Khu mua bán chưa có dữ liệu thì ẩn với mọi người; ở đây luôn có đường vào để tạo mục đầu tiên
  const [market, { data: plans }, { count: pendingOrders }, { count: kitsToShip }] = await Promise.all([
    loadMarketOpen(),
    supabase.from('premium_plans').select('price_vnd').eq('active', true).order('price_vnd').limit(1),
    supabase.from('premium_orders').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    // Đơn bộ kit cần gửi: đã trả tiền, hoặc trả khi nhận hàng
    supabase.from('kit_orders').select('id', { count: 'exact', head: true }).or(TO_SHIP),
  ])
  const planHint = [
    plans?.[0] ? `Giá từ ${formatVnd(plans[0].price_vnd)}` : 'Chưa mở bán gói nào',
    pendingOrders ? `${pendingOrders} đơn chờ tiền` : null,
  ].filter(Boolean).join(', ')
  const areas: { href: string; title: string; icon: IconName; open: boolean }[] = [
    { href: '/suppliers', title: 'Nơi mua', icon: 'storefront', open: market.suppliers },
    { href: '/sharing', title: 'Chia lẻ và tin cần', icon: 'share', open: market.sharing },
    { href: '/group-buys', title: 'Mua chung', icon: 'groups', open: market.group_buys },
    { href: '/kits', title: 'Bộ kit', icon: 'inventory_2', open: market.kits },
  ]

  // Mỗi ô dẫn thẳng tới danh sách cần xử lý
  const queues: { href: string; title: string; hint: string; icon: IconName; count: number | null; admin?: boolean }[] = [
    { href: !pendingRecipes && takenDown ? '/admin/recipes?nhom=da-go' : '/admin/recipes', title: 'Công thức', hint: takenDown ? `chờ duyệt, ${takenDown} đã gỡ` : 'chờ duyệt', icon: 'menu_book', count: pendingRecipes },
    { href: '/admin/warnings', title: 'Cảnh báo an toàn', hint: 'cần xử lý', icon: 'gavel', count: openWarnings },
    { href: '/admin/reports', title: 'Báo cáo vi phạm', hint: 'đang mở', icon: 'warning', count: openReports },
    { href: '/admin/photos', title: 'Ảnh thành phẩm', hint: 'chờ duyệt', icon: 'face', count: pendingPhotos },
    { href: !pendingProposals && pendingSubs ? '/admin/ingredients#thay-the' : '/admin/ingredients', title: 'Đề xuất nguyên liệu', hint: 'chờ duyệt', icon: 'science', count: (pendingProposals ?? 0) + (pendingSubs ?? 0) },
    { href: !pendingSupplierRows && pendingClaims ? '/admin/suppliers#lien-ket' : '/admin/suppliers', title: 'Cửa hàng', hint: 'chờ duyệt, liên kết', icon: 'storefront', count: pendingSuppliers },
    { href: '/admin/community', title: 'Tin luật, tin tức', hint: 'chờ đối chiếu nguồn', icon: 'forum', count: pendingPosts },
    { href: '/admin/disputes', title: 'Khiếu nại đơn hàng', hint: 'đang mở', icon: 'local_shipping', count: openDisputes },
    { href: '/admin/bo-kit', title: 'Đơn bộ kit', hint: 'cần gửi hàng', icon: 'inventory_2', count: kitsToShip, admin: true },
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
          return <Link key={q.title} className={cls} href={q.href}>{body}</Link>
        })}
      </nav>

      <section className="admin-section">
        <div className="section-head"><h2>Khu mua bán</h2></div>
        <p className="small muted">Khu chưa có dữ liệu được ẩn khỏi menu và các trang. Khi có mục đầu tiên, khu đó tự hiện lại sau khoảng 5 phút.</p>
        <nav className="tile-grid queue-grid" aria-label="Khu mua bán">
          <Link className="shortcut" href="/admin/premium#gia">
            <Icon name="workspace_premium" />
            <span><strong>Quản trị gói</strong><span className="small muted">{planHint}</span></span>
          </Link>
          {isAdmin && (
            <Link className="shortcut" href="/admin/bo-kit?muc=gia">
              <Icon name="inventory_2" />
              <span><strong>Bộ kit của OpenCosmetic</strong><span className="small muted">Nhập giá, quy cách, tồn kho, phí gửi</span></span>
            </Link>
          )}
          {isAdmin && (
            <Link className="shortcut" href="/admin/link-mua">
              <Icon name="shopping_cart" />
              <span><strong>Link mua Shopee, Lazada</strong><span className="small muted">Nhập link tiếp thị, xem lượt bấm</span></span>
            </Link>
          )}
          {areas.map((a) => (
            <Link key={a.href} className="shortcut" href={a.href}>
              <Icon name={a.icon} />
              <span><strong>{a.title}</strong><span className="small muted">{a.open ? 'Đang hiện' : 'Đang ẩn, chưa có dữ liệu'}</span></span>
            </Link>
          ))}
        </nav>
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
