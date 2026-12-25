import type { ReactNode } from 'react'
import CopyText from '@/components/CopyText'
import Icon from '@/components/Icon'
import type { OrderGroup } from '@/lib/my-orders'

/** Số gam viết liền như "Mẻ 100g" */
export const sizeText = (g: number) => `Mẻ ${Number(g).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}g`

/** Khung chung của một thẻ đơn hàng: mã, tên công thức, cỡ mẻ, tổng tiền, trạng thái, vận đơn */
export default function OrderFrame({ id, code, sub, title, size, total, totalNote, group, status, alert, carrier, tracking, highlight, children }: {
  id: string
  code: string
  sub: ReactNode
  title: ReactNode
  size: string
  total: string
  totalNote?: string
  group: OrderGroup
  status: string
  alert?: boolean
  carrier: string | null
  tracking: string | null
  highlight?: boolean
  children: ReactNode
}) {
  return (
    <li className={`card order-card${highlight ? ' highlight' : ''}`} id={id}>
      <div className="order-top">
        <div><strong>{code}</strong><div className="small muted">{sub}</div></div>
        <span className={`chip${alert || group === 'huy' ? ' danger' : group === 'xong' ? ' mint' : ''}`}>{status}</span>
      </div>
      <div className="order-main">
        <div><h3>{title}</h3><p className="small muted m-0">{size}</p></div>
        <div className="order-total"><strong>{total}</strong>{totalNote && <span className="small muted">{totalNote}</span>}</div>
      </div>
      {(carrier || tracking) && (
        <p className="order-track small"><Icon name="local_shipping" /> <span>{carrier ?? 'Mã vận đơn'}{tracking && <> <CopyText text={tracking} /></>}</span></p>
      )}
      {children}
    </li>
  )
}
