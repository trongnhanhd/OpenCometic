import Link from '@/components/Link'
import LoginLink from '@/components/auth/LoginLink'
import Icon from '@/components/Icon'
import { loadMarketOpen, sellsKit } from '@/lib/market-open'
import { getViewer } from '@/lib/supabase/server'

type Here = 'mua' | 'bo-kit' | 'dat-lam'

/** Các cách có được sản phẩm: tự mua từng món, mua bộ kit đóng sẵn, hoặc nhờ OpenCosmetic làm. Chỉ hiện cách đang mở; còn một cách thì không cần tab. */
export default async function BuyTabs({ recipe: r, grams, here }: { recipe: { id: string; slug: string; status: string }; grams?: number; here: Here }) {
  const [{ user, isAdmin }, market, sellable] = await Promise.all([getViewer(), loadMarketOpen(), sellsKit(r.id, r.status)])
  const kit = here === 'bo-kit' || sellable
  const made = here === 'dat-lam' || market.made || isAdmin
  if (!kit && !made) return null
  const tab = (page: Here, body: React.ReactNode, why: 'kit' | 'made' | null = null) => {
    const href = `/recipes/${r.slug}/${page}${grams ? `?g=${grams}` : ''}`
    return !user && why ? <LoginLink key={page} why={why} next={href}>{body}</LoginLink>
      : <Link key={page} prefetch={false} href={href} className={here === page ? 'active' : undefined} aria-current={here === page ? 'page' : undefined}>{body}</Link>
  }
  return (
    <nav className="hub-tabs" aria-label="Cách mua">
      {tab('mua', <><Icon name="shopping_cart" /> Tự đi chợ</>)}
      {kit && tab('bo-kit', <><Icon name="inventory_2" /> Mua bộ kit đóng sẵn</>, 'kit')}
      {made && tab('dat-lam', <><Icon name="blender" /> Đặt làm sẵn</>, 'made')}
    </nav>
  )
}
