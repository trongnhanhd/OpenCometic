'use client'

import { useEffect } from 'react'

/** Mở sẵn bảng bổ sung khi địa chỉ hoặc liên kết trỏ tới #muc-<số>: từ trang khác sang, hoặc bấm vào thẻ phần I đến IV. */
export default function OpenOnHash() {
  useEffect(() => {
    const open = (hash: string) => {
      if (!/^#muc-\d+$/.test(hash)) return
      const li = document.getElementById(hash.slice(1))
      const box = li?.querySelector('details')
      if (box) box.open = true
      li?.scrollIntoView({ block: 'start' })
    }
    open(window.location.hash)
    // Nghe cả lượt bấm: bấm lại đúng liên kết cũ thì địa chỉ không đổi nên không có hashchange
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a') as HTMLAnchorElement | null
      // Liên kết trong trang (#muc-8) hoặc nút của bản đồ trỏ về chính trang này (/my/pif/<mã>#muc-8)
      if (a?.hash && a.pathname === window.location.pathname) window.setTimeout(() => open(a.hash), 0)
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])
  return null
}
