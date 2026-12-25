import { fmtG } from '@/lib/kit-orders'
import { formatVnd } from '@/lib/labels'

/** Chọn khối lượng mỗi sản phẩm, kèm giá của từng cỡ */
export function SizePick({ sizes, grams, price, onPick }: { sizes: number[]; grams: number; price: (g: number) => number; onPick: (g: number) => void }) {
  return (
    <fieldset className="kit-sizes">
      <legend>Khối lượng mỗi sản phẩm</legend>
      <div className="chips made-sizes">
        {sizes.map((g) => (
          <button key={g} type="button" className={`chip big${g === grams ? ' active' : ''}`} aria-pressed={g === grams} onClick={() => onPick(g)}><strong>{fmtG(g)}</strong> <span>{formatVnd(price(g))}</span></button>
        ))}
      </div>
    </fieldset>
  )
}

export const QtyField = ({ value, max, onChange }: { value: string; max: number; onChange: (v: string) => void }) => (
  <label className="field made-qty"><span>Số lượng</span>
    <input type="number" inputMode="numeric" min={1} max={max} step={1} required value={value} onChange={(e) => onChange(e.target.value)} />
  </label>
)
/** Số lượng khách gõ; sai thì null */
export function readQty(text: string, max: number): number | null {
  const n = Number(text)
  return Number.isInteger(n) && n >= 1 && n <= max ? n : null
}
