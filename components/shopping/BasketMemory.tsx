'use client'

import { useEffect } from 'react'
import { BASKET_COOKIE } from '@/lib/basket'

/** Nhớ giỏ hiện tại trên thiết bị này để mở lại, và để nút "đi chợ" ở trang khác thêm vào chứ không làm mất giỏ. */
export default function BasketMemory({ query }: { query: string }) {
  useEffect(() => {
    const v = encodeURIComponent(query)
    if (v.length < 3800) document.cookie = `${BASKET_COOKIE}=${v}; path=/shopping; max-age=2592000; SameSite=Lax`
  }, [query])
  return null
}
