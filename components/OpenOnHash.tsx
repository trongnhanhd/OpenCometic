'use client'

import { useEffect } from 'react'

/**
 * Mở sẵn phần gập (details) khi địa chỉ hoặc liên kết trỏ tới nó: từ trang khác sang, hoặc bấm mục lục trong trang.
 * Mã có thể nằm trên chính phần gập hoặc trên khối chứa nó. `prefix`: chỉ xét các mã bắt đầu bằng chữ này.
 */
export default function OpenOnHash({ prefix = '' }: { prefix?: string }) {
  useEffect(() => {
    const open = (hash: string) => {
      const id = decodeURIComponent(hash.slice(1))
      if (!id || !id.startsWith(prefix)) return
      const el = document.getElementById(id)
      const box = el?.matches('details') ? (el as HTMLDetailsElement) : el?.querySelector('details')
      if (!box) return
      box.open = true
      el!.scrollIntoView({ block: 'start' })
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
  }, [prefix])
  return null
}
