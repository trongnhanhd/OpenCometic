import Link from '@/components/Link'
import { ConfirmForm } from '@/components/admin/ConfirmDialog'
import Icon from '@/components/Icon'
import { formatVnd } from '@/lib/labels'
import { MAKER_KIND, MAKER_STATUS, type MadeMaker } from '@/lib/made'
import { showCode } from '@/lib/payment'
import type { getViewer } from '@/lib/supabase/server'
import { payMaker, saveMaker, setMakerStatus } from './actions'

type Db = Awaited<ReturnType<typeof getViewer>>['supabase']
type Maker = Omit<MadeMaker, 'title' | 'done' | 'rating'> & { contact: string | null; share_pct: number | null; status: string; reply: string | null; accepting: boolean; member: { expert_title: string | null } | null }
type Due = { order_id: string; amount_vnd: number; order: { payment_code: string; recipe_title: string; maker_name: string | null }; maker: { contact: string | null } | null }

const Percent = ({ name, label, value, min, max }: { name: string; label: string; value?: number | null; min: number; max: number }) => (
  <label className="field"><span>{label}</span><input name={name} type="number" min={min} max={max} step={1} required defaultValue={value ?? ''} /></label>
)
const PRICE = 'Giá so với bảng giá chung (%)'
const SHARE = 'Trả nơi làm (% tiền hàng)'

function Who({ m }: { m: Maker }) {
  return (
    <>
      <strong>{m.user_id ? <Link href={`/u/${m.user_id}`}>{m.name}</Link> : m.name}</strong>
      <div className="row-sub">{[MAKER_KIND[m.kind], m.member?.expert_title, !m.user_id && 'chưa có tài khoản'].filter(Boolean).join(', ')}</div>
    </>
  )
}

function Request({ m }: { m: Maker }) {
  return (
    <li id={`noi-${m.id}`} className="card order-card">
      <div><Who m={m} /></div>
      <dl className="kv small">
        <dt>Nơi sản xuất</dt><dd>{m.producer}</dd>
        <dt>Liên hệ</dt><dd>{m.contact ?? 'Chưa ghi'}</dd>
        {m.intro && <><dt>Giới thiệu</dt><dd>{m.intro}</dd></>}
        <dt>Số ngày làm</dt><dd>{m.lead_days ?? 'Theo cài đặt chung'}</dd>
      </dl>
      <form action={setMakerStatus} className="promo-form">
        <input type="hidden" name="id" value={m.id} /><input type="hidden" name="status" value="approved" />
        <Percent name="price_pct" label={PRICE} value={m.price_pct} min={50} max={500} />
        <Percent name="share_pct" label={SHARE} value={m.share_pct} min={0} max={100} />
        <button className="btn pill" type="submit">Xác nhận</button>
      </form>
      <details><summary className="small">Chưa xác nhận được</summary>
        <form action={setMakerStatus} className="promo-form">
          <input type="hidden" name="id" value={m.id} /><input type="hidden" name="status" value="declined" />
          <label className="field"><span>Lý do, gửi cho nơi đăng ký</span><input name="reply" required minLength={2} maxLength={300} placeholder="Thiếu số giấy chứng nhận" /></label>
          <button className="btn secondary pill" type="submit">Gửi lý do</button>
        </form>
      </details>
    </li>
  )
}

