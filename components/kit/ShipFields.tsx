'use client'

import type { CheckoutInfo } from '@/app/kits/shop-actions'
import { PAY_LABEL, type KitOrder } from '@/lib/kit-orders'
import { formatVnd } from '@/lib/labels'
import { paymentConfigured } from '@/lib/payment'

type Pay = KitOrder['payment_method']
/** Chưa cấu hình tài khoản nhận tiền thì chỉ nhận COD */
export const PAYS: Pay[] = paymentConfigured() ? ['VIETQR', 'COD'] : ['COD']

/** Thông tin giao hàng trong form, bỏ khoảng trắng thừa */
export function readShip(form: FormData) {
  const text = (k: string) => String(form.get(k) ?? '').trim()
  return { recipient: text('recipient'), phone: text('phone'), province: text('province'), address: text('address'), note: text('note') }
}

/** Nơi giao và cách trả tiền của đơn OpenCosmetic, điền sẵn theo đơn gần nhất */
export default function ShipFields({ info, pays, pay, onPay, saved }: { info: CheckoutInfo; pays: Pay[]; pay: Pay; onPay: (p: Pay) => void; /** trả trước VietQR rẻ hơn bao nhiêu */ saved: number }) {
  const last = info.last
  return (
    <>
      <div className="kit-two">
        <label className="field"><span>Họ tên</span><input name="recipient" required minLength={2} maxLength={80} autoComplete="name" defaultValue={last.recipient} /></label>
        <label className="field"><span>Số điện thoại / Zalo</span><input name="phone" type="tel" required maxLength={20} autoComplete="tel" pattern="[+]?[0-9 .\-]{9,20}" title="Số điện thoại Việt Nam, ví dụ 0912 345 678" defaultValue={last.phone} /></label>
      </div>
      <div className="kit-two">
        <label className="field"><span>Tỉnh, thành phố</span>
          <select name="province" required defaultValue={last.province}>
            <option value="" disabled>Chọn</option>
            {info.provinces.map((p) => <option key={p.code} value={p.code}>{p.name_vi}</option>)}
          </select>
        </label>
        <label className="field"><span>Địa chỉ nhận hàng</span><input name="address" required minLength={5} maxLength={300} autoComplete="street-address" placeholder="Số nhà, đường, phường hoặc xã" defaultValue={last.address} /></label>
      </div>
      <details className="small"><summary>Thêm ghi chú</summary><label className="field"><span className="sr-only">Ghi chú</span><input name="note" maxLength={500} placeholder="Giờ nhận hàng" /></label></details>
      {pays.length > 0 && <div className="kit-pays" role="radiogroup" aria-label="Thanh toán">
        {pays.map((p) => <label key={p}><input type="radio" name="payment" value={p} checked={p === pay} onChange={() => onPay(p)} /><span>{PAY_LABEL[p]}{p === 'VIETQR' && saved > 0 && <span className="small kit-save">Giảm {formatVnd(saved)} phí gửi</span>}</span></label>)}
      </div>}
    </>
  )
}
