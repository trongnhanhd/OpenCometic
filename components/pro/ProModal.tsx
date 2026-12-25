'use client'

import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'
import Icon from '@/components/Icon'
import { PRO_ASK, proAsk, takePro, type ProAsk } from '@/lib/pro-upgrade'

const ProUpgrade = dynamic(() => import('./ProUpgrade'), { ssr: false, loading: () => <div className="kit-skeleton" role="status"><span className="sr-only">Đang tải</span><span aria-hidden="true" /><span aria-hidden="true" /></div> })

/**
 * Hộp nâng cấp Pro, đặt một lần ở khung trang. Nghe lượt bấm vào mọi liên kết tới /nang-cap có data-pro nên trang phía sau
 * giữ nguyên công thức hay nhãn đang làm dở. Trình duyệt tắt JavaScript hoặc mở ở thẻ mới thì vẫn là liên kết thường.
 */
export default function ProModal({ loggedIn, isPremium }: { loggedIn: boolean; isPremium: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [ask, setAsk] = useState<{ why: ProAsk; plan?: string; /** lượt mở, để chọn lại gói đã nhớ */ n: number } | null>(null)

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element).closest?.<HTMLAnchorElement>('a[data-pro]')
      if (!a) return
      e.preventDefault()
      setAsk((old) => ({ why: proAsk(a.dataset.pro), n: old?.n ?? 0 }))
      if (!dialog.current?.open) dialog.current?.showModal()
    }
    // Nghe ở pha bắt sự kiện: chặn trước khi next/link kịp chuyển trang
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [])

  // Vừa đăng nhập xong từ chính hộp này: mở lại đúng gói đã chọn
  useEffect(() => {
    if (!loggedIn) return
    const x = takePro(window.location.pathname)
    if (!x || isPremium) return
    const t = setTimeout(() => { setAsk((old) => ({ why: x.ask, plan: x.plan, n: (old?.n ?? 0) + 1 })); if (!dialog.current?.open) dialog.current?.showModal() }, 0)
    return () => clearTimeout(t)
  }, [loggedIn, isPremium])

  const close = () => dialog.current?.close()
  return (
    <dialog ref={dialog} className="login-dialog pro-dialog" aria-labelledby="nang-cap-nhanh" onClick={(e) => { if (e.target === e.currentTarget) close() }}>
      {ask && (
        <div className="login-dialog-in">
          <header>
            <h2 id="nang-cap-nhanh">{PRO_ASK[ask.why].title}</h2>
            <button type="button" className="icon-btn" onClick={close} aria-label="Đóng"><Icon name="close" /></button>
          </header>
          <ProUpgrade key={ask.n} why={ask.why} startPlan={ask.plan} loggedIn={loggedIn} onClose={close} />
        </div>
      )}
    </dialog>
  )
}
