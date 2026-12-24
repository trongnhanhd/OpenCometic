'use client'

import { useEffect } from 'react'

/**
 * Đưa trang tới mục #id khi mục đó tải xong sau phần còn lại của trang. Đặt cùng <Suspense> với mục cần tới:
 * lúc trình duyệt tìm #id lần đầu thì mục chưa có nên trang dừng sai chỗ.
 */
export default function ScrollToHash({ id }: { id: string }) {
  useEffect(() => {
    if (location.hash === `#${id}`) document.getElementById(id)?.scrollIntoView()
  }, [id])
  return null
}
