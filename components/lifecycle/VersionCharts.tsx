'use client'

import { Chart, Swatch } from '@/components/lab/charts'

export type FeedbackPoint = { version: number; ratings: number; makes: number; stars: number | null; feel: number | null; stability: number | null }

const SERIES = [
  { key: 'stars', label: 'Điểm chung', cls: 's1' },
  { key: 'feel', label: 'Cảm giác trên da', cls: 's2' },
  { key: 'stability', label: 'Độ ổn định', cls: 's3' },
] as const
const vn = (x: number) => x.toLocaleString('vi-VN', { maximumFractionDigits: 1 })

/** Cột nhóm: điểm trung bình 1–5 của từng phiên bản theo ba tiêu chí; phiên bản chưa có đánh giá để trống. */
export function FeedbackChart({ points }: { points: FeedbackPoint[] }) {
  const W = 640, H = 220, L = 34, R = 8, T = 10, B = 40
  const gw = (W - L - R) / points.length
  const bw = Math.min(26, (gw - 16) / SERIES.length)
  const y = (v: number) => T + (H - T - B) * (1 - v / 5)
  return (
    <Chart
      title="Phản hồi cộng đồng theo phiên bản"
      sub="Điểm trung bình 1–5 từ đánh giá đang hiển thị. Phiên bản chưa có đánh giá để trống, không tính là 0."
      legend={SERIES.map((s) => <span key={s.key}><Swatch cls={s.cls} /> {s.label}</span>)}
      table={
        <table className="small">
          <thead><tr><th>Phiên bản</th><th className="num">Đánh giá</th><th className="num">Lượt làm</th>{SERIES.map((s) => <th key={s.key} className="num">{s.label}</th>)}</tr></thead>
          <tbody>{points.map((p) => (
            <tr key={p.version}><td>v{p.version}</td><td className="num">{p.ratings}</td><td className="num">{p.makes}</td>{SERIES.map((s) => <td key={s.key} className="num">{p[s.key] == null ? '–' : vn(p[s.key]!)}</td>)}</tr>
          ))}</tbody>
        </table>
      }
    >
      {(tip) => (
        <svg viewBox={`0 0 ${W} ${H}`} className="viz-svg" role="img" aria-label="Biểu đồ cột điểm đánh giá theo phiên bản">
          {[1, 2, 3, 4, 5].map((v) => (
            <g key={v}>
              <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="viz-gridline" />
              <text x={L - 6} y={y(v) + 4} textAnchor="end" className="viz-tick">{v}</text>
            </g>
          ))}
          <line x1={L} x2={W - R} y1={y(0)} y2={y(0)} className="viz-axisline" />
          {points.map((p, i) => {
            const cx = L + gw * i + gw / 2
            const x0 = cx - (bw * SERIES.length + 2 * (SERIES.length - 1)) / 2
            return (
              <g key={p.version}>
                {SERIES.map((s, k) => {
                  const v = p[s.key]
                  if (v == null) return null
                  const x = x0 + k * (bw + 2)
                  const h = y(0) - y(v)
                  return (
                    <path key={s.key} className={`viz-bar ${s.cls}`}
                      d={`M${x},${y(0)} v${-(h - 4)} q0,-4 4,-4 h${bw - 8} q4,0 4,4 v${h - 4} z`}
                      {...tip.on(<><strong>v{p.version} · {s.label}</strong><br />{vn(v)}/5 từ {p.ratings} đánh giá</>)} />
                  )
                })}
                {p.ratings === 0 && <text x={cx} y={y(0) - 8} textAnchor="middle" className="viz-tick">chưa có đánh giá</text>}
                <text x={cx} y={H - B + 16} textAnchor="middle" className="viz-label">v{p.version}</text>
                <text x={cx} y={H - B + 31} textAnchor="middle" className="viz-tick">{p.ratings} đánh giá · {p.makes} mẻ</text>
              </g>
            )
          })}
        </svg>
      )}
    </Chart>
  )
}
