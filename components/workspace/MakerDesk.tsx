import { deliver, saveMaker, sendProposal } from '@/app/workspace/actions'
import Icon from '@/components/Icon'
import Link from '@/components/Link'
import { MAKER_DESK, SEGMENTS, answerLabels, isClient, type Client } from '@/lib/campaign'
import { GENTLE_PATH, gentleBySlug } from '@/lib/gentle-list'
import { CLIENT_TAG, MAKER_FIELDS, MESSAGE, type BoardItem, type MakerInput, type MakerProfile, type SentItem, type Workspace } from '@/lib/workspace'
import { PHONE, Terms, Words, ZaloLink, day } from './parts'

const STATE: Record<MakerProfile['status'], string> = { pending: 'Đang chờ xác nhận', approved: 'Đang nhận yêu cầu', declined: 'Chưa được xác nhận', paused: 'Đang tạm dừng' }
const SENT: Record<SentItem['status'], string> = { sent: 'Chờ khách trả lời', accepted: 'Khách đã chọn bạn', declined: 'Khách không chọn' }

function Profile({ value: v, first }: { value: Partial<MakerInput>; first: boolean }) {
  return (
    <form action={saveMaker} className="card panel stack">
      <div className="field-grid two">
        <label className="field"><span>Tên hiện cho khách</span><input name="name" required minLength={2} maxLength={80} defaultValue={v.name} placeholder="Tên bạn, phòng Lab hoặc xưởng" /></label>
        <label className="field"><span>Số Zalo, chỉ khách đã chọn bạn thấy</span><input name="phone" type="tel" inputMode="tel" autoComplete="tel" pattern={PHONE} title="10 chữ số, ví dụ 0912 345 678" required maxLength={20} defaultValue={v.phone} /></label>
        {MAKER_FIELDS.map((q) => (
          <label key={q.name} className="field"><span>{q.label}</span>
            <select name={q.name} required defaultValue={v[q.name as 'field' | 'years' | 'standard'] ?? ''}><option value="" disabled>Chọn</option>{q.options.map((o) => <option key={o.code} value={o.code}>{o.label}</option>)}</select>
          </label>
        ))}
        <label className="field"><span>Liên kết tới hồ sơ, giấy chứng nhận hoặc sản phẩm đã làm</span><input name="link" type="url" maxLength={300} defaultValue={v.link} placeholder="https://" /></label>
      </div>
      <label className="field"><span>Giới thiệu, hiện cho khách</span><textarea name="intro" rows={3} required minLength={20} maxLength={600} defaultValue={v.intro} placeholder="Bạn đã làm loại sản phẩm nào, nhận việc gì, số lượng tối thiểu bao nhiêu" /></label>
      {first && <label className="check-line small"><input type="checkbox" required /> <span>Thông tin trên là thật. Tôi chỉ dùng yêu cầu và cách liên hệ của khách để làm công thức cho họ.</span></label>}
      <div><button className="btn pill" type="submit">{first ? 'Gửi hồ sơ' : 'Lưu hồ sơ'}</button></div>
    </form>
  )
}

/** Nhu cầu của khách, dùng ở cả danh sách chờ và đề xuất đã gửi */
function Need({ x }: { x: BoardItem | SentItem }) {
  const got = x.formula ? gentleBySlug(x.formula) : null
  return (
    <>
      <header><span className="chip">{CLIENT_TAG[x.segment]}</span><span className="small muted">Gửi {day(x.created_at)}{'proposals' in x && x.proposals > 0 && `, đã có ${x.proposals} đề xuất`}</span></header>
      <Words text={x.note} />
      <p className="small muted m-0">{answerLabels(x.segment, x.answers).join('. ')}.{got && <> Đang có công thức <Link href={`${GENTLE_PATH}/${got.slug}`}>{got.name}</Link>.</>}</p>
    </>
  )
}

function Offer({ order, value: v }: { order: string; value?: SentItem }) {
  return (
    <form action={sendProposal} className="ws-ask">
      <input type="hidden" name="order" value={order} />
      <label className="field"><span>Đề xuất của bạn</span><textarea name="message" rows={4} required minLength={MESSAGE.min} maxLength={MESSAGE.max} defaultValue={v?.message} placeholder="Bạn sẽ làm gì, khách nhận được gì, cần khách cho biết thêm điều gì" /></label>
      <div className="field-grid">
        <label className="field"><span>Giá, đồng</span><input name="price" type="number" inputMode="numeric" min={0} max={1000000000} step={1} defaultValue={v?.price_vnd ?? ''} placeholder="Chưa báo" /></label>
        <label className="field"><span>Số ngày làm</span><input name="days" type="number" inputMode="numeric" min={1} max={180} step={1} defaultValue={v?.days ?? ''} /></label>
      </div>
      <div><button className="btn pill" type="submit">{v ? 'Lưu đề xuất' : 'Gửi đề xuất'}</button></div>
    </form>
  )
}

