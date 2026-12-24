'use client'

import { useState } from 'react'

type Note = '' | 'copied' | 'zalo' | 'fail'

/**
 * Nút chia sẻ: Zalo, sao chép liên kết, Facebook.
 * Zalo không còn địa chỉ chia sẻ cho trang web (button-share.zalo.me đã ngừng, bộ SDK của Zalo cũng dựa vào đó), nên:
 *   điện thoại  mở bảng chia sẻ của máy, trong đó có Zalo, Messenger…
 *   máy tính    chép sẵn liên kết rồi mở Zalo Web để dán
 */
export default function ShareButtons({ url, title, text, label = 'Chia sẻ công thức' }: { url: string; title: string; text?: string; label?: string }) {
  const [note, setNote] = useState<Note>('')

  async function copy(then: Note) {
    try {
      await navigator.clipboard.writeText(url)
    } catch {
      setNote('fail')
      return false
    }
    setNote(then)
    if (then === 'copied') setTimeout(() => setNote((n) => (n === 'copied' ? '' : n)), 2000)
    return true
  }
  async function zalo() {
    if (typeof navigator.share === 'function' && window.matchMedia('(pointer: coarse)').matches) {
      try {
        await navigator.share({ title, text: text ?? `${title} – công thức mỹ phẩm nguồn mở trên OpenCosmetic`, url })
      } catch {
        // người dùng đóng bảng chia sẻ: không làm gì
      }
      return
    }
    if (!(await copy('zalo'))) return
    const tab = window.open('https://chat.zalo.me/', '_blank')
    if (tab) tab.opener = null
  }

  return (
    <div className="share small" role="group" aria-label={label}>
      <span className="muted">Chia sẻ:</span>
      <button type="button" className="btn secondary small-btn" onClick={zalo}>Chia sẻ Zalo</button>
      <button type="button" className="btn secondary small-btn" onClick={() => copy('copied')}>{note === 'copied' ? 'Đã sao chép' : 'Sao chép liên kết'}</button>
      <a className="btn secondary small-btn" href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer">Facebook</a>
      {note === 'zalo' && <span className="muted share-note" role="status">Đã chép liên kết. Dán vào cuộc trò chuyện trên <a href="https://chat.zalo.me/" target="_blank" rel="noopener noreferrer">Zalo</a>.</span>}
      {note === 'fail' && <input readOnly value={url} onFocus={(e) => e.target.select()} autoFocus aria-label="Liên kết" className="input-l" />}
    </div>
  )
}
