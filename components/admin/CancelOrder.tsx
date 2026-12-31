import { cancelOrder } from '@/app/admin/don-hang/actions'
import { showCode } from '@/lib/payment'
import { ConfirmForm } from './ConfirmDialog'

/** Quản trị viên huỷ đơn, bắt buộc kèm lý do vì khách sẽ đọc */
export default function CancelOrder({ code, back, text }: { code: string; back: string; text: string }) {
  return (
    <details><summary className="small">Huỷ đơn</summary>
      <ConfirmForm action={cancelOrder} className="promo-form mt-s" ask={{ title: `Huỷ đơn ${showCode(code)}?`, text, yes: 'Huỷ đơn', danger: true }}>
        <input type="hidden" name="code" value={code} /><input type="hidden" name="back" value={back} />
        <label className="field"><span>Lý do, khách sẽ đọc được</span><input name="reason" required maxLength={300} autoComplete="off" placeholder="Hết nguyên liệu, chưa có ngày về" /></label>
        <button className="btn secondary danger small" type="submit">Huỷ đơn</button>
      </ConfirmForm>
    </details>
  )
}
