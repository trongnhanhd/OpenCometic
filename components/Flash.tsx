import { readFlash } from '@/lib/flash'
import FlashClear from './FlashClear'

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
