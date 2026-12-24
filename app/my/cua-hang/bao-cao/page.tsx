import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import Icon from '@/components/Icon'
import { formatVnd } from '@/lib/labels'
import { byChannel, byWeek, total, type ReportRow } from '@/lib/shop-report'
import { getViewer } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Báo cáo cửa hàng', robots: { index: false } }

const num = (n: number) => n.toLocaleString('vi-VN')
const SPANS = [4, 8, 26]

export default async function ShopReportPage({ searchParams }: { searchParams: Promise<{ tuan?: string }> }) {
  const { supabase, user } = await getViewer()
  if (!user) redirect('/login?next=/my/cua-hang/bao-cao')
  const { tuan } = await searchParams
  const span = SPANS.find((n) => String(n) === tuan) ?? 8
  const { data } = await supabase.rpc('shop_report', { p_weeks: span })
  const rows = (data ?? []) as ReportRow[]
  const sum = total(rows)
  const weeks = byWeek(rows, span, new Date())
  const channels = byChannel(rows)
  const top = Math.max(1, ...weeks.map((w) => w.revenue_vnd))

  return (
    <>
      <header className="page-head">
        <h1>Báo cáo cửa hàng</h1>
        <p className="lead">Khách tới từ đâu và kênh nào ra đơn. <Link href="/my/cua-hang">Về Cửa hàng của tôi</Link></p>
      </header>

      <div className="tabs-row mb-m">
        {SPANS.map((n) => <Link key={n} className={`btn pill small-btn${n === span ? '' : ' secondary'}`} href={`/my/cua-hang/bao-cao?tuan=${n}`} aria-current={n === span ? 'page' : undefined}>{n} tuần</Link>)}
      </div>

      <dl className="hero-stats mb-l">
        <div><dt>Lượt mở</dt><dd>{num(sum.visits)}</dd></div>
        <div><dt>Đơn đã xác nhận</dt><dd>{num(sum.orders)}</dd></div>
        <div><dt>Doanh thu</dt><dd>{formatVnd(sum.revenue_vnd)}</dd></div>
        <div><dt>Hoa hồng</dt><dd>{formatVnd(sum.commission_vnd)}</dd></div>
        {sum.returned > 0 && <div><dt>Hoàn hàng</dt><dd>{sum.returned}</dd></div>}
      </dl>

      {rows.length === 0 ? (
        <div className="empty-state">
          <Icon name="bar_chart" />
          <p>Chưa có lượt mở hay đơn nào trong {span} tuần qua.</p>
          <p className="small">Đặt địa chỉ <Link href="/my/trang-rieng">trang riêng @ten</Link> lên mạng xã hội, hoặc mở <Link href="/my/cua-hang#chuong-trinh">chương trình tiếp thị</Link> để có khách.</p>
        </div>
      ) : (
        <>
          <section className="mb-l">
            <h2>Theo kênh</h2>
            <div className="table-wrap data-table report-table"><table>
              <thead><tr><th>Kênh</th><th className="num">Lượt mở</th><th className="num">Đơn</th><th className="num">Doanh thu</th><th className="num">Hoa hồng</th></tr></thead>
              <tbody>{channels.map((c) => (
                <tr key={c.key}>
                  <td><strong>{c.name}</strong><div className="row-sub">{c.group}</div></td>
                  <td className="num" data-label="Lượt mở">{c.tracked ? num(c.visits) : '–'}</td>
                  <td className="num" data-label="Đơn">{num(c.orders)}{c.returned > 0 && <div className="row-sub">{c.returned} hoàn hàng</div>}</td>
                  <td className="num" data-label="Doanh thu">{formatVnd(c.revenue_vnd)}</td>
                  <td className="num" data-label="Hoa hồng">{formatVnd(c.commission_vnd)}</td>
                </tr>
              ))}</tbody>
            </table></div>
          </section>

          <section>
            <h2>Theo tuần</h2>
            <div className="table-wrap data-table report-table"><table>
              <thead><tr><th>Tuần từ</th><th className="num">Lượt mở</th><th className="num">Đơn</th><th className="num">Hoa hồng</th><th>Doanh thu</th></tr></thead>
              <tbody>{weeks.map((w) => (
                <tr key={w.week}>
                  <td>{w.week.split('-').reverse().join('/')}</td>
                  <td className="num" data-label="Lượt mở">{num(w.visits)}</td>
                  <td className="num" data-label="Đơn">{num(w.orders)}</td>
                  <td className="num" data-label="Hoa hồng">{formatVnd(w.commission_vnd)}</td>
                  <td className="week-revenue" data-label="Doanh thu">{formatVnd(w.revenue_vnd)}<span className="week-bar" style={{ width: `${(w.revenue_vnd / top) * 100}%` }} aria-hidden="true" /></td>
                </tr>
              ))}</tbody>
            </table></div>
            <p className="small muted">Tuần bắt đầu từ thứ Hai. Đơn tính từ khi bạn xác nhận và xếp theo ngày khách đặt. Doanh thu là tiền hàng sau giảm giá, không gồm phí gửi. Hoa hồng ghi khi bạn gửi hàng.</p>
          </section>
        </>
      )}
    </>
  )
}
