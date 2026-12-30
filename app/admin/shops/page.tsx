import Empty from '@/components/Empty'
import Link from '@/components/Link'
import { redirect } from 'next/navigation'
import Flash from '@/components/Flash'
import { formatVnd, isFuture } from '@/lib/labels'
import { discountText, vnDate } from '@/lib/promotions'
import { CHANNEL, offerTerms, type Offer } from '@/lib/shops'
import { getViewer } from '@/lib/supabase/server'
import { hidePromo } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Cửa hàng Business' }

type Shop = { owner_id: string; shop: string | null; business_until: string | null; affiliates: number; orders: number; due_vnd: number; overdue_vnd: number; paid_vnd: number; voided: number }
type Promo = Omit<Offer, 'shop'> & { active: boolean; hidden_reason: string | null }

export default async function AdminShops() {
  const { supabase, user, isStaff } = await getViewer()
  if (!user) redirect('/login?next=/admin/shops')
  if (!isStaff) return <p className="error">Trang này chỉ dành cho điều hành viên và quản trị viên.</p>
  const [{ data: shopRows }, { data: promoRows }] = await Promise.all([
    supabase.rpc('admin_shops'),
    supabase.from('shop_promos').select('*').order('created_at', { ascending: false }).limit(100),
  ])
  const shops = (shopRows ?? []) as Shop[]
  const promos = (promoRows ?? []) as Promo[]
  const nameOf = new Map(shops.map((s) => [s.owner_id, s.shop]))

  return (
    <>
      <header className="page-head">
        <h1>Cửa hàng Business</h1>
        <p className="lead">Theo dõi khuyến mãi và hoa hồng của cửa hàng; giá và mở bán gói ở trang <Link href="/admin/premium#gia">Giá gói</Link>.</p>
      </header>
      <Flash />
      <section className="mb-l">
        <h2>Cửa hàng</h2>
        {shops.length === 0 ? <p className="muted">Chưa có cửa hàng nào dùng gói Business.</p> : (
          <div className="table-wrap data-table"><table>
            <thead><tr><th>Cửa hàng</th><th>Hạn gói</th><th className="num">Người tiếp thị</th><th className="num">Đơn có hoa hồng</th><th className="num">Tới hạn trả</th><th className="num">Đã trả</th></tr></thead>
            <tbody>{shops.map((s) => (
              <tr key={s.owner_id}>
                <td><Link href={`/u/${s.owner_id}`}>{s.shop ?? 'Thành viên'}</Link></td>
                <td>{s.business_until ? <>{vnDate(s.business_until)}{!isFuture(s.business_until) && <div className="row-sub">Hết hạn</div>}</> : <Empty />}</td>
                <td className="num">{s.affiliates}</td>
                <td className="num">{s.orders}{s.voided > 0 && <div className="row-sub">{s.voided} đã huỷ</div>}</td>
                <td className="num">{formatVnd(s.due_vnd)}{s.overdue_vnd > 0 && <div><span className="chip danger small-chip">Quá hạn {formatVnd(s.overdue_vnd)}</span></div>}</td>
                <td className="num">{formatVnd(s.paid_vnd)}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </section>
      <section id="khuyen-mai">
        <h2>Khuyến mãi của cửa hàng</h2>
        {promos.length === 0 ? <p className="muted">Chưa có khuyến mãi nào.</p> : (
          <div className="table-wrap data-table"><table>
            <thead><tr><th>Chương trình</th><th>Ưu đãi</th><th>Kênh</th><th>Kiểm duyệt</th></tr></thead>
            <tbody>{promos.map((p) => (
              <tr key={p.id}>
                <td><strong>{p.title_vi}</strong><div className="row-sub">{nameOf.get(p.owner_id) ?? 'Cửa hàng'}{p.code && `, mã ${p.code}`}{!p.active && ', đã tắt'}</div></td>
                <td>{discountText(p)}<div className="row-sub">{offerTerms(p)}</div></td>
                <td className="small">{CHANNEL[p.channel]}</td>
                <td>
                  <form action={hidePromo} className="promo-acts">
                    <input type="hidden" name="id" value={p.id} />
                    {p.hidden_reason
                      ? <><span className="small">{p.hidden_reason}</span><button className="btn secondary small" type="submit">Bỏ ẩn</button></>
                      : <><input name="reason" required maxLength={300} placeholder="Lý do" aria-label="Lý do ẩn" /><button className="btn secondary small" type="submit">Ẩn</button></>}
                  </form>
                </td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </section>
    </>
  )
}