/** Cửa hàng, chuyên gia nhận đặt làm: đăng ký chờ xác nhận, tiền cần trả, và danh sách đã xác nhận */
export default async function Makers({ db, edit }: { db: Db; edit?: string }) {
  const [{ data, error }, { data: dueRows }] = await Promise.all([
    db.from('made_makers').select('id, user_id, kind, name, intro, producer, contact, lead_days, price_pct, share_pct, status, reply, accepting, member:profiles(expert_title)').order('created_at').limit(500),
    db.from('made_payouts').select('order_id, amount_vnd, order:kit_orders!inner(payment_code, recipe_title, maker_name), maker:made_makers(contact)').is('paid_at', null).eq('order.status', 'COMPLETED').limit(200),
  ])
  if (error) return <p className="error">Chưa đọc được danh sách nơi làm. Tải lại trang để thử lại.</p>
  const all = (data ?? []) as unknown as Maker[]
  const waiting = all.filter((m) => m.status === 'pending')
  const list = all.filter((m) => m.status !== 'pending')
  const due = (dueRows ?? []) as unknown as Due[]
  const m = list.find((x) => x.id === edit)
  return (
    <>
      {waiting.length > 0 && (
        <section>
          <h2>Chờ xác nhận ({waiting.length})</h2>
          <p className="small">Đối chiếu giấy chứng nhận đủ điều kiện sản xuất mỹ phẩm trước khi xác nhận. Tên, nơi sản xuất và số giấy hiện cho khách.</p>
          <ul className="forum-list">{waiting.map((x) => <Request key={x.id} m={x} />)}</ul>
        </section>
      )}

      {due.length > 0 && (
        <section className="mt-l" id="tra-tien">
          <h2>Cần trả nơi làm ({formatVnd(due.reduce((n, d) => n + Number(d.amount_vnd), 0))})</h2>
          <div className="table-wrap data-table"><table className="small">
            <thead><tr><th>Đơn đã giao xong</th><th>Nơi làm</th><th className="num">Cần trả</th><th><span className="sr-only">Việc</span></th></tr></thead>
            <tbody>{due.map((d) => (
              <tr key={d.order_id}>
                <td><Link href={`/admin/don-hang?loai=dat-lam&tt=COMPLETED&q=${d.order.payment_code}`}>{showCode(d.order.payment_code)}</Link><div className="row-sub">{d.order.recipe_title}</div></td>
                <td data-label="Nơi làm">{d.order.maker_name}{d.maker?.contact && <div className="row-sub">{d.maker.contact}</div>}</td>
                <td className="num" data-label="Cần trả"><strong>{formatVnd(d.amount_vnd)}</strong></td>
                <td><ConfirmForm action={payMaker} ask={{ title: `Đã chuyển ${formatVnd(d.amount_vnd)} cho ${d.order.maker_name}?`, text: 'Trang chỉ ghi lại, không tự chuyển tiền. Bấm sau khi bạn đã chuyển khoản ở ngân hàng.', yes: 'Đã chuyển' }}><input type="hidden" name="id" value={d.order_id} /><button className="btn secondary pill small-btn" type="submit">Đã chuyển tiền</button></ConfirmForm></td>
              </tr>
            ))}</tbody>
          </table></div>
        </section>
      )}

      <section className={waiting.length || due.length ? 'mt-l' : undefined}>
        <h2>Cửa hàng, chuyên gia nhận đặt làm</h2>
        <p className="small">Cửa hàng gói Business và chuyên gia có danh hiệu tự đăng ký ở <Link href="/my/nhan-dat-lam">trang Nhận đặt làm</Link>, rồi bạn xác nhận tại đây. Khách trả tiền cho OpenCosmetic, bạn trả lại nơi làm khi đơn giao xong.</p>
        {list.length === 0 ? <p className="muted">Chưa có nơi nào. Khách đang chỉ đặt được OpenCosmetic làm.</p> : (
          <div className="table-wrap data-table"><table className="small">
            <thead><tr><th>Nơi làm</th><th>Trạng thái</th><th>Giá, phần trả</th><th><span className="sr-only">Việc</span></th></tr></thead>
            <tbody>{list.map((x) => (
              <tr key={x.id} id={`noi-${x.id}`}>
                <td><Who m={x} /><div className="row-sub">{x.producer}{x.contact && `. Liên hệ ${x.contact}`}</div></td>
                <td data-label="Trạng thái"><span className={`chip${x.status === 'approved' ? (x.accepting ? ' mint' : '') : ' danger'}`}>{x.status === 'approved' && !x.accepting ? 'Tạm nghỉ nhận đơn' : MAKER_STATUS[x.status]}</span>{x.reply && <div className="row-sub">{x.reply}</div>}</td>
                <td>{x.price_pct}% giá chung<div className="row-sub">{x.share_pct == null ? 'Chưa đặt phần trả' : `trả nơi làm ${x.share_pct}% tiền hàng`}</div></td>
                <td><div className="row-actions">
                  <Link className="btn secondary pill small-btn" href={`/admin/dat-lam?muc=noi-lam&sua=${x.id}#them`}>Sửa</Link>
                  {x.status === 'approved' && <ConfirmForm action={setMakerStatus} ask={{ title: `Tạm dừng ${x.name}?`, text: 'Khách không chọn được nơi này nữa. Đơn đã nhận vẫn làm tiếp.', yes: 'Tạm dừng', danger: true }}><input type="hidden" name="id" value={x.id} /><input type="hidden" name="status" value="paused" /><button className="btn secondary pill small-btn" type="submit">Tạm dừng</button></ConfirmForm>}
                  {x.status !== 'approved' && x.share_pct != null && <form action={setMakerStatus}><input type="hidden" name="id" value={x.id} /><input type="hidden" name="status" value="approved" /><button className="btn secondary pill small-btn" type="submit">Xác nhận lại</button></form>}
                </div></td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
      </section>

      <section className="mt-l" id="them">
        <h2>{m ? `Sửa ${m.name}` : 'Thêm nơi làm chưa có tài khoản'}</h2>
        {!m && <p className="small">Bạn tự chuyển phiếu làm cho họ và báo đã gửi hàng thay họ.</p>}
        <form key={m?.id ?? ''} action={saveMaker} className="card panel stack">
          {m && <input type="hidden" name="id" value={m.id} />}
          <div className="field-grid two">
            <label className="field"><span>Tên hiện cho khách</span><input name="name" required minLength={2} maxLength={80} defaultValue={m?.name} /></label>
            <label className="field"><span>Loại</span><select name="kind" defaultValue={m?.kind ?? 'shop'}>{Object.entries(MAKER_KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <label className="field"><span>Nơi sản xuất và số giấy chứng nhận, hiện cho khách</span><input name="producer" required minLength={5} maxLength={300} defaultValue={m?.producer} /></label>
            <label className="field"><span>Điện thoại hoặc Zalo, chỉ quản trị viên thấy</span><input name="contact" minLength={5} maxLength={120} defaultValue={m?.contact ?? ''} /></label>
            <label className="field"><span>Giới thiệu ngắn, hiện cho khách</span><input name="intro" minLength={2} maxLength={200} defaultValue={m?.intro ?? ''} /></label>
            <label className="field"><span>Số ngày làm</span><input name="lead_days" type="number" min={1} max={60} step={1} defaultValue={m?.lead_days ?? ''} placeholder="Để trống: theo cài đặt chung" /></label>
            <Percent name="price_pct" label={PRICE} value={m?.price_pct ?? 100} min={50} max={500} />
            <Percent name="share_pct" label={SHARE} value={m?.share_pct} min={0} max={100} />
          </div>
          <p className="small muted m-0">Phí gửi hàng luôn trả đủ cho nơi làm. Đơn đã đặt giữ nguyên giá và phần trả lúc đặt.</p>
          <div className="promo-acts"><button className="btn pill" type="submit"><Icon name="verified" /> {m ? 'Lưu' : 'Thêm và cho khách chọn'}</button>{m && <Link className="btn secondary pill" href="/admin/dat-lam?muc=noi-lam">Thôi</Link>}</div>
        </form>
      </section>
    </>
  )
}
