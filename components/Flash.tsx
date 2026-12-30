import { readFlash } from '@/lib/flash'
import FlashClear from './FlashClear'

/** Kết quả của việc vừa làm. Đứng ở đầu trang; người xem đang ở phía dưới thì FlashClear cho nổi lên màn hình, để trang không bị đẩy xuống. */
export default async function Flash() {
  const f = await readFlash()
  if (!f) return null
  return (
    <>
      <p className={f.kind === 'ok' ? 'ok' : 'error'} role={f.kind === 'err' ? 'alert' : 'status'}>{f.message}</p>
      <FlashClear />
    </>
  )
}
