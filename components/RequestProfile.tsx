import { CATEGORY, CONCERN, PREFERENCE, REQUEST_TYPE, SENSITIVITY, SKIN_TYPE, label } from '@/lib/labels'

export type CustomRequest = {
  id: string
  member_id: string
  status: string
  request_type: 'recipe' | 'kit' | 'product'
  include_equipment: boolean
  design_notes: string | null
  size_label: string | null
  quantity: number | null
  ship_name: string | null
  ship_phone: string | null
  ship_address: string | null
  tracking_code: string | null
  shipped_at: string | null
  category: string
  product_form: string
  skin_type: string
  concerns: string[]
  sensitivity: string
  allergies: string | null
  current_products: string | null
  climate: string | null
  pregnant_or_nursing: boolean
  preferences: string[]
  goals: string
  price_vnd: number | null
  payment_code: string
  paid_at: string | null
  recipe_id: string | null
  staff_note: string | null
  delivered_at: string | null
  created_at: string
  updated_at: string
}

/** Hồ sơ da và sản phẩm mong muốn của một yêu cầu (chỉ người đặt và ban quản trị thấy). */
export default function RequestProfile({ q }: { q: CustomRequest }) {
  return (
    <dl className="meta">
      <dt>Loại yêu cầu</dt><dd>{label(REQUEST_TYPE, q.request_type)}</dd>
      <dt>Sản phẩm</dt><dd>{q.product_form} ({label(CATEGORY, q.category)})</dd>
      {q.request_type !== 'recipe' && (
        <>
          <dt>{q.request_type === 'kit' ? 'Khối lượng mẻ, số bộ' : 'Dung tích, số hũ'}</dt>
          <dd>{q.size_label} × {q.quantity}{q.request_type === 'kit' && (q.include_equipment ? ', kèm dụng cụ' : ', không kèm dụng cụ')}</dd>
          <dt>Giao tới</dt><dd>{q.ship_name} · {q.ship_phone}<br />{q.ship_address}</dd>
        </>
      )}
      <dt>Loại da</dt><dd>{label(SKIN_TYPE, q.skin_type)}</dd>
      <dt>Độ nhạy cảm</dt><dd>{label(SENSITIVITY, q.sensitivity)}</dd>
      <dt>Vấn đề da</dt><dd>{q.concerns.length ? q.concerns.map((c) => label(CONCERN, c)).join(', ') : 'Không'}</dd>
      <dt>Ưu tiên</dt><dd>{q.preferences.length ? q.preferences.map((c) => label(PREFERENCE, c)).join(', ') : 'Không'}</dd>
      <dt>Dị ứng đã biết</dt><dd>{q.allergies || 'Không'}</dd>
      <dt>Đang dùng</dt><dd>{q.current_products || 'Không ghi'}</dd>
      <dt>Khí hậu, môi trường</dt><dd>{q.climate || 'Không ghi'}</dd>
      <dt>Mang thai / cho con bú</dt><dd>{q.pregnant_or_nursing ? <strong>Có</strong> : 'Không'}</dd>
      <dt>Mong muốn</dt><dd style={{ whiteSpace: 'pre-wrap' }}>{q.goals}</dd>
    </dl>
  )
}
