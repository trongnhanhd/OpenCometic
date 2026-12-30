import type { Trust } from '@/lib/trust'
import Icon from '@/components/Icon'

/** Huy hiệu uy tín trao đổi nguyên liệu cạnh tên thành viên */
export default function TrustBadge({ t }: { t: Trust | undefined | null }) {
  if (!t || t.positive + t.negative === 0) return <span className="trust-badge new" title="Chưa có đánh giá trao đổi">Mới</span>
  const total = t.positive + t.negative
  const pct = Math.round((t.positive / total) * 100)
  return (
    <span className={`trust-badge${pct >= 90 ? ' good' : pct < 60 ? ' warn' : ''}`} title={`${t.positive} lần tốt, ${t.negative} lần chưa tốt, từ ${t.people} người`}>
      <Icon name="thumb_up" /> {t.positive}/{total} tốt
    </span>
  )
}
