'use client'

import { useActionState } from 'react'
import Icon from '@/components/Icon'
import { formatVnd } from '@/lib/labels'
import { PAY_LABEL, type KitOrder } from '@/lib/kit-orders'
import { orderKit } from './actions'

type Pay = KitOrder['payment_method']

/** Thông tin giao hàng và cách trả tiền. Lỗi hiện ngay trên nút đặt và giữ nguyên những gì đã gõ. */
export default function KitCheckout({ slug, recipeId, grams, equipment, total, provinces, pays, last }: {
  slug: string
  recipeId: string
  grams: number
  equipment: boolean
  total: number
  provinces: { code: string; name_vi: string }[]
  pays: Pay[]
  last: { recipient: string; phone: string; province: string; address: string; payment: string }
}) {
  const [state, action, pending] = useActionState(orderKit, null)
  const v = state?.values ?? { ...last, note: '' }
  const pay = pays.find((p) => p === v.payment) ?? pays[0]
  return (
    <form action={action} className="card stack checkout">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="recipe_id" value={recipeId} />
      <input type="hidden" name="g" value={grams} />
      <input type="hidden" name="dc" value={equipment ? '1' : ''} />
      <input type="hidden" name="total" value={total} />
      <h2 className="h3-size m-0"><Icon name="local_shipping" /> Giao tới</h2>
      <label className="field"><span>Người nhận</span><input name="recipient" required minLength={2} maxLength={80} autoComplete="name" defaultValue={v.recipient} /></label>
      <label className="field"><span>Số điện thoại</span><input name="phone" type="tel" required maxLength={20} autoComplete="tel" pattern="[+]?[0-9 .\-]{9,20}" title="Số điện thoại Việt Nam, ví dụ 0912 345 678" defaultValue={v.phone} /></label>
      <label className="field"><span>Tỉnh, thành phố</span>
        {/* key: React không đặt lại lựa chọn của <select> sau khi gửi form, nên dựng lại ô này theo giá trị đã gửi */}
        <select key={v.province} name="province" required defaultValue={v.province}>
          <option value="" disabled>Chọn</option>
          {provinces.map((p) => <option key={p.code} value={p.code}>{p.name_vi}</option>)}
        </select>
      </label>
      <label className="field"><span>Địa chỉ</span><input name="address" required minLength={5} maxLength={300} autoComplete="street-address" placeholder="Số nhà, đường, phường hoặc xã" defaultValue={v.address} /></label>
      <label className="field"><span>Ghi chú <span className="muted">(không bắt buộc)</span></span><input name="note" maxLength={500} placeholder="Giờ nhận hàng" defaultValue={v.note} /></label>

      <h2 className="h3-size m-0 mt-s"><Icon name="payments" /> Thanh toán</h2>
      {pays.map((p) => (
        <label key={`${p}-${pay}`} className="check-line"><input type="radio" name="payment" value={p} defaultChecked={p === pay} required /><span>{PAY_LABEL[p]}</span></label>
      ))}
      {state && <p className="error m-0" role="alert">{state.error}.</p>}
      <button className="btn pill block" type="submit" disabled={pending}><Icon name="shopping_cart" /> {pending ? 'Đang đặt…' : `Đặt mua, ${formatVnd(total)}`}</button>
    </form>
  )
}
