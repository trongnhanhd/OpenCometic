'use client'

import { useEffect } from 'react'
import { FLASH_COOKIE } from '@/lib/flash-name'

/** Xoá cookie thông báo sau khi đã hiển thị, để tải lại trang không hiện lại. */
export default function FlashClear() {
  useEffect(() => {
    document.cookie = `${FLASH_COOKIE}=; Max-Age=0; path=/; SameSite=Lax`
  }, [])
  return null
}
