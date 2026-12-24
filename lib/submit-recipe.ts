import { WATER, balance, round3, type EditorState } from './editor'
import { labToEditor } from './lab-draft'

/** Phần còn thiếu trước khi gửi duyệt; at là id của khung cần sửa */
export type Gap = { at: string; text: string }

export const totalPct = (s: EditorState) => round3(s.phases.flatMap((p) => p.items).reduce((sum, i) => sum + (parseFloat(i.percentage) || 0), 0))

/** Chỉ kiểm phần nhìn vào form là biết. Bảo quản, giới hạn liều, trùng lặp do CSDL kiểm khi gửi. */
export function submitGaps(s: EditorState): Gap[] {
  const rows = s.phases.flatMap((p) => p.items).filter((i) => i.ingredient_id || i.percentage)
  const total = totalPct(s)
  const [lo, hi] = [parseFloat(s.ph_min), parseFloat(s.ph_max)]
  const gaps: (Gap | false)[] = [
    s.title_vi.trim().length < 3 && { at: 'gui-ten', text: 'Đặt tên công thức' },
    !s.skin_types.length && { at: 'gui-da', text: 'Chọn loại da' },
    !rows.length && { at: 'gui-pha', text: 'Thêm nguyên liệu' },
    rows.some((i) => !i.ingredient_id) && { at: 'gui-pha', text: 'Có dòng chưa chọn nguyên liệu' },
    rows.some((i) => i.ingredient_id && !(parseFloat(i.percentage) > 0)) && { at: 'gui-pha', text: 'Có nguyên liệu chưa ghi tỷ lệ' },
    rows.length > 0 && Math.abs(total - 100) > 0.001 && { at: 'gui-pha', text: `Tổng tỷ lệ đang là ${String(total).replace('.', ',')}%, cần đúng 100%` },
    s.contains_water && (s.ph_min === '' || s.ph_max === '') && { at: 'gui-ph', text: 'Ghi khoảng pH mục tiêu' },
    lo > hi && { at: 'gui-ph', text: 'pH thấp nhất đang lớn hơn pH cao nhất' },
    !s.steps.some((x) => x.trim()) && { at: 'gui-buoc', text: 'Viết các bước thực hiện' },
    !s.target_regions.length && { at: 'gui-khu-vuc', text: 'Chọn ít nhất một khu vực pháp lý' },
  ]
  return gaps.filter((g): g is Gap => !!g)
}

/** Đưa công thức từ phòng pha chế vào form, giữ tên, mô tả và các lựa chọn đã điền */
export function fillFromLab(s: EditorState, rows: { id: string; pct: number }[], ings: Parameters<typeof labToEditor>[1], lab: { pt: 'leave_on' | 'rinse_off'; ph: number | null; category: string }): EditorState {
  const d = labToEditor(rows, ings, lab.pt, lab.ph)
  const names = new Map(ings.map((i) => [i.id, i.name_vi]))
  return balance({
    ...s,
    category: lab.category || d.category,
    product_type: d.product_type,
    contains_water: d.contains_water,
    ph_min: d.ph_min,
    ph_max: d.ph_max,
    steps: d.steps,
    equipment_ids: d.equipment_ids,
    phases: d.phases.map((p) => ({ ...p, items: p.items.map((i) => ({ ...i, name: names.get(i.ingredient_id), is_qs: i.ingredient_id === WATER })) })),
  })
}
