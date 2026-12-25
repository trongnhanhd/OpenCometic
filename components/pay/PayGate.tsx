'use client'

import { useActionState, useState } from 'react'
import Icon from '@/components/Icon'
import PhotoInput from '@/components/PhotoInput'
import { formatVnd } from '@/lib/labels'
import { PAYMENT, autoConfirm, bankName, payLeft, paymentConfigured, showCode, transferMemo, vietQrUrl } from '@/lib/payment'
import { sendReceipt, type ReceiptResult } from './actions'
import { usePayment } from './usePayment'

const clock = (ms: number) => { const s = Math.ceil(ms / 1000); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` }
const VN = { timeZone: 'Asia/Ho_Chi_Minh' } as const
const vnTime = (iso: string) => { const d = new Date(iso); return `${d.toLocaleTimeString('vi-VN', { ...VN, hour: '2-digit', minute: '2-digit' })} ngày ${d.toLocaleDateString('vi-VN', VN)}` }

/** Một dòng thông tin chuyển khoản với nút chép riêng */
function Line({ label, show, copy, hot }: { label: string; show: string; copy: string; hot?: string }) {
  const [state, setState] = useState<'idle' | 'ok' | 'fail'>('idle')
  const run = async () => {
    try { await navigator.clipboard.writeText(copy); setState('ok') } catch { setState('fail') }
    setTimeout(() => setState('idle'), 1800)
  }
  return (
    <li className={hot ? 'hot' : undefined}>
      <span className="small muted">{label}</span>
      <strong>{show}</strong>
      <button type="button" className="btn secondary pill small-btn" onClick={run} aria-label={`Sao chép ${label.toLowerCase()}`}><Icon name={state === 'ok' ? 'check_circle' : 'content_copy'} /> <span role="status">{state === 'ok' ? 'Đã chép' : state === 'fail' ? 'Chạm giữ để chép' : 'Sao chép'}</span></button>
      {hot && <span className="pay-hot small">{hot}</span>}
    </li>
  )
}

/** iPhone, iPad chỉ lưu vào Ảnh qua bảng chia sẻ; máy khác tải thẳng về */
const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Mac') && navigator.maxTouchPoints > 1)

function SaveQr({ code, url }: { code: string; url: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'fail'>('idle')
  const save = async () => {
    setState('busy')
    try {
      const r = await fetch(`/api/payments/qr?ma=${encodeURIComponent(code)}`)
      if (!r.ok) throw new Error(String(r.status))
      const blob = await r.blob()
      const file = new File([blob], `${showCode(code).replaceAll(' ', '-')}.${blob.type === 'image/jpeg' ? 'jpg' : 'png'}`, { type: blob.type })
      if (isApple() && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] })
      else {
        const a = document.createElement('a')
        a.href = URL.createObjectURL(file)
        a.download = file.name
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
      }
      setState('idle')
    } catch (e) {
      // Người dùng tự đóng bảng chia sẻ thì không phải lỗi
      setState(e instanceof DOMException && e.name === 'AbortError' ? 'idle' : 'fail')
    }
  }
  return (
    <>
      <button type="button" className="btn secondary pill small-btn" onClick={save} disabled={state === 'busy'}><Icon name="download" /> {state === 'busy' ? 'Đang tải…' : 'Tải ảnh mã QR về máy'}</button>
      {state === 'fail' && <p className="small m-0" role="alert">Chưa tải được. <a href={url} target="_blank" rel="noreferrer">Mở ảnh ở thẻ mới</a> rồi chạm giữ để lưu.</p>}
    </>
  )
}

/** Khách đã chuyển mà đơn chưa xác nhận: gửi ảnh biên lai để duyệt tay */
function Rescue({ code, reply, onSent }: { code: string; reply: string | null; onSent: () => void }) {
  const [result, send, sending] = useActionState(async (old: ReceiptResult, form: FormData) => {
    const r = await sendReceipt(old, form).catch((): ReceiptResult => ({ ok: false, error: 'Mất kết nối. Hãy thử lại' }))
    if (r?.ok) onSent()
    return r
  }, null)
  return (
    <details className="pay-rescue small" open={reply != null || undefined}>
      <summary>Đã chuyển khoản quá 2 phút chưa xác nhận? Gửi ảnh biên lai để duyệt thủ công</summary>
      {reply && <p className="notice m-0">Biên lai trước chưa được duyệt: {reply}</p>}
      <form action={send} className="stack">
        <input type="hidden" name="code" value={code} />
        <label className="field"><span>Ảnh chụp màn hình giao dịch</span><PhotoInput required /></label>
        <label className="field"><span>Ghi chú, không bắt buộc</span><input name="note" maxLength={300} placeholder="Chuyển lúc mấy giờ, từ ngân hàng nào" /></label>
        {result?.error && <p className="error m-0" role="alert">{result.error}.</p>}
        <button type="submit" className="btn pill small-btn" disabled={sending}>{sending ? 'Đang gửi…' : 'Gửi biên lai'}</button>
        <p className="muted m-0">Chỉ bạn và quản trị viên xem được ảnh này.</p>
      </form>
    </details>
  )
}

/**
 * Cổng VietQR dùng chung cho gói Pro, Business, bộ kit và công thức đặt riêng: mã QR, ba dòng chép tay, đồng hồ, tự kiểm tra, gửi biên lai.
 * onPaid phải giữ nguyên giữa các lần vẽ. Nơi gọi tự hiện màn hình đã nhận tiền (PaySuccess).
 */
export default function PayGate({ code, amount, holdUntil, onPaid }: { code: string; amount: number; holdUntil?: string | null; onPaid: () => void }) {
  const { info, left, over, offline, check, again } = usePayment(code, onPaid)
  const [noQr, setNoQr] = useState(false)
  const part = info?.state === 'waiting' && Number(info.received) > 0 ? Number(info.received) : 0
  const due = part ? payLeft(info!) : amount
  if (!paymentConfigured())
    return <p className="m-0">Ban quản trị sẽ gửi thông tin chuyển khoản. Khi chuyển {formatVnd(amount)}, ghi nội dung <code>{showCode(code)}</code>.</p>
  if (info?.state === 'closed') return <p className="notice m-0" role="alert">Đơn này đã huỷ. Bạn đừng chuyển tiền cho mã này nữa.</p>
  const url = vietQrUrl(due, code)
  return (
    <div className="pay-gate">
      {part > 0 && <p className="notice m-0" role="status">Đã nhận {formatVnd(part)}, còn thiếu <strong>{formatVnd(due)}</strong>. Hãy chuyển thêm phần này với cùng nội dung.</p>}
      <div className="pay-cols">
        <div className="pay-pic">
          {noQr ? <p className="notice small m-0">Không tải được mã QR. Bạn chuyển khoản theo thông tin bên cạnh.</p> : (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="pay-qr" src={url} alt={`Mã QR chuyển khoản ${formatVnd(due)}`} width={240} height={240} onError={() => setNoQr(true)} />
              <SaveQr code={code} url={url} />
              <p className="small muted m-0 kit-phone-tip">Lưu ảnh, mở ứng dụng ngân hàng, chọn quét mã từ thư viện ảnh.</p>
            </>
          )}
        </div>
        <div className="pay-info">
          <p className="small m-0">{[bankName(), PAYMENT.accountName].filter(Boolean).join(' · ')}</p>
          <ul className="pay-lines">
            <Line label="Số tài khoản" show={PAYMENT.accountNo} copy={PAYMENT.accountNo} />
            <Line label="Số tiền" show={formatVnd(due)} copy={String(due)} />
            <Line label="Nội dung chuyển khoản" show={transferMemo(code)} copy={transferMemo(code)} hot={autoConfirm() ? 'Giữ nguyên nội dung để hệ thống tự động xác nhận' : 'Giữ nguyên nội dung để chúng tôi tìm đúng đơn'} />
          </ul>
        </div>
      </div>
      {info?.receipt === 'pending' ? (
        <p className="status-card on small m-0" role="status"><Icon name="schedule" /> <span><strong>Đã nhận biên lai, đang chờ duyệt.</strong> Bạn đóng trang này được, chúng tôi báo ngay khi duyệt xong.</span></p>
      ) : over ? (
        <div className="pay-watch">
          <span>Đã ngừng tự kiểm tra sau 15 phút. Đơn và mã QR vẫn dùng được.</span>
          <button type="button" className="btn secondary pill small-btn" onClick={again}><Icon name="replay" /> Kiểm tra tiếp</button>
        </div>
      ) : autoConfirm() ? (
        <div className="pay-watch">
          <span className="pay-dot" aria-hidden="true" />
          <span role="status">{offline ? 'Mất kết nối, đang thử lại…' : 'Đang tự động kiểm tra giao dịch…'}</span>
          <span className="pay-clock" role="timer" aria-label="Thời gian tự kiểm tra còn lại">{clock(left)}</span>
        </div>
      ) : <p className="small muted m-0">Ban quản trị xác nhận khi nhận được tiền.</p>}
      {holdUntil && <p className="small muted m-0">{code.startsWith('OCLAM') ? 'Trả trước' : 'Hàng được giữ cho bạn tới'} {vnTime(holdUntil)}{code.startsWith('OCLAM') && ', quá hạn thì đơn tự huỷ'}.</p>}
      {info?.receipt !== 'pending' && <Rescue key={info?.receipt ?? 'moi'} code={code} reply={info?.receipt === 'rejected' ? info.reply : null} onSent={check} />}
    </div>
  )
}
