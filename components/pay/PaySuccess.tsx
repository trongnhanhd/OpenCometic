import type { ReactNode } from 'react'
import Icon from '@/components/Icon'

/** Màn hình chúc mừng sau khi tiền về, kèm việc làm tiếp theo */
export default function PaySuccess({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div className="pay-success" role="status">
      <span className="pay-check"><Icon name="check_circle" fill /></span>
      <h3 className="m-0">{title}</h3>
      <p className="m-0">{text}</p>
      <div className="pay-next">{children}</div>
    </div>
  )
}
