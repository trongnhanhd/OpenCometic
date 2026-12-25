import Link from 'next/link'
import LoginLink from '@/components/auth/LoginLink'
import Icon from '@/components/Icon'

/** Hai cách có đủ nguyên liệu cho một mẻ: tự mua từng món hoặc mua bộ kit OpenCosmetic đóng sẵn. Đổi tab giữ nguyên cỡ mẻ. */
export default function BuyTabs({ slug, grams, here, loggedIn }: { slug: string; grams?: number; here: 'mua' | 'bo-kit'; loggedIn: boolean }) {
  const href = (page: string) => `/recipes/${slug}/${page}${grams ? `?g=${grams}` : ''}`
  const kit = <><Icon name="inventory_2" /> Mua bộ kit đóng sẵn</>
  return (
    <nav className="hub-tabs" aria-label="Cách mua nguyên liệu">
      <Link prefetch={false} href={href('mua')} className={here === 'mua' ? 'active' : undefined} aria-current={here === 'mua' ? 'page' : undefined}><Icon name="shopping_cart" /> Tự đi chợ</Link>
      {loggedIn
        ? <Link prefetch={false} href={href('bo-kit')} className={here === 'bo-kit' ? 'active' : undefined} aria-current={here === 'bo-kit' ? 'page' : undefined}>{kit}</Link>
        : <LoginLink why="kit" next={href('bo-kit')}>{kit}</LoginLink>}
    </nav>
  )
}
