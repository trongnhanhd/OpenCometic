import Icon from '@/components/Icon'
import { skinVerdict } from '@/lib/lab'
import type { SkinMatch } from '@/lib/my-skin'
import { verdictClass } from '@/lib/skin'

/** Huy hiệu điểm hợp với làn da của người xem. Không có điểm (chưa chọn làn da, sản phẩm tóc hoặc môi) thì không hiện gì. */
export function SkinBadge({ match }: { match?: SkinMatch | null }) {
  if (match?.score == null) return null
  const verdict = skinVerdict(match.score)
  return (
    <span className={`chip skin-badge ${verdictClass(match.score)}`} title={`${verdict} với làn da của bạn: ${match.score}/100`}>
      <Icon name="face" /> <span className="sr-only">Hợp da bạn: {verdict}, </span><strong>{match.score}</strong>/100
    </span>
  )
}

/** Một dòng cảnh báo dưới tên công thức */
export function SkinWarning({ match }: { match?: SkinMatch | null }) {
  if (!match?.warning) return null
  return <p className="skin-warning small"><Icon name="warning" /> {match.warning}</p>
}
