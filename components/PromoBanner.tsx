import Link from 'next/link'
import Icon from './Icon'
import { getViewer } from '@/lib/supabase/server'
import { discountText, loadPromos, vnDate } from '@/lib/promotions'

/** Dải khuyến mãi gói Pro. Người đang có Pro không thấy, trừ trang nâng cấp (để gia hạn). */
export default async function PromoBanner({ always = false }: { always?: boolean }) {
  const [{ isPremium }, promos] = await Promise.all([getViewer(), loadPromos()])
  if (!promos.length || (isPremium && !always)) return null
  return (
    <ul className="promo-strip" aria-label="Khuyến mãi gói Pro">
      {promos.map((p) => (
        <li key={p.code}>
          <Icon name="sell" />
          <span className="promo-text">
            <strong>{p.title_vi}</strong>
            <span className="small">{discountText(p)} gói Pro{p.audience === 'new' && ' cho lần mua đầu tiên'}{p.ends_at && `, đến hết ${vnDate(p.ends_at)}`}</span>
          </span>
          <Link className="btn pill small-btn" href={`/nang-cap?ma=${p.code}#goi`} prefetch={false}>Dùng mã {p.code}</Link>
        </li>
      ))}
    </ul>
  )
}
