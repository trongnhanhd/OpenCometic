'use client' // Bắt lỗi ở chính layout gốc; phải tự có <html> và <body>

import './globals.css'
import Link from '@/components/Link'
import { useEffect } from 'react'
import { errorText, reportClientError } from '@/lib/report-error'

export default function GlobalError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    if (!error.digest) reportClientError(errorText(error))
  }, [error])
  return (
    <html lang="vi">
      <body style={{ fontFamily: 'system-ui, sans-serif', textAlign: 'center', padding: '3rem 1rem' }}>
        <h1>Đã có lỗi xảy ra</h1>
        <p>Trang không tải được. Hãy thử lại sau ít phút.{error.digest && <> Mã lỗi: <code>{error.digest}</code>.</>}</p>
        <button type="button" className="btn" onClick={() => retry()}>Thử lại</button> <Link className="btn secondary" href="/">Về trang chủ</Link>
      </body>
    </html>
  )
}
