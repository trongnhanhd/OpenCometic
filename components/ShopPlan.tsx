import Icon from '@/components/Icon'
import { BuyNote } from '@/components/BuyLinks'
import { PLATFORM, buyHref, linkVndPerG, priceIsOld, sortLinks, type BuyLink, type BuySource, type ShopGroup } from '@/lib/buy-links'
import { formatVnd } from '@/lib/labels'
import { fmtDay, fmtGram, per100g } from '@/lib/suppliers'

const out = { target: '_blank', rel: 'sponsored nofollow noopener' } as const
const need = (g: number) => `${g.toLocaleString('vi-VN', { maximumFractionDigits: g < 1 ? 2 : g < 10 ? 1 : 0 })} g`

/** Giá một gói, kèm ngày xem nếu đã lâu. sizeOnly: tiền đã ghi ở cột bên cạnh */
function Pack({ link, sizeOnly }: { link: BuyLink; sizeOnly?: boolean }) {
  if (!link.price_vnd) return <>Xem giá ở shop</>
  return <>{[link.pack_g && `gói ${fmtGram(link.pack_g)}`, !sizeOnly && formatVnd(link.price_vnd)].filter(Boolean).join(' ')}{priceIsOld(link) && ` · giá xem ngày ${fmtDay(link.priced_on!)}, có thể đã đổi`}</>
}

/** Danh sách cần mua đã chia theo shop trên sàn (planShops): mỗi shop một thẻ, mỗi món một nút sang đúng sản phẩm */
export function ShopPlan({ groups, source }: { groups: ShopGroup[]; source: BuySource }) {
  if (!groups.length) return null
  return (
    <div className="shop-plan">
      {groups.map((s) => (
        <section key={`${s.platform}-${s.seller}`} className="card shop-group" aria-label={`${s.seller} trên ${PLATFORM[s.platform]}`}>
          <div className="shop-group-head">
            <div>
              <h3 className="m-0">{s.seller}</h3>
              <div className="row-sub">{PLATFORM[s.platform]} · {s.lines.length} món{s.unpriced > 0 && s.cost > 0 && ` · ${s.unpriced} món chưa rõ giá`}</div>
            </div>
            {s.cost > 0 && <strong className="mono-num">{s.unpriced > 0 ? 'Từ' : '≈'} {formatVnd(s.cost)}</strong>}
          </div>
          <ul className="buy-list shop-lines">
            {s.lines.map((l) => (
              <li key={l.id}>
                <span className="buy-name">
                  <strong>{l.name}</strong>
                  <span className="row-sub block">Cần {need(l.g)} · <Pack link={l.link} sizeOnly={l.buy?.packs === 1} /></span>
                </span>
                {l.buy && <span className="buy-num mono-num">{formatVnd(l.buy.cost)}{l.buy.packs > 1 && <span className="row-sub block">{l.buy.packs} gói</span>}</span>}
                <a className="btn pill small-btn" href={buyHref('ingredient', l.id, l.link, source)} {...out} aria-label={`Mua ${l.name} ở ${s.seller}, ${PLATFORM[s.platform]}`}><Icon name="shopping_cart" /> Mua</a>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="small muted">Chia để bạn trả phí gửi ít lần nhất, không xếp theo hoa hồng. Tiền tính theo số gói phải mua, chưa gồm phí gửi. Giá cuối cùng xem ở shop.</p>
      <BuyNote />
    </div>
  )
}

/** Mọi nơi bán một nguyên liệu trên sàn, giá mỗi gam thấp trước */
export function IngredientShops({ id, name, links }: { id: string; name: string; links: BuyLink[] }) {
  const rows = sortLinks(links)
  const priced = rows.filter((l) => linkVndPerG(l) != null)
  return (
    <div className="shop-plan">
      <div className="card shop-group"><ul className="buy-list shop-lines">
        {rows.map((l, i) => {
          const perG = linkVndPerG(l)
          return (
            <li key={`${l.platform}-${l.seller}`}>
              <span className="buy-name">
                <strong>{l.seller}</strong>{i === 0 && priced.length > 1 && <span className="chip mint small-chip ml-s">Rẻ nhất mỗi gam</span>}
                <span className="row-sub block">{PLATFORM[l.platform]} · <Pack link={l} /></span>
              </span>
              {perG != null && <span className="buy-num mono-num">{per100g(perG)}<span className="row-sub block">mỗi 100 g</span></span>}
              <a className="btn pill small-btn" href={buyHref('ingredient', id, l, 'ingredient')} {...out} aria-label={`Mua ${name} ở ${l.seller}, ${PLATFORM[l.platform]}`}><Icon name="shopping_cart" /> Mua</a>
            </li>
          )
        })}
      </ul></div>
      <BuyNote />
    </div>
  )
}
