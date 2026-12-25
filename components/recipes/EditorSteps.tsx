import Icon from '@/components/Icon'

export type EditorStep = { title: string; done: boolean; optional?: boolean }

/** Thanh tiến trình của trình soạn: mỗi đoạn là một bước, bấm để chuyển qua lại */
export default function EditorSteps({ steps, now, onGo }: { steps: EditorStep[]; now: number; onGo: (i: number) => void }) {
  return (
    <nav className="ed-steps no-print" aria-label="Tiến trình soạn công thức">
      <ol>
        {steps.map((s, i) => (
          <li key={s.title} className={`${s.done ? 'done' : ''}${i === now ? ' now' : ''}`}>
            <button type="button" onClick={() => onGo(i)} aria-current={i === now ? 'step' : undefined}>
              <span className="ed-bar" />
              <span className="ed-step-name">
                {s.done && <Icon name="check_circle" label="Đã xong" />}
                <span>{i === now ? `Bước ${i + 1}: ${s.title}` : s.title}</span>
                {s.optional && <span className="muted tiny">tuỳ chọn</span>}
              </span>
            </button>
          </li>
        ))}
      </ol>
      <p className="ed-step-now small" aria-hidden="true">Bước {now + 1}: {steps[now].title}</p>
    </nav>
  )
}
