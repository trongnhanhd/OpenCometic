import { readFlash } from '@/lib/flash'
import FlashClear from './FlashClear'

/** echo: nhắc lại ngay tại nơi vừa thao tác khi thông báo đầu trang nằm ngoài màn hình; trình đọc màn hình chỉ đọc bản đầu trang */
export default async function Flash({ echo = false }: { echo?: boolean }) {
  const f = await readFlash()
  if (!f) return null
  if (echo) return <p className={f.kind === 'ok' ? 'ok' : 'error'} aria-hidden="true">{f.message}</p>
  return (
    <>
      <p className={f.kind === 'ok' ? 'ok' : 'error'} role={f.kind === 'err' ? 'alert' : 'status'}>{f.message}</p>
      <FlashClear />
    </>
  )
}
