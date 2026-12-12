export type Proposal = {
  id: number
  user_id: string
  name_vi: string
  inci_name: string
  name_en: string | null
  functions: string[]
  phase_hint: string | null
  typical_use_min: number | null
  typical_use_max: number | null
  notes: string | null
  source_url: string | null
  status: string
  review_note: string | null
  ingredient_id: string | null
  created_at: string
}

export const PROPOSAL_SELECT =
  'id, user_id, name_vi, inci_name, name_en, functions, phase_hint, typical_use_min, typical_use_max, notes, source_url, status, review_note, ingredient_id, created_at'

export const PROPOSAL_STATUS: Record<string, string> = { pending: 'Chờ duyệt', approved: 'Đã thêm vào thư viện', rejected: 'Bị từ chối' }

/** Gợi ý mã nguyên liệu từ tên INCI: ing_ + chữ thường, số, gạch dưới. */
export function suggestIngredientId(inci: string): string {
  const slug = inci.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 50)
  return `ing_${slug || 'moi'}`
}
