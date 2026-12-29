import Link from '@/components/Link'
import Icon from '@/components/Icon'
import { comedoText } from '@/lib/ingredients'
import { TIER, type Match } from '@/lib/ingredient-match'
import { LabAdd } from './LabAdd'

const vn = (x: number) => x.toLocaleString('vi-VN', { maximumFractionDigits: 2 })
export const rangeOf = (i: Match['ing']) =>
  i.typical_min != null || i.typical_max != null ? `${vn(i.typical_min ?? 0)}–${vn(i.typical_max ?? i.typical_min ?? 0)}%` : 'vừa đủ'
const scoreLabel = (m: Match) => (m.flagged ? 'Cần tránh' : m.score >= 90 ? 'Hợp nhất' : TIER[m.tier].label)

/** Thẻ nguyên liệu: điểm tương hợp, chỉ số bít tắc và kích ứng, lý do, nút thêm vào Phòng pha chế */
export default function RankCards({ items }: { items: Match[] }) {
  return (
    <ul className="plain-list rank-cards">
      {items.map((m) => (
        <li key={m.ing.id} className={`card rank-card mtier-${m.tier}`}>
          <p className="rank-score"><strong className="mono">{m.score}/100</strong> {m.flagged && <Icon name="flag" />}{scoreLabel(m)}</p>
          <h4><Link href={`/ingredients/${m.ing.id}`}>{m.ing.name_vi}</Link></h4>
          <p className="tiny muted">{m.ing.inci} · {rangeOf(m.ing)}</p>
          <p className="chips rank-facts">
            <span className={`chip${(m.comedogenic ?? 0) >= 3 && m.comedoBasis !== 'estimate' ? ' danger' : ''}`} title="Comedogenic: mức gây bít tắc lỗ chân lông, 0 là không gây bít tắc. Ước tính nghĩa là suy từ chất cùng nhóm đã đo">Bít tắc: {comedoText(m.comedogenic, m.comedoBasis)}</span>
            {(m.irritation ?? 0) >= 2 && <span className={`chip${m.irritation! >= 4 ? ' danger' : ''}`}>Kích ứng: {m.irritation}/5</span>}
          </p>
          <p className="small">{m.reason}{m.cons.length > 0 && <span className="con">. Lưu ý: {m.cons.join(', ')}</span>}{m.pros.length > 0 && `. Thêm: ${m.pros.join(', ')}`}</p>
          {m.note && <p className="tiny muted">{m.note}</p>}
          {m.tier !== 'avoid' && <LabAdd id={m.ing.id} name={m.ing.name_vi} pct={m.usePct} />}
        </li>
      ))}
    </ul>
  )
}
