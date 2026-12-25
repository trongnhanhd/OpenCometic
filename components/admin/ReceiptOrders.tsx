import { decideReceipt } from '@/app/admin/don-hang/actions'
import { fmtTime } from '@/lib/forum'
import { formatVnd } from '@/lib/labels'
import { showCode } from '@/lib/payment'
import { RECEIPT_STATUS, type Receipt } from '@/lib/receipts'
import { ConfirmForm } from './ConfirmDialog'

const kindOf = (r: Receipt) => (r.kit_order_id ? 'Bộ kit' : r.premium_order_id ? 'Gói Pro, Business' : 'Công thức đặt riêng')

/** Ảnh biên lai khách gửi khi đơn chưa tự xác nhận. Ảnh sửa được nên luôn đối chiếu sao kê trước khi duyệt. */
export default function ReceiptOrders({ orders, photos, back }: { orders: Receipt[]; photos: Map<string, string>; back: string }) {
  return (
    <>
      <p className="notice small">Ảnh biên lai có thể bị chỉnh sửa. Chỉ duyệt khi đã thấy khoản tiền trong tài khoản ngân hàng.</p>
      <ul className="forum-list">
        {orders.map((r) => {
          const url = photos.get(r.photo)
          const key = <><input type="hidden" name="id" value={r.id} /><input type="hidden" name="back" value={back} /></>
          return (
            <li key={r.id} className="card order-card receipt-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {url ? <a href={url} target="_blank" rel="noreferrer"><img src={url} alt={`Biên lai đơn ${showCode(r.payment_code)}`} loading="lazy" /></a> : <p className="small muted m-0">Không mở được ảnh.</p>}
              <div className="stack">
                <div className="order-top"><div><strong>{showCode(r.payment_code)}</strong><div className="small muted">{kindOf(r)} · {r.member?.display_name ?? 'Thành viên'} · {fmtTime(r.created_at)}</div></div><span className={`chip${r.status === 'approved' ? ' mint' : r.status === 'rejected' ? ' danger' : ''}`}>{RECEIPT_STATUS[r.status]}</span></div>
                <p className="m-0">Cần thấy <strong>{formatVnd(r.amount_vnd)}</strong> với nội dung <strong>{showCode(r.payment_code)}</strong>.</p>
                {r.note && <p className="small m-0"><strong>Khách ghi:</strong> {r.note}</p>}
                {r.reply && <p className="small m-0"><strong>Đã trả lời:</strong> {r.reply}</p>}
                {r.status === 'pending' && (
                  <>
                    <ConfirmForm action={decideReceipt} ask={{ title: `Duyệt ${formatVnd(r.amount_vnd)} của đơn ${showCode(r.payment_code)}?`, text: 'Đơn được ghi là đã thanh toán và khách được báo ngay.', yes: 'Duyệt', check: 'Tôi đã thấy khoản tiền này trong sao kê' }}>
                      {key}<input type="hidden" name="ok" value="1" /><button className="btn pill small-btn" type="submit">Đã thấy tiền, duyệt</button>
                    </ConfirmForm>
                    <details><summary className="small">Từ chối</summary>
                      <form action={decideReceipt} className="promo-form mt-s">{key}<input type="hidden" name="ok" value="0" />
                        <label className="field"><span>Lý do, khách sẽ đọc được</span><input name="reply" required maxLength={300} placeholder="Chưa thấy khoản tiền này, bạn kiểm tra lại giúp" /></label>
                        <button className="btn secondary pill small-btn danger-btn" type="submit">Từ chối biên lai</button>
                      </form>
                    </details>
                  </>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </>
  )
}
