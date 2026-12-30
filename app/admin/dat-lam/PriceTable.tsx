'use client'

import Empty from '@/components/Empty'
import { useState } from 'react'
import { DIFFICULTY, formatVnd } from '@/lib/labels'
import { madePrice } from '@/lib/made'
import { saveMadePrices } from './actions'

export type LevelPrice = { difficulty: string; base_vnd: number; step_vnd: number }
const SHOWN = [100, 200, 500]

/** Bảng giá theo độ khó. Cột bên phải tính ngay giá khách sẽ thấy. */
export default function PriceTable({ prices, maxGram }: { prices: LevelPrice[]; maxGram: number }) {
  const [text, setText] = useState(() => new Map(prices.map((p) => [p.difficulty, { base: String(p.base_vnd), step: String(p.step_vnd) }])))
  const shown = SHOWN.filter((g) => g <= maxGram)
  return (
    <form action={saveMadePrices}>
      <div className="table-wrap data-table"><table className="kit-prices">
        <thead><tr><th>Độ khó</th><th>50 g đầu (đ)</th><th>Mỗi 50 g thêm (đ)</th>{shown.map((g) => <th key={g} className="num">Khách trả cho {g} g</th>)}</tr></thead>
        <tbody>
          {Object.entries(DIFFICULTY).map(([key, name]) => {
            const v = text.get(key) ?? { base: '', step: '' }
            const set = (patch: Partial<typeof v>) => setText((old) => new Map(old).set(key, { ...v, ...patch }))
            const ok = v.base !== '' && v.step !== ''
            return (
              <tr key={key}>
                <td><strong>{name}</strong></td>
                <td data-label="50 g đầu (đ)"><input name={`base:${key}`} type="number" min={1000} max={50000000} step={1000} required value={v.base} onChange={(e) => set({ base: e.target.value })} aria-label={`Giá 50 g đầu, mức ${name}`} /></td>
                <td data-label="Mỗi 50 g thêm (đ)"><input name={`step:${key}`} type="number" min={0} max={50000000} step={1000} required value={v.step} onChange={(e) => set({ step: e.target.value })} aria-label={`Giá mỗi 50 g thêm, mức ${name}`} /></td>
                {shown.map((g) => <td key={g} className="num" data-label={`Khách trả cho ${g} g`}>{ok ? formatVnd(madePrice({ base_vnd: Number(v.base), step_vnd: Number(v.step) }, g)) : <Empty />}</td>)}
              </tr>
            )
          })}
        </tbody>
      </table></div>
      <p className="small muted">Chưa gồm phí gửi. Công thức tự phối và bản nháp được tính độ khó tự động: từ 13 nguyên liệu, hoặc phải nhũ hoá dầu với nước, là Trung bình; từ 17 nguyên liệu là Nâng cao.</p>
      <button className="btn" type="submit">Lưu bảng giá</button>
    </form>
  )
}
