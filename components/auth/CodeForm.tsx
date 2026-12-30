'use client'

import { useEffect, useRef, useState } from 'react'

const WAIT_S = 60
type Props = {
  /** gửi mã lên máy chủ; trả về câu báo lỗi, vào được thì null */
  verify: (code: string) => Promise<string | null>
  resend: () => Promise<string | null>
  onDone: () => void
  /** chữ trên nút chính */
  label?: string
  focus?: boolean
}

/** Ô nhập mã số trong thư, dùng ở hộp đăng nhập và ở trang nhận công thức. Điện thoại tự gợi ý mã nhờ autocomplete one-time-code. */
export default function CodeForm({ verify, resend, onDone, label = 'Xác nhận', focus }: Props) {
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const [left, setLeft] = useState(WAIT_S)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => { if (focus) input.current?.focus({ preventScroll: true }) }, [focus])
  const waiting = left > 0
  useEffect(() => {
    if (!waiting) return
    const t = setInterval(() => setLeft((n) => Math.max(0, n - 1)), 1000)
    return () => clearInterval(t)
  }, [waiting])

  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError(null)
    const problem = await verify(code).catch(() => 'Mất kết nối. Hãy thử lại.')
    setBusy(false)
    if (problem) { setError(problem); input.current?.select() } else onDone()
  }
  const again = async () => {
    setNote('')
    setError(null)
    setLeft(WAIT_S)
    const problem = await resend().catch(() => 'Mất kết nối. Hãy thử lại.')
    if (problem) setError(problem)
    else setNote('Đã gửi thư mới. Dùng mã trong thư mới nhất.')
  }
  return (
    <form className="code-form" onSubmit={send}>
      <label className="field">
        <span>Mã số trong thư</span>
        <input ref={input} name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={16} required value={code} onChange={(e) => setCode(e.target.value)} aria-describedby="ma-bao" aria-invalid={!!error} />
      </label>
      <button className="btn pill" type="submit" disabled={busy}>{busy ? 'Đang kiểm tra…' : label}</button>
      <p id="ma-bao" className={`small m-0${error ? ' error' : ' muted'}`} role={error ? 'alert' : 'status'}>
        {error ?? (note || 'Chưa thấy thư? Xem cả mục Spam và Quảng cáo.')}
      </p>
      <button type="button" className="link-btn small" disabled={waiting} onClick={again}>{waiting ? `Gửi lại mã sau ${left} giây` : 'Gửi lại mã'}</button>
    </form>
  )
}
