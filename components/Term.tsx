import { useId, type ReactNode } from 'react'
import { GLOSSARY, type TermKey } from '@/lib/glossary'

/** Thuật ngữ chạm vào là hiện giải thích ngắn. Dùng popover có sẵn của trình duyệt nên không cần JavaScript. */
export default function Term({ k, children }: { k: TermKey; children?: ReactNode }) {
  const id = useId()
  const t = GLOSSARY[k]
  return (
    <>
      <button type="button" className="term" popoverTarget={id} aria-label={`${typeof children === 'string' ? children : t.title}: xem giải thích`}>{children ?? t.title}</button>
      <span id={id} popover="auto" className="term-pop" role="note">
        <strong>{t.title}</strong>
        <span>{t.text}</span>
        <button type="button" className="btn small secondary pill" popoverTarget={id} popoverTargetAction="hide">Đóng</button>
      </span>
    </>
  )
}
