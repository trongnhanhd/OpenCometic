import type { KitOrder } from '@/lib/kit-orders'
import { DIFFICULTY, label } from '@/lib/labels'
import { madeGrams, type MadeLine } from '@/lib/made'

const num = (n: number) => Number(n).toLocaleString('vi-VN', { maximumFractionDigits: 3 })

/** Công thức chốt lúc đặt và lượng cân cho cả đơn */
export default function MadeFormula({ order: o, lines, open }: { order: KitOrder; lines: MadeLine[]; open: boolean }) {
  return (
    <details open={open}>
      <summary className="small">Công thức cần cân ({lines.length} nguyên liệu, độ khó {label(DIFFICULTY, o.difficulty).toLowerCase()})</summary>
      <div className="table-wrap"><table className="made-lines small">
        <thead><tr><th>Nguyên liệu</th><th className="num">Tỷ lệ</th><th className="num">Cân cả đơn</th></tr></thead>
        <tbody>
          {[...lines].sort((a, b) => a.position - b.position).map((l) => (
            <tr key={l.position}><td>{l.name_vi}</td><td className="num">{Number(l.percentage) ? `${num(l.percentage)}%` : 'vừa đủ'}</td><td className="num">{Number(l.percentage) ? `${num(madeGrams(Number(l.percentage), o))} g` : 'thêm từng chút'}</td></tr>
          ))}
        </tbody>
      </table></div>
    </details>
  )
}
