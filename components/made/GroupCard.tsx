import Link from '@/components/Link'
import type { ReactNode } from 'react'
import CopyLink from '@/components/CopyLink'
import Icon from '@/components/Icon'
import { fmtG } from '@/lib/kit-orders'
import { formatVnd } from '@/lib/labels'
import { MAKER_KIND, groupHref, groupShare, madePrice, withMe, type MadeGroup } from '@/lib/made'
import { SITE_URL } from '@/lib/supabase/env'
import GroupClock from './GroupClock'
import LeaveGroup from './LeaveGroup'

/** Một đợt đặt chung đang gom: nơi làm, số người, giá lúc này và đồng hồ. Đã tham gia thì hiện phần của mình. */
export default function GroupCard({ group: g, onEdit, onEnd }: { group: MadeGroup; /** đang ở trang đặt làm: sửa tại chỗ thay vì mở trang */ onEdit?: () => void; onEnd?: () => void }) {
  const mine = g.mine
  const [grams, quantity] = mine ? [mine.gram, mine.quantity] : [50, 1]
  const price = groupShare(g, g.price_pct, withMe(g, grams, quantity), grams, quantity)
  const solo = madePrice(g, grams, g.price_pct) * quantity
  const actions: ReactNode = mine ? (
    <>
      <CopyLink url={`${SITE_URL}/dat-lam-chung#dot-${g.id}`} label="Sao chép liên kết để rủ bạn đặt cùng" text="Chép liên kết rủ bạn" />
      {onEdit ? <button type="button" className="btn secondary pill small-btn" onClick={onEdit}>Đổi khối lượng</button> : <Link className="btn secondary pill small-btn" prefetch={false} href={groupHref(g)}>Đổi khối lượng</Link>}
      <LeaveGroup id={g.id} title={g.recipe.title} />
    </>
  ) : <Link className="btn pill small-btn" href={groupHref(g)} prefetch={false} data-login="made" data-next={groupHref(g)} aria-label={`Đặt chung ${g.recipe.title}`}><Icon name="groups" /> Đặt chung</Link>
  return (
    <article className="card group-card" id={`dot-${g.id}`}>
      <div className="order-top">
        <div>
          <strong>{g.maker ? (g.maker.user_id ? <Link href={`/u/${g.maker.user_id}`}>{g.maker.name}</Link> : g.maker.name) : 'OpenCosmetic'} {g.maker && <Icon name="verified" label="Đã được xác nhận" />}</strong>
          <div className="small muted">{g.maker ? MAKER_KIND[g.maker.kind] : 'Nơi làm của trang'}</div>
        </div>
        <GroupClock until={g.closes_at} onEnd={onEnd} />
      </div>
      <h3 className="m-0"><Link href={`/recipes/${g.recipe.slug}`}>{g.recipe.title}</Link></h3>
      <p className="m-0"><Icon name="groups" /> {g.people} người, {fmtG(g.total_gram)}{mine && `. Phần của bạn ${mine.quantity} × ${fmtG(mine.gram)}`}</p>
      <p className="m-0">{mine ? 'Tạm tính' : 'Vào lúc này, 50 g còn'} <strong className="group-price">{formatVnd(price)}</strong>{price < solo && <> <s className="small muted">{formatVnd(solo)}</s></>}</p>
      <div className="row-actions">{actions}</div>
    </article>
  )
}
