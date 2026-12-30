'use client'

import { useState, useSyncExternalStore, useTransition, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { renameMe } from '@/app/login/actions'

const KEY = 'oc-ten-da-xem'
const read = () => { try { return localStorage.getItem(KEY) } catch { return null } }
const watch = (cb: () => void) => { window.addEventListener('storage', cb); return () => window.removeEventListener('storage', cb) }

/** Tuần đầu, khi tên hiển thị còn là phần trước @ của email: mời đổi tên ngay tại trang đang xem */
export default function NameNudge({ name }: { name: string }) {
  const router = useRouter()
  // Trên máy chủ coi như đã xem, để không nháy rồi biến mất với người đã bấm giữ tên
  const seen = useSyncExternalStore(watch, read, () => name)
  const [error, setError] = useState('')
  const [pending, start] = useTransition()
  if (seen === name) return null
  const keep = () => {
    try { localStorage.setItem(KEY, name) } catch { /* chế độ riêng tư */ }
    window.dispatchEvent(new Event('storage'))
  }
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const next = String(new FormData(e.currentTarget).get('name') ?? '').trim()
    if (next === name) return keep()
    start(async () => {
      const r = await renameMe(next).catch(() => ({ error: 'Chưa lưu được. Hãy kiểm tra mạng rồi thử lại.' }))
      if (r.error) return setError(r.error)
      router.refresh()
    })
  }
  return (
    <form className="name-nudge no-print" onSubmit={submit}>
      <label htmlFor="ten-moi">Mọi người sẽ thấy bạn với tên này, lấy từ email của bạn.</label>
      <input id="ten-moi" name="name" defaultValue={name} required maxLength={80} autoComplete="nickname" />
      <button className="btn secondary small hold-s" type="submit" disabled={pending}>{pending ? 'Đang lưu…' : 'Đổi tên'}</button>
      <button className="btn secondary small" type="button" onClick={keep}>Giữ tên này</button>
      {error && <span className="error-text small" role="alert">{error}</span>}
    </form>
  )
}
