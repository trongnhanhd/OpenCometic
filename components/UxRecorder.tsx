'use client'

import { usePathname } from 'next/navigation'
import { useReportWebVitals } from 'next/web-vitals'
import { useEffect } from 'react'
import { joinedUx, startUx, uxAdd } from '@/lib/ux-record'

/**
 * Đếm hành vi để biết người dùng dừng ở đâu, vướng chỗ nào (lib/ux-events.ts). Không ghi ai là ai.
 * off: ban quản trị đang xem, không tính vào số liệu. fresh: tài khoản vừa được tạo trong lượt ghé này.
 */
export default function UxRecorder({ off, fresh }: { off: boolean; fresh: boolean }) {
  const path = usePathname()
  useEffect(() => {
    if (off) return
    startUx(path)
    if (fresh) joinedUx()
  }, [off, fresh, path])
  useReportWebVitals(vitals)
  return null
}

// Hàm phải giữ nguyên giữa các lượt vẽ, nếu không số đo bị báo lặp lại
function vitals(m: { name: string; rating?: string }) {
  if (m.name === 'LCP') uxAdd('lcp', m.rating === 'good' ? 'nhanh' : m.rating === 'poor' ? 'chậm' : 'vừa')
  if (m.name === 'INP') uxAdd('inp', m.rating === 'good' ? 'nhanh' : m.rating === 'poor' ? 'chậm' : 'vừa')
}
