'use client'

import { useEffect, useState } from 'react'
import { peekLine, type LabelPeekData } from '@/lib/label-card'

/** Dòng trên hộp đăng nhập cho biết đã đọc được gì từ nhãn vừa dán. next: địa chỉ chạy phân tích (labelNext), trong đó có nhãn. */
export default function LabelPeek({ next }: { next: string }) {
  const [got, setGot] = useState<LabelPeekData | 'fail' | null>(null)
  useEffect(() => {
    const q = new URLSearchParams(next.split('?')[1]?.split('#')[0])
    const stop = new AbortController()
    let left = false
    const wait = setTimeout(() => stop.abort(), 8000)
    fetch('/api/nhan', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ f: q.get('f'), pt: q.get('pt') }), signal: stop.signal })
      .then(async (r) => (r.ok ? ((await r.json()) as LabelPeekData) : 'fail' as const))
      .then((x) => { if (!left) setGot(x) }, () => { if (!left) setGot('fail') })
      .finally(() => clearTimeout(wait))
    return () => { left = true; stop.abort() }
  }, [next])
  // Không đọc được thì thôi báo trước, việc đăng nhập vẫn như cũ
  if (got === 'fail') return null
  return <p className={`label-peek${got && !got.known ? ' none' : ''}`} role="status">{got ? peekLine(got) : 'Đang đọc nhãn…'}</p>
}
