import Form from 'next/form'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import Flash from '@/components/Flash'
import Icon from '@/components/Icon'
import ShopKitItems from '@/components/ShopKitItems'
import { KIT_ORDER_SELECT, PAY_LABEL, TO_SHIP, fmtG, holdExpired, orderStatus, type KitOrder } from '@/lib/kit-orders'
import { formatVnd } from '@/lib/labels'
import { loadProvinces } from '@/lib/sharing'
import { getViewer } from '@/lib/supabase/server'
import { moveOrder, saveSettings } from './actions'
import ImportForm from './ImportForm'
import PriceForm from './PriceForm'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Bán bộ kit' }

type Db = Awaited<ReturnType<typeof getViewer>>['supabase']
type Row = { item_id: string; name_vi: string; inci_name: string | null; price_vnd: number | null; pack_gram: number | null; stock: number; recipes: number; total: number }
type Search = { muc?: string; loc?: string; q?: string; trang?: string }
const TABS = [
  { key: 'don', label: 'Đơn hàng', icon: 'local_shipping' },
  { key: 'gia', label: 'Giá nguyên liệu', icon: 'science' },
  { key: 'dung-cu', label: 'Giá dụng cụ', icon: 'handyman' },
  { key: 'nhap-tep', label: 'Nhập từ tệp', icon: 'playlist_add' },
  { key: 'cai-dat', label: 'Phí gửi, giữ hàng', icon: 'payments' },
] as const
const query = (o: Record<string, string | undefined>) => new URLSearchParams(Object.entries(o).filter((e): e is [string, string] => !!e[1])).toString()

// ------------------------------------------------------------------ Đơn hàng
const ORDER_TABS = [
  { key: 'can-gui', label: 'Cần gửi' },
  { key: 'cho-tien', label: 'Chờ chuyển khoản' },
  { key: 'dang-giao', label: 'Đang giao' },
  { key: 'xong', label: 'Đã xong' },
]

