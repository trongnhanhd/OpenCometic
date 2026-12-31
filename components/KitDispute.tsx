import DisputeBody from '@/components/DisputeBody'
import PhotoInput from '@/components/PhotoInput'
import { addDisputePhoto, openDispute, replyDispute, withdrawDispute } from '@/app/kits/dispute-actions'
import { DISPUTE_DAYS, DISPUTE_KIND, DISPUTE_PHOTOS } from '@/lib/disputes'
import { daysSince } from '@/lib/labels'
import type { KitRequest } from '@/lib/kits'

/** Khiếu nại của một đơn bộ kit: người mua gửi, người bán trả lời hoặc nhận hoàn tiền */
export default function KitDispute({ o, role, back }: { o: KitRequest; role: 'buyer' | 'seller'; back: string }) {
  const d = o.dispute
  // Người bán từ chối đơn chuyển khoản: khách có thể đã chuyển tiền
  const refund = o.status === 'declined' && o.payment === 'transfer'
  const canOpen = role === 'buyer' && (!d || d.outcome === 'tu-thoa-thuan')
    && (o.status === 'shipped' || (o.status === 'accepted' && o.payment === 'transfer') || (refund && daysSince(o.updated_at) < DISPUTE_DAYS) || (o.status === 'received' && !!o.received_at && daysSince(o.received_at) < DISPUTE_DAYS))
  if (!d && !canOpen) return null
  return (
    <div className="dispute-box" id={`khieu-nai-${o.id}`}>
      {d && <DisputeBody d={d} />}

      {d?.status === 'open' && (
        <>
          <p className="small muted m-0">{role === 'buyer' ? 'Người bán và ban quản trị đã nhận khiếu nại.' : 'Hãy trả lời người mua.'} Nếu hai bên không tự thoả thuận được, ban quản trị xem ảnh, câu trả lời rồi quyết định.</p>
          {role === 'seller' && (
            <form action={replyDispute} className="stack">
              <input type="hidden" name="id" value={d.id} /><input type="hidden" name="back" value={back} />
              <label className="field"><span>Trả lời người mua</span><textarea name="reply" rows={2} maxLength={1000} defaultValue={d.seller_reply ?? ''} /></label>
              <div className="row-actions">
                <button className="btn small" type="submit">Gửi trả lời</button>
                <button className="btn secondary small" type="submit" name="refund" value="1">Đồng ý hoàn tiền</button>
              </div>
              <p className="small muted m-0">Đồng ý hoàn tiền thì đơn thành hoàn hàng. Bạn tự chuyển tiền cho người mua; OpenCosmetic không giữ tiền.</p>
            </form>
          )}
          {d.photos.length < DISPUTE_PHOTOS && (
            <form action={addDisputePhoto} className="promo-form m-0">
              <input type="hidden" name="id" value={d.id} /><input type="hidden" name="back" value={back} />
              <label className="field"><span>Thêm ảnh</span><PhotoInput required /></label>
              <button className="btn secondary small" type="submit">Tải lên</button>
            </form>
          )}
          {role === 'buyer' && (
            <form action={withdrawDispute}>
              <input type="hidden" name="id" value={d.id} /><input type="hidden" name="back" value={back} />
              <button className="btn secondary small" type="submit">Đã thoả thuận xong, rút khiếu nại</button>
            </form>
          )}
        </>
      )}

      {canOpen && (
        <details>
          <summary className={refund ? 'btn secondary small' : 'small'}>{d ? 'Khiếu nại lại' : refund ? 'Khiếu nại hoàn tiền' : 'Có vấn đề với đơn này?'}</summary>
          <form action={openDispute} className="stack mt-s">
            <input type="hidden" name="order_id" value={o.id} /><input type="hidden" name="back" value={back} />
            <label className="field"><span>Vấn đề</span><select name="kind" required defaultValue={refund ? 'chua-hoan' : ''}><option value="" disabled>Chọn vấn đề</option>{Object.entries(DISPUTE_KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <label className="field"><span>Mô tả</span><textarea name="body" rows={3} required minLength={10} maxLength={1000} placeholder={refund ? 'Số tiền đã chuyển, ngày chuyển, tài khoản nhận lại tiền' : 'Thiếu gì, hỏng thế nào, bạn muốn xử lý ra sao'} /></label>
            <label className="field"><span>Ảnh, không bắt buộc</span><PhotoInput /></label>
            <button className="btn small" type="submit">Gửi khiếu nại</button>
            <p className="small muted m-0">Nhắn người bán trước nếu có thể. Khiếu nại được trong {DISPUTE_DAYS} ngày từ khi {refund ? 'đơn bị từ chối' : 'nhận hàng'}. Chỉ bạn, người bán và ban quản trị xem được.</p>
          </form>
        </details>
      )}
    </div>
  )
}
