'use client'

import { useEffect, useRef, useState, type ComponentProps } from 'react'

/** Ngừng gõ bao lâu thì chạy tìm (mili giây) */
const WAIT = 400
/** Dưới ngần này chữ thì chờ người gõ bấm Enter, để không hỏi cơ sở dữ liệu một chữ cái */
const MIN = 2

/**
 * Ô tìm tự chạy sau khi ngừng gõ, không cần bấm Enter. Xoá hết chữ thì về danh sách đầy đủ.
 * Không có JavaScript thì vẫn gửi bằng Enter hoặc nút của form.
 */
export default function AutoSubmitSearch({ value, ...props }: { value: string } & Omit<ComponentProps<'input'>, 'value' | 'defaultValue'>) {
  const [text, setText] = useState(value)
  const [sent, setSent] = useState(value)
  const [typing, setTyping] = useState(false)
  const timer = useRef(0)

  // Từ khoá đổi từ nơi khác (bấm “xoá tìm kiếm”, bấm quay lại): theo địa chỉ, trừ khi người đọc đang gõ dở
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
        setText(v)
        window.clearTimeout(timer.current)
        const t = v.trim()
        if (t === value.trim() || (t.length > 0 && t.length < MIN)) return
        timer.current = window.setTimeout(() => {
          setSent(t)
          form?.requestSubmit()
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
