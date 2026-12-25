import { useId, type CSSProperties, type ReactNode } from 'react'
import { PLANT_PARTS } from '@/lib/plant-parts'
import { PARTS_SPRITE, PLANT_DUST, PLANT_SPRITE, topFirst } from '@/lib/plants'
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
/** Cổ lọ đứng yên, nắp mở ra lúc rót rồi đậy lại. Son không có nắp: thỏi son vặn lên từ trong ống. */
const TOP: Record<VialShape, { neck?: ReactNode; cap: ReactNode }> = {
  jar: { cap: <rect x="20" y="52" width="80" height="19" rx="5" /> },
  bottle: { neck: <rect x="50" y="40" width="20" height="8" />, cap: <rect x="46" y="14" width="28" height="28" rx="4" /> },
  pump: { neck: <rect x="50" y="46" width="20" height="10" />, cap: <><rect x="42" y="36" width="36" height="12" rx="3" /><rect x="57" y="22" width="6" height="16" /><path d="M36 12h34a4 4 0 0 1 4 4v8H44c-4 0-8 2-8 6h-5V17a5 5 0 0 1 5-5Z" /></> },
  dropper: { neck: <rect x="48" y="52" width="24" height="16" />, cap: <><path d="M58 57h4v14l-1 6h-2l-1-6Z" className="vial-tube" /><rect x="44" y="42" width="32" height="16" rx="3" /><path d="M51 43V22a9 9 0 0 1 18 0v21Z" /></> },
  stick: { neck: <rect x="45" y="56" width="30" height="11" rx="2" />, cap: <path d="M47 60V34c0-6 20-14 26-8v34Z" fill="var(--lop-nen)" /> },
  tin: { cap: <><rect x="16" y="78" width="88" height="16" rx="5" /><rect x="50" y="70" width="20" height="8" rx="3" /></> },
}

/** Vị trí từng cây sau lọ: góc nghiêng, độ lớn, lật ngang. Lọ thấp chừa được chỗ cho cây ở giữa. */
type Spot = { turn: number; size: number; flip?: boolean }
const SPOTS: Record<'one' | 'two' | 'low' | 'tall', Spot[]> = {
  one: [{ turn: -31, size: 1.2 }, { turn: 34, size: 1.02, flip: true }],
  two: [{ turn: -31, size: 1.2 }, { turn: 32, size: 1.14 }],
  low: [{ turn: 1, size: 1.18 }, { turn: 40, size: 1.12 }, { turn: -40, size: 1.12 }],
  tall: [{ turn: -29, size: 1.2 }, { turn: 30, size: 1.14 }, { turn: 58, size: 0.8 }],
}

/** Biến CSS cho từng phần tử, dùng trong app/globals.css (mục "Hình động") */
const vars = (v: Record<string, string | number>) => v as CSSProperties

/** Nước sóng: bước sóng và biên độ, theo khung 120 × 160 */
const WAVE = 28
const SWELL = 1.3
/** Chất chiếm chừng này chiều cao lọ, chừa khoảng trống dưới nắp để thấy mặt sóng */
const FULL = 0.94

/**
 * Hình lọ của một công thức: các lớp chất xếp theo phần trăm thật. `layers` rỗng (công thức Pro chưa mở khoá) thì lọ kẻ sọc.
 * `plants` là các cây có trong công thức (lib/plants.ts), vẽ như bó hoa đứng sau lọ.
 * Hình cử động bằng CSS: cây mọc lên, nắp mở, từng lớp chất rót vào theo đúng thứ tự rồi sóng sánh. `live` là hình lớn đầu trang:
 * thêm hoa gật, quả đung đưa, bọt nổi, cánh rơi. Hình trong danh sách chỉ có phần nhẹ.
 * Tắt chuyển động (components/MotionToggle.tsx) thì hình đứng yên ở trạng thái cuối. Hình chỉ để nhận mặt công thức; số liệu luôn có chữ đi kèm.
 */
