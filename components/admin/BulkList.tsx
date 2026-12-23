'use client'

import { useRef, useState, useTransition, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import Icon, { type IconName } from '@/components/Icon'
import { foldVi } from '@/lib/search'

export type BulkResult = { done: number; failed: { title: string; message: string }[]; error?: string }
export type BulkAction = {
  key: string
  label: string
  icon: IconName
  /** Câu báo kết quả, ví dụ "Đã đăng" */
  past: string
  danger?: boolean
  /** Mở hộp hỏi lại trước khi làm; để trống thì làm ngay (thao tác hoàn lại được) */
  ask?: { text: string; note?: boolean; quick?: string[]; approve?: string; confirm?: string }
}
export type BulkRow = {
  id: string
  title: string
  body: ReactNode
  /** Thao tác dùng được với dòng này; có lý do thì nút mờ và hiện lý do khi trỏ vào */
  can: Record<string, string | true>
  /** Mất kèm khi xoá, hiện trong hộp hỏi lại */
  impact?: string
  /** Chỉ còn vướng cảnh báo tự sinh: đăng được nếu chọn duyệt kèm */
  approvable?: boolean
}
type Run = (action: string, ids: string[], note: string, approve: boolean) => Promise<BulkResult>

/** Danh sách kiểm duyệt: nút cho từng dòng, chọn nhiều dòng để xử lý một lần. */
export default function BulkList({ rows, actions, primary, run, noun }: { rows: BulkRow[]; actions: BulkAction[]; primary: string; run: Run; noun: string }) {
  const router = useRouter()
  const [picked, setPicked] = useState<string[]>([])
  const [ask, setAsk] = useState<{ action: BulkAction; ids: string[] } | null>(null)
  const [note, setNote] = useState('')
  const [approve, setApprove] = useState(false)
  const [typed, setTyped] = useState('')
  const [result, setResult] = useState<(BulkResult & { past: string }) | null>(null)
  const [busy, start] = useTransition()
  const dialog = useRef<HTMLDialogElement>(null)

  const chosen = rows.filter((r) => picked.includes(r.id))
  const able = (list: BulkRow[], key: string) => list.filter((r) => r.can[key] === true || (key === primary && r.approvable))
  const ready = able(rows, primary).filter((r) => r.can[primary] === true)
  const all = rows.length > 0 && chosen.length === rows.length

  function go(action: BulkAction, ids: string[], withNote = '', withApprove = false) {
    dialog.current?.close()
    start(async () => {
      const r = await run(action.key, ids, withNote, withApprove).catch((): BulkResult => ({ done: 0, failed: [], error: 'Không gửi được. Kiểm tra mạng rồi thử lại.' }))
      setResult({ ...r, past: action.past })
      setPicked([])
      router.refresh()
    })
  }
  function press(action: BulkAction, list: BulkRow[]) {
    const ids = list.map((r) => r.id)
    if (!ids.length) return
    const needsApprove = !!action.ask?.approve && list.some((r) => r.approvable)
    if (!action.ask || (action.ask.approve && !needsApprove && !action.ask.note)) return go(action, ids)
    setNote(''); setTyped(''); setApprove(needsApprove && list.length === 1)
    setAsk({ action, ids })
    dialog.current?.showModal()
  }

  const asked = ask ? rows.filter((r) => ask.ids.includes(r.id)) : []
  const mustApprove = asked.filter((r) => r.approvable).length

  return (
    <div className="bulk" aria-busy={busy}>
      {result && (
        <div className={result.failed.length || result.error ? 'notice bulk-result' : 'ok bulk-result'} role="status">
          <button type="button" className="bulk-x" onClick={() => setResult(null)} aria-label="Đóng thông báo"><Icon name="close" /></button>
          {result.error ?? <strong>{result.past} {result.done} {noun}{result.failed.length > 0 && `, ${result.failed.length} chưa được`}.</strong>}
          {result.failed.length > 0 && <ul className="small">{result.failed.map((f, i) => <li key={i}><strong>{f.title}</strong>: {f.message}</li>)}</ul>}
        </div>
      )}
      <div className={`bulk-bar${chosen.length ? ' on' : ''}`}>
        <label className="bulk-all">
          <input type="checkbox" checked={all} ref={(e) => { if (e) e.indeterminate = chosen.length > 0 && !all }} onChange={() => setPicked(all ? [] : rows.map((r) => r.id))} />
          {chosen.length ? `Đã chọn ${chosen.length}` : 'Chọn cả trang'}
        </label>
        {chosen.length === 0 && ready.length > 0 && ready.length < rows.length && (
          <button type="button" className="btn secondary small pill" onClick={() => setPicked(ready.map((r) => r.id))}>Chọn {ready.length} mục sẵn sàng</button>
        )}
        {chosen.length > 0 && (
          <>
            {actions.map((a) => {
              const ok = able(chosen, a.key)
              return (
                <button key={a.key} type="button" disabled={busy || !ok.length} onClick={() => press(a, ok)}
                  className={`btn small pill${a.danger ? ' danger' : a.key === primary ? '' : ' secondary'}`}
                  title={ok.length < chosen.length ? `${chosen.length - ok.length} mục đã chọn không làm được thao tác này` : undefined}>
                  <Icon name={a.icon} /> {a.label}{ok.length < chosen.length ? ` (${ok.length})` : ''}
                </button>
              )
            })}
            <button type="button" className="bulk-x" onClick={() => setPicked([])} aria-label="Bỏ chọn" title="Bỏ chọn"><Icon name="close" /></button>
          </>
        )}
      </div>
      <ul className="bulk-rows">
        {rows.map((r) => (
          <li key={r.id} id={r.id} className={picked.includes(r.id) ? 'on' : undefined}>
            <input type="checkbox" aria-label={`Chọn ${r.title}`} checked={picked.includes(r.id)} onChange={(e) => setPicked(e.target.checked ? [...picked, r.id] : picked.filter((x) => x !== r.id))} />
            <div className="bulk-body">{r.body}</div>
            <div className="bulk-acts">
              {actions.filter((a) => a.key in r.can).map((a) => {
                const why = able([r], a.key).length ? null : (r.can[a.key] as string)
                return a.key === primary
                  ? <button key={a.key} type="button" className="btn small pill" disabled={busy || !!why} title={why ?? undefined} onClick={() => press(a, [r])}>{a.label}</button>
                  : <button key={a.key} type="button" className={`bulk-ic${a.danger ? ' danger' : ''}`} disabled={busy || !!why} title={why ?? a.label} aria-label={`${a.label}: ${r.title}`} onClick={() => press(a, [r])}><Icon name={a.icon} /></button>
              })}
            </div>
          </li>
        ))}
      </ul>
      <dialog ref={dialog} className="bulk-ask" onClose={() => setAsk(null)}>
        {ask?.action.ask && (
          <form method="dialog" onSubmit={(e) => { e.preventDefault(); go(ask.action, ask.ids, note, approve) }}>
            <h3 className="mt-0"><Icon name={ask.action.icon} /> {ask.action.label}: {asked.length === 1 ? asked[0].title : `${asked.length} ${noun}`}</h3>
            <p className="small">{ask.action.ask.text}</p>
            {asked.some((r) => r.impact) && (
              <ul className="small bulk-impact">{asked.filter((r) => r.impact).map((r) => <li key={r.id}><strong>{r.title}</strong>: {r.impact}</li>)}</ul>
            )}
            {ask.action.ask.approve && mustApprove > 0 && (
              <label className="bulk-approve small"><input type="checkbox" checked={approve} onChange={(e) => setApprove(e.target.checked)} /><span>{ask.action.ask.approve}{asked.length > 1 && ` (${mustApprove} ${noun} cần)`}</span></label>
            )}
            {ask.action.ask.note && (
              <>
                {ask.action.ask.quick && (
                  <div className="chips m-0">{ask.action.ask.quick.map((q) => <button key={q} type="button" className="chip" onClick={() => setNote((n) => (n ? `${n.replace(/\.?\s*$/, '')}. ${q}` : q))}>{q}</button>)}</div>
                )}
                <textarea rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ghi chú cho tác giả (tuỳ chọn)" aria-label="Ghi chú cho tác giả" />
              </>
            )}
            {ask.action.ask.confirm && (
              <label className="small">Gõ <strong>{ask.action.ask.confirm}</strong> để xác nhận
                <input value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
              </label>
            )}
            <div className="row bulk-foot">
              <button type="button" className="btn secondary small pill" onClick={() => dialog.current?.close()}>Thôi</button>
              <button type="submit" className={`btn small pill${ask.action.danger ? ' danger' : ''}`}
                disabled={(!!ask.action.ask.confirm && foldVi(typed.trim()) !== foldVi(ask.action.ask.confirm)) || (!!ask.action.ask.approve && !approve && mustApprove === asked.length)}>{ask.action.label}</button>
            </div>
          </form>
        )}
      </dialog>
    </div>
  )
}
