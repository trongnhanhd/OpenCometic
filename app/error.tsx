'use client' // Error boundary phải là Client Component

import Link from 'next/link'
import { useEffect } from 'react'
import { errorText, reportClientError } from '@/lib/report-error'

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  // Ở bản production, Next.js chỉ gửi mã digest, không lộ thông điệp lỗi phía máy chủ
  const digest = typeof error === 'object' && error && 'digest' in error ? String((error as { digest?: string }).digest ?? '') : ''
  useEffect(() => {
    console.error(error)
    // Lỗi máy chủ đã được ghi qua instrumentation; chỉ gửi lỗi phát sinh trên trình duyệt
    if (!digest) reportClientError(errorText(error))
  }, [error, digest])

  return (
    <div className="error-page">
      <h1>Đã có lỗi xảy ra</h1>
      <p className="muted">
        Trang không tải được, có thể do mất kết nối hoặc máy chủ đang bận. Hãy thử lại sau ít phút.
        {digest && <> Mã lỗi: <code>{digest}</code>.</>}
      </p>
      <div className="row" style={{ justifyContent: 'center' }}>
        <button className="btn" type="button" onClick={() => retry()}>Thử lại</button>
        <Link className="btn secondary" href="/">Về trang chủ</Link>
      </div>
    </div>
  )
}
