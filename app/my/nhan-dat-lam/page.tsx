import type { Metadata } from 'next'
import Link from '@/components/Link'
import { redirect } from 'next/navigation'
import { ConfirmForm } from '@/components/admin/ConfirmDialog'
import Flash from '@/components/Flash'
import Icon from '@/components/Icon'
import GroupClock from '@/components/made/GroupClock'
import GroupNote from '@/components/made/GroupNote'
import MadeFormula from '@/components/made/MadeFormula'
import OrderFrame from '@/components/orders/OrderFrame'
import TrackingFields from '@/components/orders/TrackingFields'
import { KIT_ORDER_SELECT, fmtG, orderSize, orderStatus, type KitOrder } from '@/lib/kit-orders'
import { formatVnd } from '@/lib/labels'
import { MAKER_KIND, MAKER_STATUS, type MadeGroup, type MadeLine, type MadeMaker, type MadePayout } from '@/lib/made'
import { shopGroup } from '@/lib/my-orders'
import { showCode } from '@/lib/payment'
import { loadProvinces } from '@/lib/sharing'
import { getViewer } from '@/lib/supabase/server'
import { applyMaker, returnMade, setAccepting, shipMade, trackMade } from './actions'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Nhận đặt làm', robots: { index: false } }

type Me = Pick<MadeMaker, 'id' | 'kind' | 'name' | 'intro' | 'producer' | 'lead_days' | 'price_pct'> & { contact: string | null; share_pct: number | null; status: string; reply: string | null; accepting: boolean }
type Order = KitOrder & { paid_at: string; lines: MadeLine[]; payout: MadePayout | null }

const day = (iso: string, plus = 0) => new Date(Date.parse(iso) + plus * 86_400_000).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: 'numeric', month: 'numeric' }).replace('-', '/')

function Profile({ me, days }: { me: Me | null; days: number }) {
  return (
    <form action={applyMaker} className="card panel stack">
      <label className="field"><span>Nơi sản xuất và số giấy chứng nhận đủ điều kiện sản xuất mỹ phẩm, hiện cho khách</span><input name="producer" required minLength={5} maxLength={300} defaultValue={me?.producer} placeholder="Xưởng ABC, Quận 7, TP.HCM, số giấy…" /></label>
      {me?.status === 'approved' && <p className="small muted m-0">Đổi mục trên thì hồ sơ chờ xác nhận lại, khách tạm thời chưa chọn được bạn.</p>}
      <div className="field-grid two">
        <label className="field"><span>Điện thoại hoặc Zalo, chỉ ban quản trị thấy</span><input name="contact" required minLength={5} maxLength={120} defaultValue={me?.contact ?? ''} /></label>
        <label className="field"><span>Số ngày làm, tính từ lúc khách trả tiền</span><input name="lead_days" type="number" min={1} max={60} step={1} defaultValue={me?.lead_days ?? days} /></label>
      </div>
      <label className="field"><span>Giới thiệu ngắn, hiện cho khách</span><input name="intro" minLength={2} maxLength={200} defaultValue={me?.intro ?? ''} placeholder="Chuyên kem dưỡng, làm theo mẻ nhỏ" /></label>
      {!me && <label className="check-line small"><input type="checkbox" required /> <span>Giấy chứng nhận còn hiệu lực. Tôi chỉ dùng công thức và thông tin của khách để làm và gửi đơn đó.</span></label>}
      <div><button className="btn pill" type="submit">{me ? 'Lưu' : 'Gửi đăng ký'}</button></div>
    </form>
  )
}

