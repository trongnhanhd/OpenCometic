import { fmtTime } from '@/lib/forum'
import { formatVnd } from '@/lib/labels'
import type { Refund } from '@/lib/refunds'
import RefundForm from './RefundForm'

/** Hoàn tiền của một đơn đã huỷ: nút khiếu nại, hoặc tình trạng khiếu nại đã gửi. Đơn không có tiền để hoàn thì không hiện. */
export default function RefundBox({ refund: r, open }: { refund: Refund | undefined; open?: boolean }) {
  if (!r) return null
  const to = `${r.bank_name}, tài khoản đuôi ${r.account_number?.slice(-4)}`
  return (
    <div className="dispute-box" id={`hoan-tien-${r.code}`}>
      {r.claim_status === 'pending' && <p className="small m-0"><strong>Đang chờ hoàn {formatVnd(Number(r.amount_vnd))}</strong> về {to}. Gửi lúc {fmtTime(r.claimed_at!)}. Bạn được báo khi tiền đã chuyển.</p>}
      {r.claim_status === 'refunded' && <p className="small m-0"><strong>Đã hoàn {formatVnd(Number(r.amount_vnd))}</strong> về {to}, lúc {fmtTime(r.decided_at!)}.{r.reply && ` ${r.reply}`}</p>}
      {r.claim_status === 'rejected' && <p className="small m-0"><strong>Khiếu nại chưa được chấp nhận:</strong> {r.reply}</p>}
      {(!r.claim_status || r.claim_status === 'rejected') && (
        <>
          {!r.claim_status && r.seen > 0 && <p className="small m-0">Trang đã nhận {formatVnd(Number(r.seen))} của đơn này. Gửi khiếu nại để nhận lại tiền.</p>}
          <details open={open}>
            <summary className="btn secondary small">{r.claim_status ? 'Gửi lại khiếu nại' : 'Khiếu nại hoàn tiền'}</summary>
            <RefundForm code={r.code} amount={Number(r.seen || r.due)} needPhoto={!r.seen && !r.has_receipt} />
          </details>
        </>
      )}
    </div>
  )
}
