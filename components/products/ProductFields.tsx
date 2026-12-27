import { labelNames } from '@/lib/label-names'
import { PRODUCT_KIND, type MyProduct } from '@/lib/my-products'

export type LabelRow = { id: number; label_text: string }
export type ProductDraft = Partial<Omit<MyProduct, 'id' | 'use_by'>>

/** Các ô của một món trong kho, dùng chung cho biểu mẫu thêm và sửa. more: mở sẵn phần ghi thêm. */
export default function ProductFields({ value, labels, more }: { value: ProductDraft; labels: LabelRow[]; more?: boolean }) {
  const v = value
  return (
    <>
      <div className="product-fields">
        <label className="field wide"><span>Tên sản phẩm</span><input name="name" required maxLength={120} defaultValue={v.name ?? ''} placeholder="ví dụ Serum B5 đang dùng" autoComplete="off" /></label>
        <label className="field"><span>Nhóm</span>
          <select name="kind" defaultValue={v.kind ?? 'other'}>{Object.entries(PRODUCT_KIND).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        </label>
        <label className="field"><span>Số lượng</span><input name="quantity" type="number" min={0} max={9999} step={1} inputMode="numeric" defaultValue={v.quantity ?? 1} /></label>
        <label className="field"><span>Hạn in trên vỏ</span><input name="expires_on" type="date" min="2000-01-01" max="2100-01-01" defaultValue={v.expires_on ?? ''} /></label>
        <label className="field"><span>Ngày mở nắp</span><input name="opened_on" type="date" min="2000-01-01" max="2100-01-01" defaultValue={v.opened_on ?? ''} /></label>
        <label className="field"><span>Dùng trong (tháng)</span><input name="pao_months" type="number" min={1} max={60} step={1} inputMode="numeric" defaultValue={v.pao_months ?? ''} placeholder="12" /></label>
      </div>
      <p className="small muted m-0">Số tháng nằm trong hình hũ mở nắp ở mặt sau vỏ, ví dụ 12M.</p>
      <details className="product-more" open={more}>
        <summary>Báo sắp hết, ghi chú, gắn nhãn đã phân tích</summary>
        <div className="product-fields">
          <label className="field"><span>Báo khi còn</span><input name="low_at" type="number" min={0} max={9999} step={1} inputMode="numeric" defaultValue={v.low_at ?? ''} placeholder="Không báo" /></label>
          <label className="field wide"><span>Ghi chú</span><input name="note" maxLength={200} defaultValue={v.note ?? ''} placeholder="Số lô, nơi mua, để ở đâu" /></label>
          {labels.length > 0 && (
            <label className="field wide"><span>Nhãn đã phân tích</span>
              <select name="analysis_id" defaultValue={v.analysis_id ?? ''}>
                <option value="">Chưa gắn</option>
                {labels.map((l) => { const n = labelNames(l.label_text); return <option key={l.id} value={l.id}>{n.title} ({n.count} thành phần)</option> })}
              </select>
            </label>
          )}
        </div>
      </details>
    </>
  )
}
