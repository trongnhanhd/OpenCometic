import { useId } from 'react'
import { PLANT_SPRITE, topFirst } from '@/lib/plants'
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

/** Vị trí từng cây sau lọ: góc nghiêng, độ lớn, lật ngang. Lọ thấp chừa được chỗ cho cây ở giữa. */
type Spot = { turn: number; size: number; flip?: boolean }
const SPOTS: Record<'one' | 'two' | 'low' | 'tall', Spot[]> = {
  one: [{ turn: -31, size: 1.2 }, { turn: 34, size: 1.02, flip: true }],
  two: [{ turn: -31, size: 1.2 }, { turn: 32, size: 1.14 }],
  low: [{ turn: 1, size: 1.18 }, { turn: 40, size: 1.12 }, { turn: -40, size: 1.12 }],
  tall: [{ turn: -29, size: 1.2 }, { turn: 30, size: 1.14 }, { turn: 58, size: 0.8 }],
}

/**
 * Hình lọ của một công thức: các lớp chất xếp theo phần trăm thật. `layers` rỗng (công thức Pro chưa mở khoá) thì lọ kẻ sọc.
 * `plants` là các cây có trong công thức (lib/plants.ts), vẽ như bó hoa đứng sau lọ.
 * Hình chỉ để nhận mặt công thức; số liệu luôn có chữ đi kèm ở nơi khác.
 */
export default function Vial({ layers, shape, plants, className }: { layers: Layer[]; shape: VialShape; plants?: string[]; className?: string }) {
  const id = useId()
  const b = BODY[shape]
  const inner = { x: b.x + 4, y: b.y + 4, w: b.w - 8, h: b.h - 8 }
  // Từ đáy lên; mỗi lớp chừa 1,5 đơn vị để tách khỏi lớp trên
  const rects = layers.map((l, i) => {
    const below = layers.slice(0, i).reduce((n, x) => n + x.part, 0)
    return { key: l.key, y: inner.y + inner.h * (1 - below - l.part), h: inner.h * l.part }
  })
  const cls = `vial${className ? ` ${className}` : ''}`
  const body = (
    <>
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
    </>
  )
  if (!plants?.length) return <svg viewBox="0 0 120 160" className={cls} aria-hidden="true">{body}</svg>
  const low = shape === 'jar' || shape === 'tin'
  const spots = plants.length === 1 ? SPOTS.one : plants.length === 2 ? SPOTS.two : low ? SPOTS.low : SPOTS.tall
  const shown = low && plants.length > 2 ? topFirst(plants) : plants
  return (
    <svg viewBox="0 0 220 180" className={`${cls} vial-scene`} aria-hidden="true">
      {/* Vẽ từ sau ra trước: cây đặc trưng nhất nằm trên cùng */}
      {spots.map((s, i) => (
        <g key={i} transform={`translate(110 ${158}) rotate(${s.turn}) scale(${s.flip ? -s.size : s.size} ${s.size})`}>
          <use href={`${PLANT_SPRITE}#${shown[i] ?? shown[0]}`} className="vial-plant" x="-50" y="-140" width="100" height="140" />
        </g>
      )).reverse()}
      <g transform="translate(50 18)">{body}</g>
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
