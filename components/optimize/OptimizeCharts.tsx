'use client'

import { Chart, Swatch } from '@/components/lab/charts'
import type { Absorption, SensoryKey } from '@/lib/optimize'

const vn = (x: number, d = 1) => x.toLocaleString('vi-VN', { maximumFractionDigits: d })

export type SensoryRow = { key: SensoryKey; label: string; hint: string; value: number; target: [number, number] | null; drivers: string[]; after?: number; shifted?: boolean; shiftNote?: string }

const status = (v: number, t: [number, number] | null) =>
  !t ? { cls: 'st-info', icon: '•', text: 'tham khảo' } : v > t[1] ? { cls: 'st-warn', icon: '▲', text: 'cao hơn mục tiêu' } : v < t[0] ? { cls: 'st-warn', icon: '▼', text: 'thấp hơn mục tiêu' } : { cls: 'st-ok', icon: '✓', text: 'trong mục tiêu' }

/** Biểu đồ đạn: giá trị ước lượng 0–10, dải mục tiêu tô nền; có thêm vạch "sau khi sửa" nếu chọn gợi ý */
export function SensoryChart({ rows, goalLabel, afterLabel, notes = [] }: { rows: SensoryRow[]; goalLabel: string; afterLabel?: string; notes?: string[] }) {
  const at = (v: number) => `${(v / 10) * 100}%`
  return (
    <Chart
      id="cam-giac"
      title="Cảm giác trên da (ước lượng)"
      sub={<>Thang 0–10 tính từ tỷ lệ và đặc tính từng nguyên liệu. Dải nền là khoảng mong muốn cho: {goalLabel}.{notes.length > 0 && <> Dòng có dấu * đã dịch theo điều kiện bạn chọn.</>}</>}
      legend={<>
        <span><Swatch cls="s1" /> Công thức hiện tại</span>
        <span><Swatch cls="window" /> Khoảng mong muốn</span>
        {afterLabel && <span><Swatch cls="after" /> {afterLabel}</span>}
      </>}
      table={
        <table className="small">
          <thead><tr><th>Đặc tính</th><th className="num">Hiện tại</th>{afterLabel && <th className="num">Sau khi sửa</th>}<th>Mục tiêu</th><th>Do</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.key}><td>{r.label}{r.shiftNote && <span className="muted" title={r.shiftNote}> *</span>}</td><td className="num">{vn(r.value)}</td>{afterLabel && <td className="num">{r.after == null ? '–' : vn(r.after)}</td>}<td>{r.target ? `${r.target[0]}–${r.target[1]}` : '–'}</td><td>{r.drivers.join(', ') || '–'}</td></tr>
          ))}</tbody>
        </table>
      }
    >
      {(tip) => (
        <div className="sense-rows">
          {rows.map((r) => {
            const s = status(r.value, r.target)
            return (
              <div key={r.key} className="sense-row" {...tip.on(<><strong>{r.label}: {vn(r.value)}/10</strong>{r.target && <><br />Mục tiêu {r.target[0]}–{r.target[1]}</>}{r.after != null && <><br />Sau khi sửa: {vn(r.after)}</>}{r.drivers.length > 0 && <><br />Do: {r.drivers.join(', ')}</>}</>)}>
                <div className="sense-label"><strong className="small">{r.label}{r.shiftNote && <span className="muted" title={r.shiftNote}> *</span>}</strong><span className="tiny muted">{r.hint}</span></div>
                <div className="bullet-track sense-track">
                  {r.target && <span className="sense-band" style={{ left: at(r.target[0]), width: `calc(${at(r.target[1])} - ${at(r.target[0])})` }} />}
                  <span className="sense-fill" style={{ width: at(Math.max(0.15, r.value)) }} />
                  {r.after != null && <span className="sense-after" style={{ left: at(r.after) }} />}
                </div>
                <div className={`sense-val small ${s.cls}`}><span className="mono">{vn(r.value)}</span> <span aria-hidden="true">{s.icon}</span> <span className="tiny">{s.text}</span></div>
              </div>
            )
          })}
          <div className="sense-axis tiny muted" aria-hidden="true"><span style={{ left: '0%' }}>0</span><span style={{ left: '50%' }}>5</span><span style={{ left: '100%' }}>10</span></div>
        </div>
      )}
    </Chart>
  )
}

export const ZONE: Record<Absorption['zone'], string> = {
  window: 'Trong khoảng thấm tốt', hydrophilic: 'Ưa nước', lipophilic: 'Rất ưa dầu',
  large_oil: 'Lớn, ưa dầu', large: 'Lớn, ưa nước', surface: 'Polyme, ở bề mặt',
}

