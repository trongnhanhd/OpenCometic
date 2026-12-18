'use client'

import type { ReactNode, SyntheticEvent } from 'react'

/** Ô nhập liệu vẫn được chọn, sao chép, dán như thường */
const editable = (t: EventTarget | null) =>
  t instanceof HTMLElement && !!t.closest('input, textarea, select, [contenteditable="true"]')

/**
 * Bọc nội dung trả phí (công thức Pro, công thức độc quyền, hướng dẫn nguyên liệu Pro):
 * chặn bôi đen, chuột phải, kéo thả, sao chép và in, và đóng dấu chìm tên người xem lên nền.
 * Đây chỉ là lớp ngăn sao chép tiện tay; nội dung vẫn phải được bảo vệ ở máy chủ (RLS, kiểm tra gói).
 */
export default function ProtectedContent({ owner, allowPrint = false, children }: { owner: string; allowPrint?: boolean; children: ReactNode }) {
  const block = (e: SyntheticEvent) => {
    if (!editable(e.target)) e.preventDefault()
  }
  const mark = `${owner} · OpenCosmetic`
  return (
    <div
      className={allowPrint ? 'protected allow-print' : 'protected'}
      onCopy={block}
      onCut={block}
      onContextMenu={block}
      onDragStart={block}
      data-watermark={mark}
    >
      <div className="protected-mark" aria-hidden="true">
        {Array.from({ length: 24 }, (_, i) => <span key={i}>{mark}</span>)}
      </div>
      {children}
      <p className="protected-print">
        {allowPrint
          ? `Bản in cấp cho ${owner}. Chỉ dùng cá nhân, không được chia sẻ lại.`
          : `Nội dung Pro của OpenCosmetic, cấp cho ${owner}. Hãy dùng Phiếu pha chế để in.`}
      </p>
    </div>
  )
}
