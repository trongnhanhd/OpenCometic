'use client'

import { useEffect, useLayoutEffect, useRef } from 'react'
import { FLASH_COOKIE } from '@/lib/flash-name'

/** Thông báo nổi tự ẩn sau chừng này; báo lỗi ở lại lâu hơn để kịp đọc */
const HIDE = { ok: 6000, error: 15000 }

/**
 * Xoá cookie thông báo sau khi đã hiển thị, để tải lại trang không hiện lại.
 * Người xem bấm nút ở giữa trang thì thông báo ở đầu trang vừa nằm ngoài màn hình vừa đẩy cả trang xuống:
 * cho thông báo nổi dưới thanh đầu trang, nội dung đang xem đứng yên. Không ghi danh sách phụ thuộc vì mỗi lần
 * bấm máy chủ vẽ lại thông báo, kể cả khi chữ giống lần trước.
 */
export default function FlashClear() {
  const mark = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const note = mark.current?.previousElementSibling
    if (!(note instanceof HTMLElement)) return
    note.hidden = false
    note.classList.remove('flash-float')
    // Thanh đầu trang luôn nằm trên cùng nên che cả phần ngay dưới mép màn hình
    if (note.getBoundingClientRect().bottom > (document.querySelector('header.site')?.clientHeight ?? 0)) return
    note.classList.add('flash-float')
    const timer = setTimeout(() => { note.hidden = true }, note.classList.contains('ok') ? HIDE.ok : HIDE.error)
    return () => clearTimeout(timer)
  })
  useEffect(() => {
    document.cookie = `${FLASH_COOKIE}=; Max-Age=0; path=/; SameSite=Lax`
  })
  return <span ref={mark} hidden />
}
