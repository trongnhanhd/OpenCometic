'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { adsChoice, listenAds, loadPixel, setAdsChoice } from '@/lib/ads-client'
import { visitSource } from '@/lib/ux-record'

/** Khách tới từ TikTok: liên kết có mã lượt bấm, hoặc lượt ghé này được nhận ra là từ TikTok */
const fromTikTok = () => new URLSearchParams(location.search).has('ttclid') || visitSource().startsWith('TikTok')
const snapshot = () => (fromTikTok() ? adsChoice() ?? 'ask' : 'none')

/** Hỏi trước khi tải Pixel TikTok. Chỉ khách tới từ TikTok thấy, hai nút ngang nhau, không chọn thì không gửi gì. */
export default function AdConsent({ pixel }: { pixel: string }) {
  const state = useSyncExternalStore(listenAds, snapshot, () => 'none')
  useEffect(() => { if (state === 'yes') loadPixel(pixel) }, [state, pixel])
  if (state !== 'ask') return null
  return (
    <aside className="cp-ads" aria-label="Lựa chọn về quảng cáo">
      <p className="small m-0">Báo TikTok quảng cáo này có ích? TikTok nhận lượt bấm, IP, loại trình duyệt, nhóm bạn chọn, email và số Zalo đã mã hoá, không nhận tên hay câu trả lời. <a href="/privacy#quang-cao" target="_blank">Xem thêm</a></p>
      <div className="row"><button type="button" className="btn secondary pill small-btn" onClick={() => setAdsChoice('no')}>Không</button><button type="button" className="btn secondary pill small-btn" onClick={() => setAdsChoice('yes')}>Cho phép</button></div>
    </aside>
  )
}
