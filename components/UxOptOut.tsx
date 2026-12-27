'use client'

import { useSyncExternalStore } from 'react'
import { browserSaysNo, setUxOff, uxOff } from '@/lib/ux-record'

const CHANGED = 'ux-off-changed'
const listen = (cb: () => void) => {
  window.addEventListener(CHANGED, cb)
  window.addEventListener('storage', cb)
  return () => { window.removeEventListener(CHANGED, cb); window.removeEventListener('storage', cb) }
}
const read = () => (browserSaysNo() ? 'browser' : uxOff() ? 'off' : 'on')

/** Tắt hoặc bật lại việc đếm cách dùng trang, nhớ trên trình duyệt này */
export default function UxOptOut() {
  const state = useSyncExternalStore(listen, read, () => 'on')
  if (state === 'browser') return <p className="notice" role="status">Trình duyệt của bạn đã yêu cầu không theo dõi nên trang không đếm gì.</p>
  return (
    <p className="row wrap">
      <button type="button" className="btn secondary pill small-btn" onClick={() => { setUxOff(state === 'on'); window.dispatchEvent(new Event(CHANGED)) }}>
        {state === 'on' ? 'Tắt đếm trên trình duyệt này' : 'Bật lại'}
      </button>
      <span className="small muted" role="status">{state === 'on' ? 'Đang đếm.' : 'Đã tắt. Trình duyệt này không gửi số đếm nào nữa.'}</span>
    </p>
  )
}
