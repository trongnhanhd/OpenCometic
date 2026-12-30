'use client'

import { useState } from 'react'

/** Nút sao chép một địa chỉ */
export default function CopyLink({ url, label, text = 'Sao chép' }: { url: string; label: string; /** chữ trên nút */ text?: string }) {
  const [done, setDone] = useState(false)
  return (
    <button type="button" className="btn secondary small" aria-label={label}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(url)
        } catch {
          return
        }
        setDone(true)
        setTimeout(() => setDone(false), 2000)
      }}>
      {done ? 'Đã sao chép' : text}
    </button>
  )
}