/** Phân tán: khối lượng phân tử (Da) × logP, vùng xanh là khoảng thấm tốt (dưới 500 Da, logP 1–3) */
export function PermeationChart({ actives }: { actives: Absorption[] }) {
  const W = 640, H = 300, L = 44, R = 16, T = 12, B = 40
  const xMax = 1000, yMin = -3, yMax = 6
  const x = (mw: number) => L + (W - L - R) * Math.min(mw, xMax) / xMax
  const y = (lp: number) => T + (H - T - B) * (1 - (Math.max(yMin, Math.min(yMax, lp)) - yMin) / (yMax - yMin))
  const shown = actives.filter((a) => a.mw <= 5000)
  const off = actives.filter((a) => a.mw > 5000)
  return (
    <Chart
      title="Hoạt chất có thấm qua da không?"
      sub="Khối lượng phân tử (trục ngang) và độ ưa dầu logP (trục dọc). Chất qua lớp sừng tốt nhất khi dưới 500 Da và logP khoảng 1–3."
      legend={<><span><Swatch cls="dot" /> Hoạt chất trong công thức</span><span><Swatch cls="window" /> Cửa sổ thấm</span></>}
      table={
        <table className="small">
          <thead><tr><th>Hoạt chất</th><th className="num">%</th><th className="num">MW (Da)</th><th className="num">logP</th><th className="num">log kp (cm/giờ)</th><th className="num">Vào da (0–100)</th><th>Nhóm</th></tr></thead>
          <tbody>{actives.map((a) => (
            <tr key={a.id}><td>{a.name}{a.label && <span className="muted"> ({a.label})</span>}</td><td className="num">{vn(a.pct, 2)}</td><td className="num">{a.mw > 5000 ? '> 100.000' : a.mw}</td><td className="num">{vn(a.logp, 2)}</td><td className="num">{a.logKp == null ? '–' : vn(a.logKp, 2)}</td><td className="num">{a.index ?? '–'}</td><td>{ZONE[a.zone]}</td></tr>
          ))}</tbody>
        </table>
      }
    >
      {(tip) => (
        <>
          <svg viewBox={`0 0 ${W} ${H}`} className="viz-svg" role="img" aria-label="Biểu đồ phân tán khối lượng phân tử và logP của hoạt chất">
            <rect x={x(0)} y={y(3)} width={x(500) - x(0)} height={y(1) - y(3)} className="perm-window" />
            <text x={x(500) - 6} y={y(3) + 14} textAnchor="end" className="viz-tick">khoảng thấm tốt</text>
            {[-2, 0, 2, 4, 6].map((v) => (
              <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="viz-gridline" /><text x={L - 6} y={y(v) + 4} textAnchor="end" className="viz-tick">{v}</text></g>
            ))}
            {[0, 250, 500, 750, 1000].map((v) => (
              <g key={v}><line x1={x(v)} x2={x(v)} y1={T} y2={H - B} className={v === 500 ? 'viz-axisline perm-500' : 'viz-gridline'} /><text x={x(v)} y={H - B + 16} textAnchor="middle" className="viz-tick">{v}</text></g>
            ))}
            <text x={(L + W - R) / 2} y={H - 4} textAnchor="middle" className="viz-tick">Khối lượng phân tử (Da)</text>
            <text x={12} y={(T + H - B) / 2} textAnchor="middle" className="viz-tick" transform={`rotate(-90 12 ${(T + H - B) / 2})`}>logP</text>
            {shown.map((a, i) => {
              const cx = x(a.mw), cy = y(a.logp)
              const clipped = a.logp > yMax
              return (
                <g key={a.id} {...tip.on(<><strong>{a.name}</strong><br />{a.mw} Da · logP {vn(a.logp, 2)}{a.logKp != null && <> · log kp {vn(a.logKp, 2)}</>}{a.index != null && <> · vào da {a.index}/100</>}<br />{a.verdict}</>)}>
                  <circle cx={cx} cy={cy} r={6} className={`perm-dot z-${a.zone}`} />
                  {clipped && <text x={cx} y={cy - 9} textAnchor="middle" className="viz-tick">↑ {vn(a.logp, 1)}</text>}
                  <text x={cx + 9} y={clipped ? cy + 16 : cy + (i % 2 ? 14 : -6)} className="viz-label perm-label">{a.name}</text>
                </g>
              )
            })}
          </svg>
          {off.length > 0 && <p className="small muted mb-0">Không vẽ vì quá lớn: {off.map((a) => a.name).join(', ')} (polyme trên 100.000 Da, ở lại bề mặt da).</p>}
        </>
      )}
    </Chart>
  )
}
