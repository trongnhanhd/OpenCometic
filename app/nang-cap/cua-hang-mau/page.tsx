import Empty from '@/components/Empty'
import type { Metadata } from 'next'
import Link from '@/components/Link'
import Icon from '@/components/Icon'
import { formatVnd, isFuture } from '@/lib/labels'
import { SAMPLE, sampleOrder, sampleReport } from '@/lib/sample-shop'
import { byChannel, total } from '@/lib/shop-report'
import { getViewer } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Cửa hàng mẫu của gói Business',
  description: 'Ví dụ minh hoạ: một bộ kit, một khuyến mãi và một chương trình tiếp thị liên kết trên OpenCosmetic, tiền của mỗi đơn chia ra sao.',
  alternates: { canonical: '/nang-cap/cua-hang-mau' },
}

const num = (n: number) => n.toLocaleString('vi-VN')

export default async function SampleShopPage() {
  const { supabase, user, isStaff } = await getViewer()
  const { data: until } = user ? await supabase.rpc('my_business_until') : { data: null }
  const business = isStaff || isFuture(until as string | null)
  const o = sampleOrder()
  const rows = sampleReport()
  const sum = total(rows)
  const cta = business
    ? <Link className="btn" href="/my/cua-hang">Mở cửa hàng của bạn</Link>
    : <Link className="btn" href="/nang-cap#business">Xem giá gói Business</Link>

  return (
    <>
      <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/nang-cap">Các gói và giá</Link><span aria-hidden="true">/</span><span>Cửa hàng mẫu</span></nav>
      <header className="page-head">
        <h1>Cửa hàng mẫu của gói Business</h1>
        <p className="lead">Xem tiền của mỗi đơn đi đâu, với một bộ kit, một khuyến mãi và hai người bán giúp.</p>
      </header>
      <p className="notice small">Đây là ví dụ minh hoạ. Bộ kit, giá và số liệu bên dưới do OpenCosmetic đặt ra, không phải cửa hàng có thật.</p>

      <div className="sample-shop">
        <section aria-labelledby="mau-khach">
          <h2 id="mau-khach">1. Khách nhìn thấy</h2>
          <div className="card offer-card">
            <div className="offer-top"><Icon name="inventory_2" className="tile-icon" /><span className="small muted">Gửi toàn quốc</span></div>
            <h3 className="m-0">{SAMPLE.kit}</h3>
            <div className="offer-facts"><span className="mono">Đủ pha {SAMPLE.batch} g</span><span><s className="small muted"><span className="sr-only">Giá gốc: </span>{formatVnd(SAMPLE.price)}</s> <strong className="mono">{formatVnd(o.paid)}</strong></span></div>
            <div><span className="chip mint small-chip"><Icon name="sell" /> Giảm {SAMPLE.promoPct}%, mã {SAMPLE.code}</span></div>
          </div>
        </section>

        <section aria-labelledby="mau-dat">
          <h2 id="mau-dat">2. Bạn đặt trong vài phút</h2>
          <ul className="link-rows card">
            <li><strong>Khuyến mãi</strong><span>Giảm {SAMPLE.promoPct}%, mã {SAMPLE.code}</span></li>
            <li><strong>Hoa hồng</strong><span>{SAMPLE.commissionPct}% mỗi đơn</span></li>
            <li><strong>Trả hoa hồng</strong><span>Sau khi giao {SAMPLE.holdDays} ngày</span></li>
          </ul>
          <p className="small muted">Người tiếp thị tự lấy liên kết riêng để chia sẻ. Đơn từ liên kết nào thì hoa hồng ghi cho người đó.</p>
        </section>

        <section aria-labelledby="mau-tien">
          <h2 id="mau-tien">3. Tiền của một đơn</h2>
          <ul className="link-rows card">
            <li><span>Giá bộ kit</span><span>{formatVnd(SAMPLE.price)}</span></li>
            <li><span>Khuyến mãi {SAMPLE.promoPct}%</span><span>−{formatVnd(o.discount)}</span></li>
            <li><span>Hoa hồng {SAMPLE.commissionPct}%</span><span>−{formatVnd(o.commission)}</span></li>
            <li><strong>Bạn giữ lại</strong><strong>{formatVnd(o.kept)}</strong></li>
          </ul>
          <p className="small muted">Chưa trừ tiền nguyên liệu, bao bì và phí gửi. Đơn không qua người tiếp thị thì không mất hoa hồng.</p>
        </section>
      </div>

      <section className="mb-l" aria-labelledby="mau-bao-cao">
        <h2 id="mau-bao-cao">4. Báo cáo cho biết kênh nào ra đơn</h2>
        <div className="table-wrap data-table report-table"><table>
          <thead><tr><th>Kênh</th><th className="num">Lượt mở</th><th className="num">Đơn</th><th className="num">Doanh thu</th><th className="num">Hoa hồng</th></tr></thead>
          <tbody>
            {byChannel(rows).map((c) => (
              <tr key={c.key}>
                <td><strong>{c.name}</strong><div className="row-sub">{c.group}</div></td>
                <td className="num" data-label="Lượt mở">{c.tracked ? num(c.visits) : <Empty />}</td>
                <td className="num" data-label="Đơn">{num(c.orders)}</td>
                <td className="num" data-label="Doanh thu">{formatVnd(c.revenue_vnd)}</td>
                <td className="num" data-label="Hoa hồng">{formatVnd(c.commission_vnd)}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
        <p className="small muted mt-s">Số liệu minh hoạ bốn tuần: {num(sum.orders)} đơn, doanh thu {formatVnd(sum.revenue_vnd)}, hoa hồng {formatVnd(sum.commission_vnd)}.</p>
      </section>

      <p>{cta}</p>
    </>
  )
}
