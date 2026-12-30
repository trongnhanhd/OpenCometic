'use client'

import { useState } from 'react'
import Icon from '@/components/Icon'

/** Chép danh sách mua để dán vào tin nhắn. */
export default function CopyList({ text }: { text: string }) {
  const [state, setState] = useState<'idle' | 'ok' | 'err'>('idle')
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setState('ok')
    } catch {
      setState('err')
    }
    setTimeout(() => setState('idle'), 2500)
  }
  const label = state === 'ok' ? 'Đã sao chép danh sách' : state === 'err' ? 'Trình duyệt không cho chép' : 'Sao chép danh sách để gửi tin nhắn'
  return (
    <>
      <button type="button" className="nav-ico" onClick={copy} title={label} aria-label={label}><Icon name={state === 'ok' ? 'check_circle' : state === 'err' ? 'warning' : 'content_copy'} /></button>
      <span className="sr-only" role="status">{state === 'idle' ? '' : label}</span>
    </>
  )
}
