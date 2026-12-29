import Link from '@/components/Link'
import Icon from '@/components/Icon'
import { CHANNEL, offerText, type Offer } from '@/lib/shops'

/** Các khuyến mãi đang chạy của một cửa hàng */
export default function ShopOffers({ offers, showChannel, kitHref = (id) => `/kits/${id}` }: { offers: Offer[]; showChannel?: boolean; kitHref?: (id: number) => string }) {
  if (offers.length === 0) return null
  return (
    <ul className="promo-strip">
      {offers.map((o) => (
        <li key={o.id}>
          <Icon name="sell" />
          <span className="promo-text"><strong>{o.title_vi}</strong><span className="small">{offerText(o)}{showChannel && (o.kit_id ? <>. <Link href={kitHref(o.kit_id)} prefetch={false}>Cho một bộ kit</Link></> : `. ${CHANNEL[o.channel]}`)}</span></span>
          {o.code ? <span className="chip">Mã {o.code}</span> : <span className="chip">Tự áp dụng</span>}
        </li>
      ))}
    </ul>
  )
}