function Card({ order: o, province, days }: { order: Order; province: string | null; days: number }) {
  const id = <input type="hidden" name="id" value={o.id} />
  const slip = <Link className="btn secondary pill" href={`/my/nhan-dat-lam/phieu?id=${o.id}`} target="_blank"><Icon name="assignment" /> In phiếu làm</Link>
  return (
    <OrderFrame id={`don-${o.id}`} code={showCode(o.payment_code)} sub={o.status === 'PAID' ? `Khách trả tiền ${day(o.paid_at)}, nên gửi trước ${day(o.paid_at, days)}` : `Khách trả tiền ${day(o.paid_at)}`}
      title={o.recipe_title} size={orderSize(o)} total={o.payout ? formatVnd(o.payout.amount_vnd) : '–'} totalNote={o.payout?.paid_at ? `đã trả bạn ${day(o.payout.paid_at)}` : 'trả bạn khi giao xong'}
      group={shopGroup(o)} status={orderStatus(o)} carrier={o.carrier} tracking={o.tracking_code}>
      <dl className="kv small">
        <dt>Giao tới</dt><dd>{o.recipient ? <>{o.recipient}, <a href={`tel:${o.phone}`}>{o.phone}</a><br />{o.address}, {province}</> : 'Khách đã xoá tài khoản'}</dd>
        {o.note && <><dt>Ghi chú</dt><dd>{o.note}</dd></>}
      </dl>
      <GroupNote group={o.group} waiting={o.status === 'PAID'} slip={`/my/nhan-dat-lam/phieu?dot=${o.group?.id}`} />
      <MadeFormula order={o} lines={o.lines} open={o.status === 'PAID'} />
      <div className="kit-acts">
        <form action={o.status === 'PAID' ? shipMade : trackMade} className="promo-form m-0">
          {id}<TrackingFields carrier={o.carrier} value={o.tracking_code} />
          <button className={`btn pill${o.status === 'PAID' ? '' : ' secondary'}`} type="submit">{o.status === 'PAID' ? 'Đã gửi hàng' : 'Lưu vận đơn'}</button>
          {slip}
        </form>
        {o.status === 'PAID' && (
          <details><summary className="small">Không làm được đơn này</summary>
            <ConfirmForm action={returnMade} className="promo-form" ask={{ title: `Trả đơn ${showCode(o.payment_code)} về?`, text: 'OpenCosmetic sẽ làm hoặc giao nơi khác. Bạn không xem được đơn này nữa.', yes: 'Trả đơn', danger: true }}>
              {id}<label className="field"><span>Lý do, gửi cho ban quản trị</span><input name="note" required minLength={2} maxLength={300} /></label>
              <button className="btn secondary pill" type="submit">Trả đơn về</button>
            </ConfirmForm>
          </details>
        )}
      </div>
    </OrderFrame>
  )
}

