import Icon from '@/components/Icon'
import { formatVnd } from '@/lib/labels'
import { DISCLOSURE, PLATFORM, buyHref, type BuyLink, type BuySource, type ItemKind } from '@/lib/buy-links'

/** Các nút mua của một món. Trang hiện nút phải kèm <BuyNote />. */
export function BuyButtons({ kind = 'ingredient', id, name, links, source, label }: { kind?: ItemKind; id: string; name: string; links: BuyLink[] | undefined; source: BuySource; /** Chữ trên nút thay cho tên sàn và nhà bán */ label?: string }) {
  if (!links?.length) return null
  return (
    <span className="buy-links">
      {links.map((l) => (
        <a key={`${l.platform}-${l.seller}`} className="btn secondary pill small-btn" href={buyHref(kind, id, l, source)} target="_blank" rel="sponsored nofollow noopener"
          aria-label={`Mua ${name} ở ${PLATFORM[l.platform]}, ${l.seller}`}>
          <Icon name="shopping_cart" /> {label ?? <>{PLATFORM[l.platform]} <span className="buy-seller">{l.seller}</span>{l.price_vnd && <span className="mono-num">{formatVnd(l.price_vnd)}</span>}</>}
        </a>
      ))}
    </span>
  )
}

export const BuyNote = () => <p className="small muted m-0">{DISCLOSURE}</p>

/** Danh sách món có link mua, kèm câu công khai hoa hồng */
export function BuyList({ items, source }: { items: { id: string; name: string; note?: string; links: BuyLink[] }[]; source: BuySource }) {
  return (
    <>
      <ul className="cost-list">
        {items.map((i) => (
          <li key={i.id} className="buy-item">
            <span><strong>{i.name}</strong>{i.note && <span className="muted small"> {i.note}</span>}</span>
            <BuyButtons id={i.id} name={i.name} links={i.links} source={source} />
          </li>
        ))}
      </ul>
      <BuyNote />
    </>
  )
}
