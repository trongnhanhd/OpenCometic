'use client'

import { useSyncExternalStore } from 'react'
import { adsChoice, listenAds, setAdsChoice } from '@/lib/ads-client'

/** Ở trang Quyền riêng tư: xem và rút lại lựa chọn đã bấm trên trang đích */
export default function AdsChoice() {
  const now = useSyncExternalStore(listenAds, () => adsChoice() ?? 'ask', () => 'ask')
  return (
    <p className="small">
      {now === 'yes' ? 'Trình duyệt này đang cho phép báo kết quả quảng cáo cho TikTok. ' : now === 'no' ? 'Trình duyệt này không báo gì cho TikTok. ' : 'Trình duyệt này chưa chọn, nên chưa gửi gì cho TikTok. '}
      {now === 'yes' && <button type="button" className="link-btn small" onClick={() => setAdsChoice('no')}>Rút lại đồng ý</button>}
    </p>
  )
}
