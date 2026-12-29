import { readDesign, type DesignPlan } from './design-plan.ts'
import { WATER } from './qs.ts'

export { WATER }

export type EditorItem = {
  key: string
  /** Mã nguyên liệu trong thư viện; rỗng nếu tên gõ vào chưa khớp (sẽ thành nguyên liệu tự nhập khi lưu) */
  ingredient_id: string
  /** Tên đang hiện trong ô nguyên liệu; bỏ trống thì hiện nhãn của nguyên liệu trong thư viện */
  name?: string
  percentage: string
  is_qs: boolean
  is_optional: boolean
  note: string
}
export type EditorPhase = { key: string; name_vi: string; temp_min: string; temp_max: string; items: EditorItem[] }
export type EditorState = {
  id?: string
  title_vi: string
  title_en: string
  description_vi: string
  category: string
  product_type: string
  difficulty: string
  contains_water: boolean
  default_batch_g: string
  ph_min: string
  ph_max: string
  estimated_shelf_life_months: string
  active_time_min: string
  cost_tier: string
  storage_vi: string
  /** lời quảng cáo / công dụng ghi trên nhãn */
  label_claim_vi: string
  benefits_vi: string
  usage_vi: string
  target_users_vi: string
  contraindications_vi: string
  change_note: string
  target_regions: string[]
  skin_types: string[]
  tag_ids: string[]
  equipment_ids: string[]
  steps: string[]
  phases: EditorPhase[]
  /** yêu cầu thiết kế, giá vốn và bộ kit: riêng của người soạn, không thuộc phần công khai */
  design: DesignPlan
}
export type Option = { id: string; label: string; hint?: string }

/** Các ô của ba bước đầu trong trình soạn; mọi ô còn lại nằm ở bước Kiểm tra. Yêu cầu và bộ kit trong design thì xếp riêng. */
const STEP_FIELDS: (keyof EditorState)[][] = [
  ['title_vi', 'category', 'product_type', 'default_batch_g', 'skin_types', 'target_regions'],
  ['phases'],
  ['steps', 'contains_water', 'ph_min', 'ph_max', 'equipment_ids'],
]
/** Những bước (0 tới 4) có ô đã khác lúc mở, để bản đồ báo bước nào đã sửa mà chưa lưu */
export function changedSteps(start: EditorState, now: EditorState): number[] {
  if (start === now) return []
  const differ = (a: unknown, b: unknown) => a !== b && JSON.stringify(a) !== JSON.stringify(b)
  const out = new Set<number>()
  for (const k of Object.keys(now) as (keyof EditorState)[]) {
    if (k === 'design' || !differ(start[k], now[k])) continue
    const step = STEP_FIELDS.findIndex((f) => f.includes(k))
    out.add(step < 0 ? 4 : step)
  }
  const [a, b] = [start.design, now.design]
  if (differ([a.avoid, a.target_100g], [b.avoid, b.target_100g])) out.add(0)
  if (differ(a.kit, b.kit)) out.add(3)
  return [...out].sort()
}

/** Tag do hệ thống tự gắn, không cho chọn tay */
export const AUTO_TAGS = ['vegan', 'nut_free', 'fragrance_free']

export const emptyItem = (): EditorItem => ({
  key: Math.random().toString(36).slice(2),
  ingredient_id: '',
  name: '',
  percentage: '',
  is_qs: false,
  is_optional: false,
  note: '',
})
export const emptyPhase = (name = ''): EditorPhase => ({
  key: Math.random().toString(36).slice(2),
  name_vi: name,
  temp_min: '',
  temp_max: '',
  items: [emptyItem()],
})
export const emptyRecipe = (): EditorState => ({
  title_vi: '',
  title_en: '',
  description_vi: '',
  category: 'skin_care',
  product_type: 'leave_on',
  difficulty: 'beginner',
  contains_water: false,
  default_batch_g: '100',
  ph_min: '',
  ph_max: '',
  estimated_shelf_life_months: '',
  active_time_min: '',
  cost_tier: '',
  storage_vi: '',
  label_claim_vi: '',
  benefits_vi: '',
  usage_vi: '',
  target_users_vi: '',
  contraindications_vi: '',
  change_note: '',
  target_regions: ['VN'],
  skin_types: [],
  tag_ids: [],
  equipment_ids: [],
  steps: [''],
  phases: [emptyPhase('Pha A')],
  design: readDesign(null),
})

