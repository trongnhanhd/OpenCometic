import { fmtG, needText, packText, type KitOrder } from '@/lib/kit-orders'
import { DIFFICULTY, formatVnd, label } from '@/lib/labels'

/** Các món của một đơn OpenCosmetic (đơn đặt làm chỉ có một dòng sản phẩm), dùng cho trang đơn của người mua và trang đóng gói của quản trị viên */
export default function ShopKitItems({ order }: { order: KitOrder }) {
  const items = [...order.items].sort((a, b) => a.id - b.id)
  const made = order.kind === 'made'
  return (
    <>
    <div className="table-wrap data-table"><table className="kit-table">
      <thead>{made ? <tr><th>Sản phẩm</th><th className="num">Khối lượng</th><th className="num">Số lượng</th><th className="num">Tiền</th></tr>
        : <tr><th>Món</th><th className="num">Cần</th><th className="num">Trong hộp</th><th className="num">Tiền</th></tr>}</thead>
      <tbody>
        {made && <tr><td>{order.recipe_title}<div className="row-sub">Độ khó: {label(DIFFICULTY, order.difficulty).toLowerCase()}</div></td><td className="num" data-label="Khối lượng">{fmtG(order.batch_size_gram)}</td><td className="num" data-label="Số lượng">{order.quantity}</td><td className="num" data-label="Tiền">{formatVnd(order.goods_total_vnd)}</td></tr>}
        {items.map((i) => (
          <tr key={i.id}><td>{i.name_vi}</td><td className="num" data-label="Cần">{needText(i.needed_gram)}</td><td className="num" data-label="Trong hộp">{packText(i)}</td><td className="num" data-label="Tiền">{formatVnd(i.line_total_vnd)}</td></tr>
        ))}
      </tbody>
      <tfoot>
        <tr><td colSpan={3}>Tiền hàng</td><td className="num">{formatVnd(order.goods_total_vnd)}</td></tr>
        <tr><td colSpan={3}>Phí gửi</td><td className="num">{order.ship_fee_vnd ? formatVnd(order.ship_fee_vnd) : 'Miễn phí'}</td></tr>
        <tr className="kit-total"><th scope="row" colSpan={3}>Tổng cộng</th><td className="num"><strong>{formatVnd(order.total_vnd)}</strong></td></tr>
      </tfoot>
    </table></div>
    {order.left_out.length > 0 && <p className="small"><strong>Không có trong hộp:</strong> {order.left_out.join(', ')}.</p>}
    </>
  )
}
