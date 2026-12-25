import Icon from '@/components/Icon'
import { formatVnd } from '@/lib/labels'
import { madeFrom, type MadeQuote } from '@/lib/made'
import MadeLink from './MadeLink'

/** Lời mời đặt làm ở đầu trang công thức. Công thức chưa nhận làm thì không hiện. */
export default function MadeBanner({ quote: q, slug, admin = false }: { quote: MadeQuote | null; slug: string; admin?: boolean }) {
  if (!q || q.blocker || !(q.open || admin)) return null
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
