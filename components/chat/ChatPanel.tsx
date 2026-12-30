'use client'

import { useEffect, useRef, type Dispatch, type SetStateAction } from 'react'
import Icon from '@/components/Icon'
import Link from '@/components/Link'
import LoginLink from '@/components/auth/LoginLink'
import { useMarketOpen } from '@/components/MarketContext'
import { answer, needsAccount, TOPICS, topicReply, type Reply } from '@/lib/chat-guide'
import { startersOf } from '@/lib/chat-pages'
import type { ChatLine } from './ChatGuide'

const HELLO = 'Chào bạn, tôi là trợ lý tự động của OpenCosmetic. Tôi giải thích từng tính năng và dẫn bạn tới đúng trang. Bạn muốn biết gì?'

export default function ChatPanel({ path, signedIn, lines, setLines, onClose, onLeave }: {
  path: string; signedIn: boolean; lines: ChatLine[]; setLines: Dispatch<SetStateAction<ChatLine[]>>
  onClose: () => void; /** người dùng bấm sang trang khác trên điện thoại */ onLeave: () => void
}) {
  const market = useMarketOpen()
  const log = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)

  // Máy tính: gõ được ngay. Điện thoại: không bật bàn phím, vì nó che mất các câu gợi ý
  useEffect(() => { if (matchMedia('(pointer: fine)').matches) input.current?.focus() }, [])
  // Cuộn tới câu vừa hỏi, để đọc câu trả lời từ đầu
  useEffect(() => {
    const box = log.current
    const mine = box?.querySelectorAll<HTMLElement>('.chat-me')
    const last = mine?.[mine.length - 1]
    if (box && last) box.scrollTop = last.offsetTop - 12
  }, [lines])

  const add = (me: string, bot: Reply) => setLines((old) => [...old, { me }, { bot }])
  const pick = (key: string) => add(TOPICS[key].ask, topicReply(key, market))
  const send = (form: FormData) => {
    const q = String(form.get('cau-hoi') ?? '').trim().slice(0, 200)
    if (q) add(q, answer(q, market))
  }
  const chips = (keys: string[]) => (
    <ul className="chat-chips" aria-label="Câu hỏi gợi ý">
      {keys.map((k) => <li key={k}><button type="button" className="chip" onClick={() => pick(k)}>{TOPICS[k].ask}</button></li>)}
    </ul>
  )

  return (
    <section className="chat-panel" role="dialog" aria-label="Trợ lý OpenCosmetic" onKeyDown={(e) => { if (e.key === 'Escape') onClose() }}>
      <header>
        <p><strong>Trợ lý OpenCosmetic</strong><span className="small muted">Trả lời tự động về cách dùng trang</span></p>
        <button type="button" className="chat-x" onClick={onClose} aria-label="Đóng khung chat"><Icon name="close" /></button>
      </header>
      <div className="chat-log" ref={log} role="log" tabIndex={0} aria-label="Cuộc trò chuyện">
        <div className="chat-bot"><p>{HELLO}</p></div>
        {lines.length === 0 && chips(startersOf(path))}
        {lines.map((l, i) => 'me' in l ? <p key={i} className="chat-me">{l.me}</p> : (
          <div key={i} className="chat-turn">
            <div className="chat-bot">
              {l.bot.say.map((s) => <p key={s}>{s}</p>)}
              {l.bot.links.length > 0 && (
                <ul className="chat-links">
                  {l.bot.links.map((x) => (
                    <li key={x.href}>
                      {!signedIn && needsAccount(x.href)
                        ? <LoginLink why="tab" next={x.href}>{x.label}<Icon name="arrow_forward" /></LoginLink>
                        : <Link href={x.href} onClick={() => { if (matchMedia('(max-width: 900px)').matches) onLeave() }}>{x.label}<Icon name="arrow_forward" /></Link>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {i === lines.length - 1 && chips(l.bot.next)}
          </div>
        ))}
      </div>
      <form role="search" action={send}>
        <input ref={input} name="cau-hoi" maxLength={200} autoComplete="off" enterKeyHint="send" placeholder="Hỏi về một tính năng" aria-label="Câu hỏi của bạn" />
        <button type="submit" className="btn pill">Gửi</button>
      </form>
    </section>
  )
}
