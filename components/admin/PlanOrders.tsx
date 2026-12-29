import { movePlanOrder } from '@/app/admin/don-hang/actions'
import { formatVnd } from '@/lib/labels'
import { ConfirmForm } from './ConfirmDialog'

export type PlanOrder = {
  id: string; plan_id: string; months: number; price_vnd: number; payment_code: string; status: string
  created_at: string; paid_at: string | null; discount_vnd: number | null; discount_label: string | null; member: { display_name: string } | null
}
const day = (s: string) => new Date(s).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short' })

/** Đơn mua gói Pro, Business: không có hàng để giao, trả tiền xong là kích hoạt */
export default function PlanOrders({ orders, planName, back }: { orders: PlanOrder[]; planName: Map<string, string>; back: string }) {
  return (
    <div className="table-wrap data-table"><table>
      <thead><tr><th>Thành viên</th><th>Gói</th><th className="num">Số tiền</th><th>Nội dung CK</th><th>Trạng thái</th></tr></thead>
      <tbody>
        {orders.map((o) => {
          const who = o.member?.display_name ?? 'Đã xoá tài khoản'
          const name = planName.get(o.plan_id) ?? `${o.months} tháng`
          const key = <><input type="hidden" name="id" value={o.id} /><input type="hidden" name="back" value={back} /></>
          return (
            <tr key={o.id}>
              <td><strong>{who}</strong><div className="row-sub">{day(o.created_at)}</div></td>
              <td>{name}</td>
              <td className="num">{formatVnd(o.price_vnd)}{!!o.discount_vnd && <div className="row-sub">{o.discount_label}, giảm {formatVnd(o.discount_vnd)}</div>}</td>
              <td><strong>{o.payment_code}</strong></td>
              <td>
                {o.status === 'paid' ? `Đã kích hoạt${o.paid_at ? `, ${day(o.paid_at)}` : ''}` : o.status !== 'pending' ? 'Đã huỷ' : (
                  <div className="promo-acts m-0">
                    <ConfirmForm action={movePlanOrder} ask={{ title: `Đã nhận ${formatVnd(o.price_vnd)} của ${who}?`, text: `${/^gói/i.test(name) ? name : `Gói ${name}`} được kích hoạt ngay. Chỉ bấm khi đã thấy khoản tiền có nội dung ${o.payment_code} trong tài khoản ngân hàng.`, yes: 'Đã nhận tiền' }}>
                      {key}<input type="hidden" name="action" value="confirm_paid" /><button className="btn pill small-btn" type="submit">Đã nhận tiền</button>
                    </ConfirmForm>
                    <ConfirmForm action={movePlanOrder} ask={{ title: `Huỷ đơn ${o.payment_code} của ${who}?`, text: 'Người mua phải tạo đơn mới nếu vẫn muốn mua gói.', yes: 'Huỷ đơn', danger: true }}>
                      {key}<input type="hidden" name="action" value="cancel" /><button className="btn secondary pill small-btn danger-btn" type="submit">Huỷ</button>
                    </ConfirmForm>
                  </div>
                )}
              </td>
            </tr>
          )
        })}
      </tbody>
    </table></div>
  )
}
