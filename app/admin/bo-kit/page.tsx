import Link from '@/components/Link'
import { redirect } from 'next/navigation'
import Flash from '@/components/Flash'
import Icon from '@/components/Icon'
import { getViewer } from '@/lib/supabase/server'
import { saveSettings } from './actions'
import PriceForm from './PriceForm'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Dụng cụ và phí gửi bộ kit' }

type Db = Awaited<ReturnType<typeof getViewer>>['supabase']
type Row = { item_id: string; name_vi: string; price_vnd: number | null; stock: number; recipes: number; total: number }
type Search = { muc?: string; loc?: string; trang?: string }
const query = (o: Record<string, string | undefined>) => new URLSearchParams(Object.entries(o).filter((e): e is [string, string] => !!e[1])).toString()

const PER_PAGE = 40
const SHOW = [
  { key: 'tat-ca', label: 'Tất cả' },
  { key: 'chua-gia', label: 'Chưa có giá' },
  { key: 'dang-ban', label: 'Đang bán' },
  { key: 'het', label: 'Hết hàng' },
]

async function Tools({ db, sp }: { db: Db; sp: Search }) {
  const loc = SHOW.find((s) => s.key === sp.loc)?.key ?? 'tat-ca'
  const page = Math.max(1, Math.trunc(Number(sp.trang)) || 1)
  const { data, error } = await db.rpc('kit_catalog', { p_kind: 'equipment', p_show: loc, p_q: '', p_limit: PER_PAGE, p_offset: (page - 1) * PER_PAGE })
  if (error) return <p className="error">Chưa đọc được danh sách. Tải lại trang để thử lại.</p>
  const rows = (data ?? []) as Row[]
  const pages = Math.ceil(Number(rows[0]?.total ?? 0) / PER_PAGE)
  const at = (o: { loc?: string; trang?: string }) => `/admin/bo-kit?${query({ muc: 'dung-cu', loc: o.loc ?? loc, trang: o.trang })}`
  const v = (n: number | null) => (n == null ? '' : String(Number(n)))

  return (
    <>
      <nav className="chips mb-m" aria-label="Lọc món">{SHOW.map((s) => <Link key={s.key} className={`chip${s.key === loc ? ' active' : ''}`} aria-current={s.key === loc ? 'page' : undefined} href={at({ loc: s.key })}>{s.label}</Link>)}</nav>
      {rows.length === 0 ? <p className="muted">Không có món nào khớp.</p> : (
        <PriceForm key={at({ trang: String(page) })} nav={(
          <>
            {page > 1 && <Link className="btn secondary pill" href={at({ trang: String(page - 1) })}>Trang trước</Link>}
            {page < pages && <Link className="btn secondary pill" href={at({ trang: String(page + 1) })}>Trang sau ({page}/{pages})</Link>}
          </>
        )}>
          <div className="table-wrap data-table"><table className="kit-prices">
            <thead><tr><th>Dụng cụ</th><th>Giá một món (đ)</th><th>Tồn kho (món)</th></tr></thead>
            <tbody>
              {rows.map((r) => {
                const seen = [v(r.price_vnd), v(r.stock)]
                return (
                  // key: lưu xong số tồn đổi thì dựng lại các ô theo số mới
                  <tr key={`${r.item_id}-${seen.join('-')}`}>
                    <td>
                      <strong>{r.name_vi}</strong><div className="row-sub">{r.recipes} công thức dùng</div>
                      <input type="hidden" name="id" value={r.item_id} /><input type="hidden" name={`name:${r.item_id}`} value={r.name_vi} /><input type="hidden" name={`seen:${r.item_id}`} value={JSON.stringify(seen)} />
                    </td>
                    <td data-label="Giá (đ)"><input name={`price:${r.item_id}`} type="number" min={1} step={1} defaultValue={seen[0]} aria-label={`Giá của ${r.name_vi}`} /></td>
                    <td data-label="Tồn (món)"><input name={`stock:${r.item_id}`} type="number" min={0} step={1} defaultValue={seen[1]} aria-label={`Tồn kho của ${r.name_vi}`} /></td>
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
  // Đơn, giá nguyên liệu và nhập tệp có trang riêng. Thông báo đơn mới vẫn trỏ về /admin/bo-kit nên không có muc là sang trang đơn
  if (sp.muc === 'gia') redirect('/admin/kho')
  if (sp.muc === 'nhap-tep') redirect('/admin/kho?nhap=1')
  if (!sp.muc || sp.muc === 'don') redirect('/admin/don-hang')
  const { supabase, user, isAdmin } = await getViewer()
  if (!user) redirect('/login?next=/admin/bo-kit')
  if (!isAdmin) return <p className="error">Trang này chỉ dành cho quản trị viên.</p>
  const settings = sp.muc === 'cai-dat'
  return (
    <>
      <header className="page-head"><h1>Dụng cụ và phí gửi bộ kit</h1></header>
      <Flash />
      <nav className="chips mb-l" aria-label="Mục">
        <Link className={`chip big${settings ? '' : ' active'}`} aria-current={settings ? undefined : 'page'} href="/admin/bo-kit?muc=dung-cu"><Icon name="handyman" /> Giá dụng cụ</Link>
        <Link className={`chip big${settings ? ' active' : ''}`} aria-current={settings ? 'page' : undefined} href="/admin/bo-kit?muc=cai-dat"><Icon name="payments" /> Phí gửi, giữ hàng</Link>
      </nav>
      {settings ? <Settings db={supabase} /> : <Tools db={supabase} sp={sp} />}
    </>
  )
}
