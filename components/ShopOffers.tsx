import Icon from '@/components/Icon'
import { CHANNEL, offerText, type Offer } from '@/lib/shops'

/** Các khuyến mãi đang chạy của một cửa hàng */
export default function ShopOffers({ offers, showChannel }: { offers: Offer[]; showChannel?: boolean }) {
  if (offers.length === 0) return null
  return (
    <ul className="promo-strip">
      {offers.map((o) => (
        <li key={o.id}>
          <Icon name="sell" />
          <span className="promo-text"><strong>{o.title_vi}</strong><span className="small">{offerText(o)}{showChannel && `. ${CHANNEL[o.channel]}`}</span></span>
          {o.code ? <span className="chip">Mã {o.code}</span> : <span className="chip">Tự áp dụng</span>}
        </li>
      ))}
    </ul>
  )
}
