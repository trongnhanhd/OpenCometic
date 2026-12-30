'use client'

import { useState } from 'react'
import Icon from '@/components/Icon'

/** Dòng chữ bấm vào là chép, dùng cho số tài khoản và nội dung chuyển khoản */
export default function CopyText({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // Trình duyệt chặn chép: chữ vẫn hiện để chép tay
    }
  }
  return (
    <button type="button" className="copy-text" onClick={copy} aria-label={`Sao chép ${text}`}>
      {text} <Icon name={copied ? 'check_circle' : 'content_copy'} />
      <span className="sr-only" role="status">{copied ? 'Đã sao chép' : ''}</span>
    </button>
  )
}
