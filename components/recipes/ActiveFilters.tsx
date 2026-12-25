import Icon from '@/components/Icon'

export type FilterChip<T> = { key: string; text: string; /** bộ lọc sau khi bỏ điều kiện này */ without: Partial<T> }

/** Các điều kiện đang lọc, bấm từng cái để bỏ */
export default function ActiveFilters<T>({ chips, none, apply }: { chips: FilterChip<T>[]; /** bộ lọc khi bỏ hết */ none: Partial<T>; apply: (over: Partial<T>) => void }) {
  if (!chips.length) return null
  return (
    <div className="lib-active">
      <span className="small muted">Đang lọc theo:</span>
      <ul>
        {chips.map((c) => (
          <li key={c.key}>
            <button type="button" className="lib-chip" onClick={() => apply(c.without)} aria-label={`Bỏ lọc ${c.text}`}>{c.text}<Icon name="close" /></button>
          </li>
        ))}
      </ul>
      {chips.length > 1 && <button type="button" className="link-btn small" onClick={() => apply(none)}>Xoá tất cả</button>}
    </div>
  )
}
