import Icon from '@/components/Icon'
import Link from '@/components/Link'
import { fmtPct } from '@/lib/analyze'
import { deliveryLab, phasesOf, type Delivery } from '@/lib/workspace'

/** Công thức riêng chuyên gia vừa bàn giao: đủ tỷ lệ và các bước, xem lại được kể cả khi bản gốc đã bị xoá */
export default function DeliveryCard({ delivery: d, on }: { delivery: Delivery; on: string }) {
  const lab = deliveryLab(d)
  return (
    <details className="ws-delivery" open>
      <summary><Icon name="science" /> <span><strong>{d.title}</strong><span className="small muted">Bàn giao {on}{d.by && ` bởi ${d.by}`}, {d.items.length} chất</span></span></summary>
      <p className="notice small"><Icon name="warning" /> <span>Bản do chuyên gia soạn, trang chưa kiểm duyệt. Mở ở phòng pha chế để xem cảnh báo, rồi làm mẻ nhỏ và thử mặt trong cánh tay 48 giờ trước khi dùng.</span></p>
      <div className="table-wrap weigh">
        <table className="small">
          <thead><tr><th>Chất</th><th className="num">%</th></tr></thead>
          {phasesOf(d).map(([phase, items]) => (
            <tbody key={phase}>
              <tr><th colSpan={2} scope="rowgroup">{phase}</th></tr>
              {items.map((x, i) => <tr key={i}><td>{x.name}</td><td className="num">{fmtPct(Number(x.pct))}</td></tr>)}
            </tbody>
          ))}
        </table>
      </div>
      {d.steps.length > 0 && <ol className="cp-steps">{d.steps.map((x, i) => <li key={i}>{x}</li>)}</ol>}
      {lab && <Link className="btn secondary pill" href={lab}><Icon name="science" /> Mở ở phòng pha chế</Link>}
    </details>
  )
}
