'use client'

import { useState, useSyncExternalStore } from 'react'

const noop = () => () => {}

/** Nút chia sẻ công thức: chia sẻ của hệ thống (điện thoại, gồm Zalo, Messenger…), sao chép liên kết, Facebook. */
export default function ShareButtons({ url, title, text, label = 'Chia sẻ công thức' }: { url: string; title: string; text?: string; label?: string }) {
  // Chỉ biết trình duyệt có bảng chia sẻ hay không sau khi chạy ở máy người dùng
  const canShare = useSyncExternalStore(noop, () => typeof navigator.share === 'function', () => false)
  const [copied, setCopied] = useState<'' | 'ok' | 'fail'>('')

  async function share() {
    try {
      await navigator.share({ title, text: text ?? `${title} – công thức mỹ phẩm nguồn mở trên OpenCosmetic`, url })
    } catch {
      // người dùng đóng bảng chia sẻ: không làm gì
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
    } catch {
      setCopied('fail')
      return
    }
    setCopied('ok')
    setTimeout(() => setCopied(''), 2000)
  }

  return (
    <div className="share small" aria-label={label}>
      <span className="muted">Chia sẻ:</span>
      {canShare && <button type="button" className="btn secondary small-btn" onClick={share}>Chia sẻ…</button>}
      <button type="button" className="btn secondary small-btn" onClick={copy}>{copied === 'ok' ? 'Đã sao chép' : 'Sao chép liên kết'}</button>
      <a className="btn secondary small-btn" href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer">Facebook</a>
      {copied === 'fail' && <input readOnly value={url} onFocus={(e) => e.target.select()} autoFocus aria-label="Liên kết" className="input-l" />}
      {!canShare && <span className="muted">Gửi qua Zalo: sao chép liên kết rồi dán vào tin nhắn.</span>}
    </div>
  )
}
