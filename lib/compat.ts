// Kiểm tra kết hợp nguyên liệu: hàm thuần, dễ kiểm thử.
export type CompatIng = { id: string; name_vi: string; functions: string[]; phase_hint: string | null; typical_use_min: number | null; typical_use_max: number | null }
export type CompatGuide = { ingredient_id: string; ph_min: number | null; ph_max: number | null; pairs_with: string[]; avoid_vi: string | null; add_phase_vi: string | null; pairs_note_vi: string | null }

export type PhWindow =
  | { kind: 'none' }
  | { kind: 'ok'; min: number; max: number; from: string[] }
  | { kind: 'conflict'; low: { id: string; max: number }; high: { id: string; min: number } }

/** Khoảng pH chung của các nguyên liệu có ghi pH hiệu quả. */
export function phWindow(guides: CompatGuide[]): PhWindow {
  const g = guides.filter((x) => x.ph_min != null || x.ph_max != null)
  if (!g.length) return { kind: 'none' }
  const mins = g.filter((x) => x.ph_min != null).map((x) => ({ id: x.ingredient_id, v: Number(x.ph_min) }))
  const maxs = g.filter((x) => x.ph_max != null).map((x) => ({ id: x.ingredient_id, v: Number(x.ph_max) }))
  const hi = mins.reduce((a, b) => (b.v > a.v ? b : a), { id: '', v: 0 })
  const lo = maxs.reduce((a, b) => (b.v < a.v ? b : a), { id: '', v: 14 })
  if (hi.v > lo.v) return { kind: 'conflict', low: { id: lo.id, max: lo.v }, high: { id: hi.id, min: hi.v } }
  return { kind: 'ok', min: hi.v, max: lo.v, from: g.map((x) => x.ingredient_id) }
}

/** Cặp được hướng dẫn khuyên dùng cùng nhau (cả hai đều đã chọn) và gợi ý thêm (chưa chọn). */
export function pairings(selected: string[], guides: CompatGuide[]) {
  const set = new Set(selected)
  const good: [string, string][] = []
  const suggest = new Map<string, string[]>()
  for (const g of guides) {
    for (const p of g.pairs_with) {
      if (set.has(p)) {
        if (!good.some(([a, b]) => (a === p && b === g.ingredient_id) || (a === g.ingredient_id && b === p))) good.push([g.ingredient_id, p])
      } else {
        suggest.set(p, [...(suggest.get(p) ?? []), g.ingredient_id])
      }
    }
  }
  return { good, suggest }
}

/** Nhận xét cấu trúc công thức từ chức năng và pha của nguyên liệu. */
export function structureNotes(ings: CompatIng[]) {
  const has = (f: string) => ings.some((i) => i.functions.includes(f))
  const water = ings.some((i) => i.id === 'ing_aqua' || i.phase_hint === 'water')
  const oil = ings.some((i) => i.phase_hint === 'oil' || i.functions.includes('emollient') || i.functions.includes('butter'))
  const notes: { level: 'danger' | 'warning' | 'info'; text: string }[] = []
  if (water && !has('preservative')) notes.push({ level: 'danger', text: 'Có thành phần chứa nước nhưng chưa có chất bảo quản: sản phẩm có nước bắt buộc phải có hệ bảo quản phổ rộng.' })
  if (water && oil && !has('emulsifier') && !has('surfactant')) notes.push({ level: 'warning', text: 'Có cả pha nước và pha dầu nhưng chưa có chất nhũ hoá: hỗn hợp sẽ tách lớp.' })
  if (has('preservative') && !water) notes.push({ level: 'info', text: 'Công thức không có nước (khan) thường không cần chất bảo quản, chỉ cần chất chống oxy hoá cho dầu.' })
  if (oil && !has('antioxidant')) notes.push({ level: 'info', text: 'Có dầu / bơ: cân nhắc thêm chất chống oxy hoá (ví dụ vitamin E 0,1–0,5%) để chậm ôi dầu.' })
  if (has('exfoliant') && has('active')) notes.push({ level: 'info', text: 'Có cả chất tẩy tế bào chết và hoạt chất: kiểm tra khoảng pH chung và nồng độ để tránh kích ứng.' })
  return notes
}
