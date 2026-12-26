'use client'

import { useState, type ReactNode } from 'react'

/**
 * Nút "Công cụ khác" trong hàng nút của trang công thức. Bảng mở ra ngay dưới hàng nút và đẩy nội dung xuống, nên không bị thanh bản đồ che.
 * Liên kết tới #cong-cu tự mở bảng: components/recipes/RecipeTabs.tsx.
 */
export default function MoreTools({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" id="cong-cu" className="btn secondary pill more-open" aria-expanded={open} aria-controls="bang-cong-cu" onClick={() => setOpen(!open)}>Công cụ khác</button>
      <div id="bang-cong-cu" className="more-tools" hidden={!open}>{children}</div>
    </>
  )
}
