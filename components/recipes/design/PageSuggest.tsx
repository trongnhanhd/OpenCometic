'use client'

import { useState } from 'react'
import Icon from '@/components/Icon'
import { fnLabel } from '@/lib/ingredients'
import type { DesignIng } from '@/lib/design'
import type { PageSuggestions } from '@/lib/suggest-ingredients'
import { ViewIngredient } from './ComparePanel'

const FIRST = 4
const vn = (n: number) => String(n).replace('.', ',')
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

/** Nguyên liệu trang gợi ý cho đúng sản phẩm đang soạn; bấm dấu cộng là vào công thức, danh sách tính lại ngay */
export default function PageSuggest({ data, criteria, onAdd }: {
  /** null: đang tải dữ liệu nguyên liệu */
  data: PageSuggestions | null
  criteria: string
  onAdd: (ing: DesignIng, pct: number, fn?: string) => void
}) {
  const [all, setAll] = useState(false)
  const [added, setAdded] = useState('')
  if (data && !data.list.length) return null
  const shown = data ? (all ? data.list : data.list.slice(0, FIRST)) : []
  return (
    <section className="page-suggest wide" id="ed-goi-y" aria-label="Trang gợi ý">
      <strong><Icon name="auto_awesome" /> Trang gợi ý</strong>
      {!data ? <p className="muted small m-0">Đang tìm nguyên liệu hợp với sản phẩm…</p> : (
        <>
          <p className="muted small m-0">{data.from.length > 0 && `Theo mẫu “${data.from[0]}”${data.from.length > 1 ? ` và ${data.from.length - 1} mẫu gần giống` : ''}. `}Hợp với {lower(criteria)}.</p>
          <ul>
            {shown.map((x) => (
              <li key={x.ing.id}>
                <div className="page-suggest-name">
                  <strong>{x.ing.name}</strong>
                  <span className={x.need ? 'small warn-text' : 'small muted'}>{fnLabel(x.need ?? x.ing.functions[0] ?? '')}{x.why && `: ${x.why}`}</span>
                </div>
                <span className="mono" title="Tỷ lệ gợi ý">{vn(x.pct)}%</span>
                <ViewIngredient id={x.ing.id} name={x.ing.name} />
                <button type="button" className="cand-add" title="Thêm vào công thức" aria-label={`Thêm ${x.ing.name} ${vn(x.pct)}%`} onClick={() => { onAdd(x.ing, x.pct, x.need ?? undefined); setAdded(x.ing.name) }}><Icon name="add" /></button>
              </li>
            ))}
          </ul>
          {data.list.length > FIRST && <button type="button" className="link-btn small" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Thu gọn' : `Xem thêm ${data.list.length - FIRST} gợi ý`}</button>}
        </>
      )}
      <p className="small m-0 cand-added" role="status">{added && <><Icon name="check_circle" /> Đã thêm {added}</>}</p>
    </section>
  )
}
