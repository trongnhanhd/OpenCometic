import { CATEGORY, CONCERN, PREFERENCE, SENSITIVITY, SKIN_TYPE, label } from '@/lib/labels'

export type CustomRequest = {
  id: string
  member_id: string
  status: string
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
      <dt>Sản phẩm</dt><dd>{q.product_form} ({label(CATEGORY, q.category)})</dd>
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
