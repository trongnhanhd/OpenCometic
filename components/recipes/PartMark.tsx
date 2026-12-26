'use client'

import { useEffect, useState } from 'react'
import { PART_EVENT } from './RecipeTabs'

/** Trang công thức bản cho khách không chia thẻ: ghi lại mục vừa mở theo #neo để bản đồ sáng đúng bước (như data-part của RecipeTabs). */
export default function PartMark() {
  const [part, setPart] = useState('')
  useEffect(() => {
    const open = (hash: string) => {
      const id = decodeURIComponent(hash.slice(1))
      if (id && document.getElementById(id)) setPart(id)
    }
    // Next.js đổi #neo mà không phát hashchange, nên nghe cả lượt bấm
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.('a')
      if (a?.hash && a.pathname === window.location.pathname) open(a.hash)
    }
    const onHash = () => open(window.location.hash)
    const first = setTimeout(onHash, 0)
    window.addEventListener('hashchange', onHash)
    document.addEventListener('click', onClick)
    return () => { clearTimeout(first); window.removeEventListener('hashchange', onHash); document.removeEventListener('click', onClick) }
  }, [])
  useEffect(() => { window.dispatchEvent(new Event(PART_EVENT)) }, [part])
  return <span data-part={part} hidden />
}
