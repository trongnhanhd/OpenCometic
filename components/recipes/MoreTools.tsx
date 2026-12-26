'use client'

import { useState, type ReactNode } from 'react'
import { IconFace } from './IconTool'

/**
 * Nút "Công cụ khác" ở cuối hàng biểu tượng của trang công thức. Bảng mở ra ngay dưới hàng này và đẩy nội dung xuống, nên không bị thanh bản đồ che.
 * Liên kết tới #cong-cu tự mở bảng: components/recipes/RecipeTabs.tsx.
 */
export default function MoreTools({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" id="cong-cu" className="ico-tool" aria-label="Công cụ khác" aria-expanded={open} aria-controls="bang-cong-cu" onClick={() => setOpen(!open)}><IconFace icon={open ? 'close' : 'more_horiz'} text={open ? 'Đóng' : 'Công cụ khác'} /></button>
      <div id="bang-cong-cu" className="more-tools" hidden={!open}>{children}</div>
    </>
  )
}
