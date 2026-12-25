'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition, type FormEvent } from 'react'
import type { RawParams } from '@/lib/library-filters'

/** Ngừng gõ chừng này mới gửi tìm kiếm */
const SEARCH_WAIT = 300
/** Máy chủ trả lời nhanh hơn mức này thì không hiện khung chờ, để trang không nháy */
const SKELETON_WAIT = 150

/**
 * Bộ lọc nằm trong địa chỉ trang, dùng chung cho thư viện mở và trang mẫu công thức. Mỗi thay đổi sửa địa chỉ, máy chủ trả lại danh sách;
 * lượt mới thay lượt cũ còn đang chờ nên kết quả về trễ không đè lên kết quả mới.
 */
export function useUrlFilters<T extends { q: string }>(filters: T, { path, href, parse }: { /** trang đang đứng, không kể tham số */ path: string; href: (f: T) => string; parse: (p: RawParams) => T }) {
  const router = useRouter()
  const [pending, start] = useTransition()
  // Lựa chọn hiện ngay trên màn hình, không đợi máy chủ
  const [f, setF] = useState(filters)
  const current = href(filters)
  const [seen, setSeen] = useState(current)
  const [sent, setSent] = useState(current)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  // Địa chỉ đổi từ nơi khác (liên kết trong trang): theo địa chỉ mới. Do chính bộ lọc đổi thì giữ nguyên chữ đang gõ.
  if (seen !== current) {
    setSeen(current)
    if (current !== sent && !pending) { setSent(current); setF(filters) }
  }

  useEffect(() => {
    // Nút Quay lại / Tiến của trình duyệt
    const onPop = () => {
      if (location.pathname !== path) return
      clearTimeout(timer.current)
      const back = parse(Object.fromEntries(new URLSearchParams(location.search)))
      setSent(href(back))
      setF(back)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [path, href, parse])
  useEffect(() => () => clearTimeout(timer.current), [])

  const go = (next: T, typing = false) => {
    clearTimeout(timer.current)
    const to = href(next)
    if (to === sent) return
    setSent(to)
    // Gõ tiếp cùng một lượt tìm thì không thêm mục vào lịch sử, để bấm Quay lại không phải lùi từng chữ
    const replace = typing && filters.q !== ''
    start(() => router[replace ? 'replace' : 'push'](to, { scroll: false }))
  }
  const apply = (over: Partial<T>) => { const next = { ...f, ...over }; setF(next); go(next) }
  const type = (q: string) => {
    const next = { ...f, q }
    setF(next)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => go(next, true), SEARCH_WAIT)
  }
  const submit = (e: FormEvent) => { e.preventDefault(); go(f) }

  return { f, pending, waiting: useLate(pending, SKELETON_WAIT), apply, type, submit }
}

/** Chỉ đúng khi `on` đã kéo dài quá `ms` */
function useLate(on: boolean, ms: number) {
  const [late, setLate] = useState(false)
  useEffect(() => {
    if (!on) return
    const t = setTimeout(() => setLate(true), ms)
    return () => { clearTimeout(t); setLate(false) }
  }, [on, ms])
  return on && late
}