/** Cửa hàng, chuyên gia đăng ký nhận đặt làm, rồi làm và gửi các đơn khách đã trả tiền */
export default async function MakerPage() {
  const { supabase, user } = await getViewer()
  if (!user) redirect('/login?next=/my/nhan-dat-lam')
  const [{ data: row }, { data: kind }, { data: settings }, provinces] = await Promise.all([
    supabase.from('made_makers').select('id, kind, name, intro, producer, contact, lead_days, price_pct, share_pct, status, reply, accepting').eq('user_id', user.id).maybeSingle(),
    supabase.rpc('my_maker_kind'),
    supabase.from('made_settings').select('lead_days').maybeSingle(),
    loadProvinces(supabase),
  ])
  const me = row as Me | null
  const days = settings?.lead_days ?? 7
  const head = (
    <>
      <header className="page-head"><h1>Nhận đặt làm</h1><p className="lead">Khách chọn bạn làm sẵn sản phẩm theo công thức trên trang. Khách trả tiền cho OpenCosmetic, bạn nhận phần của mình khi đơn giao xong.</p></header>
      <Flash />
    </>
  )
  if (!me)
    return (
      <>
        {head}
        {kind ? (
          <>
            <h2>Đăng ký với tư cách {MAKER_KIND[kind as MadeMaker['kind']].toLowerCase()}</h2>
            <p className="small">Ban quản trị đối chiếu giấy chứng nhận rồi xác nhận, và đặt mức giá cùng phần tiền bạn nhận.</p>
            <Profile me={null} days={days} />
          </>
        ) : (
          <div className="empty-state">
            <Icon name="blender" />
            <p>Dành cho cửa hàng và chuyên gia đã được trang xác nhận.</p>
            <p className="small">Cửa hàng cần <Link href="/nang-cap#business">gói Business</Link>, hoặc đã được liên kết với tài khoản ở mục <Link href="/suppliers">Nơi mua</Link>. Chuyên gia cần danh hiệu do ban quản trị cấp, xem ở trang <Link href="/governance">Quản trị cộng đồng</Link>.</p>
          </div>
        )}
      </>
    )

  const [{ data, error }, { data: groupData }] = await Promise.all([supabase.from('kit_orders').select(`${KIT_ORDER_SELECT}, paid_at, lines:made_order_lines(position, name_vi, inci_name, percentage), payout:made_payouts(amount_vnd, paid_at)`)
    .eq('maker_id', me.id).not('paid_at', 'is', null).neq('status', 'CANCELLED').order('paid_at', { ascending: false }).limit(200),
    supabase.rpc('made_group_cards', { p_maker: me.id })])
  const gathering = (groupData ?? []) as MadeGroup[]
  const orders = (data ?? []) as unknown as Order[]
  // Đơn cần làm: khách trả tiền trước thì làm trước
  const todo = orders.filter((o) => o.status === 'PAID').reverse()
  const sent = orders.filter((o) => o.status === 'SHIPPING')
  const done = orders.filter((o) => o.status === 'COMPLETED')
  const owed = done.reduce((n, o) => n + (o.payout && !o.payout.paid_at ? Number(o.payout.amount_vnd) : 0), 0)
  const card = (o: Order) => <Card key={o.id} order={o} province={provinces.find((p) => p.code === o.province)?.name_vi ?? o.province} days={me.lead_days ?? days} />
  const live = me.status === 'approved'
  return (
    <>
      {head}
      <section className={`card panel made-switch${live && me.accepting ? ' on' : ''}`} aria-labelledby="trang-thai">
        <div>
          <h2 id="trang-thai" className="m-0">{live ? (me.accepting ? 'Đang nhận đơn' : 'Đang tạm nghỉ') : MAKER_STATUS[me.status]}</h2>
          <p className="small m-0">
            {live ? `${me.accepting ? `Khách thấy “${me.name}” ở trang Đặt làm.` : 'Khách chưa chọn được bạn cho tới khi bạn nhận đơn lại.'} Giá bằng ${me.price_pct}% bảng giá chung, bạn nhận ${me.share_pct}% tiền hàng và toàn bộ phí gửi.`
              : me.status === 'pending' ? 'Ban quản trị đang đối chiếu giấy chứng nhận. Bạn sẽ có thông báo khi xong.'
              : me.status === 'declined' ? `Lý do: ${me.reply ?? 'chưa ghi'}. Sửa hồ sơ bên dưới rồi gửi lại.`
              : `${me.reply ?? 'Ban quản trị đã tạm dừng hồ sơ này'}. Đơn đã nhận vẫn cần làm xong.`}
          </p>
        </div>
        {live && <form action={setAccepting}><input type="hidden" name="on" value={me.accepting ? '0' : '1'} /><button className={`btn pill${me.accepting ? ' secondary' : ''}`} type="submit">{me.accepting ? 'Tạm nghỉ' : 'Nhận đơn lại'}</button></form>}
      </section>

      {error ? <p className="error mt-l">Chưa đọc được đơn. Tải lại trang để thử lại.</p> : (
        <>
          {(live || todo.length > 0) && <section className="mt-l"><h2>Cần làm{todo.length > 0 && ` (${todo.length})`}</h2>{todo.length ? <ul className="forum-list">{todo.map(card)}</ul> : <p className="muted">Chưa có đơn nào. Khách trả tiền xong thì đơn hiện ở đây và bạn được báo.</p>}</section>}
          {gathering.length > 0 && (
            <section className="mt-l"><h2>Đang gom đơn đặt chung ({gathering.length})</h2>
              <p className="small">Khoá đơn và khách trả tiền xong thì đơn hiện ở mục Cần làm. Bạn chuẩn bị nguyên liệu trước được.</p>
              <ul className="forum-list">{gathering.map((g) => <li key={g.id} className="card order-card group-card"><div className="order-top"><div><strong><Link href={`/recipes/${g.recipe.slug}`}>{g.recipe.title}</Link></strong><div className="small muted">{g.people} người, {fmtG(g.total_gram)}</div></div><GroupClock until={g.closes_at} /></div></li>)}</ul>
            </section>
          )}
          {sent.length > 0 && <section className="mt-l"><h2>Đang giao ({sent.length})</h2><ul className="forum-list">{sent.map(card)}</ul></section>}
          {done.length > 0 && (
            <section className="mt-l"><h2>Đã xong ({done.length})</h2>
              {owed > 0 && <p className="small">OpenCosmetic còn trả bạn {formatVnd(owed)}.</p>}
              <div className="table-wrap data-table"><table className="small">
                <thead><tr><th>Đơn</th><th>Khách đánh giá</th><th className="num">Phần của bạn</th></tr></thead>
                <tbody>{done.map((o) => (
                  <tr key={o.id} id={`don-${o.id}`}><td>{showCode(o.payment_code)}<div className="row-sub">{o.recipe_title}, {orderSize(o)}</div></td><td data-label="Khách đánh giá">{o.rating ? `${o.rating}/5 sao${o.review ? `, “${o.review}”` : ''}` : 'Chưa có'}</td><td className="num" data-label="Phần của bạn">{formatVnd(o.payout?.amount_vnd)}<div className="row-sub">{o.payout?.paid_at ? `đã trả ${day(o.payout.paid_at)}` : 'chưa trả'}</div></td></tr>
                ))}</tbody>
              </table></div>
            </section>
          )}
        </>
      )}

      <section className="mt-l" aria-labelledby="ho-so"><h2 id="ho-so">Hồ sơ nhận đặt làm</h2><Profile key={`${me.status}-${me.producer}`} me={me} days={days} /></section>
    </>
  )
}
