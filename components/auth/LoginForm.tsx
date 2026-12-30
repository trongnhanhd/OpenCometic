'use client'

import { useActionState, useEffect, useRef, useState } from 'react'
import CodeForm from './CodeForm'
import MailLink from './MailLink'
import { isSignedIn, sendLink, signInWith, verifyLoginCode } from '@/app/login/actions'
import Icon from '@/components/Icon'
import { ENABLED, PROVIDERS } from '@/lib/auth-providers'
import { emailHint } from '@/lib/email-hint'

/** Các cách đăng nhập, dùng chung cho trang /login và hộp đăng nhập nhanh */
export default function LoginForm({ next, onSignedIn }: { next: string; /** Đã đăng nhập ở thẻ khác của trình duyệt */ onSignedIn?: () => void }) {
  const [state, send, pending] = useActionState(sendLink, {})
  const sent = !!state.sentTo
  const goTo = useRef('/')
  const email = useRef<HTMLInputElement>(null)
  const [hint, setHint] = useState<string | null>(null)

  // Liên kết trong email mở ở thẻ khác: khi người dùng quay lại thẻ này thì làm tiếp việc đang dở
  useEffect(() => {
    if (!sent || !onSignedIn) return
    let busy = false
    const check = async () => {
      if (busy || document.visibilityState !== 'visible') return
      busy = true
      if (await isSignedIn().catch(() => false)) onSignedIn()
      busy = false
    }
    window.addEventListener('focus', check)
    document.addEventListener('visibilitychange', check)
    return () => { window.removeEventListener('focus', check); document.removeEventListener('visibilitychange', check) }
  }, [sent, onSignedIn])

  return (
    <>
      {ENABLED.length > 0 && (
        <>
          <form action={signInWith} className="auth-providers">
            <input type="hidden" name="next" value={next} />
            {ENABLED.map((p) => (
              <button key={p} className="btn secondary pill" type="submit" name="provider" value={p}>
                Tiếp tục với {PROVIDERS[p]}
              </button>
            ))}
          </form>
          <div className="auth-or"><span>hoặc dùng email</span></div>
        </>
      )}
      {state.sentTo && (
        <div className="auth-sent" role="status">
          <Icon name="mail" />
          <div><strong>Đã gửi thư tới {state.sentTo}.</strong><br /><span className="small">Nhập mã số trong thư vào ô dưới đây. Nếu bấm liên kết trong thư thì hãy mở bằng đúng trình duyệt này.</span> <MailLink email={state.sentTo} /></div>
        </div>
      )}
      {state.sentTo && (
        <CodeForm
          key={state.sentTo}
          verify={async (code) => { const r = await verifyLoginCode(state.sentTo!, code, next); if ('error' in r) return r.error; goTo.current = r.to; return null }}
          resend={async () => { const f = new FormData(); f.set('email', state.sentTo!); f.set('next', next); return (await sendLink({}, f)).error ?? null }}
          onDone={() => (onSignedIn ? onSignedIn() : window.location.assign(goTo.current))}
        />
      )}
      <form action={send} className="auth-form">
        <input type="hidden" name="next" value={next} />
        <label className="field">
          <span>Email</span>
          <input ref={email} name="email" type="email" required autoComplete="email" placeholder="ban@vidu.com" defaultValue={state.sentTo} onChange={(e) => setHint(emailHint(e.target.value))} />
        </label>
        {hint && <button type="button" className="link-btn small" onClick={() => { email.current!.value = hint; setHint(null) }}>Có phải là {hint}? Bấm để sửa</button>}
        {state.error && <p className="error small m-0" role="alert">{state.error}</p>}
        <button className={`btn pill${sent ? ' secondary' : ''}`} type="submit" disabled={pending}>{pending ? 'Đang gửi…' : sent ? 'Gửi tới email khác' : 'Gửi mã đăng nhập'}</button>
        <p className="small muted m-0">Không cần mật khẩu. Tài khoản mới được tạo tự động khi bạn xác nhận email.</p>
      </form>
    </>
  )
}
