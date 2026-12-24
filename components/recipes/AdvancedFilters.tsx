'use client'

import { useId, useState } from 'react'
import Icon from '@/components/Icon'
import { REGIONS } from '@/lib/legal'
import { advancedCount, type LibraryFilters } from '@/lib/library-filters'

export type TagOption = { id: string; label_vi: string }

/** Nút xổ "Bộ lọc nâng cao", đóng sẵn: khu vực pháp lý và tính chất. Chọn mục nào lọc ngay mục đó; số đang chọn hiện cạnh tên nút. */
export default function AdvancedFilters({ value, tags, onApply }: { value: LibraryFilters; tags: TagOption[]; onApply: (over: Partial<LibraryFilters>) => void }) {
  const panel = useId()
  const [open, setOpen] = useState(false)
  const count = advancedCount(value)

  const chip = (key: 'kv' | 'tag', id: string, text: string) => {
    const on = value[key].includes(id)
    return (
      <label key={id} className="check-chip">
        <input type="checkbox" name={key} value={id} checked={on} onChange={() => onApply({ [key]: on ? value[key].filter((x) => x !== id) : [...value[key], id] })} />
        <span>{text}</span>
      </label>
    )
  }

  return (
    <>
      <button type="button" className={`lib-more${count ? ' on' : ''}`} onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={panel}>
        <Icon name="tune" />
        <span>Bộ lọc nâng cao <small>(Khu vực pháp lý, Tính chất)</small></span>
        {count > 0 && <span className="lib-badge"><span className="sr-only">đang chọn </span>{count}</span>}
        <i className="lib-caret" aria-hidden="true" />
      </button>
      <div id={panel} className="lib-panel" hidden={!open}>
        <fieldset>
          <legend>Khu vực pháp lý</legend>
          <p className="tiny muted">Công thức đạt quy định ở mọi khu vực bạn chọn.</p>
          <div className="check-chips roomy">{REGIONS.map((r) => chip('kv', r.code, r.name))}</div>
        </fieldset>
        <fieldset>
          <legend>Tính chất</legend>
          <p className="tiny muted">Công thức có đủ mọi tính chất bạn chọn.</p>
          <div className="check-chips roomy">{tags.map((t) => chip('tag', t.id, t.label_vi))}</div>
        </fieldset>
        {count > 0 && <button type="button" className="link-btn small" onClick={() => onApply({ kv: [], tag: [] })}>Bỏ chọn {count} mục</button>}
      </div>
    </>
  )
}
