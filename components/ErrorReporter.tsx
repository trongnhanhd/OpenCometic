'use client'

import { useEffect } from 'react'
import { errorText, reportClientError } from '@/lib/report-error'

/** Bắt lỗi JavaScript chưa được xử lý trên trình duyệt và gửi về máy chủ (tối đa 5 lỗi mỗi lần tải trang). */
export default function ErrorReporter() {
  useEffect(() => {
    const onError = (ev: ErrorEvent) => {
      // Bỏ qua lỗi từ script bên ngoài (tiện ích trình duyệt): trình duyệt chỉ báo "Script error."
      if (!ev.filename || !ev.filename.startsWith(window.location.origin)) return
      reportClientError(errorText(ev.error ?? ev.message))
    }
    const onRejection = (ev: PromiseRejectionEvent) => reportClientError(`Unhandled rejection: ${errorText(ev.reason)}`)
    window.addEventListener('error', onError)
    window.addEventListener('unhandledrejection', onRejection)
    return () => {
      window.removeEventListener('error', onError)
      window.removeEventListener('unhandledrejection', onRejection)
    }
  }, [])
  return null
}
