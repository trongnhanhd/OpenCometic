'use client'

import { useEffect, useRef, useState } from 'react'
import LabelPeek from '@/components/analyze/LabelPeek'
import Icon from '@/components/Icon'
import { loginWhy, rememberSave } from '@/lib/login-prompt'
import LoginForm from './LoginForm'

type Ask = { why?: string; next: string }

/**
 * Hộp đăng nhập nhanh, đặt một lần ở khung trang và chỉ có khi chưa đăng nhập.
 * Nghe lượt bấm vào mọi liên kết có data-login (LoginLink, hoặc next/link tự gắn data-login và data-next) nên trang phía sau giữ nguyên dữ liệu đang nhập.
 */
export default function LoginModal() {
  const [ask, setAsk] = useState<Ask | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element).closest?.<HTMLAnchorElement>('a[data-login]')
      if (!a || window.location.pathname === '/login') return
      e.preventDefault()
      rememberSave(a.dataset.save ?? null)
      setAsk({ why: a.dataset.login, next: a.dataset.next ?? window.location.pathname + window.location.search + window.location.hash })
    }
    // Nghe ở pha bắt sự kiện: chặn trước khi next/link kịp chuyển trang
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [])
  useEffect(() => { if (ask && !dialog.current?.open) dialog.current?.showModal() }, [ask])

  if (!ask) return null
  const { title, then } = loginWhy(ask.why)
  const go = () => {
    const url = new URL(ask.next, window.location.origin)
    if (url.pathname + url.search !== window.location.pathname + window.location.search) return window.location.assign(url)
    // Cùng địa chỉ, chỉ khác #neo: trình duyệt không tự tải lại trang
    window.history.replaceState(null, '', url)
    window.location.reload()
  }
  return (
    <dialog ref={dialog} className="login-dialog" aria-labelledby="dang-nhap-nhanh" onClose={() => setAsk(null)} onClick={(e) => { if (e.target === e.currentTarget) dialog.current?.close() }}>
      <div className="login-dialog-in">
        <header>
          <h2 id="dang-nhap-nhanh">{title}</h2>
          <button type="button" className="icon-btn" onClick={() => dialog.current?.close()} aria-label="Đóng"><Icon name="close" /></button>
        </header>
        {ask.why === 'label' && <LabelPeek key={ask.next} next={ask.next} />}
        <p className="small muted m-0">{then}</p>
        <LoginForm next={ask.next} onSignedIn={go} />
        <p className="tiny muted m-0">Khi đăng nhập, bạn đồng ý với <a href="/terms" target="_blank">điều khoản sử dụng</a> và <a href="/privacy" target="_blank">chính sách quyền riêng tư</a>.</p>
      </div>
    </dialog>
  )
}
