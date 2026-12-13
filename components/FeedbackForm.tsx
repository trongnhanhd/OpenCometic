import { deleteFeedback, saveFeedback } from '@/app/sharing/feedback-actions'
import type { Feedback, FeedbackKind } from '@/lib/trust'

/** Đánh giá một người sau khi trao đổi xong (tốt / chưa tốt và nhận xét ngắn) */
export default function FeedbackForm({ kind, refId, toUser, toName, back, existing }: {
  kind: FeedbackKind
  refId: number
  toUser: string
  toName: string
  back: string
  existing?: Feedback | null
}) {
  return (
    <form action={saveFeedback} className="feedback-form">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="ref_id" value={refId} />
      <input type="hidden" name="to_user" value={toUser} />
      <input type="hidden" name="back" value={back} />
      <p className="m-0 small"><strong>Lần trao đổi với {toName}</strong>{existing && <span className="muted"> · bạn đã đánh giá{existing.status === 'hidden' ? ' (bị ẩn)' : ''}</span>}</p>
      <div className="feedback-pick">
        <label className="check-line"><input type="radio" name="positive" value="1" defaultChecked={existing ? existing.positive : true} required /> <span>Tốt</span></label>
        <label className="check-line"><input type="radio" name="positive" value="0" defaultChecked={existing ? !existing.positive : false} /> <span>Chưa tốt</span></label>
      </div>
      <input name="comment" maxLength={300} defaultValue={existing?.comment ?? ''} placeholder="Đúng hẹn, chiết sạch, nhãn rõ…" aria-label="Nhận xét" />
      <div className="row-actions">
        <button className="btn pill small-btn" type="submit">{existing ? 'Sửa đánh giá' : 'Gửi đánh giá'}</button>
        {existing && <button className="btn secondary pill small-btn" type="submit" formAction={deleteFeedback} name="id" value={existing.id}>Xoá</button>}
      </div>
    </form>
  )
}
