'use client'

import { useRef, useState } from 'react'

export type SaveCell = (text: string) => Promise<string | null>

/** Một ô sửa tại chỗ: bấm vào để sửa, Enter hoặc rời ô để lưu, Esc để bỏ. save trả câu báo lỗi, hoặc null khi đã lưu. */
export default function EditableCell({ label, text, shown, save, unit, wide }: {
  /** đọc cho trình đọc màn hình, ví dụ "Giá của Glycerin" */
  label: string
  /** chữ đặt vào ô khi bắt đầu sửa */
  text: string
  shown: React.ReactNode
  save: SaveCell
  unit?: string
  wide?: boolean
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const [state, setState] = useState<{ at: 'idle' | 'busy' | 'saved' } | { at: 'error'; message: string }>({ at: 'idle' })
  const button = useRef<HTMLButtonElement>(null)
  // Enter gây ra cả sự kiện rời ô: chỉ gửi một lần
  const sending = useRef(false)

  const close = (refocus: boolean) => {
    setDraft(null)
    if (refocus) requestAnimationFrame(() => button.current?.focus())
  }
  async function commit(refocus: boolean) {
    if (draft == null || sending.current) return
    if (draft.trim() === text) { setState({ at: 'idle' }); return close(refocus) }
    sending.current = true
    setState({ at: 'busy' })
    const error = await save(draft.trim()).catch(() => 'Không gửi được. Kiểm tra mạng rồi thử lại.')
    sending.current = false
    if (error) return setState({ at: 'error', message: error })
    setState({ at: 'saved' })
    close(refocus)
  }

  return (
    <span className={`cell${wide ? ' wide' : ''}`}>
      {draft == null ? (
        <button ref={button} type="button" className="cell-view" aria-label={`Sửa ${label}`} onClick={() => { setDraft(text); setState({ at: 'idle' }) }}>
          {shown}
        </button>
      ) : (
        <input autoFocus className="cell-input" aria-label={label} aria-invalid={state.at === 'error'} inputMode={wide ? undefined : 'decimal'} value={draft} readOnly={state.at === 'busy'}
          onFocus={(e) => e.currentTarget.select()} onChange={(e) => setDraft(e.target.value)} onBlur={() => { if (state.at !== 'error') commit(false) }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); commit(true) }
            if (e.key === 'Escape') { sending.current = true; setState({ at: 'idle' }); close(true); requestAnimationFrame(() => { sending.current = false }) }
          }} />
      )}
      {draft != null && unit && <span className="small muted">{unit}</span>}
      <span className={`cell-note small${state.at === 'error' ? ' error-text' : ''}`} role={state.at === 'error' ? 'alert' : 'status'}>
        {state.at === 'busy' ? 'Đang lưu…' : state.at === 'saved' ? 'Đã lưu' : state.at === 'error' ? state.message : ''}
      </span>
    </span>
  )
}
