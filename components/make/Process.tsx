'use client'

import Link from '@/components/Link'
import { useState } from 'react'
import type { Flow, FlowPhase, TempProfile } from '@/lib/process'
import EquipIcon from './EquipIcon'

const KIND: Record<FlowPhase['kind'], { label: string; cls: string }> = {
  heated: { label: 'Đun nóng', cls: 'k-heated' },
  cold: { label: 'Không đun', cls: 'k-cold' },
  cool: { label: 'Pha nguội', cls: 'k-cool' },
}
const vn = (x: number) => x.toLocaleString('vi-VN', { maximumFractionDigits: 1 })
const range = (t: [number, number]) => (t[0] === t[1] ? `${t[0]} °C` : `${t[0]}–${t[1]} °C`)

function Stage({ icon, title, sub, href }: { icon: string; title: string; sub?: string; href?: string }) {
  const body = (
    <>
      <EquipIcon id={icon} size={32} />
      <span><strong>{title}</strong>{sub && <span className="muted small"> · {sub}</span>}</span>
    </>
  )
  return href ? <Link className="flow-step" href={href}>{body}</Link> : <div className="flow-step">{body}</div>
}

function PhaseCard({ p }: { p: FlowPhase }) {
  return (
    <div className={`flow-phase ${KIND[p.kind].cls}`}>
      <div className="flow-phase-head">
        <span className="flow-code">{p.code}</span>
        <span className="flow-kind">{KIND[p.kind].label}{p.temp && p.kind !== 'cool' ? ` · ${range(p.temp)}` : p.kind === 'cool' ? ` · dưới ${p.temp ? p.temp[1] : 40} °C` : ''}</span>
      </div>
      <div className="small">{p.name}</div>
      <div className="muted tiny">{p.count} nguyên liệu · {vn(p.pct)}%</div>
    </div>
  )
}

/** Sơ đồ thứ tự chế tạo: chuẩn bị → các pha (song song) → gộp → pha nguội → pH → đóng chai */
export function ProcessMap({ flow }: { flow: Flow }) {
  const main = flow.phases.filter((p) => p.kind !== 'cool')
  const cool = flow.phases.filter((p) => p.kind === 'cool')
  const T = (id: string) => `/equipment#${id}`
  return (
    <div className="flow" aria-label="Sơ đồ thứ tự chế tạo">
      <div className="flow-legend small">
        {(['heated', 'cold', 'cool'] as const).filter((k) => flow.phases.some((p) => p.kind === k)).map((k) => (
          <span key={k}><span className={`flow-swatch ${KIND[k].cls}`} aria-hidden /> {KIND[k].label}</span>
        ))}
      </div>
      <ol className="flow-list">
        <li><Stage icon="t_sanitize" title="Vệ sinh, sát khuẩn" sub="cồn 70%, găng tay" href={T('t_sanitize')} /></li>
        <li><Stage icon="t_weigh" title="Cân từng pha vào cốc riêng" sub={`${flow.phases.length} cốc`} href={T('t_weigh')} /></li>
        {main.length > 0 && (
          <li>
            {main.length > 1 && <div className="flow-note tiny">{flow.heated && main.every((p) => p.kind === 'heated') ? 'Đun song song, cùng nhiệt độ' : 'Chuẩn bị song song'}</div>}
            <div className="flow-parallel">{main.map((p) => <PhaseCard key={p.code} p={p} />)}</div>
          </li>
        )}
        {flow.heated && flow.hold != null && <li><Stage icon="t_heat" title={`Giữ nhiệt ${flow.hold} phút`} sub="nồi cách thuỷ, nhiệt kế" href={T('t_heat')} /></li>}
        {main.length > 1 && (
          flow.emulsify
            ? <li><Stage icon="t_emulsify" title="Gộp pha và nhũ hoá" sub={`đổ ${main.slice(1).map((p) => p.code).join(', ')} vào ${main[0].code}, xay 1–3 phút`} href={T('t_emulsify')} /></li>
            : <li><Stage icon="eq_spatula" title="Gộp các pha" sub="khuấy đều" /></li>
        )}
        {cool.length > 0 && (
          <li>
            <Stage icon="t_cool" title={`Khuấy nhẹ, chờ dưới ${cool[0].temp ? cool[0].temp[1] : 40} °C`} sub="đo nhiệt trong cốc" href={T('t_cool')} />
            <div className="flow-parallel">{cool.map((p) => <PhaseCard key={p.code} p={p} />)}</div>
          </li>
        )}
        {flow.needsPh && <li><Stage icon="t_ph" title={flow.ph ? `Đo và chỉnh pH về ${flow.ph[0] === flow.ph[1] ? vn(flow.ph[0]) : `${vn(flow.ph[0])}–${vn(flow.ph[1])}`}` : 'Đo pH'} sub="bút đo pH, pipet" href={T('t_ph')} /></li>}
        <li><Stage icon="t_pack" title="Cân lại, đóng chai, ghi nhãn" href={T('t_pack')} /></li>
        <li><Stage icon="t_test" title="Thử trên da 24–48 giờ, theo dõi 2–4 tuần" href={T('t_test')} /></li>
      </ol>
    </div>
  )
}

