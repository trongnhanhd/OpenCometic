import type { Metadata } from 'next'
import Link from '@/components/Link'
import { redirect } from 'next/navigation'
import Flash from '@/components/Flash'
import Icon from '@/components/Icon'
import KitOrderCard, { type OrderKit } from '@/components/KitOrderCard'
import GroupCard from '@/components/made/GroupCard'
import ShopOrderCard from '@/components/orders/ShopOrderCard'
import TabStrip from '@/components/TabStrip'
import { KIT_ORDER_SELECT, type KitOrder } from '@/lib/kit-orders'
import { KIT_REQUEST_SELECT, KIT_STATUS, fmtBatch, type KitRequest } from '@/lib/kits'
import { formatVnd } from '@/lib/labels'
import type { MadeGroup } from '@/lib/made'
import { loadMarketOpen } from '@/lib/market-open'
import { BUYER_GROUPS, ORDER_GROUP, SELLER_GROUPS, memberGroup, orderGroupOf, sellerLabel, shopGroup, type OrderGroup } from '@/lib/my-orders'
import { loadRefunds } from '@/lib/refunds'
import { loadProvinces } from '@/lib/sharing'
import { getViewer } from '@/lib/supabase/server'
import { FEEDBACK_SELECT, loadTrust, type Feedback } from '@/lib/trust'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Đơn hàng', robots: { index: false } }

type MemberOrder = KitRequest & { kit: OrderKit | null }
type Row = { at: string; group: OrderGroup } & ({ shop: KitOrder } | { member: MemberOrder & { kit: OrderKit } })
type MyKit = { id: number; title: string; status: string; price_vnd: number; batch_g: number; recipe: { slug: string; title_vi: string } | null }
type Stats = { waiting: number; shipping: number; revenue_vnd: number; sold: number }

