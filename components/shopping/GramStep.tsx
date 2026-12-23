'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Icon from '@/components/Icon'

/** Chỉnh khối lượng: bớt, gõ số, thêm. href chứa __G__ ở chỗ khối lượng. */
export default function GramStep({ value, steps, href, label }: { value: number; steps: number[]; href: string; label: string }) {
  const router = useRouter()
  const [pending, start] = useTransition()
  const [text, setText] = useState<string | null>(null)
  const go = (g: number) => {
    setText(null)
    if (g !== value) start(() => router.replace(href.replace('__G__', String(g)), { scroll: false }))
  }
  const commit = () => {
    const g = Math.round(Number((text ?? '').replace(',', '.')))
    if (text !== null && g >= 1 && g <= 100000) go(g)
    else setText(null)
  }
  const less = [...steps].reverse().find((s) => s < value)
  const more = steps.find((s) => s > value)
  return (
    <span className={`gram-step${pending ? ' busy' : ''}`} role="group" aria-label={`Khối lượng ${label}`}>
      <button type="button" className="mini-act" disabled={!less || pending} onClick={() => less && go(less)} title="Bớt" aria-label={`Bớt ${label}`}><Icon name="remove" /></button>
      <input inputMode="numeric" value={text ?? value} aria-label={`Số gam ${label}`} onFocus={(e) => e.target.select()} onChange={(e) => setText(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commit() } }} />
      <span className="small muted">g</span>
      <button type="button" className="mini-act" disabled={!more || pending} onClick={() => more && go(more)} title="Thêm" aria-label={`Tăng ${label}`}><Icon name="add" /></button>
    </span>
  )
}
