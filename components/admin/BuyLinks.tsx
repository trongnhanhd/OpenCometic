import Link from '@/components/Link'
import { ConfirmForm } from '@/components/admin/ConfirmDialog'
import Icon from '@/components/Icon'
import { IngredientField } from '@/components/IngredientPick'
import { DISCLOSURE, PLATFORM, type ItemKind, type StoredLink } from '@/lib/buy-links'
import { readAll } from '@/lib/read-all'
import type { getViewer } from '@/lib/supabase/server'
import { changeLink, saveLink } from '@/app/admin/kho/links'

type Db = Awaited<ReturnType<typeof getViewer>>['supabase']
type Item = { id: string; name_vi: string; affiliate_links: StoredLink[] }
type Click = { item_id: string; platform: string; seller: string; source: string; clicks: number }
const DAYS = 30
const firstDay = () => new Date(Date.now() - (DAYS - 1) * 864e5).toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' })

const LinkKey = ({ kind, id, link, op }: { kind: ItemKind; id: string; link: StoredLink; op: string }) => (
  <>{Object.entries({ loai: kind, id, platform: link.platform, seller: link.seller, op }).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}</>
)

/** Tab Link mua của trang Giá, tồn kho: mọi link tiếp thị đang có, lượt bấm từng link, thêm, tắt và xoá. */
export default async function BuyLinks({ supabase, kind }: { supabase: Db; kind: ItemKind }) {
  const tools = kind === 'equipment'
  const [{ data: items, error }, { data: clicks }, { data: equipment }] = await Promise.all([
    readAll<Item>((from, to) => supabase.from(tools ? 'equipment' : 'ingredients').select('id, name_vi, affiliate_links').neq('affiliate_links', '[]').order('name_vi').order('id').range(from, to)),
    readAll<Click>((from, to) => supabase.from('affiliate_clicks').select('item_id, platform, seller, source, clicks').eq('item_kind', kind).gte('day', firstDay())
      .order('day').order('item_id').order('platform').order('seller').order('source').range(from, to)),
    tools ? supabase.from('equipment').select('id, name_vi').order('name_vi') : Promise.resolve({ data: [] }),
  ])
  const sum = (test: (c: Click) => boolean) => clicks.filter(test).reduce((n, c) => n + c.clicks, 0)
  const count = (n: number) => n.toLocaleString('vi-VN')

  return (
    <>
      <nav className="chips mb-l" aria-label="Loại món">
        <Link className={`chip${tools ? '' : ' active'}`} aria-current={tools ? undefined : 'page'} href="/admin/kho?xem=link"><Icon name="science" /> Nguyên liệu</Link>
        <Link className={`chip${tools ? ' active' : ''}`} aria-current={tools ? 'page' : undefined} href="/admin/kho?xem=link&loai=dung-cu"><Icon name="handyman" /> Dụng cụ</Link>
      </nav>

      <form action={saveLink} className="card panel stack mb-l">
        <h2 className="m-0">Thêm link</h2>
        <input type="hidden" name="loai" value={kind} />
        <div className="field-grid two">
          <label className="field"><span>{tools ? 'Dụng cụ' : 'Nguyên liệu'}</span>
            {tools ? (
              <select name="id" required defaultValue=""><option value="" disabled>Chọn dụng cụ</option>{(equipment ?? []).map((e) => <option key={e.id} value={e.id}>{e.name_vi}</option>)}</select>
            ) : <IngredientField name="id" required exclude={['ing_aqua']} />}
          </label>
          <label className="field"><span>Tên nhà bán</span><input name="seller" required minLength={2} maxLength={80} autoComplete="off" placeholder="Tên shop trên sàn" /></label>
          <label className="field"><span>Link tiếp thị</span><input name="url" type="url" required maxLength={500} autoComplete="off" placeholder="https://s.shopee.vn/…" /></label>
        </div>
        <p className="small muted m-0">Link hiện thành nút mua ngay sau khi lưu. Lấy link trong tài khoản tiếp thị liên kết của bạn trên Shopee hoặc Lazada. Nhập lại cùng nhà bán thì link mới thay link cũ. Trang có nút mua tự ghi câu: “{DISCLOSURE}”</p>
        <div><button className="btn pill" type="submit">Lưu link</button></div>
      </form>

      <section>
        <div className="section-head"><h2>Đang có link</h2><span className="count-pill">{items.length}</span></div>
        <p className="small muted">
          {DAYS} ngày qua: {count(sum(() => true))} lượt bấm{!tools && `, ${count(sum((c) => c.source === 'lab'))} từ Phòng pha chế và ${count(sum((c) => c.source === 'inci'))} từ Phân tích thành phần`}. Lượt bấm của ban quản trị không được đếm. Đơn hàng và hoa hồng xem ở báo cáo của sàn.
        </p>
        {error ? <p className="error">Chưa đọc được danh sách link. Tải lại trang để thử lại.</p> : items.length === 0 ? <p className="muted">Chưa có link nào. Thêm link đầu tiên ở trên.</p> : (
          <div className="table-wrap data-table"><table>
            <thead><tr><th>{tools ? 'Dụng cụ' : 'Nguyên liệu'}</th><th>Nơi bán</th><th className="num">Lượt bấm</th><th><span className="sr-only">Thao tác</span></th></tr></thead>
            <tbody>
              {items.flatMap((i) => i.affiliate_links.map((l, n) => {
                const off = l.active === false
                return (
                  <tr key={`${i.id}-${l.platform}-${l.seller}`} id={n === 0 ? `mon-${i.id}` : undefined}>
                    <td><Link href={tools ? `/equipment#${i.id}` : `/ingredients/${i.id}`}><strong>{i.name_vi}</strong></Link></td>
                    <td><a href={l.url} target="_blank" rel="noopener noreferrer">{PLATFORM[l.platform]}, {l.seller}</a>{off && <div className="row-sub">Đang tắt</div>}</td>
                    <td className="num">{count(sum((c) => c.item_id === i.id && c.platform === l.platform && c.seller === l.seller))}</td>
                    <td>
                      <div className="promo-acts">
                        <form action={changeLink}><LinkKey kind={kind} id={i.id} link={l} op={off ? 'on' : 'off'} /><button className="btn secondary pill small-btn" type="submit">{off ? 'Bật' : 'Tắt'}</button></form>
                        <ConfirmForm action={changeLink} ask={{ title: `Xoá link ${PLATFORM[l.platform]} của ${l.seller}?`, text: `Nút mua ${i.name_vi} ở nhà bán này sẽ biến mất. Muốn tạm ẩn thì bấm Tắt.`, yes: 'Xoá link', danger: true }}>
                          <LinkKey kind={kind} id={i.id} link={l} op="delete" /><button className="btn secondary pill small-btn" type="submit">Xoá</button>
                        </ConfirmForm>
                      </div>
                    </td>
                  </tr>
                )
              }))}
            </tbody>
          </table></div>
        )}
      </section>
    </>
  )
}
