'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type ComponentProps } from 'react'

/** Ngừng gõ bao lâu thì chạy tìm (mili giây) */
const WAIT = 400
/** Dưới ngần này chữ thì chờ người gõ bấm Enter, để không hỏi cả kho dữ liệu vì một chữ cái */
const MIN = 2

/**
 * Ô tìm tự chạy sau khi ngừng gõ, không cần bấm Enter: đổi địa chỉ theo các ô đang có trong form,
 * giữ nguyên chỗ đang xem và con trỏ trong ô, và không nhồi lịch sử trình duyệt (replace).
 * Xoá hết chữ thì về danh sách đầy đủ. Không có JavaScript thì vẫn gửi bằng Enter hoặc nút của form.
 */
export default function AutoSubmitSearch({ value, ...props }: { value: string } & Omit<ComponentProps<'input'>, 'value' | 'defaultValue'>) {
  const [text, setText] = useState(value)
  const [sent, setSent] = useState(value)
  const [typing, setTyping] = useState(false)
  const timer = useRef(0)
  const router = useRouter()

  // Từ khoá đổi từ nơi khác (bấm “xoá lọc”, bấm quay lại): theo địa chỉ, trừ khi người đọc đang gõ dở
  if (value !== sent) {
    setSent(value)
    if (!typing) setText(value)
  }

  useEffect(() => () => window.clearTimeout(timer.current), [])

  return (
    <input
      {...props}
      type="search"
      value={text}
      enterKeyHint="search"
      onChange={(e) => {
        const v = e.currentTarget.value
        const form = e.currentTarget.form
        const name = e.currentTarget.name || 'q'
        setText(v)
        window.clearTimeout(timer.current)
        const t = v.trim()
        if (t === value.trim() || (t.length > 0 && t.length < MIN)) return
        timer.current = window.setTimeout(() => {
          setSent(t)
          if (!form) return
          const u = new URLSearchParams()
          for (const [k, val] of new FormData(form).entries()) if (typeof val === 'string' && val.trim()) u.set(k, val.trim())
          if (t) u.set(name, t)
          else u.delete(name)
          const [path, hash] = (form.getAttribute('action') || window.location.pathname).split('#')
          router.replace(`${path}${u.size ? `?${u}` : ''}${hash ? `#${hash}` : ''}`, { scroll: false })
        }, WAIT)
      }}
      onFocus={() => setTyping(true)}
      onBlur={() => setTyping(false)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') window.clearTimeout(timer.current)
      }}
    />
  )
}
