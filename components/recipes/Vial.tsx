import { useId } from 'react'
import { layerName, type Layer, type VialShape } from '@/lib/vial'

/** Phần thân chứa chất, theo khung 120 × 160 */
const BODY: Record<VialShape, { x: number; y: number; w: number; h: number; r: number }> = {
  jar: { x: 16, y: 74, w: 88, h: 74, r: 16 },
  bottle: { x: 35, y: 48, w: 50, h: 100, r: 12 },
  pump: { x: 31, y: 56, w: 58, h: 92, r: 14 },
  dropper: { x: 33, y: 68, w: 54, h: 80, r: 14 },
  stick: { x: 43, y: 66, w: 34, h: 82, r: 7 },
  tin: { x: 12, y: 96, w: 96, h: 52, r: 12 },
}
const CAP: Record<VialShape, React.ReactNode> = {
  jar: <rect x="20" y="52" width="80" height="19" rx="5" />,
  bottle: <><rect x="50" y="40" width="20" height="8" /><rect x="46" y="14" width="28" height="28" rx="4" /></>,
  pump: <><rect x="50" y="46" width="20" height="10" /><rect x="42" y="36" width="36" height="12" rx="3" /><rect x="57" y="22" width="6" height="16" /><path d="M36 12h34a4 4 0 0 1 4 4v8H44c-4 0-8 2-8 6h-5V17a5 5 0 0 1 5-5Z" /></>,
  dropper: <><rect x="48" y="52" width="24" height="16" /><rect x="44" y="42" width="32" height="16" rx="3" /><path d="M51 43V22a9 9 0 0 1 18 0v21Z" /></>,
  stick: <><path d="M47 60V34c0-6 20-14 26-8v34Z" fill="var(--lop-nen)" /><rect x="45" y="56" width="30" height="11" rx="2" /></>,
  tin: <><rect x="16" y="78" width="88" height="16" rx="5" /><rect x="50" y="70" width="20" height="8" rx="3" /></>,
}

/**
 * Hình lọ của một công thức: các lớp chất xếp theo phần trăm thật. `layers` rỗng (công thức Pro chưa mở khoá) thì lọ kẻ sọc.
 * Hình chỉ để nhận mặt công thức; số liệu luôn có chữ đi kèm ở nơi khác.
 */
export default function Vial({ layers, shape, className }: { layers: Layer[]; shape: VialShape; className?: string }) {
  const id = useId()
  const b = BODY[shape]
  const inner = { x: b.x + 4, y: b.y + 4, w: b.w - 8, h: b.h - 8 }
  // Từ đáy lên; mỗi lớp chừa 1,5 đơn vị để tách khỏi lớp trên
  const rects = layers.map((l, i) => {
    const below = layers.slice(0, i).reduce((n, x) => n + x.part, 0)
    return { key: l.key, y: inner.y + inner.h * (1 - below - l.part), h: inner.h * l.part }
  })
  return (
    <svg viewBox="0 0 120 160" className={`vial${className ? ` ${className}` : ''}`} aria-hidden="true">
      <defs>
        <clipPath id={`${id}c`}><rect x={inner.x} y={inner.y} width={inner.w} height={inner.h} rx={b.r - 4} /></clipPath>
        <pattern id={`${id}s`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="8" className="vial-stripe" /></pattern>
      </defs>
      <ellipse cx="60" cy="150" rx={b.w / 2 + 6} ry="4.5" className="vial-shadow" />
      <g className="vial-cap">{CAP[shape]}</g>
      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={b.r} className="vial-glass" />
      <g clipPath={`url(#${id}c)`}>
        {rects.length
          ? rects.map((r, i) => <rect key={r.key} x={inner.x} y={r.y + (i < rects.length - 1 ? 1.5 : 0)} width={inner.w} height={Math.max(1, r.h - (i < rects.length - 1 ? 1.5 : 0))} fill={`var(--lop-${r.key})`} />)
          : <rect x={inner.x} y={inner.y} width={inner.w} height={inner.h} fill={`url(#${id}s)`} />}
        <rect x={inner.x + inner.w * 0.12} y={inner.y} width={Math.max(3, inner.w * 0.09)} height={inner.h} className="vial-light" />
      </g>
    </svg>
  )
}

const vn = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 1 })

/** Tên và phần trăm từng lớp, từ miệng lọ xuống đáy như trong hình */
export function VialKey({ layers }: { layers: Layer[] }) {
  return (
    <ul className="vial-key">
      {[...layers].reverse().map((l) => (
        <li key={l.key}><i style={{ background: `var(--lop-${l.key})` }} aria-hidden="true" /><span>{layerName(l.key)}</span><strong>{vn(l.pct)}%</strong></li>
      ))}
    </ul>
  )
}
