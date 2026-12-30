'use client'

import dynamic from 'next/dynamic'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import Icon from '@/components/Icon'
import type { Reply } from '@/lib/chat-guide'
import { chatHidden, inviteOf } from '@/lib/chat-pages'

// Câu trả lời chỉ tải khi mở khung chat, để mọi trang không nặng thêm
const ChatPanel = dynamic(() => import('./ChatPanel'), { ssr: false, loading: () => <section className="chat-panel" aria-busy="true" /> })

export type ChatLine = { me: string } | { bot: Reply }

/** Đã mở chat hoặc đã tắt lời mời: chừng này ngày sau mới mời lại */
const QUIET_MS = 30 * 86_400_000
/** Để người đọc xem trang trước đã rồi mới mời */
const INVITE_AFTER_MS = 8000
const KEY = 'oc-chat-moi'
const quiet = () => { try { return Date.now() - Number(localStorage.getItem(KEY) ?? 0) < QUIET_MS } catch { return true } }
const hush = () => { try { localStorage.setItem(KEY, String(Date.now())) } catch { /* trình duyệt chặn bộ nhớ thì quiet() cũng không mời */ } }

/**
 * Nút chat ở góc màn hình, kèm một câu mời theo trang đang xem. Trợ lý trả lời bằng nội dung soạn sẵn (lib/chat-guide.ts).
 * Cuộc trò chuyện chỉ nằm trong thẻ đang mở, tải lại trang là hết.
 */
export default function ChatGuide({ signedIn }: { signedIn: boolean }) {
  const path = usePathname()
  const [open, setOpen] = useState(false)
  const [lines, setLines] = useState<ChatLine[]>([])
  /** trang đang hiện lời mời; sang trang khác thì lời mời tự hết */
  const [invited, setInvited] = useState('')
  const fab = useRef<HTMLButtonElement>(null)
  const hidden = chatHidden(path)

  useEffect(() => {
    if (hidden || open || quiet()) return
    const timer = setTimeout(() => {
      // Đang mở hộp khác hoặc đang gõ thì không chen vào
      const at = document.activeElement
      if (!quiet() && !document.querySelector('dialog[open]') && !at?.matches('input, textarea, select')) setInvited(path)
    }, INVITE_AFTER_MS)
    return () => clearTimeout(timer)
  }, [path, hidden, open])

  if (hidden) return null
  const show = () => { hush(); setInvited(''); setOpen(true) }
  // Trên điện thoại nút bị ẩn khi khung chat mở, nên chờ khung đóng hẳn rồi mới trả tiêu điểm về nút
  const close = () => { setOpen(false); requestAnimationFrame(() => fab.current?.focus()) }
  return (
    <aside className="chat" aria-label="Trợ lý của trang">
      {open && <ChatPanel path={path} signedIn={signedIn} lines={lines} setLines={setLines} onClose={close} onLeave={() => setOpen(false)} />}
      {!open && invited === path && (
        <div className="chat-invite">
          <button type="button" className="chat-invite-go" onClick={show}>{inviteOf(path)}</button>
          <button type="button" className="chat-x" onClick={() => { hush(); setInvited('') }} aria-label="Tắt lời mời"><Icon name="close" /></button>
        </div>
      )}
      <button ref={fab} type="button" className="chat-fab" aria-expanded={open} onClick={open ? close : show}>
        <Icon name={open ? 'close' : 'forum'} /><span>{open ? 'Đóng' : 'Hỏi về trang'}</span>
      </button>
    </aside>
  )
}
