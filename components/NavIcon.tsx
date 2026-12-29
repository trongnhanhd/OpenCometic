import Link from '@/components/Link'
import type { ReactNode } from 'react'
import Icon, { type IconName } from './Icon'

type Look = { icon: IconName; label: string; newTab?: boolean }

/** Nút biểu tượng tròn để chuyển trang; chữ hiện khi trỏ chuột và cho trình đọc màn hình. */
export function IconLink({ href, icon, label, newTab }: Look & { href: string }) {
  const text = newTab ? `${label} (mở thẻ mới)` : label
  return <Link className="nav-ico" href={href} title={text} aria-label={text} {...(newTab ? { target: '_blank', rel: 'noopener' } : {})}><Icon name={icon} /></Link>
}

export function IconButton({ onClick, icon, label }: Look & { onClick: () => void }) {
  return <button type="button" className="nav-ico" onClick={onClick} title={label} aria-label={label}><Icon name={icon} /></button>
}

/** Quy định chung: nút trở về nằm góc trái, nút bắt đầu hoặc bước tiếp nằm góc phải. */
export function StepNav({ back, children, className }: { back?: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <div className={`step-nav${className ? ` ${className}` : ''}`}>
      {back && <div className="step-back">{back}</div>}
      {children && <div className="step-next">{children}</div>}
    </div>
  )
}

/** Phân trang: trước ở trái, sau ở phải, giữa là vị trí hiện tại. */
export function Pager({ prev, next, label = 'Phân trang', children }: { prev: string | null; next: string | null; label?: string; children: ReactNode }) {
  return (
    <nav className="pager" aria-label={label}>
      {prev ? <IconLink href={prev} icon="arrow_back" label="Trang trước" /> : <span className="nav-ico-gap" />}
      <div>{children}</div>
      {next ? <IconLink href={next} icon="arrow_forward" label="Trang sau" /> : <span className="nav-ico-gap" />}
    </nav>
  )
}
