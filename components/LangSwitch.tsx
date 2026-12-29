'use client'

import Link from '@/components/Link'
import { usePathname } from 'next/navigation'
import { useEffect } from 'react'
import { isEnPath } from '@/lib/en-nav'

/** Chuyển ngôn ngữ ở chân trang; `bar`: thanh nút dính dưới đầu trang ở các trang tiếng Anh, cuộn tới đâu cũng thấy đường về tiếng Việt. Đang xem công thức bản tiếng Anh thì về đúng công thức đó bản tiếng Việt; trang khác về trang chủ của ngôn ngữ kia. */
export default function LangSwitch({ bar }: { bar?: boolean }) {
  const path = usePathname() ?? '/'
  const inEn = isEnPath(path)
  // Khung trang dùng chung nên máy chủ luôn ghi lang="vi"; đổi lại để trình đọc màn hình đọc đúng giọng
  useEffect(() => { document.documentElement.lang = inEn ? 'en' : 'vi' }, [inEn])
  const vi = path.startsWith('/en/recipes/') ? path.slice(3) : '/'
  if (bar) return (
    <nav className="chips lang-switch" aria-label="Language">
      <Link className="chip" href={vi} hrefLang="vi" lang="vi">Tiếng Việt</Link>
      <span className="chip active" aria-current="true">English</span>
    </nav>
  )
  return (
    <nav className="foot-lang" aria-label="Ngôn ngữ / Language">
      {inEn
        ? <Link prefetch={false} href={vi} hrefLang="vi" lang="vi">Tiếng Việt</Link>
        : <span aria-current="true">Tiếng Việt</span>}
      <span aria-hidden="true">/</span>
      {inEn
        ? <span lang="en" aria-current="true">English</span>
        : <Link prefetch={false} href="/en" hrefLang="en" lang="en">English</Link>}
    </nav>
  )
}
