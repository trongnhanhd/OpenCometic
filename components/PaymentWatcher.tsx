'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

/** Khi đơn đang chờ chuyển khoản và SePay đã bật: tải lại dữ liệu trang mỗi 5 giây (tối đa 20 phút) để hiện ngay khi tiền về */
export default function PaymentWatcher() {
  const router = useRouter()
  useEffect(() => {
    const started = Date.now()
    const t = setInterval(() => {
      if (Date.now() - started > 20 * 60_000) return clearInterval(t)
      if (document.visibilityState === 'visible') router.refresh()
    }, 5000)
    return () => clearInterval(t)
  }, [router])
  return null
}
