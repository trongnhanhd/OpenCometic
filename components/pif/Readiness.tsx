import type { ReactNode } from 'react'
import Link from '@/components/Link'
import Icon, { type IconName } from '@/components/Icon'
import { PART_VI, STATUS_VI, progress, type Rule, type Status } from '@/lib/pif'

const CLS: Record<Status, string> = { ok: 'pass', missing: 'warn', fail: 'fail' }
const MARK: Record<Status, IconName> = { ok: 'check', missing: 'radio_button_unchecked', fail: 'close' }

const ORDER: Status[] = ['fail', 'missing', 'ok']
const sortRules = (rules: Rule[]) => [...rules].sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || a.no - b.no)

/** Thanh tiến độ theo bốn phần PIF */
export function PifProgress({ rules }: { rules: Rule[] }) {
  const p = progress(rules)
  return (
    <div className="pif-progress" aria-label={`Đạt ${p.ok} trên ${p.total} mục`}>
      <p className="m-0"><strong>{p.ok}/{p.total}</strong> mục đạt{p.ready ? ' · sẵn sàng' : ''}</p>
      <ol>
        {p.parts.map((x) => {
          const first = sortRules(rules).find((r) => r.part === x.part && r.status !== 'ok')
          const body = (
            <>
              <span className="pif-part">Phần {x.part}</span>
              <span className="small">{PART_VI[x.part]}</span>
              <span className="pif-bar" aria-hidden><span style={{ width: `${x.total ? (x.ok / x.total) * 100 : 0}%` }} /></span>
              <span className="small mono">{x.ok}/{x.total}{first && <span className="pif-todo"> · xem mục còn thiếu</span>}</span>
            </>
          )
          return (
            <li key={x.part} className={x.fail ? 'fail' : x.ok === x.total ? 'done' : ''}>
              {first ? <a href={`#muc-${first.no}`}>{body}</a> : body}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

/**
 * Danh mục kiểm tra mức sẵn sàng: không đạt trước, rồi thiếu, rồi đạt.
 * panel: bảng bổ sung của từng mục chưa đạt, bấm cả dòng để mở. action: nút dưới dòng khi chưa có hồ sơ để điền.
 */
export function PifChecklist({ rules, panel, action, booked }: { rules: Rule[]; /** nhãn ngày hẹn của mục, ví dụ "Hẹn 5/1" */ booked?: (r: Rule) => string | undefined; panel?: (r: Rule) => ReactNode; action?: (r: Rule) => ReactNode }) {
  return (
    <ul className="pif-rules">
      {sortRules(rules).map((r) => {
        const open = r.status !== 'ok'
        const badge = <span className={`verdict ${CLS[r.status]}`}><Icon name={MARK[r.status]} /> {STATUS_VI[r.status]}</span>
        const text = (
          <>
            <strong>{r.title}</strong> <span className="muted small">· Phần {r.part}</span>
            {open && booked?.(r) && <> <span className="chip"><Icon name="history" /> {booked(r)}</span></>}
            <span className="small block">{r.detail}</span>
          </>
        )
        return open && panel ? (
          <li key={r.no} id={`muc-${r.no}`} className={`pif-rule-box ${CLS[r.status]}`}>
            <details>
              <summary className="pif-rule">{badge}<span>{text}</span><span className="pif-add">{r.status === 'fail' ? 'Sửa' : 'Bổ sung'}</span></summary>
              <div className="pif-panel stack">{panel(r)}</div>
            </details>
          </li>
        ) : (
          <li key={r.no} id={open ? `muc-${r.no}` : undefined} className={`pif-rule ${CLS[r.status]}`}>
            {badge}
            <div>{text}</div>
            {(r.fix || (open && action)) && (
              <div className="pif-acts">
                {open && action?.(r)}
                {r.fix && <Link className="btn secondary small" href={r.fix.href}>{r.fix.label}</Link>}
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