function Sent({ x, recipes }: { x: SentItem; recipes: { id: string; title_vi: string }[] }) {
  return (
    <li className="card ws-order">
      <Need x={x} />
      <div className={`ws-proposal${x.status === 'accepted' ? ' picked' : ''}`}>
        <div className="ws-who"><span className={`chip${x.status === 'accepted' ? ' mint' : ''}`}>{x.status === 'sent' && x.order_status !== 'pending_match' ? 'Khách đã đóng yêu cầu' : SENT[x.status]}</span></div>
        <Words text={x.message} />
        <Terms price={x.price_vnd} days={x.days} />
        {x.status === 'sent' && x.order_status === 'pending_match' && <details className="small"><summary>Sửa đề xuất</summary><Offer order={x.order_id} value={x} /></details>}
        {x.client && (
          <>
            <p className="small m-0">Khách: <strong>{x.client.name}</strong>, <a href={`mailto:${x.client.email}`}>{x.client.email}</a></p>
            {x.client.phone && <div className="row wrap-row"><ZaloLink phone={x.client.phone} /></div>}
            {x.delivered && x.delivered_at && <p className="ok small m-0">Đã bàn giao {x.delivered} ngày {day(x.delivered_at)}.</p>}
            {recipes.length ? (
              <form action={deliver} className="ws-pick">
                <input type="hidden" name="id" value={x.id} />
                <label className="field"><span>{x.delivered ? 'Giao bản mới' : 'Bàn giao công thức'}</span>
                  <select name="recipe" required defaultValue=""><option value="" disabled>Chọn công thức bạn đã soạn</option>{recipes.map((r) => <option key={r.id} value={r.id}>{r.title_vi}</option>)}</select>
                </label>
                <button className={`btn pill${x.delivered ? ' secondary' : ''}`} type="submit">Bàn giao</button>
              </form>
            ) : <p className="small m-0">Soạn công thức ở <Link href="/recipes/new">trang Tạo công thức</Link>, để bản nháp cũng được, rồi quay lại đây bàn giao.</p>}
          </>
        )}
      </div>
    </li>
  )
}

/** Phần của chuyên gia, xưởng: hồ sơ, yêu cầu đang chờ, đề xuất đã gửi và bàn giao */
export default function MakerDesk({ data, draft, only, recipes }: { data: Workspace; /** lấy từ biểu mẫu đăng ký khi chưa có hồ sơ */ draft: Partial<MakerInput>; only?: string; recipes: { id: string; title_vi: string }[] }) {
  const { maker: m, board, sent } = data
  const pick = isClient(only) ? only : undefined
  const list = board.filter((x) => !pick || x.segment === pick)
  const count = (s: Client) => board.filter((x) => x.segment === s).length
  return (
    <>
      {m && (
        <section className="card panel ws-state" data-state={m.status}>
          <Icon name={m.status === 'approved' ? 'verified' : m.status === 'pending' ? 'schedule' : 'warning'} />
          <div>
            <h2 className="m-0">{STATE[m.status]}</h2>
            <p className="small m-0">{
              m.status === 'approved' ? 'Có yêu cầu mới thì bạn nhận thông báo trên trang. Khách chọn bạn thì có thêm email.'
              : m.status === 'pending' ? 'Ban quản trị đang đối chiếu hồ sơ. Xong thì bạn có thông báo, rồi thấy yêu cầu của khách ở đây.'
              : m.status === 'declined' ? `Lý do: ${m.reply}. Sửa hồ sơ bên dưới rồi lưu lại để gửi xét lần nữa.` : `Lý do: ${m.reply}.`}</p>
          </div>
        </section>
      )}
      {m?.status === 'approved' && (
        <section id="dang-cho" className="ws-part" aria-labelledby="dang-cho-h">
          <h2 id="dang-cho-h">Yêu cầu đang chờ{board.length > 0 && ` (${board.length})`}</h2>
          {board.length > 0 && (
            <nav className="ux-filter" aria-label="Nhóm khách"><span className="segmented">
              <Link href={`${MAKER_DESK}#dang-cho`} aria-current={!pick ? 'true' : undefined}>Tất cả</Link>
              {(Object.keys(CLIENT_TAG) as Client[]).filter((s) => count(s) > 0 || s === pick).map((s) => <Link key={s} href={`${MAKER_DESK}&nhom=${SEGMENTS[s].link}#dang-cho`} aria-current={pick === s ? 'true' : undefined}>{CLIENT_TAG[s]} ({count(s)})</Link>)}
            </span></nav>
          )}
          {list.length ? (
            <ul className="ws-list">{list.map((x) => <li key={x.id} className="card ws-order"><Need x={x} /><details><summary>Gửi đề xuất</summary><Offer order={x.id} /></details></li>)}</ul>
          ) : <p className="muted m-0">Chưa có yêu cầu nào đang chờ. Có yêu cầu mới thì bạn nhận thông báo.</p>}
        </section>
      )}
      {sent.length > 0 && (
        <section id="da-gui" className="ws-part" aria-labelledby="da-gui-h">
          <h2 id="da-gui-h">Đề xuất đã gửi ({sent.length})</h2>
          <ul className="ws-list">{sent.map((x) => <Sent key={x.id} x={x} recipes={recipes} />)}</ul>
        </section>
      )}
      <section id="ho-so" className="ws-part" aria-labelledby="ho-so-h">
        <h2 id="ho-so-h">Hồ sơ chuyên gia</h2>
        {!m && <p className="m-0">Ban quản trị đọc hồ sơ rồi xác nhận. Khách thấy mọi mục trừ số Zalo.</p>}
        {m && m.status !== 'declined' ? (
          <details><summary>Xem và sửa hồ sơ</summary>{m.status === 'approved' && <p className="small muted">Đổi tên, kinh nghiệm, nơi làm việc hoặc liên kết thì hồ sơ chờ xác nhận lại.</p>}<Profile value={{ ...m, link: m.link ?? '' }} first={false} /></details>
        ) : <Profile value={m ? { ...m, link: m.link ?? '' } : draft} first={!m} />}
      </section>
    </>
  )
}