const PATH = '/cua-toi/don-hang'
const KIT = 'kit:recipe_kits!inner(id, title, seller_id, price_vnd, batch_g, seller:profiles!recipe_kits_seller_id_fkey(display_name), recipe:recipes(slug, title_vi))'
const LIMIT = 100

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ ban?: string; don?: string; tt?: string }> }) {
  const sp = await searchParams
  const selling = sp.ban === '1'
  const groups = selling ? SELLER_GROUPS : BUYER_GROUPS
  const picked = orderGroupOf(sp.tt, groups)
  const href = (tt?: OrderGroup | null) => { const q = new URLSearchParams({ ...(selling ? { ban: '1' } : {}), ...(tt ? { tt } : {}) }).toString(); return q ? `${PATH}?${q}` : PATH }
  const [{ supabase, user, isPremium, isStaff, isAdmin }, market] = await Promise.all([getViewer(), loadMarketOpen()])
  if (!user) redirect(`/login?next=${encodeURIComponent(href(picked))}`)

  const base = supabase.from('kit_requests').select(`${KIT_REQUEST_SELECT}, ${KIT}`).order('created_at', { ascending: false }).limit(LIMIT)
  const [member, shop, provinces, { data: fbData }, { data: statRow }, { data: kitData }, { data: groupData }, refunds] = await Promise.all([
    selling ? base.eq('kit.seller_id', user.id) : base.eq('user_id', user.id),
    // Bộ kit OpenCosmetic tự đóng: ở đây chỉ có phía người mua, quản trị viên xử lý ở /admin/don-hang
    selling ? Promise.resolve({ data: [], error: null }) : supabase.from('kit_orders').select(KIT_ORDER_SELECT).eq('user_id', user.id).order('created_at', { ascending: false }).limit(LIMIT),
    loadProvinces(supabase),
    supabase.from('exchange_feedback').select(FEEDBACK_SELECT).eq('kind', 'kit').eq('from_user', user.id),
    supabase.rpc('kit_seller_stats').maybeSingle<Stats>(),
    selling
      ? supabase.from('recipe_kits').select('id, title, status, price_vnd, batch_g, recipe:recipes(slug, title_vi)').eq('seller_id', user.id).order('created_at', { ascending: false }).limit(LIMIT)
      : Promise.resolve({ data: [] }),
    selling ? Promise.resolve({ data: [] }) : supabase.rpc('made_group_cards', { p_mine: true }),
    selling ? null : loadRefunds(supabase),
  ])
  const gathering = (groupData ?? []) as MadeGroup[]
  const rows: Row[] = [
    ...((shop.data ?? []) as unknown as KitOrder[]).map((o) => ({ at: o.created_at, group: shopGroup(o), shop: o })),
    ...((member.data ?? []) as unknown as MemberOrder[]).flatMap((o) => (o.kit ? [{ at: o.created_at, group: memberGroup(o.status), member: { ...o, kit: o.kit } }] : [])),
  ].sort((a, b) => b.at.localeCompare(a.at))
  const shown = picked ? rows.filter((r) => r.group === picked) : rows
  const count = (g: OrderGroup) => rows.filter((r) => r.group === g).length
  const provName = new Map(provinces.map((p) => [p.code, p.name_vi]))
  const fb = new Map(((fbData ?? []) as unknown as Feedback[]).map((f) => [`${f.ref_id}:${f.to_user}`, f]))
  const otherOf = (o: MemberOrder & { kit: OrderKit }) => (selling ? o.user_id : o.kit.seller_id)
  const trust = await loadTrust(supabase, shown.flatMap((r) => ('member' in r ? [otherOf(r.member)] : [])))
  const stats = statRow ?? { waiting: 0, shipping: 0, revenue_vnd: 0, sold: 0 }
  const failed = member.error ?? shop.error
  const myKits = (kitData ?? []) as unknown as MyKit[]
  // Hết hạn Pro vẫn phải xử lý nốt đơn đã nhận
  const locked = selling && !isPremium && !isStaff && !failed && rows.length === 0 && myKits.length === 0

  return (
    <article>
      <header className="page-head">
        <h1>Đơn hàng</h1>
        <p className="lead">{selling ? 'Đơn khách đặt bộ kit của bạn: nhận đơn, đóng gói, giao hàng.' : 'Theo dõi bộ kit và sản phẩm đặt làm, từ thanh toán tới lúc nhận hàng.'}</p>
      </header>
      <Flash />
      <nav className="order-tabs" aria-label="Loại đơn">
        <Link href={PATH} aria-current={selling ? undefined : 'page'}><Icon name="shopping_cart" /> Đơn tôi mua</Link>
        <Link href={`${PATH}?ban=1`} aria-current={selling ? 'page' : undefined}><Icon name="storefront" /> Đơn bán Bộ Kit <span className="tab-tier">(Pro/Business)</span>{stats.waiting > 0 && <span className="count-pill" aria-label={`${stats.waiting} đơn chờ xử lý`}>{stats.waiting}</span>}</Link>
      </nav>

      {locked ? (
        <div className="empty-state">
          <Icon name="storefront" />
          <p>Bán bộ kit là quyền của gói Pro và Business.</p>
          <p className="small">Đăng bộ kit cho công thức đã xuất bản, nhận đơn, in phiếu cân và theo dõi doanh thu ở đây.</p>
          <Link className="btn" href="/nang-cap#goi" data-pro="kit" aria-haspopup="dialog">Nâng cấp Pro</Link>
        </div>
      ) : (
        <>
          {selling && (
            <dl className="order-stats">
              <div><dt>Đơn chờ xử lý</dt><dd>{stats.waiting.toLocaleString('vi-VN')}</dd></div>
              <div><dt>Đang giao hàng</dt><dd>{stats.shipping.toLocaleString('vi-VN')}</dd></div>
              <div><dt>Doanh thu tháng này</dt><dd>{formatVnd(Number(stats.revenue_vnd))}</dd><span className="small muted">{stats.sold.toLocaleString('vi-VN')} đơn khách đã nhận, chưa gồm phí gửi</span></div>
            </dl>
          )}
          {selling && isAdmin && <p className="small">Đơn bộ kit do OpenCosmetic đóng nằm ở <Link href="/admin/don-hang">trang quản trị đơn hàng</Link>.</p>}
          {gathering.length > 0 && (
            <section className="mb-l" aria-labelledby="dang-gom">
              <h2 id="dang-gom">Đang gom đơn đặt chung</h2>
              <p className="small">Chưa phải trả tiền. Khoá đơn xong, đơn kèm giá cuối và mã VietQR hiện ở danh sách bên dưới.</p>
              <div className="group-list">{gathering.map((g) => <GroupCard key={g.id} group={g} />)}</div>
            </section>
          )}
          <TabStrip className="chips order-filter" label="Lọc theo trạng thái" current={picked ?? ''}>
            <Link className={`chip big${picked ? '' : ' active'}`} aria-current={picked ? undefined : 'page'} href={href()}>Tất cả</Link>
            {groups.map((g) => <Link key={g} className={`chip big${picked === g ? ' active' : ''}`} aria-current={picked === g ? 'page' : undefined} href={href(g)}>{selling ? sellerLabel(g) : ORDER_GROUP[g]}{count(g) > 0 && ` (${count(g)})`}</Link>)}
          </TabStrip>
          {failed ? <p className="error" role="alert">Chưa đọc được đơn. Tải lại trang để thử lại.</p>
            : shown.length > 0 ? (
              <ul className="forum-list">
                {shown.map((r) => 'shop' in r ? <ShopOrderCard key={r.shop.id} order={r.shop} back={href(picked)} refund={refunds?.get(r.shop.payment_code)} /> : (
                  <KitOrderCard key={r.member.id} o={r.member} role={selling ? 'seller' : 'buyer'} kit={r.member.kit} provName={provName} back={`${href(picked)}#don-${r.member.id}`}
                    trust={trust.get(otherOf(r.member))} feedback={fb.get(`${r.member.kit_id}:${otherOf(r.member)}`) ?? null} highlight={r.member.id === Number(sp.don)} />
                ))}
              </ul>
            ) : (
              <div className="empty-state">
                <Icon name={selling ? 'storefront' : 'shopping_cart'} />
                <p>{picked ? 'Không có đơn nào ở mục này.' : selling ? 'Chưa có ai đặt bộ kit của bạn.' : 'Bạn chưa có đơn nào.'}</p>
                {!picked && <p className="small">{selling ? 'Chia sẻ bộ kit ở mạng xã hội để có đơn đầu tiên.' : market.kits ? <Link href="/kits">Tìm bộ kit cho công thức bạn muốn làm</Link> : <Link href="/shopping">Tự gom nguyên liệu trong giỏ đi chợ</Link>}</p>}
              </div>
            )}
          {rows.length >= LIMIT && <p className="small muted">Đang hiện {LIMIT} đơn gần nhất.</p>}
          {selling && (
            <section className="mt-l" aria-labelledby="bo-kit">
              <div className="section-head"><h2 id="bo-kit">Bộ kit của bạn</h2><span className="count-pill">{myKits.length}</span></div>
              {myKits.length > 0 && !isPremium && !isStaff && <p className="notice small">Gói Pro của bạn đã hết hạn nên các bộ kit này không hiện với người khác. <Link href="/nang-cap#goi">Gia hạn Pro</Link></p>}
              {myKits.length === 0
                ? <p className="muted">Chưa có bộ kit nào. Mở trang công thức bạn muốn làm kit, tới mục Bộ kit và chọn “Đăng bán bộ kit”.</p>
                : (
                  <div className="table-wrap data-table">
                    <table>
                      <thead><tr><th>Bộ kit</th><th>Công thức</th><th className="num">Giá</th><th>Trạng thái</th></tr></thead>
                      <tbody>
                        {myKits.map((k) => (
                          <tr key={k.id}>
                            <td><Link className="row-title" href={`/kits/${k.id}`}>{k.title}</Link><div className="row-sub">{fmtBatch(k.batch_g)}</div></td>
                            <td className="small">{k.recipe && <Link href={`/recipes/${k.recipe.slug}`}>{k.recipe.title_vi}</Link>}</td>
                            <td className="num">{formatVnd(k.price_vnd)}</td>
                            <td><span className={`chip nowrap${k.status === 'hidden' ? ' danger' : k.status === 'open' ? ' mint' : ''}`}>{KIT_STATUS[k.status]}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
            </section>
          )}
        </>
      )}
    </article>
  )
}
