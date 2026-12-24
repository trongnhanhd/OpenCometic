import { fmtTime } from '@/lib/forum'
import { DISPUTE_KIND, DISPUTE_OUTCOME, signDisputePhotos, type Dispute } from '@/lib/disputes'
import { getViewer } from '@/lib/supabase/server'

/** Nội dung một khiếu nại: lý do, ảnh, câu trả lời của người bán và kết quả */
export default async function DisputeBody({ d }: { d: Dispute }) {
  const { supabase } = await getViewer()
  const urls = await signDisputePhotos(supabase, d.photos)
  return (
    <>
      <p className="m-0"><strong>{DISPUTE_KIND[d.kind]}</strong> <span className="small muted">· khiếu nại {fmtTime(d.created_at)}</span></p>
      <p className="small prewrap m-0">{d.body}</p>
      {urls.length > 0 && (
        <div className="dispute-photos">
          {urls.map((u, i) => (
            <a key={u + i} href={u} target="_blank" rel="noopener">
              {/* eslint-disable-next-line @next/next/no-img-element -- ảnh riêng tư qua đường dẫn ký tạm thời */}
              <img src={u} alt={`Ảnh khiếu nại ${i + 1}`} loading="lazy" />
            </a>
          ))}
        </div>
      )}
      {d.seller_reply && <p className="small prewrap m-0"><strong>Người bán trả lời:</strong> {d.seller_reply}</p>}
      {d.outcome && <p className="small prewrap m-0"><strong>Kết quả:</strong> {DISPUTE_OUTCOME[d.outcome]}.{d.decision && ` ${d.decision}`}</p>}
    </>
  )
}
