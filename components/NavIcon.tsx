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

/** Trở về trang trước trong cùng một việc: luôn có chữ "Về …" nói rõ sẽ tới đâu, đứng đầu hàng. Lùi một bước ngay trong trang thì dùng IconButton với arrow_back. */
export function BackLink({ href, to }: { href: string; /** nơi sẽ tới, viết thường: "công thức", "đơn hàng" */ to: string }) {
  return <Link className="btn secondary small" href={href}><Icon name="arrow_back" /> Về {to}</Link>
}

/** Trang đầu, trang cuối, trang đang xem và hai trang cạnh nó; 0 là chỗ bỏ qua. Bỏ qua đúng một trang thì ghi luôn trang đó. */
export function pageList(page: number, pages: number): number[] {
  const show = [...new Set([1, page - 1, page, page + 1, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b)
  return show.flatMap((n, i) => { const gap = i ? n - show[i - 1] : 1; return gap === 2 ? [n - 1, n] : gap > 2 ? [0, n] : [n] })
}

const nf = (n: number) => n.toLocaleString('vi-VN')

/**
 * Phân trang dùng chung cho mọi danh sách: mũi nhọn lùi, dãy số trang, mũi nhọn tới; dòng dưới nói đang xem đoạn nào.
 * Chỉ có một trang thì không hiện gì.
 */
export function Pager({ page, pages, href, total, per, noun = 'mục', label = 'Chuyển trang' }: { page: number; pages: number; href: (page: number) => string; /** số mục của cả danh sách */ total?: number; per?: number; noun?: string; label?: string }) {
  if (pages <= 1) return null
  const step = (to: number, icon: IconName, text: string) => (to >= 1 && to <= pages
    ? <Link className="page-no" href={href(to)} title={text} aria-label={text} rel={to < page ? 'prev' : 'next'}><Icon name={icon} /></Link>
    : <span className="page-no off" aria-hidden="true"><Icon name={icon} /></span>)
  return (
    <nav className="pager" aria-label={label}>
      <div className="pager-row">
        {step(page - 1, 'chevron_left', 'Trang trước')}
        {pageList(page, pages).map((n, i) => (n === 0 ? <span key={`c${i}`} className="muted" aria-hidden="true">…</span>
          : n === page ? <strong key={n} className="page-no on" aria-current="page"><span className="sr-only">Trang </span>{nf(n)}</strong>
            : <Link key={n} className="page-no" href={href(n)} aria-label={`Trang ${n}`}>{nf(n)}</Link>))}
        {step(page + 1, 'chevron_right', 'Trang sau')}
      </div>
      {total != null && per != null && <p className="small muted m-0">{nf((page - 1) * per + 1)}–{nf(Math.min(page * per, total))} trong {nf(total)} {noun}</p>}
    </nav>
  )
}

/** Hiện thêm vào cuối danh sách đang xem: một nút phụ có mũi nhọn chỉ xuống, ghi rõ còn bao nhiêu. `open` có giá trị thì nút bật tắt được và đổi thành "Thu gọn". */
export function ShowMore({ noun, left, href, onClick, open, small }: { /** thứ sẽ hiện: "công thức", "nơi làm" */ noun: string; /** số mục chưa hiện */ left?: number; href?: string; onClick?: () => void; open?: boolean; /** nằm trong thẻ hoặc khung nhỏ */ small?: boolean }) {
  const text = <><Icon name={open ? 'expand_less' : 'expand_more'} /> {open ? 'Thu gọn' : `Xem thêm ${noun}${left ? ` (còn ${nf(left)})` : ''}`}</>
  const look = `btn secondary${small ? ' small' : ''}`
  return (
    <p className={`show-more${small ? ' small' : ''}`}>
      {href ? <Link className={look} href={href} scroll={false}>{text}</Link> : <button type="button" className={look} aria-expanded={open} onClick={onClick}>{text}</button>}
    </p>
  )
}
