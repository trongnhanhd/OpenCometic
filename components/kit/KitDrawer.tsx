'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Icon from '@/components/Icon'
import RecipeKitBuilder, { type KitProps } from './RecipeKitBuilder'

/**
 * Ngăn kéo đặt bộ kit, đặt một lần trên trang và chỉ khi đã đăng nhập. Mọi nút có data-kit-open đều mở nó; data-kit-pick là mã món cần tick sẵn.
 * Đóng chỉ là ẩn đi: trang phía sau và lựa chọn trong ngăn kéo giữ nguyên. Đặt xong đơn thì lần mở sau bắt đầu đơn mới.
 */
export default function KitDrawer({ openNow = false, title, ...props }: KitProps & { /** Vừa đăng nhập xong từ nút mua bộ kit */ openNow?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  const [used, setUsed] = useState(false)
  const [round, setRound] = useState(0)
  const [placed, setPlaced] = useState(false)
  const [want, setWant] = useState<{ id: string; n: number }>()
  const show = useCallback(() => {
    if (dialog.current?.open) return
    dialog.current?.showModal()
    setUsed(true)
    setOpen(true)
  }, [])
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const button = (e.target as Element).closest?.<HTMLElement>('[data-kit-open]')
      if (!button) return
      const id = button.dataset.kitPick
      if (id) setWant((w) => ({ id, n: (w?.n ?? 0) + 1 }))
      show()
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [show])
  useEffect(() => {
    if (!openNow) return
    // Bỏ ?kit=1 để tải lại trang không tự mở lần nữa
    const url = new URL(window.location.href)
    url.searchParams.delete('kit')
    window.history.replaceState(null, '', url)
    const t = setTimeout(show, 0)
    return () => clearTimeout(t)
  }, [openNow, show])
  const close = () => dialog.current?.close()
  return (
    <dialog ref={dialog} className="lib-drawer kit-drawer" aria-labelledby="ngan-keo-kit"
      onClose={() => { setOpen(false); if (placed) { setPlaced(false); setRound((n) => n + 1) } }}
      onClick={(e) => { if (e.target === e.currentTarget && !placed) close() }}>
      <div className="lib-drawer-in">
        <header>
          <div><h2 id="ngan-keo-kit">{props.basket ? 'Đặt mua nguyên liệu' : 'Bộ kit nguyên liệu'}</h2><p className="small muted m-0">{title}</p></div>
          <button type="button" className="icon-btn" onClick={close} aria-label="Đóng"><Icon name="close" /></button>
        </header>
        {used && <RecipeKitBuilder key={round} {...props} active={open} want={want} onPlaced={setPlaced} />}
      </div>
    </dialog>
  )
}