export const phaseCode = (i: number) => String.fromCharCode(65 + i)

/** Chuyển trạng thái form thành payload cho hàm SQL save_recipe */
export function toPayload(s: EditorState) {
  const { phases, steps, benefits_vi, usage_vi, target_users_vi, contraindications_vi, change_note, target_regions, label_claim_vi, design, ...rest } = s
  return {
    ...rest,
    label_claim_vi,
    change_note,
    design,
    details: { benefits_vi, usage_vi, target_users_vi, contraindications_vi },
    target_regions,
    tag_ids: s.tag_ids.filter((t) => !AUTO_TAGS.includes(t)),
    steps: steps.map((x) => x.trim()).filter(Boolean),
    phases: phases.map((p, i) => ({
      code: phaseCode(i),
      name_vi: p.name_vi,
      temp_min: p.temp_min,
      temp_max: p.temp_max,
      items: p.items
        .filter((it) => it.ingredient_id || it.name?.trim())
        .map(({ key: _k, name, ...it }) => ({
          ...it,
          // Tên chưa có trong thư viện: máy chủ đổi thành nguyên liệu tự nhập trước khi lưu
          ...(it.ingredient_id ? {} : { custom_name: (name ?? '').trim() }),
          percentage: it.percentage === '' ? '0' : it.percentage,
        })),
    })),
  }
}

/** Khoảng liều thường dùng, ví dụ “1–5%” */
export const typicalText = (min: number | null, max: number | null) => (min != null && max != null ? `${min}–${max}%`.replaceAll('.', ',') : undefined)

export const round3 = (n: number) => Math.round(n * 1000) / 1000

/**
 * Dòng “vừa đủ” đang giữ vai trò bù phần còn thiếu: nước nếu có, không thì nguyên liệu duy nhất được tích “Vừa đủ”.
 * noFill: nguyên liệu tích “Vừa đủ” theo nghĩa khác (chất chỉnh pH, thêm từng chút tới khi đạt), không dùng để bù.
 */
export function fillRow(s: Pick<EditorState, 'phases'>, noFill: (id: string) => boolean = () => false): EditorItem | null {
  const qs = s.phases.flatMap((p) => p.items).filter((i) => i.is_qs && (i.ingredient_id || i.name?.trim()))
  const water = qs.filter((i) => i.ingredient_id === WATER)
  const rows = water.length ? water : qs.filter((i) => !noFill(i.ingredient_id))
  return rows.length === 1 ? rows[0] : null
}

/** Dòng “vừa đủ” luôn bù phần còn lại để tổng là 100%; các dòng khác đã vượt 100% thì giữ nguyên */
export function balance(s: EditorState, noFill?: (id: string) => boolean): EditorState {
  const row = fillRow(s, noFill)
  if (!row) return s
  const rest = round3(100 - s.phases.flatMap((p) => p.items).reduce((sum, i) => sum + (i === row ? 0 : parseFloat(i.percentage) || 0), 0))
  if (rest < 0 || String(rest) === row.percentage) return s
  return { ...s, phases: s.phases.map((p) => ({ ...p, items: p.items.map((i) => (i === row ? { ...i, percentage: String(rest) } : i)) })) }
}

/** Tích “Vừa đủ” cho một dòng. Chỉ một dòng bù phần còn thiếu, nên dòng bù cũ được bỏ tích; chất chỉnh pH không ảnh hưởng. */
export function setQs(s: EditorState, key: string, on: boolean, noFill: (id: string) => boolean = () => false): EditorState {
  const id = s.phases.flatMap((p) => p.items).find((i) => i.key === key)?.ingredient_id ?? ''
  const moves = on && !noFill(id)
  return balance({
    ...s,
    phases: s.phases.map((p) => ({ ...p, items: p.items.map((i) => (i.key === key ? { ...i, is_qs: on } : moves && i.is_qs && !noFill(i.ingredient_id) ? { ...i, is_qs: false } : i)) })),
  }, noFill)
}
