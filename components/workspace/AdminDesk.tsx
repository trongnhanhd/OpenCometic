import { closeAnyOrder, reviewMaker } from '@/app/admin/chien-dich/actions'
import { ConfirmForm } from '@/components/admin/ConfirmDialog'
import Link from '@/components/Link'
import { MAKER_DESK, answerLabels, zaloHref, zaloText, type Answers, type Client } from '@/lib/campaign'
import type { createClient } from '@/lib/supabase/server'
import { CLIENT_TAG, makerLine, type MakerProfile } from '@/lib/workspace'
import { Words, day } from './parts'

type Maker = MakerProfile & { user_id: string; created_at: string }
type Row = { id: string; segment: Client; answers: Answers; note: string; status: string; created_at: string; member: { display_name: string } | null; order_proposals: { status: string; delivered_at: string | null }[] }
const MAKER: Record<Maker['status'], string> = { pending: 'Chờ xác nhận', approved: 'Đang nhận yêu cầu', declined: 'Chưa xác nhận', paused: 'Tạm dừng' }
const ORDER: Record<string, string> = { pending_match: 'Đang chờ', matched: 'Đã chọn chuyên gia', closed: 'Đã đóng' }

/** Bàn làm việc nhìn từ phía quản trị: xét hồ sơ chuyên gia, xem yêu cầu nào chưa ai trả lời */
export default async function AdminDesk({ db }: { db: Awaited<ReturnType<typeof createClient>> }) {
  const [{ data: makerRows, error: e1 }, { data: orderRows, error: e2 }] = await Promise.all([
    db.from('maker_profiles').select('*').order('created_at', { ascending: false }).limit(200),
    db.from('formula_orders').select('id, segment, answers, note, status, created_at, member:profiles(display_name), order_proposals(status, delivered_at)').order('created_at', { ascending: false }).limit(100),
  ])
  if (e1 || e2) console.error(`chien-dich: ${(e1 ?? e2)!.message}`)
  // Hồ sơ đang chờ đứng trước
  const makers = ((makerRows ?? []) as Maker[]).sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending'))
  const orders = ((orderRows ?? []) as unknown as Row[]).sort((a, b) => Number(b.status === 'pending_match') - Number(a.status === 'pending_match'))
  return (
    <>
      <section id="chuyen-gia" className="mt-l">
        <h2>Chuyên gia, xưởng{makers.length > 0 && ` (${makers.length})`}</h2>
        <p className="small muted">Chỉ xác nhận khi đã xem giấy tờ hoặc sản phẩm. Khách thấy dấu “Trang đã xác nhận” cạnh tên và đọc nguyên văn mức họ khai, kể cả CGMP hay ISO 22716.</p>
        {!makers.length ? <p className="small muted">Chưa có hồ sơ nào.</p> : (
          <ul className="lead-list">
            {makers.map((m) => (
              <li key={m.user_id} className="card">
                <div className="row wrap-row"><strong>{m.name}</strong><span className={`chip${m.status === 'approved' ? ' mint' : ''}`}>{MAKER[m.status]}</span><span className="small muted">{makerLine(m)}. Gửi {day(m.created_at)}</span></div>
                <Words text={m.intro} />
                <p className="small m-0"><a href={zaloHref(m.phone)} target="_blank" rel="noopener">Nhắn Zalo{zaloText(m.phone)}</a>{m.link ? <> · <a href={m.link} target="_blank" rel="noopener nofollow">{m.link}</a></> : <span className="muted"> · chưa có liên kết hồ sơ</span>}{m.reply && <span className="muted"> · Đã trả lời: {m.reply}</span>}</p>
                <form action={reviewMaker} className="ws-review">
                  <input type="hidden" name="id" value={m.user_id} />
                  <input name="reply" maxLength={300} placeholder="Lý do, khi chưa xác nhận hoặc tạm dừng" aria-label={`Trả lời ${m.name}`} />
                  {m.status !== 'approved' && <button className="btn pill small-btn" name="status" value="approved" type="submit">Xác nhận</button>}
                  <button className="btn secondary pill small-btn" name="status" value={m.status === 'approved' ? 'paused' : 'declined'} type="submit">{m.status === 'approved' ? 'Tạm dừng' : 'Chưa xác nhận'}</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section id="yeu-cau" className="mt-l">
        <h2>Yêu cầu công thức riêng{orders.length > 0 && ` (${orders.length})`}</h2>
        <p className="small muted">Chuyên gia đã xác nhận trả lời ở <Link href={MAKER_DESK}>Bàn làm việc</Link>. Bạn cũng trả lời được ở đó sau khi tự gửi và xác nhận một hồ sơ cho OpenCosmetic.</p>
        {!orders.length ? <p className="small muted">Chưa có yêu cầu nào.</p> : (
          <ul className="lead-list">
            {orders.map((o) => {
              const n = o.order_proposals.length, given = o.order_proposals.some((p) => p.delivered_at)
              return (
                <li key={o.id} className="card">
                  <div className="row wrap-row"><strong>{o.member?.display_name ?? 'Thành viên'}</strong><span className="chip">{CLIENT_TAG[o.segment]}</span><span className={`chip${o.status === 'matched' ? ' mint' : ''}`}>{given ? 'Đã bàn giao' : ORDER[o.status]}</span><span className="small muted">Gửi {day(o.created_at)}, {n ? `${n} đề xuất` : 'chưa có đề xuất'}</span></div>
                  <Words text={o.note} />
                  <p className="small muted m-0">{answerLabels(o.segment, o.answers).join('. ')}.</p>
                  {o.status === 'pending_match' && <ConfirmForm action={closeAnyOrder} ask={{ title: 'Đóng yêu cầu này?', text: 'Dùng khi nội dung không phù hợp. Chuyên gia không còn thấy yêu cầu, khách gửi được yêu cầu khác.', yes: 'Đóng yêu cầu', danger: true }}><input type="hidden" name="id" value={o.id} /><button className="link-btn small" type="submit">Đóng yêu cầu</button></ConfirmForm>}
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </>
  )
}
