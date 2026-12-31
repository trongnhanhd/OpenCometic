'use client'

import { useState, useTransition, type FormEvent } from 'react'
import PhotoInput from '@/components/PhotoInput'
import { openRefund } from './actions'

/** Tài khoản nhận lại tiền. Gửi qua onSubmit để lỗi không xoá phần đã điền. */
export default function RefundForm({ code, amount, needPhoto }: { code: string; amount: number; needPhoto: boolean }) {
  const [error, setError] = useState<string | null>(null)
  const [sending, start] = useTransition()
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    start(async () => setError(await openRefund(form).catch(() => 'Mất kết nối. Hãy thử lại')))
  }
  return (
    <form onSubmit={submit} className="stack mt-s">
      <input type="hidden" name="code" value={code} />
      <label className="field"><span>Số tiền đã chuyển (đ)</span><input name="amount" inputMode="numeric" required maxLength={15} autoComplete="off" defaultValue={amount.toLocaleString('vi-VN')} /></label>
      <label className="field"><span>Ngân hàng nhận lại tiền</span><input name="bank" required minLength={2} maxLength={60} autoComplete="off" placeholder="Vietcombank" /></label>
      <label className="field"><span>Số tài khoản</span><input name="account" required minLength={4} maxLength={40} autoComplete="off" /></label>
      <label className="field"><span>Tên chủ tài khoản</span><input name="name" required minLength={2} maxLength={80} autoComplete="off" /></label>
      <label className="field"><span>Ảnh biên lai{needPhoto ? '' : ', không bắt buộc'}</span><PhotoInput required={needPhoto} /></label>
      <label className="field"><span>Ghi chú, không bắt buộc</span><input name="note" maxLength={300} autoComplete="off" /></label>
      {error && <p className="error m-0" role="alert">{error}.</p>}
      <div className="row-actions"><button className="btn small hold-l" type="submit" disabled={sending}>{sending ? 'Đang gửi' : 'Gửi khiếu nại'}</button></div>
      <p className="small muted m-0">Ban quản trị đối chiếu rồi chuyển khoản lại cho bạn. Chỉ bạn và quản trị viên xem được số tài khoản này.</p>
    </form>
  )
}
