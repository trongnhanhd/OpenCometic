'use client'

import { useState, useTransition, type ReactNode } from 'react'
import { saveCatalog, type SaveResult } from './actions'

/** Form bảng giá. Gửi bằng tay thay vì <form action> để khi có dòng nhập sai, các ô khác trên trang vẫn giữ nguyên số vừa gõ. */
export default function PriceForm({ children, nav }: { children: ReactNode; nav: ReactNode }) {
  const [result, setResult] = useState<SaveResult | null>(null)
  const [busy, start] = useTransition()
  return (
    <form onSubmit={(e) => {
      e.preventDefault()
      const form = new FormData(e.currentTarget)
      start(async () => setResult(await saveCatalog(form)))
    }}>
      {children}
      {result && !busy && <p className={result.ok ? 'ok' : 'error'} role={result.ok ? 'status' : 'alert'}>{result.message}</p>}
      <div className="promo-acts">
        <button className="btn pill" type="submit" disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu các món trên trang này'}</button>
        {nav}
      </div>
    </form>
  )
}
