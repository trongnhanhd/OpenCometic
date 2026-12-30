import Empty from '@/components/Empty'
import Link from '@/components/Link'
import { redirect } from 'next/navigation'
import { loadMarketOpen } from '@/lib/market-open'
import { formatVnd } from '@/lib/labels'
import { TO_SHIP } from '@/lib/kit-orders'
import { getViewer } from '@/lib/supabase/server'
import AdminOverview, { type AdminStats, type OrderToPack } from '@/components/admin/AdminOverview'
import Flash from '@/components/Flash'
import Icon, { type IconName } from '@/components/Icon'
import { setExpert, setRole } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Tổng quan quản trị' }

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

  const count = (table: string) => supabase.from(table).select('id', { count: 'exact', head: true })
  const pendingOf = () => count('recipes').eq('status', 'pending_review')
  // Chạy cùng lúc: nối đuôi nhau thì trang chờ đủ chừng ấy lượt đi về máy chủ dữ liệu
  const [
    { count: openReports }, { count: pendingProposals }, { count: pendingSubs }, { count: openAppeals }, { count: pendingSupplierRows }, { count: pendingClaims },
    { count: pendingPosts }, { count: openWarnings }, { count: openNominations }, { count: pendingPhotos }, { count: openDisputes },
    { count: pendingRecipes }, { count: takenDown }, { data: events }, { data: profiles },
    // Khu mua bán chưa có dữ liệu thì ẩn với mọi người; ở đây luôn có đường vào để tạo mục đầu tiên
    market, { data: plans }, { count: pendingOrders }, { data: packing, count: kitsToShip }, { data: stats },
  ] = await Promise.all([
    count('content_reports').eq('status', 'open'),
    count('ingredient_proposals').eq('status', 'pending'),
    count('ingredient_substitutes').eq('status', 'pending'),
    count('appeals').eq('status', 'open'),
    count('suppliers').eq('status', 'pending'),
    count('supplier_claims').eq('status', 'pending'),
    count('forum_posts').eq('status', 'pending'),
    count('safety_warnings').in('status', ['pending_review', 'needs_changes']),
    count('moderator_nominations').eq('status', 'open'),
    count('recipe_photos').eq('status', 'pending'),
    count('kit_disputes').eq('status', 'open'),
    pendingOf().is('published_at', null),
    pendingOf().not('published_at', 'is', null),
    supabase
      .from('moderation_events')
      .select('id, entity_type, entity_id, from_status, to_status, note, created_at, actor:profiles(display_name)')
      .order('created_at', { ascending: false })
      .limit(25),
    isAdmin ? supabase.from('profiles').select('id, display_name, role, created_at, expert_title').order('created_at') : Promise.resolve({ data: [] }),
    loadMarketOpen(),
    supabase.from('premium_plans').select('price_vnd').eq('active', true).order('price_vnd').limit(1),
    count('premium_orders').eq('status', 'pending'),
    // Đơn bộ kit và đặt làm cần gửi: đã trả tiền, hoặc trả khi nhận hàng
    supabase.from('kit_orders').select('id, kind, quantity, payment_code, recipe_title, note, batch_size_gram, payment_method, created_at, maker_name', { count: 'exact' }).or(TO_SHIP).order('created_at').limit(5),
    isAdmin ? supabase.rpc('get_admin_dashboard_stats') : Promise.resolve({ data: null }),
  ])
  const pendingSuppliers = (pendingSupplierRows ?? 0) + (pendingClaims ?? 0)
  type E = { id: number; entity_type: string; entity_id: string; from_status: string | null; to_status: string; note: string | null; created_at: string; actor: { display_name: string } | null }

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
    { href: '/admin/don-hang', title: 'Đơn hàng', hint: 'cần làm và gửi', icon: 'inventory_2', count: kitsToShip, admin: true },
    { href: '/admin/appeals', title: 'Kháng nghị', hint: 'đang chờ', icon: 'history', count: openAppeals, admin: true },
    { href: '/admin/nominations', title: 'Đề cử điều hành viên', hint: 'đang mở', icon: 'groups', count: openNominations, admin: true },
  ]

  const mine = queues.filter((q) => !q.admin || isAdmin)
  const busy = mine.filter((q) => q.count)
  const idle = mine.filter((q) => !q.count)

  return (
    <div>
      <header className="page-head">
        <h1>Tổng quan</h1>
        <p className="lead">Vai trò của bạn là <span className="chip mint">{profile?.role}</span>, mọi lần chuyển trạng thái đều ghi ở lịch sử bên dưới.</p>
      </header>
      <Flash />
      {isAdmin && <AdminOverview stats={stats as AdminStats | null} orders={(packing ?? []) as OrderToPack[]} toPack={kitsToShip ?? 0} />}
      {busy.length > 0 && (
        <nav className="tile-grid queue-grid" aria-label="Việc cần xử lý">
          {busy.map((q) => (
            <Link key={q.title} className="shortcut has-count" href={q.href}>
              <Icon name={q.icon} />
              <span><strong>{q.title}</strong><span className="small muted">{q.count} {q.hint}</span></span>
              <span className="queue-count" aria-hidden="true">{q.count}</span>
            </Link>
          ))}
        </nav>
      )}
      {idle.length > 0 && (
        <nav className="queue-idle small" aria-label="Không có việc chờ">
          <span className="muted">{busy.length > 0 ? 'Không có việc chờ:' : 'Không có việc nào đang chờ.'}</span>
          {idle.map((q) => <Link key={q.title} href={q.href}><Icon name={q.icon} /> {q.title}</Link>)}
        </nav>
      )}

      <section className="admin-section">
        <div className="section-head"><h2>Khu mua bán</h2></div>
        <p className="small muted">Khu chưa có dữ liệu được ẩn khỏi menu và các trang. Khi có mục đầu tiên, khu đó tự hiện lại sau khoảng 5 phút.</p>
        <nav className="tile-grid queue-grid" aria-label="Khu mua bán">
          {isAdmin && (
            <Link className="shortcut" href="/admin/premium#gia">
              <Icon name="workspace_premium" />
              <span><strong>Quản trị gói</strong><span className="small muted">{planHint}</span></span>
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
      <div className="table-wrap data-table"><table className="log-table">
        <thead><tr><th>Thời gian</th><th>Đối tượng</th><th>Chuyển</th><th>Người thực hiện</th><th>Ghi chú</th></tr></thead>
        <tbody>
          {((events ?? []) as unknown as E[]).map((e) => (
            <tr key={e.id} className="small">
              <td>{new Date(e.created_at).toLocaleString('vi-VN')}</td>
              <td>{e.entity_type} {e.entity_id}</td>
              <td>{e.from_status ?? <Empty />} → {e.to_status}</td>
              <td>{e.actor?.display_name ?? <Empty />}</td>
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
                      <button className="btn secondary small" type="submit">Lưu vai trò</button>
                    </form>
                  </td>
                  <td>
                    <form action={setExpert} className="row">
                      <input type="hidden" name="id" value={p.id} />
                      <input name="expert_title" defaultValue={(p as { expert_title?: string | null }).expert_title ?? ''} maxLength={80} placeholder="Ví dụ: Dược sĩ (để trống = không)" />
                      <button className="btn secondary small" type="submit">Lưu danh hiệu</button>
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
