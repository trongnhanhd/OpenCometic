'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { useConfirm } from '@/components/admin/ConfirmDialog'
import { leaveGroup } from './group-actions'

export default function LeaveGroup({ id, title }: { id: string; title: string }) {
  const router = useRouter()
  const [confirm, dialog] = useConfirm()
  const [failed, setFailed] = useState<string | null>(null)
  const [busy, start] = useTransition()
  const leave = async () => {
    if (!(await confirm({ title: 'Rời đợt đặt chung?', text: `${title}: phần của bạn được bỏ khỏi đợt. Bạn vào lại được khi đợt chưa khoá.`, yes: 'Rời đợt', danger: true }))) return
    start(async () => {
      const r = await leaveGroup(id).catch(() => ({ ok: false as const, error: 'Mất kết nối. Hãy thử lại' }))
      setFailed(r.ok ? null : r.error)
      router.refresh()
    })
  }
  return (
    <>
      <button type="button" className="btn secondary pill small-btn danger-btn" disabled={busy} onClick={leave}>{busy ? 'Đang rời…' : 'Rời đợt'}</button>
      {failed && <span className="error small" role="alert">{failed}.</span>}
      {dialog}
    </>
  )
}
