'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import Icon from '@/components/Icon'
import { PICK_SKIN, PickSkin, tierText } from '@/components/skin/SkinMatchBadge'
import { CONCERN, SKIN_TYPE, label } from '@/lib/labels'
import type { LiveSkinMatch, LiveTip } from '@/lib/live-skin-match'
import type { ProfileInput } from '@/lib/skin-research'

const vn = (x: number) => x.toLocaleString('vi-VN', { maximumFractionDigits: 2 })

/** Thanh chỉ số hợp da, nằm ngay trên bảng tỷ lệ và đi theo khi cuộn, để thấy điểm đổi trong lúc gõ */
export default function LiveSkinBar({ live, profile, profileName, chosen, onApply }: {
  live: LiveSkinMatch
  profile: ProfileInput
  profileName?: string
  /** Người dùng đã chọn làn da; chưa thì điểm đang tính cho loại da mặc định */
  chosen: boolean
  /** Có khi công thức có nước để bù phần vừa giảm */
  onApply?: (tip: LiveTip) => void
}) {
  const { score, tier, warning, tip, fit } = live
  const skin = label(SKIN_TYPE, profile.skin_type).toLowerCase()
  return (
    <>
      <div className={`live-skin ${tier ?? 'none'}`}>
        <div className="live-skin-top">
          <strong className="small">Chỉ số Hợp với làn da của bạn:</strong>{' '}
          <strong className="live-skin-num">{score != null ? `${score}%` : '–'}</strong>
        </div>
        <div className="live-skin-bar" role="meter" aria-label="Chỉ số hợp với làn da của bạn" aria-valuemin={0} aria-valuemax={100} aria-valuenow={score ?? 0} aria-valuetext={score != null ? undefined : 'Không chấm điểm'}>
          <span style={{ width: `${score ?? 0}%` }} />
        </div>
        <p className="small m-0">
          {score == null && !tier ? 'Sản phẩm tóc và môi không chấm điểm da.'
            : <><strong>{tier && tierText(tier, skin)}</strong> <span className="muted">· {profileName ? `hồ sơ “${profileName}”, ` : ''}{skin}{chosen ? '' : ' (tạm tính)'}</span></>}{' '}
          {fit && score != null && (
            <HowScored>
              <strong>Cách tính</strong>
              <span>Điểm cho {skin}: <strong>{fit.skinScore}</strong>{profile.sensitivity !== 'low' && <> · da nhạy cảm: <strong>{fit.sensScore}</strong> · pha {fit.blend}</>}</span>
              <span>Hỗ trợ vấn đề da: {fit.matched.length ? fit.matched.map((c) => label(CONCERN, c).toLowerCase()).join(', ') : 'chưa có'} → <strong>+{fit.bonus}</strong> (4 điểm mỗi vấn đề, tối đa 12)</span>
              {fit.conflicts.length > 0 && <span className="error-text">Trái với hồ sơ, điểm giới hạn tối đa 40</span>}
            </HowScored>
          )}
        </p>
      </div>
      <div className="live-skin-notes small" aria-live="polite">
        {!chosen && <PickSkin>{PICK_SKIN}</PickSkin>}
        {warning && <p className="skin-why"><Icon name="warning" /> <span>{warning}</span></p>}
        {tip && (
          <p className="live-skin-tip">
            Giảm {tip.name} từ {vn(tip.from)}% còn {vn(tip.to)}% thì chỉ số lên {tip.score}%{onApply ? '.' : ', phần còn lại bù bằng chất nền khác.'}
            {onApply && <> <button type="button" className="btn secondary small" onClick={() => onApply(tip)}>Giảm và bù bằng nước</button></>}
          </p>
        )}
      </div>
    </>
  )
}

/** Dấu hỏi mở phần cách tính: chạm để mở, chạm lần nữa hoặc chạm ra ngoài để đóng. iPhone không đặt con trỏ vào nút khi chạm nên không dựa vào :focus */
function HowScored({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!open) return
    const away = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [open])
  return (
    <span className="calc" ref={box}>
      <button type="button" className="calc-btn" aria-label="Cách tính" aria-expanded={open} aria-describedby="cach-tinh" onClick={() => setOpen(!open)} onBlur={() => setOpen(false)} onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false) }}><Icon name="help" /></button>
      <span className="calc-pop small" role="tooltip" id="cach-tinh" data-open={open || undefined}>{children}</span>
    </span>
  )
}
