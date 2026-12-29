'use client'

import Link from '@/components/Link'
import { useState } from 'react'
import { saveNumber, type NumberField } from '@/app/admin/kho/actions'
import type { StoredLink } from '@/lib/buy-links'
import { readNumber } from '@/lib/ingredient-import'
import { fmtG } from '@/lib/kit-orders'
import { formatVnd } from '@/lib/labels'
import BuyLinkCell from './BuyLinkCell'
import { useConfirm } from './ConfirmDialog'
import EditableCell from './EditableCell'

export type StockRow = {
  id: string; name_vi: string; inci_name: string | null; recipes: number
  price_per_gram: number | null; min_pack_gram: number | null; stock_gram: number
  links: StoredLink[]
}
/** Dưới mức này thì báo sắp hết, cùng mức với get_admin_dashboard_stats() */
const LOW_G = 200
const edit = (n: number | null) => (n == null ? '' : String(n).replace('.', ','))
const EMPTY: Record<NumberField, string> = { price_per_gram: 'giá', min_pack_gram: 'cỡ gói', stock_gram: 'tồn kho' }

/** Một nguyên liệu: giữ số vừa lưu tại chỗ nên không phải tải lại cả bảng */
function Row({ row, confirm }: { row: StockRow; confirm: ReturnType<typeof useConfirm>[0] }) {
  const [r, setR] = useState(row)
  const selling = r.price_per_gram != null && r.min_pack_gram != null
  const low = selling && r.stock_gram < LOW_G

  const save = (field: NumberField) => async (text: string): Promise<string | null> => {
    const value = text === '' ? null : readNumber(text, true)
    if (text !== '' && value == null) return 'Số nhập chưa đúng.'
    if (value == null && field !== 'stock_gram' && selling &&
      !(await confirm({ title: `Ngừng bán ${r.name_vi}?`, text: `Bỏ trống ${EMPTY[field]} thì món này không còn trong bộ kit.`, yes: `Xoá ${EMPTY[field]}`, danger: true }))) return `Chưa xoá ${EMPTY[field]}.`
    const got = await saveNumber(r.id, field, value, r[field])
    if ('error' in got) return got.error
    setR((x) => ({ ...x, [field]: field === 'stock_gram' ? got.value ?? 0 : got.value }))
    return null
  }

  return (
    <tr>
      <td>
        <Link href={`/ingredients/${r.id}`} prefetch={false}><strong>{r.name_vi}</strong></Link>
        <div className="row-sub">{r.inci_name}</div>
        <div className="row-sub">{r.recipes} công thức dùng{selling && `, gói ${fmtG(r.min_pack_gram!)} giá ${formatVnd(Math.round(r.price_per_gram! * r.min_pack_gram!))}`}</div>
      </td>
      <td data-label="Giá mỗi gram"><EditableCell label={`giá mỗi gram của ${r.name_vi}`} text={edit(r.price_per_gram)} unit="đ" save={save('price_per_gram')} shown={r.price_per_gram == null ? <span className="muted">Nhập giá</span> : formatVnd(r.price_per_gram)} /></td>
      <td data-label="Cỡ gói"><EditableCell label={`cỡ gói của ${r.name_vi}`} text={edit(r.min_pack_gram)} unit="g" save={save('min_pack_gram')} shown={r.min_pack_gram == null ? <span className="muted">Nhập cỡ gói</span> : fmtG(r.min_pack_gram)} /></td>
      <td data-label="Tồn kho"><EditableCell label={`tồn kho của ${r.name_vi}`} text={edit(r.stock_gram)} unit="g" save={save('stock_gram')} shown={low ? <span className="chip danger">{fmtG(r.stock_gram)}</span> : fmtG(r.stock_gram)} /></td>
      <td data-label="Link mua"><BuyLinkCell id={r.id} name={r.name_vi} links={r.links} onSaved={(links) => setR((x) => ({ ...x, links }))} /></td>
    </tr>
  )
}

/** Bảng giá vốn, tồn kho và link mua: bấm thẳng vào ô để sửa */
export default function IngredientsManager({ rows }: { rows: StockRow[] }) {
  const [confirm, dialog] = useConfirm()
  return (
    <>
      <p className="small muted">Bấm vào ô để sửa, Enter để lưu, Esc để bỏ. Món cần đủ giá và cỡ gói mới bán được. Số tồn đã trừ hàng của các đơn chưa huỷ.</p>
      <div className="table-wrap data-table"><table className="stock-table">
        <thead><tr><th>Nguyên liệu</th><th>Giá mỗi gram</th><th>Cỡ gói</th><th>Tồn kho</th><th>Link Shopee, Lazada</th></tr></thead>
        <tbody>{rows.map((r) => <Row key={r.id} row={r} confirm={confirm} />)}</tbody>
      </table></div>
      {dialog}
    </>
  )
}
