'use client'

import Empty from '@/components/Empty'
import { useLayoutEffect, useRef, useState } from 'react'
import { Chart, Swatch } from '@/components/lab/charts'
import { PERM, permeationLayout } from '@/lib/chart-labels'
import type { Absorption, Part, SensoryKey, Structure } from '@/lib/optimize'
import Icon from '@/components/Icon'

const vn = (x: number, d = 1) => x.toLocaleString('vi-VN', { maximumFractionDigits: d })

export type SensoryRow = { key: SensoryKey; label: string; hint: string; value: number; target: [number, number] | null; drivers: string[]; after?: number; shifted?: boolean; shiftNote?: string; parts?: Part[] }

const status = (v: number, t: [number, number] | null) =>
  !t ? { cls: 'st-info', icon: 'remove' as const, text: 'tham khảo' } : v > t[1] ? { cls: 'st-warn', icon: 'arrow_upward' as const, text: 'cao hơn mục tiêu' } : v < t[0] ? { cls: 'st-warn', icon: 'arrow_downward' as const, text: 'thấp hơn mục tiêu' } : { cls: 'st-ok', icon: 'check' as const, text: 'trong mục tiêu' }

/** Biểu đồ đạn: giá trị ước lượng 0–10, dải mục tiêu tô nền; có thêm vạch "sau khi sửa" nếu chọn gợi ý */
export function SensoryChart({ rows, goalLabel, afterLabel, notes = [] }: { rows: SensoryRow[]; goalLabel: string; afterLabel?: string; notes?: string[] }) {
  const at = (v: number) => `${(v / 10) * 100}%`
  return (
    <Chart
      id="cam-giac"
      title="Cảm giác trên da (ước lượng)"
      sub={<>Thang 0–10 tính từ tỷ lệ và đặc tính từng nguyên liệu. Dải nền là khoảng mong muốn cho: {goalLabel}.{notes.length > 0 && <> Dòng có dấu * đã dịch theo điều kiện bạn chọn.</>}</>}
      legend={<>
        <span><Swatch cls="s1" /> Công thức hiện tại, chia theo nguyên liệu</span>
        <span><Swatch cls="window" /> Khoảng mong muốn</span>
        {afterLabel && <span><Swatch cls="after" /> {afterLabel}</span>}
      </>}
      table={
        <table className="small">
          <thead><tr><th>Đặc tính</th><th className="num">Hiện tại</th>{afterLabel && <th className="num">Sau khi sửa</th>}<th>Mục tiêu</th><th>Do</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.key}><td>{r.label}{r.shiftNote && <span className="muted" title={r.shiftNote}> *</span>}</td><td className="num">{vn(r.value)}</td>{afterLabel && <td className="num">{r.after == null ? '–' : vn(r.after)}</td>}<td>{r.target ? `${r.target[0]}–${r.target[1]}` : '–'}</td><td>{r.parts?.length ? r.parts.map((p) => `${p.name} ${vn(p.value)}`).join(', ') : r.drivers.join(', ') || '–'}</td></tr>
          ))}</tbody>
        </table>
      }
    >
      {(tip) => (
        <div className="sense-rows">
          {rows.map((r) => {
            const s = status(r.value, r.target)
            return (
              <div key={r.key} className="sense-row" {...tip.on(<><strong>{r.label}: {vn(r.value)}/10</strong>{r.target && <><br />Mục tiêu {r.target[0]}–{r.target[1]}</>}{r.after != null && <><br />Sau khi sửa: {vn(r.after)}</>}{r.parts && r.parts.length > 0 ? <><br />Do: {r.parts.map((p) => `${p.name} ${vn(p.value)}`).join(', ')}</> : r.drivers.length > 0 ? <><br />Do: {r.drivers.join(', ')}</> : null}</>)}>
                <div className="sense-label"><strong className="small">{r.label}{r.shiftNote && <span className="muted" title={r.shiftNote}> *</span>}</strong><span className="tiny muted">{r.hint}</span></div>
                <div className="bullet-track sense-track">
                  {r.target && <span className="sense-band" style={{ left: at(r.target[0]), width: `calc(${at(r.target[1])} - ${at(r.target[0])})` }} />}
                  {r.parts && r.parts.length > 0 ? (
                    <span className="sense-stack" style={{ width: at(Math.max(0.15, r.value)) }}>
                      {r.parts.map((p, i) => (
                        <span
                          key={p.id}
                          className={`sense-seg c${(i % 6) + 1}`}
                          style={{ width: `${(p.value / r.value) * 100}%` }}
                          {...tip.on(<><strong>{p.name}</strong><br />{r.label}: {vn(p.value)}/10 trong tổng {vn(r.value)}</>)}
                        />
                      ))}
                    </span>
                  ) : <span className="sense-fill" style={{ width: at(Math.max(0.15, r.value)) }} />}
                  {r.after != null && <span className="sense-after" style={{ left: at(r.after) }} />}
                </div>
                <div className={`sense-val small ${s.cls}`}><span className="mono">{vn(r.value)}</span> <Icon name={s.icon} /> <span className="tiny">{s.text}</span></div>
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

/** Bề ngang thật của chỗ vẽ, để chữ trong hình giữ đúng cỡ trên điện thoại thay vì co lại theo hình */
function useWidth(first: number, min: number) {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(first)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const read = () => { if (el.clientWidth) setWidth(Math.max(min, Math.min(first, el.clientWidth))) }
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [first, min])
  return [ref, width] as const
}

/** Phân tán: khối lượng phân tử (Da) × logP, vùng xanh là khoảng thấm tốt (dưới 500 Da, logP 1–3) */
export function PermeationChart({ actives }: { actives: Absorption[] }) {
  const [box, W] = useWidth(640, 280)
  const { H, L, R, T, B } = PERM
  const shown = actives.filter((a) => a.mw <= 5000)
  const off = actives.filter((a) => a.mw > 5000)
  const { x, y, dots, spots, zone } = permeationLayout(shown, W)
  const unnamed = shown.filter((_, i) => !spots[i])
  return (
    <Chart
      title="Hoạt chất có thấm qua da không?"
      sub="Khối lượng phân tử (trục ngang) và độ ưa dầu logP (trục dọc). Chất qua lớp sừng tốt nhất khi dưới 500 Da và logP khoảng 1–3."
      legend={<><span><Swatch cls="dot" /> Hoạt chất trong công thức</span><span><Swatch cls="window" /> Cửa sổ thấm</span></>}
      table={
        <table className="small">
          <thead><tr><th>Hoạt chất</th><th className="num">%</th><th className="num">MW (Da)</th><th className="num">logP</th><th className="num">log kp (cm/giờ)</th><th className="num">Vào da (0–100)</th><th>Nhóm</th></tr></thead>
          <tbody>{actives.map((a) => (
            <tr key={a.id}><td>{a.name}{a.label && <span className="muted"> ({a.label})</span>}</td><td className="num">{vn(a.pct, 2)}</td><td className="num">{a.mw > 5000 ? '> 100.000' : a.mw}</td><td className="num">{vn(a.logp, 2)}</td><td className="num">{a.logKp == null ? '–' : vn(a.logKp, 2)}</td><td className="num">{a.index ?? <Empty />}</td><td>{ZONE[a.zone]}</td></tr>
          ))}</tbody>
        </table>
      }
    >
      {(tip) => (
        <div ref={box}>
          <svg viewBox={`0 0 ${W} ${H}`} className="viz-svg" role="img" aria-label="Biểu đồ phân tán khối lượng phân tử và logP của hoạt chất">
            <rect x={x(0)} y={y(3)} width={x(500) - x(0)} height={y(1) - y(3)} className="perm-window" />
            <text x={zone.x + zone.w / 2} y={zone.y + PERM.size} textAnchor="middle" className="viz-tick">{PERM.window}</text>
            {[-2, 0, 2, 4, 6].map((v) => (
              <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="viz-gridline" /><text x={L - 6} y={y(v) + 4} textAnchor="end" className="viz-tick">{v}</text></g>
            ))}
            {[0, 250, 500, 750, 1000].map((v) => (
              <g key={v}><line x1={x(v)} x2={x(v)} y1={T} y2={H - B} className={v === 500 ? 'viz-axisline perm-500' : 'viz-gridline'} /><text x={x(v)} y={H - B + 16} textAnchor="middle" className="viz-tick">{v}</text></g>
            ))}
            <text x={(L + W - R) / 2} y={H - 4} textAnchor="middle" className="viz-tick">Khối lượng phân tử (Da)</text>
            <text x={12} y={(T + H - B) / 2} textAnchor="middle" className="viz-tick" transform={`rotate(-90 12 ${(T + H - B) / 2})`}>logP</text>
            {shown.map((a, i) => {
              const { x: cx, y: cy, name, over } = dots[i]
              const spot = spots[i]
              return (
                <g key={a.id} {...tip.on(<><strong>{a.name}</strong><br />{a.mw} Da · logP {vn(a.logp, 2)}{a.logKp != null && <> · log kp {vn(a.logKp, 2)}</>}{a.index != null && <> · vào da {a.index}/100</>}<br />{a.verdict}</>)}>
                  {spot?.line && <line x1={spot.line[0]} y1={spot.line[1]} x2={spot.line[2]} y2={spot.line[3]} className="perm-lead" />}
                  <circle cx={cx} cy={cy} r={PERM.r} className={`perm-dot z-${a.zone}`} />
                  {spot && <text x={spot.box.x + spot.box.w / 2} y={spot.box.y + PERM.size} textAnchor="middle" className="viz-label perm-label">{name}{over && <tspan className="perm-over"> {over}</tspan>}</text>}
                </g>
              )
            })}
          </svg>
          {off.length > 0 && <p className="small muted mb-0">Không vẽ vì quá lớn: {off.map((a) => a.name).join(', ')} (polyme trên 100.000 Da, ở lại bề mặt da).</p>}
          {unnamed.length > 0 && <p className="small muted mb-0">Các chấm nằm sát nhau nên chưa ghi được tên: {unnamed.map((a) => a.name).join(', ')}. Chỉ vào chấm để xem.</p>}
        </div>
      )}
    </Chart>
  )
}

const G_CLS: Record<string, string> = {
  water: 'g-water', oil: 'g-oil', emulsifier: 'g-emul', thickener: 'g-thick',
  humectant: 'g-hum', active: 'g-active', preservative: 'g-pres', other: 'g-other',
}

/**
 * Dải cấu trúc công thức: mỗi nhóm vai trò chiếm bao nhiêu phần trăm, rê vào xem nguyên liệu bên trong.
 * Đây là phần nối giữa bảng thành phần và kết cấu: nhóm nào dày lên thì đặc tính nào đổi theo.
 */
export function StructureChart({ data, links }: { data: Structure; links: { label: string; text: string }[] }) {
  return (
    <Chart
      id="cau-truc"
      title={`Cấu trúc công thức · ${data.form.toLowerCase()}`}
      sub="Mỗi khối là một nhóm vai trò, rộng theo phần trăm trong công thức. Rê chuột để xem nguyên liệu trong nhóm."
      legend={<>{data.groups.map((g) => <span key={g.key}><Swatch cls={G_CLS[g.key]} /> {g.label} {vn(g.pct)}%</span>)}</>}
      table={
        <table className="small">
          <thead><tr><th>Nhóm</th><th className="num">%</th><th>Nguyên liệu</th></tr></thead>
          <tbody>{data.groups.map((g) => (
            <tr key={g.key}><td>{g.label}</td><td className="num">{vn(g.pct)}</td><td>{g.items.map((i) => `${i.name} ${vn(i.pct)}%`).join(', ')}</td></tr>
          ))}</tbody>
        </table>
      }
    >
      {(tip) => (
        <>
          <div className="struct-bar" role="img" aria-label={`Cấu trúc: ${data.groups.map((g) => `${g.label} ${vn(g.pct)}%`).join(', ')}`}>
            {data.groups.map((g) => (
              <span
                key={g.key}
                className={`struct-seg ${G_CLS[g.key]}`}
                style={{ width: `${(g.pct / data.total) * 100}%` }}
                {...tip.on(<><strong>{g.label} {vn(g.pct)}%</strong><br />{g.hint}<br />{g.items.map((i) => `${i.name} ${vn(i.pct)}%`).join(', ')}</>)}
              >
                <span className="struct-text">{g.pct / data.total > 0.07 ? `${vn(g.pct, 0)}%` : ''}</span>
              </span>
            ))}
          </div>
          <ul className="struct-links small">
            {links.map((l) => <li key={l.label}><strong>{l.label}:</strong> {l.text}</li>)}
          </ul>
        </>
      )}
    </Chart>
  )
}
