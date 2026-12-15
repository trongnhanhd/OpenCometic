'use client'

import { useMemo, useState } from 'react'
import { MAX_NAMES, makeMatcher, splitNames, type Matchable } from '@/lib/ingredient-names'

/**
 * Ô thêm nguyên liệu theo tên, dùng chung cho trình soạn công thức (phần Thành phần) và tủ nguyên liệu:
 * gõ hoặc dán nhiều tên (mỗi dòng một tên, hoặc cách nhau bằng dấu phẩy, chấm phẩy), xem ngay tên nào
 * khớp thư viện, tên nào sẽ thành nguyên liệu tự nhập.
 */
export default function IngredientNamesBox({
  options, name, value, onChange, withPct = false, rows = 4, id, label, placeholder,
}: {
  options: Matchable[]
  /** tên trường khi dùng trong form gửi lên máy chủ */
  name?: string
  value?: string
  onChange?: (v: string) => void
  /** cho ghi tỷ lệ sau tên (trình soạn công thức) */
  withPct?: boolean
  rows?: number
  id?: string
  label: string
  placeholder?: string
}) {
  const [own, setOwn] = useState('')
  const text = value ?? own
  const match = useMemo(() => makeMatcher(options), [options])
  const entries = useMemo(() => splitNames(text).slice(0, MAX_NAMES + 1), [text])
  return (
    <div className="names-box">
      <label htmlFor={id} className="small">{label}</label>
      <textarea id={id} name={name} rows={rows} maxLength={6000} value={text} placeholder={placeholder}
        onChange={(e) => (onChange ? onChange(e.target.value) : setOwn(e.target.value))} />
      {name && (
        // Gửi kèm kết quả khớp ở trình duyệt để máy chủ dùng đúng nguyên liệu đã hiện (kể cả khi gõ không dấu)
        <>
          {entries.slice(0, MAX_NAMES).map((e) => match(e.name)).filter((m) => !!m).map((m) => <input key={m!.id} type="hidden" name={`${name}_id`} value={m!.id} />)}
          <input type="hidden" name={`${name}_new`} value={entries.slice(0, MAX_NAMES).filter((e) => !match(e.name)).map((e) => e.name).join('\n')} />
        </>
      )}
      {entries.length > 0 && (
        <div className="names-preview" aria-live="polite">
          {entries.slice(0, MAX_NAMES).map((e) => {
            const m = match(e.name)
            return (
              <span key={e.name} className={`chip ${m && !m.custom ? 'names-ok' : 'names-new'}`} title={m ? m.label : 'Chưa có trong thư viện: lưu là nguyên liệu tự nhập'}>
                {m && !m.custom ? m.label : e.name}{withPct && e.pct ? ` · ${e.pct.replace('.', ',')}%` : ''}{(!m || m.custom) && ' · tự nhập'}
              </span>
            )
          })}
          {entries.length > MAX_NAMES && <span className="small muted">Chỉ thêm {MAX_NAMES} tên đầu.</span>}
        </div>
      )}
    </div>
  )
}
