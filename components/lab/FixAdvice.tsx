'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { FixPlan, FixProblem } from '@/lib/lab-fix'

/**
 * Gợi ý nên sửa cho một lỗi, viết thành câu với tên chất và con số lấy từ bảng đang có, kèm nút áp dụng.
 * Chỉ tính khi dòng lỗi hiện trên màn hình; trong lúc tính, hoặc khi không có cách nào, thì để lời khuyên chung.
 */
export default function FixAdvice({ problem, ready, only, order, general, more, onApply }: {
  problem: FixProblem
  ready: boolean
  only: string
  /** Lỗi thứ mấy: tính lần lượt để màn hình không khựng */
  order: number
  general?: string
  /** Nút mở đủ các mức sửa */
  more: ReactNode
  onApply: (plan: FixPlan, note: string) => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const [seen, setSeen] = useState(false)
  const [found, setFound] = useState<{ problem: FixProblem; plan: FixPlan; text: string } | null>(null)
  useEffect(() => {
    const el = box.current
    if (!el || seen) return
    const io = new IntersectionObserver((list) => { if (list.some((x) => x.isIntersecting)) setSeen(true) }, { rootMargin: '300px' })
    io.observe(el)
    return () => io.disconnect()
  }, [seen])
  useEffect(() => {
    if (!ready || !seen) return
    let live = true
    // Đang gõ trong bảng thì chờ gõ xong
    const t = setTimeout(() => {
      import('@/lib/lab-fix').then((lib) => {
        if (!live) return
        const plans = lib.planFixes(problem, only)
        const plan = plans.find((x) => x.level === 'vua') ?? plans[0]
        if (plan) setFound({ problem, plan, text: lib.describeFix(plan) })
      }).catch(() => {}) // không tải được thì vẫn còn lời khuyên chung
    }, 300 + order * 80)
    return () => { live = false; clearTimeout(t) }
  }, [problem, ready, only, order, seen])

  const now = found?.problem === problem ? found : null
  return (
    <div className="small sev-fix" ref={box}>
      {(now || general) && <span className="fix-advice"><strong>Gợi ý:</strong> {now ? `${now.text}.` : general![0].toLowerCase() + general!.slice(1)}</span>}
      {now && <button type="button" className="btn small" onClick={() => onApply(now.plan, `Đã ${now.text}.`)}>Áp dụng</button>}
      {more}
    </div>
  )
}
