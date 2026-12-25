import LoginLink from '@/components/auth/LoginLink'
import Icon from '@/components/Icon'
import KitDrawer from '@/components/kit/KitDrawer'
import { KIT_MAX_G, KIT_MAX_LINES, basketSource } from '@/lib/kit-orders'

/** g: số gam nên mua; have: vì sao không cần mua, khi đã có đủ */
export type OrderLine = { id: string; g: number; have?: string }

/**
 * Nút Đặt mua của giỏ và trang đi chợ: OpenCosmetic cân, đóng gói và giao.
 * Món đã có đủ vẫn nằm trong danh sách, bỏ tick sẵn, để ai muốn thì mua thêm.
 */
export default function OrderBuy({ lines, title, from, next, loggedIn, admin, openNow }: {
  lines: OrderLine[]; title: string; /** nơi đặt, ghi vào đơn */ from: string; /** đường dẫn mở lại đúng danh sách này sau khi đăng nhập */ next: string; loggedIn: boolean; admin: boolean; openNow: boolean
}) {
  // Nước cất không bán kèm, người làm tự chuẩn bị
  const buying = lines.filter((x) => !x.have && x.id !== 'ing_aqua')
  const order = basketSource(lines)
  const owned = Object.fromEntries(lines.flatMap((x) => (x.have ? [[x.id, x.have]] : [])))
  const label = <><Icon name="shopping_cart" /> {buying.length ? `Đặt mua ${buying.length} món` : 'Đặt mua thêm'}</>
  return (
    <div className="card side-panel" id="dat-mua">
      <h2 className="aside-title"><Icon name="shopping_cart" /> Đặt mua</h2>
      {!order ? <p className="small m-0">Một đơn nhận tối đa {KIT_MAX_LINES} món và {KIT_MAX_G.toLocaleString('vi-VN')} g. Hãy bớt món hoặc giảm cỡ mẻ.</p> : (
        <>
          {loggedIn
            ? <button type="button" className="btn pill block" data-kit-open aria-haspopup="dialog">{label}</button>
            : <LoginLink className="btn pill block" why="kit" next={`${next}${next.includes('?') ? '&' : '?'}kit=1`}>{label}</LoginLink>}
          <p className="small muted mb-0 mt-s">OpenCosmetic cân, đóng gói và giao tận nơi. Món đã có trong tủ vẫn chọn mua thêm được.</p>
          {loggedIn && <KitDrawer key={JSON.stringify([order, owned])} source={order.source} grams={order.grams} title={title} basket={from} owned={owned} admin={admin} openNow={openNow} />}
        </>
      )}
    </div>
  )
}
