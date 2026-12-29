'use client'

import Link from '@/components/Link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { isEnPath } from '@/lib/en-nav'

export const useEn = () => isEnPath(usePathname() ?? '/')

/** Chữ của khung trang: tiếng Anh ở các trang /en, còn lại tiếng Việt */
export default function T({ vi, en }: { vi: ReactNode; en: ReactNode }) {
  return useEn() ? en : vi
}

/** Liên kết của khung trang có tên cho trình đọc màn hình (hoặc địa chỉ) khác nhau theo ngôn ngữ */
export function TLink({ href, hrefEn, label, labelEn, title, titleEn, className, children }: {
  href: string; hrefEn?: string; label: string; labelEn: string; title?: string; titleEn?: string; className?: string; children: ReactNode
}) {
  const en = useEn()
  return (
    <Link href={en ? hrefEn ?? href : href} className={className} aria-label={en ? labelEn : label} title={en ? titleEn ?? title : title}>
      {children}
    </Link>
  )
}
