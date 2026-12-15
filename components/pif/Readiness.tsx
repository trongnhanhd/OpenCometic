import Link from 'next/link'
import { PART_VI, STATUS_VI, progress, type Rule, type Status } from '@/lib/pif'

const CLS: Record<Status, string> = { ok: 'pass', missing: 'warn', fail: 'fail' }
const GLYPH: Record<Status, string> = { ok: '✓', missing: '○', fail: '✕' }

/** Thanh tiến độ theo bốn phần PIF */
export function PifProgress({ rules }: { rules: Rule[] }) {
  const p = progress(rules)
  return (
    <div className="pif-progress" aria-label={`Đạt ${p.ok} trên ${p.total} mục`}>
      <p className="m-0"><strong>{p.ok}/{p.total}</strong> mục đạt{p.ready ? ' · sẵn sàng' : ''}</p>
      <ol>
        {p.parts.map((x) => (
          <li key={x.part} className={x.fail ? 'fail' : x.ok === x.total ? 'done' : ''}>
            <span className="pif-part">Phần {x.part}</span>
            <span className="small">{PART_VI[x.part]}</span>
            <span className="pif-bar" aria-hidden><span style={{ width: `${x.total ? (x.ok / x.total) * 100 : 0}%` }} /></span>
            <span className="small mono">{x.ok}/{x.total}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

/** Danh mục kiểm tra mức sẵn sàng: không đạt trước, rồi thiếu, rồi đạt */
export function PifChecklist({ rules }: { rules: Rule[] }) {
  const order: Status[] = ['fail', 'missing', 'ok']
  const sorted = [...rules].sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status) || a.no - b.no)
  return (
    <ul className="pif-rules">
      {sorted.map((r) => (
        <li key={r.no} className={`pif-rule ${CLS[r.status]}`}>
          <span className={`verdict ${CLS[r.status]}`}><span aria-hidden>{GLYPH[r.status]}</span> {STATUS_VI[r.status]}</span>
          <div>
            <strong>{r.title}</strong> <span className="muted small">· Phần {r.part}</span>
            <div className="small">{r.detail}</div>
            {r.fix && <Link className="small" href={r.fix.href}>{r.fix.label} →</Link>}
          </div>
        </li>
      ))}
    </ul>
  )
}
