import type { SampleCode } from '@/lib/stability'

/** Màu cố định theo lọ (theo lọ, không theo thứ hạng): R, C, H, F, L */
export const SAMPLE_COLOR: Record<SampleCode, string> = { R: 'var(--series-1)', C: 'var(--series-2)', H: 'var(--series-3)', F: 'var(--series-4)', L: 'var(--series-5)' }

type Series = { code: SampleCode; name: string; points: { day: number; value: number }[] }

/**
 * Biểu đồ đường theo ngày cho từng lọ (một trục, một đại lượng). Gói Pro.
 * Chú giải luôn có; nhãn trực tiếp ở cuối mỗi đường. Rê chuột lên điểm để xem giá trị.
 */
export default function StabChart({ title, unit, series, digits = 2 }: { title: string; unit: string; series: Series[]; digits?: number }) {
  const data = series.filter((s) => s.points.length)
  if (!data.length) return null
  const W = 560
  const H = 200
  const pad = { l: 44, r: 64, t: 12, b: 28 }
  const all = data.flatMap((s) => s.points)
  const maxDay = Math.max(7, ...all.map((p) => p.day))
  let lo = Math.min(...all.map((p) => p.value))
  let hi = Math.max(...all.map((p) => p.value))
  const span = Math.max(hi - lo, unit === 'pH' ? 1 : 2)
  lo = lo - span * 0.15
  hi = hi + span * 0.15
  const x = (d: number) => pad.l + (d / maxDay) * (W - pad.l - pad.r)
  const y = (v: number) => pad.t + (1 - (v - lo) / (hi - lo)) * (H - pad.t - pad.b)
  const ticks = Array.from({ length: 4 }, (_, i) => lo + ((hi - lo) * i) / 3)
  const fmt = (v: number) => v.toLocaleString('vi-VN', { maximumFractionDigits: digits })
  const dayTicks = [0, ...[7, 14, 28, 56, 84].filter((d) => d <= maxDay)]
  return (
    <figure className="stab-chart viz-root">
      <figcaption className="small"><strong>{title}</strong></figcaption>
      <ul className="stab-legend small" aria-label="Chú giải">
        {data.map((s) => <li key={s.code}><span className="swatch" style={{ background: SAMPLE_COLOR[s.code] }} />{s.code} · {s.name}</li>)}
      </ul>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title} theo ngày`}>
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} className="grid" />
            <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" className="tick">{fmt(t)}</text>
          </g>
        ))}
        {dayTicks.map((d) => <text key={d} x={x(d)} y={H - 8} textAnchor="middle" className="tick">{d === 0 ? 'ngày 0' : d}</text>)}
        {data.map((s) => {
          const pts = [...s.points].sort((a, b) => a.day - b.day)
          const last = pts[pts.length - 1]
          return (
            <g key={s.code}>
              {pts.length > 1 && <polyline points={pts.map((p) => `${x(p.day)},${y(p.value)}`).join(' ')} fill="none" stroke={SAMPLE_COLOR[s.code]} strokeWidth={2} strokeLinejoin="round" />}
              {pts.map((p) => (
                <g key={p.day} className="pt">
                  <circle cx={x(p.day)} cy={y(p.value)} r={12} fill="transparent" />
                  <circle cx={x(p.day)} cy={y(p.value)} r={4} fill={SAMPLE_COLOR[s.code]} stroke="var(--card)" strokeWidth={2} />
                  <title>{`Lọ ${s.code}, ngày ${p.day}: ${fmt(p.value)} ${unit}`}</title>
                </g>
              ))}
              <text x={x(last.day) + 8} y={y(last.value) + 4} className="end-label">{s.code} {fmt(last.value)}</text>
            </g>
          )
        })}
      </svg>
      <table className="sr-only">
        <caption>{title}</caption>
        <thead><tr><th>Lọ</th><th>Ngày</th><th>{unit}</th></tr></thead>
        <tbody>{data.flatMap((s) => s.points.map((p) => <tr key={s.code + p.day}><td>{s.code}</td><td>{p.day}</td><td>{fmt(p.value)}</td></tr>))}</tbody>
      </table>
    </figure>
  )
}
