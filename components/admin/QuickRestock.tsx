'use client'

import { useState, useTransition } from 'react'
import { adjustStock } from '@/app/admin/kho/actions'
import { readNumber } from '@/lib/ingredient-import'
import { fmtG } from '@/lib/kit-orders'

/** Nhập thêm kho ngay ở cảnh báo: gõ số gram vừa nhập về rồi Enter */
export default function QuickRestock({ id, name, stock }: { id: string; name: string; stock: number }) {
  const [now, setNow] = useState(stock)
  const [open, setOpen] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, start] = useTransition()
  if (!open) {
    return (
      <span className="restock">
        {msg?.ok ? <span className="small ok-text" role="status">{msg.text}</span> : null}
        <button type="button" className="btn secondary pill small-btn" aria-label={`Nhập thêm kho ${name}`} onClick={() => { setMsg(null); setOpen(true) }}>Nhập thêm kho</button>
      </span>
    )
  }
  return (
    <form className="restock" onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false) }} onSubmit={(e) => {
      e.preventDefault()
      const add = readNumber(String(new FormData(e.currentTarget).get('add') ?? ''), true)
      if (!add) return setMsg({ ok: false, text: 'Nhập số gram lớn hơn 0.' })
      start(async () => {
        const r = await adjustStock(id, add).catch(() => ({ error: 'Không gửi được. Kiểm tra mạng rồi thử lại.' }))
        if ('error' in r) return setMsg({ ok: false, text: r.error })
        setNow(r.value)
        setMsg({ ok: true, text: `Đã nhập, còn ${fmtG(r.value)}` })
        setOpen(false)
      })
    }}>
      <input autoFocus name="add" inputMode="decimal" aria-label={`Số gram nhập thêm của ${name}, đang còn ${fmtG(now)}`} placeholder="Số gram" readOnly={busy} />
      <button className="btn pill small-btn" type="submit" disabled={busy}>{busy ? 'Đang lưu…' : 'Nhập'}</button>
      <button className="btn secondary pill small-btn" type="button" disabled={busy} onClick={() => setOpen(false)}>Bỏ</button>
      {msg && !msg.ok && <span className="small error-text" role="alert">{msg.text}</span>}
    </form>
  )
}
