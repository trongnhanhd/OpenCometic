'use client'

import { useEffect, useRef } from 'react'
import { cleanLabel } from '@/lib/clean-label'
import { findSample } from '@/lib/label-sample'
import { labelNext } from '@/lib/login-prompt'

/**
 * Kết quả phân tích chỉ dành cho người đã đăng nhập: khách bấm Phân tích thì hộp đăng nhập mở ngay tại chỗ, nhãn đang nhập giữ nguyên,
 * đăng nhập xong là chạy luôn. Nhãn mẫu thì ai cũng xem được nên cho chạy bình thường. Đặt trong biểu mẫu phân tích, chỉ khi chưa đăng nhập.
 */
export default function LabelLogin() {
  const link = useRef<HTMLAnchorElement>(null)
  useEffect(() => {
    const form = link.current?.closest('form')
    if (!form) return
    const onSubmit = (e: SubmitEvent) => {
      const d = new FormData(form)
      const text = String(d.get('f') ?? '')
      if (!link.current || !text.trim() || findSample(text)) return
      e.preventDefault()
      // LoginModal nghe lượt bấm vào liên kết có data-login và đọc nơi cần tới ở data-next
      link.current.dataset.next = labelNext(cleanLabel(text), d.get('pt') === 'rinse_off' ? 'rinse_off' : 'leave_on', String(d.get('c') ?? ''))
      link.current.click()
    }
    form.addEventListener('submit', onSubmit)
    return () => form.removeEventListener('submit', onSubmit)
  }, [])
  return <a ref={link} href="/login?next=/giai-ma-nhan" rel="nofollow" data-login="label" hidden>Đăng nhập để xem kết quả</a>
}
