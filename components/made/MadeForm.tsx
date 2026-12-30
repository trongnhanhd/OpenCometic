'use client'

import Empty from '@/components/Empty'
import Link from '@/components/Link'
import { useRouter } from 'next/navigation'
import { useState, useTransition, type FormEvent } from 'react'
import type { CheckoutInfo, PlacedOrder } from '@/app/kits/shop-actions'
import KitPlaced from '@/components/kit/KitPlaced'
import ShipFields, { PAYS, readShip } from '@/components/kit/ShipFields'
import { fmtG, type KitOrder } from '@/lib/kit-orders'
import { formatVnd } from '@/lib/labels'
import { MADE_MAX_QTY, madePrice, madeSizes, madeTotals, nearestSize, type MadeQuote, type MadeSource } from '@/lib/made'
import { placeMadeOrder } from './actions'
import MakerPick from './MakerPick'
import { QtyField, SizePick, readQty } from './SizePick'

/** Đặt làm trong một bước: nơi làm, khối lượng, số lượng, nơi giao và mã VietQR */
export default function MadeForm({ source, quote: q, info, grams: first, admin }: { source: MadeSource; quote: MadeQuote; info: CheckoutInfo; grams?: number; admin: boolean }) {
  const router = useRouter()
  const [makerId, setMakerId] = useState<string | null>(null)
  const [picked, setPicked] = useState(first && first > 0 ? first : 50)
  const [qtyText, setQtyText] = useState('1')
  const [chosen, setChosen] = useState<KitOrder['payment_method'] | null>(null)
  const [failed, setFailed] = useState<{ text: string; lost?: boolean } | null>(null)
  const [placed, setPlaced] = useState<PlacedOrder | null>(null)
  const [sending, start] = useTransition()

  const grams = nearestSize(picked, q.max_gram)
  const qty = readQty(qtyText, MADE_MAX_QTY)
  // Nơi vừa chọn có thể ngừng nhận sau khi trang tải lại giá
  const maker = q.makers.find((m) => m.id === makerId) ?? (q.self ? null : q.makers[0])
  const pct = maker?.price_pct ?? 100
  const pays = PAYS.filter((p) => p === 'VIETQR' || (q.allow_cod && !maker))
  const pay = chosen ?? pays.find((p) => p === info.last.payment) ?? pays[0]
  if (placed) return <div className="kit-builder"><KitPlaced order={placed} made /></div>
  if (!pay) return <p className="notice">Chưa đặt làm được vì OpenCosmetic chưa có tài khoản nhận chuyển khoản.</p>
  const sums = madeTotals(q, grams, qty ?? 1, pay, pct)
  const saved = pays.length > 1 ? madeTotals(q, grams, qty ?? 1, 'COD').total - madeTotals(q, grams, qty ?? 1, 'VIETQR').total : 0

  const submit = (e: FormEvent<HTMLFormElement>) => {
    // Gửi bằng tay thay vì <form action> để khi lỗi, mọi ô vẫn giữ nguyên chữ vừa gõ
    e.preventDefault()
    if (sending || !qty) return
    const ship = readShip(new FormData(e.currentTarget))
    setFailed(null)
    start(async () => {
      try {
        const r = await placeMadeOrder({ source, maker: maker?.id ?? null, grams, quantity: qty, total: sums.total, payment: pay, ...ship })
        if (r.ok) return setPlaced(r.data)
        setFailed({ text: r.error })
        router.refresh() // giá hoặc cài đặt có thể vừa đổi
      } catch {
        setFailed({ text: 'Mất kết nối khi đang gửi, nên chưa rõ đơn đã được tạo chưa', lost: true })
      }
    })
  }

  return (
    <form className="kit-builder" onSubmit={submit}>
      <div className="kit-builder-body">
        <MakerPick quote={q} grams={grams} maker={maker} onPick={setMakerId} admin={admin} />
        <SizePick sizes={madeSizes(q.max_gram)} grams={grams} price={(g) => madePrice(q, g, pct)} onPick={setPicked} />
        <QtyField value={qtyText} max={MADE_MAX_QTY} onChange={setQtyText} />
        <fieldset className="kit-ship-form">
          <legend>Giao hàng</legend>
          <ShipFields info={info} pays={pays} pay={pay} onPay={setChosen} saved={saved} />
        </fieldset>
      </div>
      <footer className="kit-foot kit-foot-order">
        <div aria-live="polite">
          <span className="small">Tổng tiền</span>
          <strong className="kit-sum">{qty ? formatVnd(sums.total) : <Empty />}</strong>
          <span className="small muted">{qty ? <>{qty} × {fmtG(grams)} là {formatVnd(sums.goods)}, {sums.ship ? `phí gửi ${formatVnd(sums.ship)}` : 'miễn phí gửi'}</> : `Số lượng từ 1 đến ${MADE_MAX_QTY}`}</span>
        </div>
        {failed && !sending && <p className="error m-0" role="alert">{failed.text}.{failed.lost && <> Hãy xem <Link href="/cua-toi/don-hang">đơn của bạn</Link> trước khi đặt lại.</>}</p>}
        <button type="submit" className="btn" disabled={sending || !qty}>{sending ? 'Đang đặt…' : pay === 'VIETQR' ? 'Đặt làm và hiện mã VietQR' : 'Đặt làm, trả tiền khi nhận'}</button>
      </footer>
    </form>
  )
}
