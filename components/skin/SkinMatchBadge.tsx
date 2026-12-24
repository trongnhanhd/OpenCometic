'use client'

import { useId, useState, type ReactNode } from 'react'
import Icon from '@/components/Icon'
import { SKIN_TYPE, label } from '@/lib/labels'
import { matchTier, NO_SKIN_SCORE, type MatchTier, type SkinMatch } from '@/lib/skin'
import { useSkinProfile } from './SkinProfileProvider'

/** Chữ của từng mức, dùng chung với thanh chỉ số trong Phòng pha chế */
export const tierText = (tier: MatchTier, skin: string) => (tier === 'low' ? 'Không khuyên dùng' : tier === 'mid' ? 'Khá hợp' : `Hợp ${skin}`)

/**
 * Độ hợp da trên thẻ công thức. Chưa có làn da: nút mở hộp chọn nhanh. Có rồi: huy hiệu xanh, vàng, đỏ;
 * lưu ý của xanh và vàng nằm trong chú thích khi di chuột hoặc chạm, lý do của đỏ hiện sẵn.
 */
export default function SkinMatchBadge({ match, category, skinType }: {
  match?: SkinMatch | null
  category: string
  /** Loại da đã dùng để chấm, khi khác với hồ sơ (đang lọc theo một loại da) */
  skinType?: string
}) {
  const my = useSkinProfile()
  if (!my.skinType) {
    if (NO_SKIN_SCORE.includes(category)) return null
    return <PickSkin>Kiểm tra độ hợp da của bạn</PickSkin>
  }
  if (!match) return my.updating && !NO_SKIN_SCORE.includes(category) ? <span className="fit-pill wait" role="status">Đang chấm điểm hợp da…</span> : null
  const tier = matchTier(match)
  // Chỉ có lời nhắc mà không có điểm (sản phẩm tóc, môi)
  if (!tier) return match.warning && <p className="skin-why small"><Icon name="warning" /> {match.warning}</p>
  const type = skinType ?? my.skinType
  const verdict = tierText(tier, `${label(SKIN_TYPE, type).toLowerCase()}${type === my.skinType ? ' của bạn' : ''}`)
  const text = tier === 'low' ? verdict : `${match.score}% ${verdict}`
  if (tier === 'low')
    return (
      <div className="skin-low">
        <span className="fit-pill low"><i aria-hidden="true" />{text}</span>
        {match.warning && <p className="skin-why small">{match.warning}</p>}
      </div>
    )
  if (!match.warning) return <span className={`fit-pill ${tier}`}><i aria-hidden="true" />{text}</span>
  return <WithTip tier={tier} text={text} tip={match.warning} />
}

/** Nút mở hộp chọn làn da. Là liên kết thật nên vẫn dùng được khi trang chưa tải xong JavaScript */
export function PickSkin({ children }: { children: ReactNode }) {
  const { openPicker } = useSkinProfile()
  return (
    <a className="fit-pill ask" href="/skin-match" aria-haspopup="dialog" onClick={(e) => { e.preventDefault(); openPicker() }}>
      <Icon name="auto_awesome" />{children}
    </a>
  )
}

function WithTip({ tier, text, tip }: { tier: MatchTier; text: string; tip: string }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  return (
    <span className="skin-tip-box">
      <button type="button" className={`fit-pill ${tier}`} aria-describedby={id} onClick={() => setOpen(!open)} onBlur={() => setOpen(false)} onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false) }}>
        <i aria-hidden="true" />{text} (Có lưu ý)
      </button>
      <span role="tooltip" id={id} className="skin-tip small" data-open={open || undefined}>{tip}</span>
    </span>
  )
}
