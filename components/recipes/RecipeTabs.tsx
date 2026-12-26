'use client'

import { useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'

/** Phát khi đổi thẻ hoặc mục đang xem; phần đang xem nằm ở thuộc tính data-part */
export const PART_EVENT = 'oc-phan-trang'
export type RecipeTab = { key: string; label: string; content: ReactNode; /** Huy hiệu nhỏ cạnh tên thẻ */ badge?: ReactNode }

/**
 * Các thẻ của trang công thức, trang Của tôi và Phòng pha chế. Mọi thẻ đều có sẵn trong HTML (máy tìm kiếm và bản in đọc được), chỉ ẩn thẻ không chọn.
 * Liên kết có #neo (từ trang khác hay trong trang) tự mở đúng thẻ, mở cả mục <details> đang gập, rồi cuộn tới.
 */
export default function RecipeTabs({ tabs, label = 'Nội dung công thức', fromTop = false }: { tabs: RecipeTab[]; label?: string; /** Đang cuộn sâu mà đổi thẻ thì về đầu thẻ mới */ fromTop?: boolean }) {
  const [active, setActive] = useState(tabs[0].key)
  const [goal, setGoal] = useState<{ id: string } | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const choose = (key: string) => {
    setActive(key)
    setGoal(null)
    if (!fromTop || !root.current) return
    root.current.querySelector(`#the-${key}`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    // Thanh thẻ đang dính trên đầu màn hình: đầu cụm thẻ đã trôi qua
    if (root.current.getBoundingClientRect().top < parseFloat(getComputedStyle(root.current).scrollMarginTop)) root.current.scrollIntoView()
  }
  const query = useSearchParams().toString()

  useEffect(() => {
    const open = (hash: string) => {
      const id = decodeURIComponent(hash.slice(1))
      const el = id ? document.getElementById(id) : null
      if (!el) return
      for (let d = el.closest('details'); d; d = d.parentElement?.closest('details') ?? null) d.open = true
      // Neo là nút mở bảng (Công cụ khác): mở luôn bảng đó
      if (el.matches('button[aria-expanded="false"]')) el.click()
      const panel = el.closest<HTMLElement>('[data-tab]')
      if (panel?.dataset.tab) setActive(panel.dataset.tab)
      setGoal({ id })
    }
    // Next.js đổi địa chỉ mà không phát hashchange, có khi đổi muộn, nên nghe lượt bấm và lấy #neo từ chính liên kết
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.('a')
      if (a?.hash && a.pathname === window.location.pathname) setTimeout(open, 0, a.hash)
    }
    const onHash = () => open(window.location.hash)
    const first = setTimeout(onHash, 0)
    window.addEventListener('hashchange', onHash)
    document.addEventListener('click', onClick)
    return () => {
      clearTimeout(first)
      window.removeEventListener('hashchange', onHash)
      document.removeEventListener('click', onClick)
    }
  }, [query])

  // Cuộn sau khi thẻ đã hiện ra
  useEffect(() => { if (goal) document.getElementById(goal.id)?.scrollIntoView() }, [goal])

  // Báo cho bản đồ biết đang xem phần nào của trang
  const part = goal?.id ?? active
  useEffect(() => { window.dispatchEvent(new Event(PART_EVENT)) }, [part])

  const onKey = (e: KeyboardEvent, i: number) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const next = tabs[(i + step + tabs.length) % tabs.length].key
    choose(next)
    root.current?.querySelector<HTMLElement>(`#the-${next}`)?.focus()
  }

  return (
    <div ref={root} className="recipe-tabs" data-part={part}>
      <div className="hub-tabs no-print" role="tablist" aria-label={label}>
        {tabs.map((t, i) => (
          <button
            key={t.key} id={`the-${t.key}`} type="button" role="tab" aria-selected={t.key === active} aria-controls={`muc-${t.key}`}
            tabIndex={t.key === active ? 0 : -1} className={t.key === active ? 'active' : undefined}
            onClick={() => choose(t.key)} onKeyDown={(e) => onKey(e, i)}
          >
            {t.label}{t.badge}
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.key} id={`muc-${t.key}`} data-tab={t.key} role="tabpanel" aria-labelledby={`the-${t.key}`} className={`recipe-panel${t.key === active ? '' : ' off'}`}>
          {t.content}
        </div>
      ))}
    </div>
  )
}
