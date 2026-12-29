import Link from '@/components/Link'
import type { ReactNode } from 'react'
import { biggestDrop, duration, pageHref, pageName, pct, type Item, type Knot, type PageStat } from '@/lib/ux-insight'
import UxKnots from './UxKnots'
import { UxList } from './UxCharts'

const Panel = ({ title, note, children }: { title: string; note?: string; children: ReactNode }) => (
  <div className="card panel"><h3>{title}</h3>{note && <p className="small muted mt-0">{note}</p>}{children}</div>
)

/** Số liệu của một trang: dừng ở mục nào, đi đâu tiếp, vướng ở đâu */
export default function UxPage({ page: p, knots, back, link, known }: { page: PageStat; knots: Knot[]; back: string; link: (page: string) => string; known: Set<string> }) {
  const href = pageHref(p.page)
  const drop = biggestDrop(p)
  const next: (Item & { href?: string })[] = [
    ...p.next.map((x) => ({ name: pageName(x.name), n: x.n, href: known.has(x.name) ? link(x.name) : undefined })),
    { name: 'Rời trang web', n: p.exits },
  ].filter((x) => x.n > 0).sort((a, b) => b.n - a.n)
  const stops: [string, Item[], string][] = [
    ['Bấm mà không có gì xảy ra', p.dead, 'lượt'], ['Bấm dồn một chỗ', p.rage, 'lượt'], ['Bấm nút đang khoá', p.off, 'lượt'], ['Bỏ dở biểu mẫu ở ô', p.quit, 'lượt'],
    ['Ô bị báo sai hoặc thiếu', p.invalid, 'lượt'], ['Dòng báo lỗi đã hiện', p.err, 'lượt'], ['Kết quả trống', p.empty, 'lượt'], ['Bấm liên kết phải chờ', p.slow, 'lần'],
  ]
  return (
    <>
      <p className="m-0"><Link href={back}>Xem lại mọi trang</Link></p>
      <h2 className="ux-page-title">{p.name} <code className="small">{p.page}</code></h2>
      {href && <p className="small m-0"><Link href={href} target="_blank">Mở trang này</Link></p>}
      <div className="admin-stats mt-l">
        <div className="stat-box"><span className="small muted">Lượt xem</span><strong>{p.views.toLocaleString('vi-VN')}</strong><span className="small muted">{p.enter.toLocaleString('vi-VN')} lượt ghé bắt đầu ở đây</span></div>
        <div className="stat-box"><span className="small muted">Rời trang web tại đây</span><strong>{pct(p.exitRate)}</strong><span className="small muted">{p.exits.toLocaleString('vi-VN')} lượt</span></div>
        <div className="stat-box"><span className="small muted">Thường ở lại</span><strong>{duration(p.sec)}</strong><span className="small muted">nửa số lượt lâu hơn mức này</span></div>
        <div className="stat-box"><span className="small muted">Cuộn tới cuối trang</span><strong>{pct(p.end)}</strong><span className="small muted">{pct(p.half)} qua nửa trang</span></div>
      </div>
      {knots.length > 0 && <UxKnots knots={knots} known={known} title="Chỗ vướng ở trang này" />}
      <h2>Người dùng xem tới đâu</h2>
      <div className="admin-tops">
        <Panel title="Mục đã nhìn thấy" note={drop ? `Nhiều người dừng nhất sau mục ${drop.at}: ${pct(drop.lost)} không xem tới mục ${drop.next}.` : undefined}>
          {p.sections.length ? <UxList items={p.sections} of={p.views} max={14} /> : <p className="muted m-0">Trang này không ghi theo mục.</p>}
        </Panel>
        <Panel title="Dừng lại lâu nhất ở" note="Tính trung bình trên mỗi lượt xem trang.">
          {p.dwell.length ? <UxList items={p.dwell.map((x) => ({ name: x.name, n: Math.round(x.n / Math.max(1, p.views)) })).filter((x) => x.n > 0)} unit="giây" max={14} /> : <p className="muted m-0">Chưa có số liệu.</p>}
        </Panel>
        <Panel title="Đi đâu tiếp"><UxList items={next} of={p.views} max={12} /></Panel>
        <Panel title="Nút được bấm" note="Mỗi lượt xem tính một lần cho mỗi nút.">
          {p.taps.length ? <UxList items={p.taps} of={p.views} max={12} /> : <p className="muted m-0">Chưa có nút nào được bấm.</p>}
        </Panel>
      </div>
      {stops.some(([, x]) => x.length > 0) && (
        <>
          <h2>Mọi dấu hiệu vướng</h2>
          <div className="admin-tops">{stops.filter(([, x]) => x.length > 0).map(([title, x, unit]) => <Panel key={title} title={title}><UxList items={x} unit={unit} /></Panel>)}</div>
        </>
      )}
    </>
  )
}
