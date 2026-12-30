'use client'

import Empty from '@/components/Empty'
import Link from '@/components/Link'
import { Chart, Swatch } from '@/components/lab/charts'
import type { TraitNeed } from '@/lib/ingredient-match'
import { SIGNAL, signalText, type IngSignal } from '@/lib/feedback-insight'
import Icon from '@/components/Icon'

const signed = (x: number) => (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x).toLocaleString('vi-VN', { maximumFractionDigits: 1 })

/** Thanh phân kỳ: đặc tính da cần (xanh, phải) và nên tránh (đỏ, trái) theo hồ sơ */
export function NeedsChart({ needs, who }: { needs: TraitNeed[]; who: string }) {
  const maxAbs = Math.max(1, ...needs.map((n) => Math.abs(n.weight)))
  return (
    <Chart
      title="Da bạn cần gì, nên tránh gì"
      sub={<>Trọng số đặc tính cho {who}: theo loại da, pha với da nhạy cảm theo độ nhạy, cộng 4 khi đặc tính giúp vấn đề da bạn chọn.</>}
      legend={<><span><Swatch cls="pos" /> Nên có</span><span><Swatch cls="neg" /> Nên tránh</span><span><span className="need">●</span> Giúp vấn đề da bạn chọn</span></>}
      table={
        <table className="small">
          <thead><tr><th>Đặc tính</th><th className="num">Trọng số</th><th>Giúp vấn đề da</th></tr></thead>
          <tbody>{needs.map((n) => <tr key={n.code}><td>{n.label}</td><td className="num">{signed(n.weight)}</td><td>{n.concerns.join(', ') || <Empty />}</td></tr>)}</tbody>
        </table>
      }
    >
      {(tip) => (
        <div className="dbars">
          {needs.map((n) => (
            <div key={n.code} className="dbar-row" {...tip.on(<><strong>{n.label}: {signed(n.weight)}</strong>{n.concerns.length > 0 && <div>Giúp: {n.concerns.join(', ')}</div>}</>)}>
              <span className="dbar-label">{n.label}{n.concerns.length > 0 && <span className="need" title="Giúp vấn đề da bạn chọn"> ●</span>}</span>
              <span className="dbar-track">
                <span className="dbar-axis" aria-hidden />
                <span className={`dbar-fill ${n.weight > 0 ? 'pos' : 'neg'}`}
                  style={n.weight > 0 ? { left: '50%', width: `${(n.weight / maxAbs) * 50}%` } : { right: '50%', width: `${(-n.weight / maxAbs) * 50}%` }} />
              </span>
              <span className="dbar-value">{signed(n.weight)}</span>
            </div>
          ))}
        </div>
      )}
    </Chart>
  )
}

/** Thanh phân kỳ: số công thức không hợp (trái) và hợp (phải) có chứa từng nguyên liệu */
export function FeedbackChart({ rows }: { rows: IngSignal[] }) {
  const max = Math.max(1, ...rows.map((r) => Math.max(r.bad, r.good)))
  return (
    <Chart
      title="Nguyên liệu trong công thức bạn đã thử"
      sub="Mỗi thanh đếm số công thức có nguyên liệu đó: bên trái là công thức bạn thấy không hợp, bên phải là công thức hợp. Nhãn bên cạnh tên là mức nghi ngờ."
      legend={<><span><Swatch cls="neg" /> Công thức không hợp</span><span><Swatch cls="pos" /> Công thức hợp</span></>}
      table={
        <table className="small">
          <thead><tr><th>Nguyên liệu</th><th>Nhận định</th><th className="num">Không hợp</th><th className="num">Hợp</th><th>Chi tiết</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id}><td>{r.name}</td><td><Icon name={SIGNAL[r.signal].icon} /> {SIGNAL[r.signal].label}</td><td className="num">{r.bad}</td><td className="num">{r.good}</td><td>{signalText(r)}</td></tr>
          ))}</tbody>
        </table>
      }
    >
      {(tip) => (
        <div className="dbars fb-bars">
          {rows.map((r) => (
            <div key={r.id} className="dbar-row" {...tip.on(
              <>
                <strong>{r.name}</strong> · {SIGNAL[r.signal].label}
                <div>{signalText(r)}</div>
                {r.badTitles.length > 0 && <div>Không hợp: {r.badTitles.join(', ')}</div>}
                {r.goodTitles.length > 0 && <div>Hợp: {r.goodTitles.join(', ')}</div>}
              </>,
            )}>
              <span className="dbar-label">
                <span className={`fb-sig fb-${r.signal}`}><Icon name={SIGNAL[r.signal].icon} /><span className="sr-only">{SIGNAL[r.signal].label}: </span></span>{' '}
                <Link href={`/ingredients/${r.id}`}>{r.name}</Link>
              </span>
              <span className="dbar-track">
                <span className="dbar-axis" aria-hidden />
                {r.bad > 0 && <span className="dbar-fill neg" style={{ right: '50%', width: `${(r.bad / max) * 50}%` }} />}
                {r.good > 0 && <span className="dbar-fill pos" style={{ left: '50%', width: `${(r.good / max) * 50}%` }} />}
              </span>
              <span className="dbar-value">{r.bad} · {r.good}</span>
            </div>
          ))}
        </div>
      )}
    </Chart>
  )
}
