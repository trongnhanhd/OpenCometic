'use client'

import { useLinkStatus } from '@/components/Link'
import { useFormStatus } from 'react-dom'

/** Đặt trong next/link hoặc next/form: có mặt trong lúc trang kế tiếp đang tải, để CSS báo là đang chuyển */
export default function NavPending() {
  const link = useLinkStatus()
  const form = useFormStatus()
  return link.pending || form.pending ? <span className="nav-pending" aria-hidden="true" /> : null
}
