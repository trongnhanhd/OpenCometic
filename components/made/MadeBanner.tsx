import { Suspense } from 'react'
import Icon from '@/components/Icon'
import { formatVnd } from '@/lib/labels'
import { groupHref, groupShare, madeFrom, withMe, type MadeQuote } from '@/lib/made'
import Countdown from './Countdown'
import MadeLink from './MadeLink'

/** Tính giá đặt làm mất vài trăm ms, nên trang hiện trước rồi ô này điền sau; trong lúc chờ giữ sẵn chỗ để nội dung bên dưới không nhảy */
export function MadeBannerSoon({ quote, ...rest }: { quote: Promise<MadeQuote | null>; slug: string; admin?: boolean }) {
  return <Suspense fallback={<Wait />}><Ready quote={quote} {...rest} /></Suspense>
}
async function Ready({ quote, ...rest }: { quote: Promise<MadeQuote | null>; slug: string; admin?: boolean }) {
  return <MadeBanner quote={await quote} {...rest} />
}
const Wait = () => (
  <div className="card buy-banner no-print" aria-busy="true">
    <Icon name="blender" />
    <div>
      <strong>Đặt làm sẵn</strong>
      <div className="small muted">Đang tính giá cho công thức này…</div>
    </div>
  </div>
)

/** Lời mời đặt làm ở đầu trang công thức. Công thức chưa nhận làm thì không hiện. */
export default function MadeBanner({ quote: q, slug, admin = false }: { quote: MadeQuote | null; slug: string; admin?: boolean }) {
  if (!q || q.blocker || !(q.open || admin)) return null
  const g = q.groups[0]
  if (g)
    return (
      <div className="card buy-banner no-print">
        <Icon name="groups" />
        <div>
          <strong>{g.people} người đang đặt làm chung ở {g.maker?.name ?? 'OpenCosmetic'}</strong>
          <div className="small muted">Vào cùng thì 50 g còn {formatVnd(groupShare(g, g.price_pct, withMe(g, 50, 1), 50, 1))}, khoá đơn sau <Countdown until={g.closes_at} />{!q.open && '. Đang tắt: chỉ quản trị viên thấy ô này'}</div>
        </div>
        <MadeLink className="btn pill small-btn" href={groupHref(g)}>Đặt chung</MadeLink>
      </div>
    )
  return (
    <div className="card buy-banner no-print">
      <Icon name="blender" />
      <div>
        <strong>Không có thời gian pha? {q.makers.length > 0 ? 'Chọn nơi làm sẵn cho bạn' : 'OpenCosmetic làm sẵn cho bạn'}</strong>
        <div className="small muted">Từ {formatVnd(madeFrom(q))} cho 50 g, {q.makers.length > 0 ? 'cửa hàng và chuyên gia đã được xác nhận' : `làm trong khoảng ${q.lead_days} ngày`}{!q.open && '. Đang tắt: chỉ quản trị viên thấy ô này'}</div>
      </div>
      <MadeLink className="btn pill small-btn" href={`/recipes/${slug}/dat-lam`} />
    </div>
  )
}
