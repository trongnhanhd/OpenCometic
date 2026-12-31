import { decideRefund } from '@/app/admin/don-hang/actions'
import CopyText from '@/components/CopyText'
import { fmtTime } from '@/lib/forum'
import { formatVnd } from '@/lib/labels'
import { showCode } from '@/lib/payment'
import { REFUND_STATUS, type RefundClaim } from '@/lib/refunds'
import { ConfirmForm } from './ConfirmDialog'

const kindOf = (r: RefundClaim) => (r.kit_order_id ? 'Bộ kit, đặt làm' : r.premium_order_id ? 'Gói Pro, Business' : 'Công thức đặt riêng')

/** Khiếu nại hoàn tiền của đơn đã huỷ. Trang không tự chuyển tiền: quản trị viên chuyển khoản rồi đánh dấu. */
export default function RefundOrders({ orders, photos, back }: { orders: RefundClaim[]; photos: Map<string, string>; back: string }) {
  return (
    <>
      <p className="notice small">Đối chiếu sao kê, tự chuyển khoản cho khách, rồi mới bấm Đã hoàn tiền. Trang không tự chuyển tiền.</p>
      <ul className="forum-list">
        {orders.map((r) => {
          const url = r.photo ? photos.get(r.photo) : null
          const key = <><input type="hidden" name="id" value={r.id} /><input type="hidden" name="back" value={back} /></>
          return (
            <li key={r.id} className="card order-card receipt-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {url ? <a href={url} target="_blank" rel="noreferrer"><img src={url} alt={`Biên lai đơn ${showCode(r.payment_code)}`} loading="lazy" /></a> : <p className="small muted m-0">{r.photo ? 'Không mở được ảnh.' : 'Khách không kèm ảnh.'}</p>}
              <div className="stack">
                <div className="order-top"><div><strong>{showCode(r.payment_code)}</strong><div className="small muted">{kindOf(r)} · {r.member?.display_name ?? 'Thành viên'} · {fmtTime(r.created_at)}</div></div><span className={`chip${r.status === 'refunded' ? ' mint' : r.status === 'rejected' ? ' danger' : ''}`}>{REFUND_STATUS[r.status]}</span></div>
                <dl className="kv small">
                  <dt>Khách đòi</dt><dd><strong>{formatVnd(r.amount_vnd)}</strong></dd>
                  <dt>Trang đã thấy</dt><dd>{r.seen_vnd > 0 ? formatVnd(r.seen_vnd) : 'Chưa thấy tiền, hãy tìm trong sao kê'}</dd>
                  <dt>Ngân hàng</dt><dd>{r.bank_name}</dd>
                  <dt>Số tài khoản</dt><dd><CopyText text={r.account_number} /></dd>
                  <dt>Chủ tài khoản</dt><dd>{r.account_name}</dd>
                  {r.note && <><dt>Khách ghi</dt><dd>{r.note}</dd></>}
                  {r.reply && <><dt>Đã trả lời</dt><dd>{r.reply}</dd></>}
                </dl>
                {r.status === 'pending' && (
                  <>
                    <ConfirmForm action={decideRefund} className="promo-form m-0" ask={{ title: `Đã hoàn ${formatVnd(r.amount_vnd)} cho đơn ${showCode(r.payment_code)}?`, text: 'Khách được báo là tiền đã chuyển. Bước này không đổi lại được.', yes: 'Đã hoàn tiền', check: 'Tôi đã chuyển khoản số tiền này cho khách' }}>
                      {key}<input type="hidden" name="ok" value="1" />
                      <label className="field"><span>Mã giao dịch, không bắt buộc</span><input name="reply" maxLength={300} autoComplete="off" /></label>
                      <button className="btn small" type="submit">Đã hoàn tiền</button>
                    </ConfirmForm>
                    <details><summary className="small">Từ chối</summary>
                      <form action={decideRefund} className="promo-form mt-s">{key}<input type="hidden" name="ok" value="0" />
                        <label className="field"><span>Lý do, khách sẽ đọc được</span><input name="reply" required maxLength={300} placeholder="Chưa thấy khoản tiền này, bạn gửi lại biên lai giúp" /></label>
                        <button className="btn secondary danger small" type="submit">Từ chối khiếu nại</button>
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
