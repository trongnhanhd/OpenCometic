'use client'

import { useActionState } from 'react'
import { saveListing } from '@/app/suppliers/partner-actions'
import { IngredientField } from '@/components/IngredientPick'
import type { Listing } from '@/lib/suppliers'

/** Thêm hoặc sửa một dòng giá niêm yết. Lỗi hiện ngay trong khung và giữ nguyên những gì đã gõ. */
export default function ListingForm({ supplierId, listing }: { supplierId: number; listing?: Listing }) {
  const [state, action, pending] = useActionState(saveListing, null)
  const val = (k: 'title' | 'price_vnd' | 'pack_g' | 'product_url' | 'note') => state?.values[k] ?? (listing?.[k] == null ? '' : k === 'pack_g' ? String(Number(listing[k])) : String(listing[k]))
  return (
    <form action={action} className={listing ? 'card pop-form price-form' : 'stack'}>
      <input type="hidden" name="supplier_id" value={supplierId} />
      {listing ? (
        <>
          <input type="hidden" name="listing_id" value={listing.id} />
          <input type="hidden" name="ingredient_id" value={listing.ingredient_id} />
        </>
      ) : (
        <label className="field"><span>Nguyên liệu *</span>
          <IngredientField name="ingredient_id" required />
        </label>
      )}
      <label className="field"><span>Tên sản phẩm trên cửa hàng</span><input name="title" maxLength={160} defaultValue={val('title')} placeholder="Tuỳ chọn" /></label>
      <div className="form-row">
        <label className="field"><span>Giá gói (đ) *</span><input name="price_vnd" required defaultValue={val('price_vnd')} placeholder="85000 hoặc 85k" /></label>
        <label className="field"><span>Khối lượng gói *</span><input name="pack_g" required defaultValue={val('pack_g')} placeholder="100 g hoặc 1 kg" /></label>
      </div>
      <label className="field"><span>Link sản phẩm</span><input name="product_url" type="url" pattern="https://.*" title="Bắt đầu bằng https://" maxLength={500} defaultValue={val('product_url')} placeholder="https://…" /></label>
      <label className="field"><span>Ghi chú</span><input name="note" maxLength={200} defaultValue={val('note')} placeholder="Xuất xứ, hãng, có COA…" /></label>
      <label className="small"><input type="checkbox" name="in_stock" defaultChecked={state ? state.values.in_stock === 'on' : listing ? listing.in_stock : true} /> Còn hàng</label>
      {state && <p className="error m-0" role="alert">{state.error}</p>}
      <button className="btn pill small-btn" type="submit" disabled={pending}>{listing ? 'Lưu' : 'Thêm dòng giá'}</button>
    </form>
  )
}
