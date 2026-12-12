import type { FullRecipe } from './recipes'
import { CATEGORY, COST, DIFFICULTY, PRODUCT_TYPE, SKIN, label } from './labels'

/** Một dòng so sánh thành phần: gộp tỷ lệ của cùng nguyên liệu trên mọi pha. */
export type ItemDiff = {
  ingredientId: string
  name: string
  inci: string
  before: number | null
  after: number | null
  beforePhases: string[]
  afterPhases: string[]
  qs: boolean
  kind: 'added' | 'removed' | 'changed' | 'same'
}
export type FieldDiff = { label: string; before: string; after: string }
export type StepLine = { kind: 'same' | 'added' | 'removed'; text: string }

type Agg = { name: string; inci: string; pct: number; phases: string[]; qs: boolean; order: number }

function aggregate(r: FullRecipe): Map<string, Agg> {
  const m = new Map<string, Agg>()
  let order = 0
  for (const p of r.phases) {
    for (const i of p.items) {
      const a = m.get(i.ingredient.id) ?? { name: i.ingredient.name_vi, inci: i.ingredient.inci_name, pct: 0, phases: [], qs: false, order: order++ }
      a.pct += i.percentage
      a.qs = a.qs || i.is_qs
      if (!a.phases.includes(p.code)) a.phases.push(p.code)
      m.set(i.ingredient.id, a)
    }
  }
  return m
}

const round = (x: number) => Math.round(x * 1000) / 1000

/** So sánh thành phần: thêm, bỏ, đổi tỷ lệ hoặc đổi pha. Thứ tự: theo bản sau, chất bị bỏ ở cuối. */
export function diffItems(before: FullRecipe, after: FullRecipe): ItemDiff[] {
  const a = aggregate(before)
  const b = aggregate(after)
  const out: ItemDiff[] = []
  for (const [id, x] of [...b].sort((p, q) => p[1].order - q[1].order)) {
    const y = a.get(id)
    const bothQs = !!y?.qs && x.qs // vừa đủ ở cả hai bản: tỷ lệ chỉ là phần còn lại, không tính là thay đổi
    const changed = !y || (!bothQs && round(y.pct) !== round(x.pct)) || y.phases.join() !== x.phases.join()
    out.push({
      ingredientId: id, name: x.name, inci: x.inci,
      before: y ? round(y.pct) : null, after: round(x.pct),
      beforePhases: y?.phases ?? [], afterPhases: x.phases, qs: x.qs || !!y?.qs,
      kind: !y ? 'added' : changed ? 'changed' : 'same',
    })
  }
  for (const [id, y] of [...a].sort((p, q) => p[1].order - q[1].order)) {
    if (b.has(id)) continue
    out.push({ ingredientId: id, name: y.name, inci: y.inci, before: round(y.pct), after: null, beforePhases: y.phases, afterPhases: [], qs: y.qs, kind: 'removed' })
  }
  return out
}

const yn = (v: boolean | null) => (v == null ? '–' : v ? 'Có' : 'Không')
const range = (lo: number | null, hi: number | null) => (lo == null && hi == null ? '–' : `${lo ?? '?'}–${hi ?? '?'}`)
const list = (xs: string[], map?: Record<string, string>) => (xs.length ? xs.map((x) => (map ? label(map, x) : x)).join(', ') : '–')
const txt = (v: unknown) => (v == null || v === '' ? '–' : String(v))

/** Các thông số khác nhau giữa hai công thức (bỏ qua thông số giống nhau). */
export function diffFields(a: FullRecipe, b: FullRecipe): FieldDiff[] {
  const rows: [string, (r: FullRecipe) => string][] = [
    ['Tên', (r) => r.title_vi],
    ['Nhóm', (r) => label(CATEGORY, r.category)],
    ['Loại sản phẩm', (r) => label(PRODUCT_TYPE, r.product_type)],
    ['Độ khó', (r) => label(DIFFICULTY, r.difficulty)],
    ['pH mục tiêu', (r) => range(r.ph_min, r.ph_max)],
    ['Chứa nước', (r) => yn(r.contains_water)],
    ['Hệ bảo quản', (r) => list(r.preservative_system)],
    ['Hạn dùng ước tính (tháng)', (r) => txt(r.estimated_shelf_life_months)],
    ['Mẻ mặc định (g)', (r) => txt(r.default_batch_g)],
    ['Thời gian làm (phút)', (r) => txt(r.active_time_min)],
    ['Chi phí', (r) => (r.cost_tier ? label(COST, r.cost_tier) : '–')],
    ['Tác giả đề xuất cho da', (r) => list(r.skin_types, SKIN)],
    ['Thuần chay', (r) => yn(r.is_vegan)],
    ['Cần đun nóng', (r) => yn(r.requires_heating)],
    ['Chất gây dị ứng', (r) => list(r.allergen_flags)],
    ['Bảo quản', (r) => txt(r.storage_vi)],
  ]
  return rows.map(([l, f]) => ({ label: l, before: f(a), after: f(b) })).filter((d) => d.before !== d.after)
}

/** So sánh quy trình theo dòng (dãy con chung dài nhất), giữ thứ tự của bản sau. */
export function diffLines(before: string[], after: string[]): StepLine[] {
  const n = before.length, m = after.length
  const L = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
    L[i][j] = before[i].trim() === after[j].trim() ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1])
  const out: StepLine[] = []
  let i = 0, j = 0
  while (i < n && j < m) {
    if (before[i].trim() === after[j].trim()) { out.push({ kind: 'same', text: after[j] }); i++; j++ }
    else if (L[i + 1][j] >= L[i][j + 1]) out.push({ kind: 'removed', text: before[i++] })
    else out.push({ kind: 'added', text: after[j++] })
  }
  while (i < n) out.push({ kind: 'removed', text: before[i++] })
  while (j < m) out.push({ kind: 'added', text: after[j++] })
  return out
}
