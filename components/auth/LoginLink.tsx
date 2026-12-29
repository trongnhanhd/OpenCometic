import type { ReactNode } from 'react'
import { loginHref, type LoginWhy } from '@/lib/login-prompt'

/**
 * Nút của tính năng cần tài khoản. Bấm thì LoginModal mở hộp đăng nhập ngay tại trang;
 * trình duyệt tắt JavaScript, hoặc mở ở thẻ mới, thì vẫn là liên kết thường tới trang đăng nhập.
 * next: nơi tới sau khi đăng nhập; bỏ trống là ở lại đúng địa chỉ đang xem.
 */
export default function LoginLink({ why, next, save, className, label, children }: {
  why: LoginWhy; next?: string; /** mã công thức cần lưu ngay sau khi đăng nhập */ save?: string; className?: string; /** tên cho trình đọc màn hình khi nút chỉ có biểu tượng */ label?: string; children: ReactNode
}) {
  return (
    <a className={className} href={next ? loginHref(next) : '/login'} rel="nofollow" aria-haspopup="dialog" aria-label={label} data-login={why} data-next={next} data-save={save}>
      {children}
    </a>
  )
}
