'use client'

import { useCallback, useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react'

export type Ask = {
  title: string
  text?: ReactNode
  /** Chữ trên nút đồng ý: nói rõ việc sẽ làm, ví dụ "Huỷ đơn KT12" */
  yes: string
  danger?: boolean
  /** Lời phải tích vào thì nút đồng ý mới bấm được */
  check?: string
}

function ConfirmDialog({ ask, onDone }: { ask: Ask; onDone: (yes: boolean) => void }) {
  const box = useRef<HTMLDialogElement>(null)
  const [checked, setChecked] = useState(false)
  useEffect(() => { box.current?.showModal() }, [])
  // Đóng bằng phím Esc hay bấm ra ngoài đều là không đồng ý
  return (
    <dialog ref={box} className="bulk-ask" aria-labelledby="confirm-title" onClose={() => onDone(box.current?.returnValue === 'yes')} onClick={(e) => { if (e.target === box.current) box.current?.close('') }}>
      <form method="dialog">
        <h3 id="confirm-title">{ask.title}</h3>
        {ask.text && <div className="small">{ask.text}</div>}
        {ask.check && <label className="check"><input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} /> {ask.check}</label>}
        <div className="promo-acts m-0">
          <button className="btn secondary pill" value="" autoFocus>Thôi</button>
          <button className={`btn pill${ask.danger ? ' danger' : ''}`} value="yes" disabled={!!ask.check && !checked}>{ask.yes}</button>
        </div>
      </form>
    </dialog>
  )
}

/** Hỏi lại trước khi làm: const [confirm, dialog] = useConfirm(); if (await confirm({…})) … ; nhớ đặt {dialog} vào trang. */
export function useConfirm(): [(ask: Ask) => Promise<boolean>, ReactNode] {
  const [open, setOpen] = useState<{ ask: Ask; done: (yes: boolean) => void } | null>(null)
  const confirm = useCallback((ask: Ask) => new Promise<boolean>((done) => setOpen({ ask, done })), [])
  return [confirm, open && <ConfirmDialog ask={open.ask} onDone={(yes) => { setOpen(null); open.done(yes) }} />]
}

/** Form gọi Server Action, chỉ gửi sau khi người dùng đồng ý trong hộp hỏi lại */
export function ConfirmForm({ ask, children, ...form }: Omit<ComponentProps<'form'>, 'onSubmit'> & { ask: Ask }) {
  const [confirm, dialog] = useConfirm()
  const agreed = useRef(false)
  return (
    <>
      <form {...form} onSubmit={(e) => {
        if (agreed.current) { agreed.current = false; return }
        e.preventDefault()
        const el = e.currentTarget
        const by = (e.nativeEvent as SubmitEvent).submitter
        confirm(ask).then((yes) => { if (yes) { agreed.current = true; el.requestSubmit(by) } })
      }}>{children}</form>
      {dialog}
    </>
  )
}
