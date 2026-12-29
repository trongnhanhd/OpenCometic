'use client'

import Link from '@/components/Link'
import { usePathname } from 'next/navigation'
import { useEffect, useSyncExternalStore } from 'react'
import Icon from '@/components/Icon'
import NavPending from '@/components/NavPending'
import { COURSE_PATH, lessonHref } from '@/lib/course/slugs'
import { mapHidden } from '@/lib/site-map'
import { listenNow, parseNow, readNow, writeNow } from './lesson-now'

/** Thanh cuối màn hình ở trang thực hành: đang làm bài nào, và nút quay lại phần tự kiểm tra của bài đó. Thanh tạo công thức nhường chỗ (CSS). */
export default function LessonBar() {
  const path = usePathname()
  const now = parseNow(useSyncExternalStore(listenNow, readNow, () => ''))
  const inCourse = path === COURSE_PATH || path.startsWith(`${COURSE_PATH}/`)
  // Đã quay lại khoá học thì thôi nhắc
  useEffect(() => { if (inCourse) writeNow(null) }, [inCourse])
  if (!now || mapHidden(path)) return null
  return (
    <aside className="lesson-bar" aria-label="Bài đang học">
      <p><span className="small muted">Đang làm bài {now.no}</span><strong>{now.title}</strong></p>
      <Link className="btn pill small" href={`${lessonHref(now.slug)}#tu-kiem-tra`} prefetch={false}>Quay lại bài {now.no}<NavPending /></Link>
      <button className="icon-btn" type="button" aria-label="Ẩn thanh bài đang học" onClick={() => writeNow(null)}><Icon name="close" /></button>
    </aside>
  )
}
