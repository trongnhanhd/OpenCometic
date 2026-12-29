'use client'

import Link from '@/components/Link'
import { useState, useSyncExternalStore } from 'react'
import Icon from '@/components/Icon'
import { addToLab, inLab, labHref, labRows, removeFromLab } from '@/lib/lab-add'
import { onLabChange, parseLab, rawLab, writeLab, type LabMemory } from '@/lib/lab-memory'

const useLab = () => parseLab(useSyncExternalStore(onLabChange, rawLab, () => null))
const save = (m: Omit<LabMemory, 'at'> | null) => writeLab(m && JSON.stringify({ ...m, at: Date.now() }))

/** Thêm nguyên liệu vào bảng tính đang làm trong Phòng pha chế (bấm lần nữa để bỏ), ở liều thường dùng */
export function LabAdd({ id, name, pct }: { id: string; name: string; pct: number }) {
  const lab = useLab()
  const on = inLab(lab, id)
  return (
    <button type="button" className={`btn pill small-btn${on ? '' : ' secondary'} rank-add`} aria-pressed={on} aria-label={on ? `Bỏ ${name} khỏi Phòng pha chế` : `Thêm ${name} vào Phòng pha chế`}
      onClick={() => save(on ? removeFromLab(lab!, id) : addToLab(lab, id, pct))}>
      <Icon name={on ? 'check_circle' : 'science'} /> {on ? 'Đã thêm' : 'Thêm vào Phòng pha chế'}
    </button>
  )
}

/** Thanh theo dõi bảng tính đang làm; chỉ hiện khi đã có nguyên liệu */
export function LabBar({ profileId }: { profileId?: string }) {
  const lab = useLab()
  const [undo, setUndo] = useState<string | null>(null)
  if (!lab) return undo ? <p className="lab-bar small" role="status">Đã bắt đầu bảng mới. <button type="button" className="link-btn" onClick={() => { writeLab(undo); setUndo(null) }}>Hoàn tác</button></p> : null
  const rows = labRows(lab.f)
  const water = rows.find((r) => r.id === 'aqua')?.pct
  return (
    <div className="lab-bar small" role="status">
      <span><Icon name="science" /> Đang pha: <strong>{rows.filter((r) => r.id !== 'aqua').length} nguyên liệu</strong>{water != null && <span className="muted">, nước {water.toLocaleString('vi-VN', { maximumFractionDigits: 2 })}%</span>}</span>
      <Link className="btn pill small-btn" href={labHref(lab, profileId)}>Mở Phòng pha chế</Link>
      <button type="button" className="link-btn" onClick={() => { setUndo(rawLab()); writeLab(null) }}>Bắt đầu bảng mới</button>
    </div>
  )
}
