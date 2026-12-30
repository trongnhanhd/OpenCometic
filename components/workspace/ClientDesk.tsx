import { acceptProposal, closeOrder, declineProposal, sendOrder } from '@/app/workspace/actions'
import { ConfirmForm } from '@/components/admin/ConfirmDialog'
import Icon from '@/components/Icon'
import Link from '@/components/Link'
import { answerLabels, type Client } from '@/lib/campaign'
import { CLIENT_DESK, NOTE, makerLine, type MakerCard, type Order, type Proposal } from '@/lib/workspace'
import DeliveryCard from './DeliveryCard'
import { PHONE, Terms, Words, ZaloLink, day } from './parts'

function ProposalCard({ p, open, premium, phone }: { p: Proposal; /** yêu cầu còn chờ chọn */ open: boolean; premium: boolean; phone: string | null }) {
  const name = p.maker?.name ?? p.delivery?.by ?? 'Chuyên gia'
  const picked = p.status === 'accepted'
  return (
    <li className={`ws-proposal${picked ? ' picked' : ''}`}>
      <div className="ws-who">
        <strong>{name}</strong>
        {picked && <span className="chip mint">Bạn đã chọn</span>}
        {p.maker ? <span className="small muted">{makerLine(p.maker)}</span> : <span className="small muted">Đã rời trang</span>}
      </div>
      <Words text={p.message} />
      <Terms price={p.price_vnd} days={p.days} />
      {p.maker && <details className="small"><summary>Về {name}</summary><Words text={p.maker.intro} />{p.maker.link && <a href={p.maker.link} target="_blank" rel="noopener nofollow ugc">Xem hồ sơ, sản phẩm đã làm</a>}</details>}
      {picked && p.maker?.phone && <div className="row wrap-row"><ZaloLink phone={p.maker.phone} /></div>}
      {picked && !p.delivery && p.maker && <p className="small muted m-0">Công thức riêng hiện ở đây khi {name} bàn giao. Bạn nhận được email.</p>}
      {p.delivery && p.delivered_at && <DeliveryCard delivery={p.delivery} on={day(p.delivered_at)} />}
      {open && p.status === 'sent' && (
        <div className="ws-acts">
          {premium ? (
            <ConfirmForm action={acceptProposal} className="ws-pick" ask={{ title: `Chọn ${name}?`, text: `${name} sẽ thấy tên, email và số Zalo bạn điền. Các đề xuất khác được đóng lại. OpenCosmetic chưa thu tiền hộ: hai bên tự thoả thuận giá và cách trả.`, yes: `Chọn ${name}` }}>
              <input type="hidden" name="id" value={p.id} />
              <label className="field"><span>Số Zalo của bạn, có thể bỏ trống</span><input name="phone" type="tel" inputMode="tel" autoComplete="tel" pattern={PHONE} title="10 chữ số, ví dụ 0912 345 678" maxLength={20} defaultValue={phone ?? ''} /></label>
              <button className="btn pill" type="submit">Chọn {name}</button>
            </ConfirmForm>
          ) : (
            <Link className="btn pill" href="/nang-cap?ky=12#goi" data-pro="pro" aria-haspopup="dialog">Lấy Pro để chọn {name}</Link>
          )}
          <form action={declineProposal}><input type="hidden" name="id" value={p.id} /><button className="link-btn small" type="submit">Bỏ đề xuất này</button></form>
        </div>
      )}
    </li>
  )
}

const STATUS = (o: Order) => {
  const waiting = o.proposals.filter((p) => p.status === 'sent').length
  if (o.status === 'closed') return 'Đã đóng'
  if (o.status === 'matched') return o.proposals.some((p) => p.delivery) ? 'Đã nhận công thức' : 'Đã chọn chuyên gia'
  return waiting ? `${waiting} đề xuất đang chờ bạn` : 'Đang chờ đề xuất'
}

