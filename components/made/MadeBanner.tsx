import Icon from '@/components/Icon'
import { formatVnd } from '@/lib/labels'
import type { MadeQuote } from '@/lib/made'
import MadeLink from './MadeLink'

/** Lời mời đặt làm ở đầu trang công thức. Công thức chưa nhận làm thì không hiện. */
export default function MadeBanner({ quote: q, slug, admin = false }: { quote: MadeQuote | null; slug: string; admin?: boolean }) {
  if (!q || q.blocker || !(q.open || admin)) return null
  return (
    <div className="card buy-banner no-print">
      <Icon name="blender" />
      <div>
        <strong>Không có thời gian pha? OpenCosmetic làm sẵn cho bạn</strong>
        <div className="small muted">Từ {formatVnd(q.base_vnd)} cho 50 g, làm trong khoảng {q.lead_days} ngày{!q.open && '. Đang tắt: chỉ quản trị viên thấy ô này'}</div>
      </div>
      <MadeLink className="btn pill small-btn" href={`/recipes/${slug}/dat-lam`} />
    </div>
  )
}
