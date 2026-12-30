'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition, type ComponentProps } from 'react'
import SearchField from './SearchField'

/** Ngừng gõ bao lâu thì chạy tìm (mili giây) */
const WAIT = 400
/** Dưới ngần này chữ thì chờ người gõ bấm Enter, để không hỏi cả kho dữ liệu vì một chữ cái */
const MIN = 2

/**
 * Ô tìm tự chạy sau khi ngừng gõ, không cần bấm Enter: đổi địa chỉ theo các ô đang có trong form,
 * giữ nguyên chỗ đang xem và con trỏ trong ô, và không nhồi lịch sử trình duyệt (replace).
 * Xoá hết chữ thì về danh sách đầy đủ. Không có JavaScript thì vẫn gửi bằng Enter.
 */
export default function AutoSubmitSearch({ value, name = 'q', ...props }: { value: string } & Omit<ComponentProps<typeof SearchField>, 'value' | 'defaultValue' | 'onClear' | 'busy'>) {
  const [text, setText] = useState(value)
  const [seen, setSeen] = useState(value)
  const [typing, setTyping] = useState(false)
  const [pending, start] = useTransition()
  const timer = useRef(0)
  /** Chữ đã gửi đi mà danh sách mới chưa về */
  const asked = useRef<string | null>(null)
  const form = useRef<HTMLFormElement | null>(null)
  const router = useRouter()

  // Từ khoá đổi từ nơi khác (bấm “Bỏ lọc”, bấm quay lại): theo địa chỉ, trừ khi người đọc đang gõ dở
  if (value !== seen) {
    setSeen(value)
    if (!typing) setText(value)
  }

  useEffect(() => () => window.clearTimeout(timer.current), [])
  useEffect(() => { if (!pending) asked.current = null }, [pending, value])

  const run = (t: string) => {
    if (!form.current) return
    asked.current = t
    const u = new URLSearchParams()
    for (const [k, val] of new FormData(form.current).entries()) if (typeof val === 'string' && val.trim()) u.set(k, val.trim())
    if (t) u.set(name, t)
    else u.delete(name)
    const [path, hash] = (form.current.getAttribute('action') || window.location.pathname).split('#')
    start(() => router.replace(`${path}${u.size ? `?${u}` : ''}${hash ? `#${hash}` : ''}`, { scroll: false }))
  }

  return (
    <SearchField
      {...props}
      name={name}
      value={text}
      busy={pending}
      onChange={(e) => {
        const v = e.currentTarget.value
        form.current = e.currentTarget.form
        setText(v)
        window.clearTimeout(timer.current)
        const t = v.trim()
        if (t === (asked.current ?? value.trim()) || (t.length > 0 && t.length < MIN)) return
        timer.current = window.setTimeout(() => run(t), WAIT)
      }}
      onClear={() => {
        window.clearTimeout(timer.current)
        setText('')
        // Đang chờ danh sách mới mà bấm xoá thì vẫn phải quay về danh sách đầy đủ
        if (asked.current ?? value) run('')
      }}
      onFocus={(e) => { form.current = e.currentTarget.form; setTyping(true) }}
      onBlur={() => setTyping(false)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') window.clearTimeout(timer.current)
      }}
    />
  )
}
