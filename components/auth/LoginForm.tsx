'use client'

import { useActionState, useEffect } from 'react'
import { isSignedIn, sendLink, signInWith } from '@/app/login/actions'
import Icon from '@/components/Icon'
import { ENABLED, PROVIDERS } from '@/lib/auth-providers'

/** Các cách đăng nhập, dùng chung cho trang /login và hộp đăng nhập nhanh */
export default function LoginForm({ next, onSignedIn }: { next: string; /** Đã đăng nhập ở thẻ khác của trình duyệt */ onSignedIn?: () => void }) {
  const [state, send, pending] = useActionState(sendLink, {})
  const sent = !!state.sentTo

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
      {sent && (
        <div className="auth-sent" role="status">
          <Icon name="mail" />
          <div><strong>Đã gửi liên kết tới {state.sentTo}.</strong><br /><span className="small">Mở hộp thư (cả mục Spam) và bấm liên kết để vào. Dùng đúng trình duyệt này.</span></div>
        </div>
      )}
      <form action={send} className="auth-form">
        <input type="hidden" name="next" value={next} />
        <label className="field">
          <span>Email</span>
          <input name="email" type="email" required autoComplete="email" placeholder="ban@vidu.com" defaultValue={state.sentTo} />
        </label>
        {state.error && <p className="error small m-0" role="alert">{state.error}</p>}
        <button className={`btn pill${sent ? ' secondary' : ''}`} type="submit" disabled={pending}>{pending ? 'Đang gửi…' : sent ? 'Gửi lại liên kết' : 'Gửi liên kết đăng nhập'}</button>
        <p className="small muted m-0">Không cần mật khẩu. Tài khoản mới được tạo tự động khi bạn bấm liên kết.</p>
      </form>
    </>
  )
}