/** Đường nhiệt độ ước lượng theo thời gian, có vạch 40 °C và các mốc thao tác */
export function TempChart({ p }: { p: TempProfile }) {
  const [hover, setHover] = useState<number | null>(null)
  const W = 640
  const H = 240
  const L = 40
  const R = 12
  const Tp = 14
  const B = 46
  const yMax = Math.ceil((p.target + 5) / 10) * 10
  const x = (t: number) => L + (t / p.total) * (W - L - R)
  const y = (c: number) => Tp + (1 - (c - 20) / (yMax - 20)) * (H - Tp - B)
  const line = p.points.map((q, i) => `${i ? 'L' : 'M'}${x(q.t).toFixed(1)},${y(q.c).toFixed(1)}`).join(' ')
  const yTicks = [20, 40, 60, yMax >= 80 ? 80 : yMax].filter((v, i, a) => a.indexOf(v) === i)
  const xStep = p.total > 60 ? 15 : 10
  const xTicks = Array.from({ length: Math.floor(p.total / xStep) + 1 }, (_, i) => i * xStep)
  const near = hover == null ? null : p.points.reduce((a, b) => (Math.abs(b.t - hover) < Math.abs(a.t - hover) ? b : a))
  const onMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - box.left) / box.width) * W
    setHover(Math.max(0, Math.min(p.total, ((px - L) / (W - L - R)) * p.total)))
  }
  return (
    <figure className="temp-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Đường nhiệt độ ước lượng: đun lên ${p.target} °C rồi nguội dần, thêm pha nguội dưới 40 °C`}
        onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
        {yTicks.map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="tc-grid" />
            <text x={L - 6} y={y(v) + 4} className="tc-tick" textAnchor="end">{v}°</text>
          </g>
        ))}
        {xTicks.map((v) => <text key={v} x={x(v)} y={H - B + 16} className="tc-tick" textAnchor="middle">{v}′</text>)}
        <rect x={L} width={W - L - R} y={y(p.addAt)} height={y(20) - y(p.addAt)} className="tc-safe" />
        <line x1={L} x2={W - R} y1={y(p.addAt)} y2={y(p.addAt)} className="tc-40" />
        <text x={L + 6} y={y(p.addAt) - 6} className="tc-label">{p.addAt} °C: thêm pha nguội dưới vạch này</text>
        {p.spans.map((s) => (
          <g key={s.label}>
            <line x1={x(s.from) + 2} x2={x(s.to) - 2} y1={H - 18} y2={H - 18} className="tc-span" />
            <text x={(x(s.from) + x(s.to)) / 2} y={H - 4} className="tc-tick" textAnchor="middle">{s.label}</text>
          </g>
        ))}
        <path d={line} className="tc-line" />
        {p.marks.map((m) => (
          <g key={m.label}>
            <circle cx={x(m.t)} cy={y(m.c)} r={5} className="tc-dot" />
            <text x={x(m.t) + 8} y={m.c <= p.addAt + 5 ? y(m.c) + 18 : y(m.c) - 8} className="tc-label">{m.label}</text>
          </g>
        ))}
        {near && (
          <g className="tc-hover">
            <line x1={x(near.t)} x2={x(near.t)} y1={Tp} y2={H - B} />
            <circle cx={x(near.t)} cy={y(near.c)} r={5} />
          </g>
        )}
      </svg>
      {near && (
        <div className="viz-tip" style={{ left: `${(x(near.t) / W) * 100}%`, top: `${(y(near.c) / H) * 100}%` }} role="tooltip">
          Phút {Math.round(near.t)}: khoảng <strong>{vn(near.c)} °C</strong>
        </div>
      )}
      <figcaption className="muted small">
        Ước lượng cho mẻ 100–200 g trong nồi cách thuỷ, khuấy nguội trong chậu nước mát. Mẻ lớn hơn nguội chậm hơn: luôn đo nhiệt độ thật trong cốc.
      </figcaption>
      <details className="viz-table small">
        <summary className="link-btn">Xem dạng bảng</summary>
        <table className="compare-table">
          <thead><tr><th>Giai đoạn</th><th className="num">Từ phút</th><th className="num">Đến phút</th></tr></thead>
          <tbody>{p.spans.map((s) => <tr key={s.label}><td>{s.label}</td><td className="num">{Math.round(s.from)}</td><td className="num">{Math.round(s.to)}</td></tr>)}
            {p.marks.map((m) => <tr key={m.label}><td>{m.label} ({vn(m.c)} °C)</td><td className="num">{Math.round(m.t)}</td><td /></tr>)}</tbody>
        </table>
      </details>
    </figure>
  )
}