async function Orders({ db, tab }: { db: Db; tab: string }) {
  const base = db.from('kit_orders').select(KIT_ORDER_SELECT)
  const q = tab === 'cho-tien' ? base.eq('status', 'PENDING_PAYMENT').eq('payment_method', 'VIETQR')
    : tab === 'dang-giao' ? base.eq('status', 'SHIPPING') : tab === 'xong' ? base.in('status', ['COMPLETED', 'CANCELLED']) : base.or(TO_SHIP)
  // Việc cần làm: đơn cũ trước. Đơn đã xong: đơn mới trước
  const [{ data, error }, provinces] = await Promise.all([q.order('created_at', { ascending: tab !== 'xong' }).limit(50), loadProvinces(db)])
  const orders = (data ?? []) as unknown as KitOrder[]
  const back = query({ muc: 'don', loc: tab })
  return (
    <>
      <nav className="chips mb-m" aria-label="Lọc đơn">
        {ORDER_TABS.map((t) => <Link key={t.key} className={`chip${t.key === tab ? ' active' : ''}`} aria-current={t.key === tab ? 'page' : undefined} href={`/admin/bo-kit?muc=don&loc=${t.key}`}>{t.label}</Link>)}
      </nav>
      {error ? <p className="error">Chưa đọc được đơn. Tải lại trang để thử lại.</p> : orders.length === 0 ? <p className="muted">Không có đơn nào ở mục này.</p> : (
        <ul className="forum-list">
          {orders.map((o) => (
            <li key={o.id} id={`don-${o.id}`} className="card order-card">
              <div className="post-head">
                <div>
                  <strong>{o.payment_code}</strong> · {o.recipe ? <Link href={`/recipes/${o.recipe.slug}`}>{o.recipe_title}</Link> : o.recipe_title}, mẻ {fmtG(o.batch_size_gram)}
                  <div className="small muted">{new Date(o.created_at).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })} · {PAY_LABEL[o.payment_method]}</div>
                </div>
                <span className={`chip${o.status === 'COMPLETED' ? ' mint' : o.status === 'CANCELLED' || holdExpired(o) ? ' danger' : ''}`}>{holdExpired(o) ? 'Quá hạn giữ hàng' : orderStatus(o)}</span>
              </div>
              <dl className="kv small">
                <dt>{o.payment_method === 'COD' ? 'Thu khi giao' : 'Tổng tiền'}</dt><dd><strong>{formatVnd(o.total_vnd)}</strong></dd>
                {o.recipient ? <><dt>Giao tới</dt><dd>{o.recipient}, <a href={`tel:${o.phone}`}>{o.phone}</a><br />{o.address}, {provinces.find((p) => p.code === o.province)?.name_vi ?? o.province}</dd></> : <><dt>Người mua</dt><dd>Đã xoá tài khoản</dd></>}
                {o.note && <><dt>Ghi chú</dt><dd>{o.note}</dd></>}
                {o.tracking_code && <><dt>Mã vận đơn</dt><dd>{o.tracking_code}</dd></>}
              </dl>
              <details open={tab === 'can-gui'}><summary className="small">{o.items.length} món cần đóng</summary><ShopKitItems order={o} /></details>
              {o.status !== 'COMPLETED' && o.status !== 'CANCELLED' && (
                <div className="kit-acts">
                  <form action={moveOrder} className="promo-form m-0">
                    <input type="hidden" name="id" value={o.id} /><input type="hidden" name="back" value={back} />
                    {tab === 'can-gui' && <label className="field"><span>Mã vận đơn</span><input name="tracking_code" maxLength={80} autoComplete="off" placeholder="Có thể để trống" /></label>}
                    {tab === 'can-gui' && <button className="btn pill" name="status" value="SHIPPING" type="submit">Đã gửi hàng</button>}
                    {tab === 'cho-tien' && <button className="btn pill" name="status" value="PAID" type="submit">Đã nhận tiền</button>}
                    {tab === 'dang-giao' && <button className="btn pill" name="status" value="COMPLETED" type="submit">{o.payment_method === 'COD' ? 'Đã giao, đã thu tiền' : 'Đã giao xong'}</button>}
                  </form>
                  <details className="small">
                    <summary>Huỷ đơn</summary>
                    <form action={moveOrder}>
                      <input type="hidden" name="id" value={o.id} /><input type="hidden" name="back" value={back} />
                      <p>Hàng được trả về kho và người mua được báo.{(o.status === 'PAID' || (o.status === 'SHIPPING' && o.payment_method === 'VIETQR')) && ` Bạn cần tự chuyển trả khách ${formatVnd(o.total_vnd)}.`}</p>
                      <button className="btn secondary pill small-btn danger-btn" name="status" value="CANCELLED" type="submit">Huỷ đơn {o.payment_code}</button>
                    </form>
                  </details>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

// ------------------------------------------------------------------ Giá và kho
const PER_PAGE = 40
const SHOW = [
  { key: 'dang-dung', label: 'Có công thức dùng' },
  { key: 'chua-gia', label: 'Chưa có giá' },
  { key: 'dang-ban', label: 'Đang bán' },
  { key: 'het', label: 'Hết hàng' },
  { key: 'tat-ca', label: 'Tất cả' },
]

async function Catalog({ db, sp, tools }: { db: Db; sp: Search; tools: boolean }) {
  const loc = SHOW.find((s) => s.key === sp.loc)?.key ?? SHOW[0].key
  const page = Math.max(1, Math.trunc(Number(sp.trang)) || 1)
  const [{ data, error }, { data: cover }] = await Promise.all([
    db.rpc('kit_catalog', { p_kind: tools ? 'equipment' : 'ingredient', p_show: loc, p_q: sp.q ?? '', p_limit: PER_PAGE, p_offset: (page - 1) * PER_PAGE }),
    db.rpc('kit_coverage').maybeSingle(),
  ])
  if (error) return <p className="error">Chưa đọc được danh sách. Tải lại trang để thử lại.</p>
  const rows = (data ?? []) as Row[]
  const pages = Math.ceil(Number(rows[0]?.total ?? 0) / PER_PAGE)
  const muc = tools ? 'dung-cu' : 'gia'
  const at = (o: { loc?: string; trang?: string }) => query({ muc, q: sp.q, loc: o.loc ?? loc, trang: o.trang })
  const c = cover as { sellable: number; total: number } | null
  const v = (n: number | null) => (n == null ? '' : String(Number(n)))
  const step = tools ? '1' : '0.01'

  return (
    <>
      {!tools && c && <p><strong>{c.sellable} trong {c.total} công thức</strong> đã đủ giá để bán thành bộ kit. Món được nhiều công thức dùng nhất xếp trước, nên nhập giá từ trên xuống.</p>}
      <Form action="/admin/bo-kit" className="promo-form">
        <input type="hidden" name="muc" value={muc} /><input type="hidden" name="loc" value={loc} />
        <label className="field"><span>Tìm món</span><input name="q" type="search" defaultValue={sp.q} maxLength={80} /></label>
        <button className="btn secondary pill" type="submit">Tìm</button>
      </Form>
      <nav className="chips mb-m" aria-label="Lọc món">{SHOW.map((s) => <Link key={s.key} className={`chip${s.key === loc ? ' active' : ''}`} aria-current={s.key === loc ? 'page' : undefined} href={`/admin/bo-kit?${at({ loc: s.key })}`}>{s.label}</Link>)}</nav>
      {rows.length === 0 ? <p className="muted">Không có món nào khớp.</p> : (
        <PriceForm key={`${at({})}-${page}`} nav={(
          <>
            {page > 1 && <Link className="btn secondary pill" href={`/admin/bo-kit?${at({ trang: String(page - 1) })}`}>Trang trước</Link>}
            {page < pages && <Link className="btn secondary pill" href={`/admin/bo-kit?${at({ trang: String(page + 1) })}`}>Trang sau ({page}/{pages})</Link>}
          </>
        )}>
          <input type="hidden" name="kind" value={tools ? 'equipment' : 'ingredient'} />
          <div className="table-wrap data-table"><table className="kit-prices">
            <thead><tr><th>{tools ? 'Dụng cụ' : 'Nguyên liệu'}</th><th>{tools ? 'Giá một món (đ)' : 'Giá mỗi gram (đ)'}</th>{!tools && <th>Cỡ gói (g)</th>}<th>{tools ? 'Tồn kho (món)' : 'Tồn kho (g)'}</th></tr></thead>
            <tbody>
              {rows.map((r) => {
                const seen = [v(r.price_vnd), v(r.pack_gram), v(r.stock)]
                return (
                  // key: lưu xong số tồn đổi thì dựng lại các ô theo số mới
                  <tr key={`${r.item_id}-${seen.join('-')}`}>
                    <td>
                      <strong>{r.name_vi}</strong><div className="row-sub">{r.recipes} công thức dùng{r.price_vnd != null && r.pack_gram != null && `, gói ${fmtG(r.pack_gram)} giá ${formatVnd(Math.round(Number(r.price_vnd) * Number(r.pack_gram)))}`}</div>
                      <input type="hidden" name="id" value={r.item_id} /><input type="hidden" name={`name:${r.item_id}`} value={r.name_vi} /><input type="hidden" name={`seen:${r.item_id}`} value={JSON.stringify(seen)} />
                    </td>
                    <td data-label={tools ? 'Giá (đ)' : 'Giá mỗi gram (đ)'}><input name={`price:${r.item_id}`} type="number" min={step} step={step} defaultValue={seen[0]} aria-label={`Giá của ${r.name_vi}`} /></td>
                    {!tools && <td data-label="Cỡ gói (g)"><input name={`pack:${r.item_id}`} type="number" min="0.01" max="5000" step="0.01" defaultValue={seen[1]} aria-label={`Cỡ gói của ${r.name_vi}`} /></td>}
                    <td data-label={tools ? 'Tồn (món)' : 'Tồn kho (g)'}><input name={`stock:${r.item_id}`} type="number" min="0" step={step} defaultValue={seen[2]} aria-label={`Tồn kho của ${r.name_vi}`} /></td>
                  </tr>
                )
              })}
            </tbody>
          </table></div>
          <p className="small muted">Nhập số liền, ví dụ 1500. Để trống giá là chưa bán món đó. Số tồn đã trừ hàng của các đơn chưa huỷ.</p>
        </PriceForm>
      )}
    </>
  )
}

async function Settings({ db }: { db: Db }) {
  const { data: s } = await db.from('kit_settings').select('ship_fee_vnd, free_ship_from_vnd, vietqr_ship_discount_vnd, hold_hours, max_open_orders').maybeSingle()
  if (!s) return <p className="error">Chưa đọc được cài đặt. Tải lại trang để thử lại.</p>
  return (
    <form action={saveSettings} className="card panel stack">
      <div className="field-grid two">
        <label className="field"><span>Phí gửi mỗi đơn (đ)</span><input name="ship_fee_vnd" type="number" min={0} max={1000000} step={1} required defaultValue={s.ship_fee_vnd} /></label>
        <label className="field"><span>Miễn phí gửi khi tiền hàng từ (đ)</span><input name="free_ship_from_vnd" type="number" min={1} max={1000000000} step={1} defaultValue={s.free_ship_from_vnd ?? ''} placeholder="Để trống: luôn tính phí" /></label>
        <label className="field"><span>Giảm phí gửi khi trả trước VietQR (đ)</span><input name="vietqr_ship_discount_vnd" type="number" min={0} max={1000000} step={1} required defaultValue={s.vietqr_ship_discount_vnd} /></label>
        <label className="field"><span>Giữ hàng cho đơn VietQR (giờ)</span><input name="hold_hours" type="number" min={1} max={168} step={1} required defaultValue={s.hold_hours} /></label>
        <label className="field"><span>Số đơn chưa trả tiền tối đa mỗi người</span><input name="max_open_orders" type="number" min={1} max={50} step={1} required defaultValue={s.max_open_orders} /></label>
      </div>
      <p className="small muted m-0">Thay đổi áp dụng cho đơn đặt từ bây giờ.</p>
      <div><button className="btn pill" type="submit">Lưu cài đặt</button></div>
    </form>
  )
}

export default async function AdminKits({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams
  const { supabase, user, isAdmin } = await getViewer()
  if (!user) redirect('/login?next=/admin/bo-kit')
  if (!isAdmin) return <p className="error">Trang này chỉ dành cho quản trị viên.</p>
  const tab = TABS.find((t) => t.key === sp.muc)?.key ?? 'don'
  return (
    <>
      <header className="page-head">
        <h1>Bán bộ kit</h1>
        <p className="lead">Bộ kit OpenCosmetic tự đóng từ công thức trên web. Bộ kit do thành viên đăng bán nằm ở trang <Link href="/kits">Bộ kit</Link>.</p>
      </header>
      <Flash />
      <nav className="chips mb-l" aria-label="Mục">
        {TABS.map((t) => <Link key={t.key} className={`chip big${t.key === tab ? ' active' : ''}`} aria-current={t.key === tab ? 'page' : undefined} href={`/admin/bo-kit?muc=${t.key}`}><Icon name={t.icon} /> {t.label}</Link>)}
      </nav>
      {tab === 'don' ? <Orders db={supabase} tab={ORDER_TABS.find((t) => t.key === sp.loc)?.key ?? 'can-gui'} /> : tab === 'cai-dat' ? <Settings db={supabase} /> : tab === 'nhap-tep' ? <ImportForm /> : <Catalog db={supabase} sp={sp} tools={tab === 'dung-cu'} />}
    </>
  )
}