function OrderCard({ order: o, premium, phone }: { order: Order; premium: boolean; phone: string | null }) {
  const open = o.status === 'pending_match'
  // Chọn xong thì các đề xuất còn lại không còn ích gì
  const shown = o.proposals.filter((p) => (open ? p.status !== 'declined' : p.status === 'accepted'))
  return (
    <article className="card ws-order">
      <header><span className={`chip${open ? '' : ' mint'}`}>{STATUS(o)}</span><span className="small muted">Gửi {day(o.created_at)}</span></header>
      <Words text={o.note} />
      <p className="small muted m-0">{answerLabels(o.segment, o.answers).join('. ')}.</p>
      {shown.length > 0 && <ul className="ws-proposals">{shown.map((p) => <ProposalCard key={p.id} p={p} open={open} premium={premium} phone={phone} />)}</ul>}
      {open && !premium && shown.length > 0 && <p className="small m-0">Bạn đọc mọi đề xuất miễn phí. Chọn chuyên gia để nhận công thức riêng là quyền lợi của gói Pro.</p>}
      {open && (
        <ConfirmForm action={closeOrder} ask={{ title: 'Đóng yêu cầu này?', text: 'Chuyên gia không gửi thêm đề xuất được nữa. Bạn gửi được yêu cầu mới sau đó.', yes: 'Đóng yêu cầu' }}>
          <input type="hidden" name="id" value={o.id} /><button className="link-btn small" type="submit">Đóng yêu cầu</button>
        </ConfirmForm>
      )}
    </article>
  )
}

function AskForm({ segment, anyMaker }: { segment: Client; anyMaker: boolean }) {
  return (
    <form action={sendOrder} className="card ws-ask">
      <label className="field"><span>Bạn cần công thức riêng như thế nào?</span>
        <textarea name="note" rows={4} required minLength={NOTE.min} maxLength={NOTE.max} placeholder={CLIENT_DESK[segment].hint} />
      </label>
      <p className="small muted m-0">
        Chuyên gia đọc được phần bạn viết và các câu bạn đã trả lời, không thấy tên hay cách liên hệ. Xem đề xuất miễn phí; chọn chuyên gia để nhận công thức riêng là quyền lợi của gói Pro.
        {!anyMaker && ' Trang đang xác nhận những chuyên gia đầu tiên, nên ban quản trị đọc yêu cầu của bạn trước.'}
      </p>
      <div><button className="btn pill" type="submit">Gửi yêu cầu</button></div>
    </form>
  )
}

/** Phần của khách: gửi yêu cầu, đọc và chọn đề xuất, nhận công thức riêng */
export default function ClientDesk({ segment, orders, makers, premium, phone }: { segment: Client; orders: Order[]; makers: MakerCard[]; premium: boolean; phone: string | null }) {
  const live = orders.filter((o) => o.status !== 'closed')
  const waiting = orders.some((o) => o.status === 'pending_match')
  const ask = <AskForm segment={segment} anyMaker={makers.length > 0} />
  return (
    <>
      <section id="yeu-cau" className="ws-part" aria-labelledby="yeu-cau-h">
        <h2 id="yeu-cau-h">Công thức riêng cho bạn</h2>
        {live.map((o) => <OrderCard key={o.id} order={o} premium={premium} phone={phone} />)}
        {!waiting && (live.length ? <details><summary>Gửi yêu cầu mới</summary>{ask}</details> : ask)}
      </section>
      {makers.length > 0 && (
        <section className="ws-part" aria-labelledby="ai-nhan">
          <h2 id="ai-nhan">Ai đang nhận yêu cầu</h2>
          <ul className="ws-makers">
            {makers.map((m) => <li key={m.name} className="card"><strong>{m.name} <Icon name="verified" label="Trang đã xác nhận" /></strong><span className="small muted">{makerLine(m)}</span><p className="small m-0">{m.intro}</p></li>)}
          </ul>
        </section>
      )}
    </>
  )
}
