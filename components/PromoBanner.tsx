import Link from '@/components/Link'
import Icon from './Icon'
import { getViewer } from '@/lib/supabase/server'
import { discountText, loadPromos, vnDate } from '@/lib/promotions'

/** Dải khuyến mãi gói Pro. Khách mới tới và người đang có Pro không thấy, trừ trang nâng cấp. Đăng nhập rồi thì mã tự trừ vào giá (bestQuotes) nên không phải gõ. */
export default async function PromoBanner({ always = false }: { always?: boolean }) {
  const [{ user, isPremium }, promos] = await Promise.all([getViewer(), loadPromos()])
  if (!promos.length || (!always && (!user || isPremium))) return null
  return (
    <ul className="promo-strip" aria-label="Khuyến mãi gói Pro">
      {promos.map((p) => (
        <li key={p.code}>
          <Icon name="sell" />
          <span className="promo-text">
            <strong>{p.title_vi}</strong>
            <span className="small">{discountText(p)} gói Pro{p.audience === 'new' && ' cho lần mua đầu tiên'}{p.ends_at && `, đến hết ${vnDate(p.ends_at)}`}</span>
          </span>
          {user ? <Link className="btn pill small-btn" href="/nang-cap#goi" prefetch={false}>Xem giá đã giảm</Link> : <span className="chip mint">Tự trừ khi thanh toán</span>}
        </li>
      ))}
    </ul>
  )
}
