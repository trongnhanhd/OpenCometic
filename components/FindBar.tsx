import Form from 'next/form'
import type { ReactNode } from 'react'
import Icon from './Icon'
import Link from './Link'

/**
 * Thanh tìm dùng chung cho mọi danh sách, luôn đứng ngay trên danh sách, theo thứ tự: ô tìm, các ô lọc, ô sắp xếp.
 * Gõ hay chọn xong là danh sách đổi ngay; nút "Lọc" chỉ hiện khi trình duyệt tắt JavaScript.
 */
export default function FindBar({ action, children }: { /** đường dẫn của danh sách, kèm #neo nếu có */ action: string; children: ReactNode }) {
  return (
    <Form action={action} scroll={false} prefetch={false} role="search" className="find-bar">
      {children}
      <noscript><button className="btn secondary small" type="submit">Lọc</button></noscript>
    </Form>
  )
}

/** Dòng ngay dưới thanh tìm: đang có bao nhiêu, và "Bỏ lọc" khi có điều kiện nào đang bật */
export function FindCount({ total, noun, on, reset, children }: { total: number; /** kèm nơi hoặc điều kiện nếu cần: "tin ở Hà Nội" */ noun: string; /** có điều kiện nào đang bật */ on: boolean; /** địa chỉ của danh sách đầy đủ */ reset: string; children?: ReactNode }) {
  return (
    <p className="small muted find-count" aria-live="polite">
      {total.toLocaleString('vi-VN')} {noun}{children}
      {on && <> · <Link href={reset} scroll={false}>Bỏ lọc</Link></>}
    </p>
  )
}

/** Ô sắp xếp dùng chung: ký hiệu hai mũi tên, chữ "Sắp xếp" rồi tới cách đang chọn; luôn đứng cuối thanh tìm */
export function SortBox({ children }: { /** thẻ select, tên là "Sắp xếp" */ children: ReactNode }) {
  return <label className="sort-pick"><Icon name="swap_vert" /><span>Sắp xếp</span>{children}</label>
}

/**
 * Đầu cột bấm để sắp xếp. Cột chưa xếp hiện hai mũi tên nhạt; cột đang xếp hiện một mũi tên hồng, lên là từ thấp tới cao, xuống là từ cao tới thấp.
 * `up`, `down`: địa chỉ của hai chiều; bấm cột đang xếp thì đổi chiều.
 */
export function SortHead({ children, now, up, down, first = 'up', num }: { children: ReactNode; now: 'up' | 'down' | null; up: string; down: string; /** chiều của lần bấm đầu */ first?: 'up' | 'down'; num?: boolean }) {
  const next = now === 'up' ? 'down' : now === 'down' ? 'up' : first
  return (
    <th className={num ? 'num' : undefined} aria-sort={now === 'up' ? 'ascending' : now === 'down' ? 'descending' : undefined}>
      <Link className={`sort-head${now ? ' on' : ''}`} href={next === 'up' ? up : down} scroll={false} title={next === 'up' ? 'Xếp từ thấp tới cao' : 'Xếp từ cao tới thấp'}>
        {children}<Icon name={now === 'up' ? 'arrow_upward' : now === 'down' ? 'arrow_downward' : 'unfold_more'} />
      </Link>
    </th>
  )
}
