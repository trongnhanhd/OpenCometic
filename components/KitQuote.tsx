'use client'

import { useState, useTransition } from 'react'
import { quoteKit, type KitQuoteResult } from '@/app/kits/actions'
import { formatVnd } from '@/lib/labels'
import { shipText } from '@/lib/kits'

/** Số bộ, mã giảm giá và tổng tiền trong form đặt mua; tính lại ngay khi đổi mà không mất phần đã điền */
export default function KitQuote({ kitId, price, ship, quantity, initial }: { kitId: number; price: number; ship: number | null; quantity: number; initial: KitQuoteResult }) {
  const [qty, setQty] = useState(quantity)
  const [code, setCode] = useState('')
  const [quote, setQuote] = useState(initial)
  const [busy, start] = useTransition()
  const refresh = (q: number, c: string) => start(async () => setQuote(await quoteKit(kitId, q, c)))
  const goods = price * qty

  return (
    <>
      <div className="promo-form m-0">
        <label className="field"><span>Số bộ</span>
          <input name="quantity" type="number" min={1} max={20} value={qty || ''} required
            onChange={(e) => {
              const q = Math.min(20, Math.max(0, Math.trunc(Number(e.target.value)) || 0))
              setQty(q)
              if (q) refresh(q, code)
            }} />
        </label>
        <label className="field"><span>Mã giảm giá của cửa hàng</span>
          <input name="promo_code" value={code} maxLength={24} autoComplete="off" autoCapitalize="characters" placeholder="Nhập mã nếu có" onChange={(e) => setCode(e.target.value)} />
        </label>
        <button className="btn secondary pill" type="button" disabled={busy || !qty} onClick={() => refresh(qty, code)}>Áp dụng</button>
      </div>
      {quote.error && <p className="error m-0" role="alert">{quote.error}.</p>}
      <dl className="kv" aria-live="polite" aria-busy={busy}>
        <dt>{qty} bộ</dt><dd className="mono">{formatVnd(goods)}</dd>
        {quote.discount > 0 && <><dt>{quote.label}</dt><dd className="mono">−{formatVnd(quote.discount)}</dd></>}
        <dt>Phí gửi</dt><dd>{shipText(ship)}</dd>
        <dt><strong>Tổng</strong></dt><dd className="mono"><strong>{formatVnd(goods - quote.discount + Number(ship ?? 0))}</strong>{ship == null && <span className="muted"> + phí gửi</span>}</dd>
      </dl>
    </>
  )
}
