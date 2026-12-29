'use client'

import Link from '@/components/Link'
import type { ReactNode } from 'react'
import Icon from '@/components/Icon'
import { useMarketOpen } from '@/components/MarketContext'

/** Nút Đặt làm. Tự ẩn khi chưa nhận đơn; quản trị viên luôn thấy để thử. Khách bấm thì hộp đăng nhập mở tại chỗ. */
export default function MadeLink({ href, name, className = 'btn secondary pill', children = 'Đặt làm' }: { href: string; /** tên công thức, cho trình đọc màn hình */ name?: string; className?: string; children?: ReactNode }) {
  if (!useMarketOpen().made) return null
  return (
    <Link className={className} href={href} prefetch={false} data-login="made" data-next={href} aria-label={name && `Đặt làm ${name}`}><Icon name="blender" /> {children}</Link>
  )
}
