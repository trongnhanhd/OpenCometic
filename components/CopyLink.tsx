'use client'

import { useState } from 'react'

/** Nút sao chép một địa chỉ */
export default function CopyLink({ url, label }: { url: string; label: string }) {
  const [done, setDone] = useState(false)
  return (
    <button type="button" className="btn secondary pill small-btn" aria-label={label}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(url)
        } catch {
          return
        }
        setDone(true)
        setTimeout(() => setDone(false), 2000)
      }}>
      {done ? 'Đã chép' : 'Sao chép'}
    </button>
  )
}
