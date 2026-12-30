'use client'

import { useState, useTransition } from 'react'
import { setPantryItem } from '@/app/my/pantry/actions'
import Icon from '@/components/Icon'

/** Nút "Vào tủ": đổi ngay khi bấm, ghi vào tủ ở phía sau; lỗi thì trả lại như cũ */
export default function PantryButton({ id, name, initial }: { id: string; name: string; initial: boolean }) {
  const [on, setOn] = useState(initial)
  // Tủ đổi từ chỗ khác trong trang (nút "Thêm nguyên liệu còn thiếu") thì nút theo dữ liệu mới
  const [seen, setSeen] = useState(initial)
  if (initial !== seen) { setSeen(initial); setOn(initial) }
  const [error, setError] = useState('')
  const [busy, start] = useTransition()
  const press = () => {
    const next = !on
    setOn(next)
    setError('')
    start(async () => {
      const failed = await setPantryItem(id, next).then((r) => r.error, () => 'Mất kết nối, hãy thử lại.')
      if (failed) { setOn(!next); setError(failed) }
    })
  }
  return (
    <>
      <button type="button" className={`btn secondary small hold-s${on ? ' on' : ''}`} aria-pressed={on} disabled={busy} onClick={press}
        aria-label={on ? `Bỏ ${name} khỏi tủ nguyên liệu` : `Thêm ${name} vào tủ nguyên liệu`}
        title={on ? 'Đang có trong tủ. Bấm để bỏ ra.' : 'Thêm vào tủ nguyên liệu của tôi'}>
        <Icon name={on ? 'check' : 'add'} /> {on ? 'Trong tủ' : 'Tủ'}
      </button>
      {error && <span className="small error-text" role="alert">{error}</span>}
    </>
  )
}
