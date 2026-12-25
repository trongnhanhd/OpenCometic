import { fmtG, needText, type KitOrder } from '@/lib/kit-orders'

type Item = Pick<KitOrder['items'][number], 'id' | 'name_vi' | 'needed_gram' | 'pack_gram' | 'packs'> & { ingredient: { inci_name: string | null } | null }
export type SlipOrder = Pick<KitOrder, 'recipe_title' | 'batch_size_gram' | 'created_at' | 'recipient' | 'phone' | 'address' | 'note' | 'carrier' | 'tracking_code' | 'left_out'> & { items: Item[] }

/** Phiếu cân và đóng gói của một đơn, cho đơn OpenCosmetic và đơn thành viên bán: người đóng cân từng gói theo gram rồi đánh dấu */
export default function PackingSlip({ order: o, heading, province, payment, sets = 1, extras = [] }: {
  order: SlipOrder
  heading: string
  province: string | null
  payment: { label: string; text: string }
  /** Số bộ trong đơn; số gói trong bảng đã nhân sẵn */
  sets?: number
  /** Món kèm theo không cần cân */
  extras?: string[]
}) {
  const items = [...o.items].sort((a, b) => a.id - b.id)
  const weigh = items.filter((i) => i.pack_gram != null)
  const tools = items.filter((i) => i.pack_gram == null)
  const box = <span className="sheet-box" role="img" aria-label="Ô đánh dấu" />
  return (
    <article className="sheet slip">
      <header className="sheet-head">
        <div>
          <h1 className="m-0">{heading}</h1>
          <p className="m-0">{o.recipe_title}, mẻ {fmtG(o.batch_size_gram)}{sets > 1 && <strong>, {sets} bộ</strong>}</p>
          <p className="small muted m-0">Đặt lúc {new Date(o.created_at).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short' })}</p>
        </div>
        <dl className="sheet-fields wide">
          <dt>Người nhận</dt><dd>{o.recipient ?? 'Đã xoá tài khoản'}{o.phone && `, ${o.phone}`}</dd>
          <dt>Địa chỉ</dt><dd>{[o.address, province].filter(Boolean).join(', ')}</dd>
          <dt>{payment.label}</dt><dd>{payment.text}</dd>
          {(o.carrier || o.tracking_code) && <><dt>Vận chuyển</dt><dd>{[o.carrier, o.tracking_code].filter(Boolean).join(', ')}</dd></>}
        </dl>
      </header>
      {o.note && <p><strong>Khách ghi chú:</strong> {o.note}</p>}
      <section className="sheet-block">
        <h2>Nguyên liệu cần cân, chiết ({weigh.length})</h2>
        <div className="sheet-scroll"><table className="sheet-table slip-table">
          <thead><tr><th>Nguyên liệu</th><th className="num">{sets > 1 ? 'Mỗi bộ cần' : 'Công thức cần'}</th><th className="num">Mỗi gói cân</th><th className="num">Số gói</th><th className="num">Tổng</th><th>Số lô</th><th>Xong</th></tr></thead>
          <tbody>
            {weigh.map((i) => (
              <tr key={i.id}>
                <td><strong>{i.name_vi}</strong>{i.ingredient?.inci_name && <div className="small muted">{i.ingredient.inci_name}</div>}</td>
                <td className="num">{needText(i.needed_gram)}</td>
                <td className="num"><strong>{fmtG(i.pack_gram!)}</strong></td>
                <td className="num"><strong>{i.packs}</strong></td>
                <td className="num">{fmtG(Number(i.pack_gram) * i.packs)}</td>
                <td className="slip-lot" />
                <td>{box}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </section>
      {tools.length > 0 && (
        <section className="sheet-block">
          <h2>Dụng cụ ({tools.length})</h2>
          <ul className="sheet-tools-grid">{tools.map((i) => <li key={i.id}>{box} <span className="small">{i.name_vi}, {i.packs} món</span></li>)}</ul>
        </section>
      )}
      {extras.length > 0 && <section className="sheet-block"><h2>Kèm theo</h2><ul className="sheet-tools-grid">{extras.map((x) => <li key={x}>{box} <span className="small">{x}</span></li>)}</ul></section>}
      {o.left_out.length > 0 && <p><strong>Không có trong bộ kit:</strong> {o.left_out.join(', ')}.</p>}
      <dl className="sheet-fields slip-sign"><dt>Người đóng</dt><dd /><dt>Ngày đóng</dt><dd /><dt>Cân nặng cả hộp</dt><dd /></dl>
    </article>
  )
}
