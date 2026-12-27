'use client'

import { useState } from 'react'
import Icon from '@/components/Icon'
import type { Question } from '@/lib/course'

/** Câu tự kiểm tra: chọn là biết ngay đúng hay chưa, chọn lại được, không lưu ở đâu cả */
export default function Quiz({ questions }: { questions: Question[] }) {
  return (
    <section className="lesson-quiz" aria-labelledby="tu-kiem-tra">
      <h2 id="tu-kiem-tra">Tự kiểm tra</h2>
      <ol>{questions.map((q) => <li key={q.ask}><Ask q={q} /></li>)}</ol>
    </section>
  )
}

function Ask({ q }: { q: Question }) {
  const [pick, setPick] = useState<number | null>(null)
  const ok = pick === q.right
  return (
    <>
      <p className="quiz-ask">{q.ask}</p>
      <div className="quiz-options" role="group" aria-label={q.ask}>
        {q.options.map((o, i) => (
          <button key={o} type="button" className={pick === i ? (ok ? 'right' : 'wrong') : undefined} aria-pressed={pick === i} onClick={() => setPick(i)}>
            {pick === i && <Icon name={ok ? 'check_circle' : 'close'} />}{o}
          </button>
        ))}
      </div>
      <p className={`quiz-say small${ok ? ' right' : ''}`} role="status">{pick === null ? '' : ok ? `Đúng. ${q.why}` : 'Chưa đúng, thử chọn lại.'}</p>
    </>
  )
}
