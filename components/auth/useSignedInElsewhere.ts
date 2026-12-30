import { useEffect } from 'react'
import { isSignedIn } from '@/app/login/actions'

/** Liên kết trong thư mở ở thẻ khác: khi khách quay lại thẻ đang chờ mã mà đã đăng nhập thì làm tiếp việc đang dở */
export function useSignedInElsewhere(waiting: boolean, onSignedIn?: () => void) {
  useEffect(() => {
    if (!waiting || !onSignedIn) return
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
  }, [waiting, onSignedIn])
}
