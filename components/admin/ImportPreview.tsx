'use client'

import { useMemo, useState } from 'react'
import type { Current } from '@/app/admin/kho/actions'
import type { ImportItem } from '@/lib/ingredient-import'
import { fmtG } from '@/lib/kit-orders'
import { formatVnd } from '@/lib/labels'

const STEP = 50
type Num = number | null | undefined
type Line = { item: ImportItem; now: Current | undefined; changed: boolean }

/** Ô trống trong tệp giữ số cũ, nên chỉ coi là đổi khi tệp có số và số đó khác */
const differs = (next: Num, now: Num) => next != null && Number(next) !== (now == null ? null : Number(now))
/** Ô tồn kho không sửa so với lúc tải tệp thì cũng giữ số hiện tại */
const nextStock = (i: ImportItem, now: Current | undefined) => (now && i.stock_gram === i.stock_seen ? undefined : i.stock_gram)

function Change({ next, now, fmt }: { next: Num; now: Num; fmt: (n: number) => string }) {
  const old = now == null ? null : fmt(Number(now))
  if (!differs(next, now)) return old ?? <span className="muted">–</span>
  return <>{old && <><s className="muted">{old}</s> </>}<strong>{fmt(Number(next))}</strong></>
}

/** Từng dòng của tệp đặt cạnh số đang có; dòng mới và dòng đổi số xếp trước */
export default function ImportPreview({ items, current }: { items: ImportItem[]; current: Current[] }) {
  const [shown, setShown] = useState(STEP)
  const lines = useMemo(() => {
    const by = new Map(current.map((c) => [c.inci, c]))
    const all: Line[] = items.map((item) => {
      const now = by.get(item.inci_name.toLowerCase())
      return { item, now, changed: !now || differs(item.price_per_gram, now.price_per_gram) || differs(item.min_pack_gram, now.min_pack_gram) || differs(nextStock(item, now), now.stock_gram) }
    })
    return [...all.filter((l) => l.changed), ...all.filter((l) => !l.changed)]
  }, [items, current])

  return (
    <section>
      <h3>Từng dòng trong tệp ({lines.length.toLocaleString('vi-VN')})</h3>
      <div className="table-wrap data-table"><table className="small stock-table">
        <thead><tr><th>Nguyên liệu</th><th>Giá mỗi gram</th><th>Cỡ gói</th><th>Tồn kho</th><th>Link mua trong tệp</th></tr></thead>
        <tbody>
          {lines.slice(0, shown).map(({ item, now }) => (
            <tr key={item.row}>
              <td><strong>{item.name_vi ?? item.inci_name}</strong> {!now && <span className="chip mint">Mới</span>}<div className="row-sub">Dòng {item.row}, {item.inci_name}</div></td>
              <td data-label="Giá mỗi gram"><Change next={item.price_per_gram} now={now?.price_per_gram} fmt={formatVnd} /></td>
              <td data-label="Cỡ gói"><Change next={item.min_pack_gram} now={now?.min_pack_gram} fmt={fmtG} /></td>
              <td data-label="Tồn kho"><Change next={nextStock(item, now)} now={now?.stock_gram} fmt={fmtG} /></td>
              <td data-label="Link mua trong tệp">{item.affiliate_links?.map((l) => l.seller).join(', ') || <span className="muted">–</span>}</td>
            </tr>
          ))}
        </tbody>
      </table></div>
      {lines.length > shown && <button type="button" className="btn secondary pill small-btn" onClick={() => setShown((n) => n + STEP * 4)}>Xem thêm, còn {(lines.length - shown).toLocaleString('vi-VN')} dòng</button>}
    </section>
  )
}
