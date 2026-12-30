'use client'

import type { ComponentProps } from 'react'
import Link from '@/components/Link'
import { usePickedBatch } from './batch-size'

/** Liên kết giữ cỡ mẻ khách đang chọn khi dẫn sang trang làm từng bước của chính công thức đó; đích khác thì như Link thường. */
export default function MakeLink({ href, ...props }: Omit<ComponentProps<typeof Link>, 'href'> & { href: string }) {
  const picked = usePickedBatch()
  return <Link {...props} href={picked && href === `/recipes/${picked.slug}/make` ? `${href}?batch=${picked.grams}` : href} />
}