export default function Vial({ layers, shape, plants, className, live }: { layers: Layer[]; shape: VialShape; plants?: string[]; className?: string; live?: boolean }) {
  const id = useId()
  const b = BODY[shape]
  const inner = { x: b.x + 4, y: b.y + 4, w: b.w - 8, h: b.h - 8 }
  const bottom = inner.y + inner.h
  // Từ đáy lên; `rise` là quãng đường lớp chất dâng lên từ đáy lọ
  const rows = layers.map((l, i) => ({ key: l.key, i, rise: inner.h * FULL * layers.slice(0, i + 1).reduce((n, x) => n + x.part, 0) }))
  const liquid = layers.some((l) => l.key === 'nuoc' || l.key === 'nhu-hoa' || l.key === 'con-lai') || shape === 'dropper' || shape === 'bottle'
  const cls = `vial${live ? ' vial-live' : ''}${rows.length ? ' vial-full' : ''}${className ? ` ${className}` : ''}`
  const style = vars({ '--n': rows.length, '--mieng': `${b.y}px` })
  const body = (
    <>
      <defs>
        <clipPath id={`${id}c`}><rect x={inner.x} y={inner.y} width={inner.w} height={inner.h} rx={b.r - 4} /></clipPath>
        {!rows.length && <pattern id={`${id}s`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="8" className="vial-stripe" /></pattern>}
      </defs>
      <ellipse cx="60" cy="150" rx={b.w / 2 + 6} ry="4.5" className="vial-shadow" />
      <g className="vial-cap">
        <g className={`vial-lid lid-${shape}`}>{TOP[shape].cap}</g>
        {TOP[shape].neck}
      </g>
      {live && rows.map((r) => <path key={r.key} d="M0 -6C3 -1.5 4 .4 4 2.4A4 4 0 1 1 -4 2.4C-4 .4 -3 -1.5 0 -6Z" fill={`var(--lop-${r.key})`} className="vial-drop" style={vars({ '--i': r.i })} />)}
      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={b.r} className="vial-glass" />
      <g clipPath={`url(#${id}c)`}>
        {rows.length ? (
          <g className="vial-wave">
            {/* Vẽ từ lớp trên cùng xuống: lớp dưới che phần chân của lớp trên nên mép lớp nào cũng là mặt sóng */}
            {[...rows].reverse().map((r) => (
              <path key={r.key} d={surface(inner.x, inner.w, bottom - r.rise, bottom)} fill={`var(--lop-${r.key})`} className="vial-layer" style={vars({ '--i': r.i, '--len': `${r.rise + 3}px` })} />
            ))}
          </g>
        ) : <rect x={inner.x} y={inner.y} width={inner.w} height={inner.h} fill={`url(#${id}s)`} />}
        {live && rows.length > 0 && liquid && BUBBLES.map(([at, r], i) => <circle key={i} cx={inner.x + inner.w * at} cy={bottom - 2} r={r} className="vial-bubble" style={vars({ '--i': i, '--len': `${2 - inner.h}px` })} />)}
        <rect x={inner.x + inner.w * 0.12} y={inner.y} width={Math.max(3, inner.w * 0.09)} height={inner.h} className="vial-light" />
        {live && <path d={`M${inner.x - 14} ${bottom}l12 ${-inner.h}h9l-12 ${inner.h}Z`} className="vial-gleam" style={vars({ '--len': `${inner.w + 32}px` })} />}
      </g>
    </>
  )
  if (!plants?.length) return <svg viewBox="0 0 120 160" className={cls} style={style} aria-hidden="true">{body}</svg>
  const low = shape === 'jar' || shape === 'tin'
  const spots = plants.length === 1 ? SPOTS.one : plants.length === 2 ? SPOTS.two : low ? SPOTS.low : SPOTS.tall
  const shown = low && plants.length > 2 ? topFirst(plants) : plants
  const scene = spots.map((s, i) => ({ ...s, i, plant: shown[i] ?? shown[0] }))
  const place = (s: Spot) => `translate(110 158) rotate(${s.turn}) scale(${s.flip ? -s.size : s.size} ${s.size})`
  return (
    <svg viewBox="0 0 220 180" className={`${cls} vial-scene`} style={style} aria-hidden="true">
      {/* Vẽ từ sau ra trước: cây đặc trưng nhất nằm trên cùng */}
      {[...scene].reverse().map((s) => (
        <g key={s.i} transform={place(s)}>
          <g className="vial-grow" style={vars({ '--i': s.i })}>
            <Dot />
            <g className={s.plant === 'bot-nuoc' ? undefined : 'vial-sway'}><Dot />{live ? <Parts plant={s.plant} /> : <use href={`${PLANT_SPRITE}#${s.plant}`} {...FRAME} />}</g>
          </g>
        </g>
      ))}
      {/* Rơi phía sau lọ, để không trông như giọt dầu nằm trên mặt kính */}
      {live && scene.map((s) => <Dust key={s.i} spot={s} plant={s.plant} few={scene.length > 2} />)}
      <g transform="translate(50 18)">{body}</g>
    </svg>
  )
}

const FRAME = { x: -50, y: -140, width: 100, height: 140 }
/**
 * Chấm trong suốt đặt trong mỗi nhóm có chuyển động. Tệp hình cây tải về sau khi trang hiện; nhóm còn trống lúc chuyển động bắt đầu
 * thì trình duyệt tính lại từng khung hình bằng CPU suốt về sau. Có sẵn một nét vẽ thì việc đó giao cho card đồ hoạ ngay từ đầu.
 */
const Dot = () => <rect width="1" height="1" fill="transparent" />
/** Vị trí ngang và độ lớn của bọt nổi trong lọ */
const BUBBLES: [number, number][] = [[0.28, 1.5], [0.62, 2.1], [0.46, 1.1], [0.8, 1.6], [0.38, 1.8]]

/** Một lớp chất có mặt sóng, kéo xuống tận đáy. Rộng hơn lọ một bước sóng mỗi bên để chạy ngang mà không hở. */
function surface(x: number, w: number, top: number, bottom: number) {
  const half = WAVE / 2, from = x - WAVE
  const crests = `q${half / 2} ${-SWELL * 2} ${half} 0${`t${half} 0`.repeat(2 * Math.ceil(w / WAVE) + 3)}`
  return `M${from} ${top.toFixed(2)}${crests}V${bottom + 3}H${from}Z`
}

/** Cây tách thành thân và từng bộ phận, mỗi bộ phận cử động quanh khớp của nó */
function Parts({ plant }: { plant: string }) {
  const parts = PLANT_PARTS[plant]
  if (!parts) return <use href={`${PLANT_SPRITE}#${plant}`} {...FRAME} />
  return (
    <>
      <use href={`${PARTS_SPRITE}#${plant}-0`} {...FRAME} />
      {parts.map(([kind, x, y], i) => (
        <g key={i} className={`vial-${kind}`} style={vars({ '--i': i, transformOrigin: `${x - 50}px ${y - 140}px` })}><Dot /><use href={`${PARTS_SPRITE}#${plant}-${i + 1}`} {...FRAME} /></g>
      ))}
    </>
  )
}

const DUST = {
  canh: 'M0 -4.6C3.4 -3.6 3.6 1.6 0 4.6C-3.6 1.6 -3.4 -3.6 0 -4.6Z',
  giot: 'M0 -5C2.4 -1.4 3.2 .2 3.2 1.8A3.2 3.2 0 1 1 -3.2 1.8C-3.2 .2 -2.4 -1.4 0 -5Z',
  phan: 'M-1.6 0a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0',
}
/** Cánh hoa, giọt dầu hoặc phấn hoa tách ra từ ngọn cây */
function Dust({ spot, plant, few }: { spot: Spot & { i: number }; plant: string; few: boolean }) {
  const dust = PLANT_DUST[plant]
  if (!dust || spot.size < 1) return null
  const a = (spot.turn * Math.PI) / 180, reach = (dust.kind === 'giot' ? 62 : 96) * spot.size
  const x = 110 + Math.sin(a) * reach, y = 158 - Math.cos(a) * reach
  return Array.from({ length: dust.kind === 'phan' ? 4 : few ? 1 : 2 }, (_, k) => (
    <g key={k} transform={`translate(${(x + (k % 2 ? 13 : -9)).toFixed(1)} ${(y + (k > 1 ? 14 : 0)).toFixed(1)})`}>
      <path d={DUST[dust.kind]} fill={dust.color} className={`vial-dust dust-${dust.kind}`} style={vars({ '--i': k * 2 + spot.i, '--xa': `${(k % 2 ? 1 : -1) * 16}px` })} />
    </g>
  ))
}

const vn = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 1 })

/** Tên và phần trăm từng lớp, từ miệng lọ xuống đáy như trong hình */
export function VialKey({ layers }: { layers: Layer[] }) {
  return (
    <ul className="vial-key">
      {[...layers].reverse().map((l, i) => (
        <li key={l.key} style={vars({ '--so': layers.length - 1 - i })}><i style={{ background: `var(--lop-${l.key})` }} aria-hidden="true" /><span>{layerName(l.key)}</span><strong>{vn(l.pct)}%</strong></li>
      ))}
    </ul>
  )
}
