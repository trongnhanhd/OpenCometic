/**
 * Lọ phân lớp: hình của mỗi công thức, mỗi lớp là một nhóm chất với đúng phần trăm của nó.
 * Không gọi mạng nên kiểm thử chạy thẳng bằng Node (scripts/check-vial.mts).
 */
import { GROUPS } from './ingredient-library.ts'
import { foldName } from './ingredient-names.ts'

export type LayerKey = 'nuoc' | 'nen' | 'nhu-hoa' | 'hoat-chat' | 'bao-quan' | 'huong-mau' | /** phần còn lại của công thức, chỉ dùng ở trang nguyên liệu */ 'con-lai'
export type Layer = { key: LayerKey; /** phần trăm thật, làm tròn 0,1 */ pct: number; /** phần chiều cao được vẽ, tổng bằng 1 */ part: number }
export type VialShape = 'jar' | 'bottle' | 'pump' | 'dropper' | 'stick' | 'tin'
export type VialItem = { id: string; pct: number; functions: string[] }

/** Thứ tự từ đáy lọ lên miệng */
export const LAYERS: { key: LayerKey; name: string }[] = [
  { key: 'nuoc', name: 'Nước' },
  { key: 'nen', name: 'Nền và kết cấu' },
  { key: 'nhu-hoa', name: 'Nhũ hoá, làm sạch' },
  { key: 'hoat-chat', name: 'Hoạt chất' },
  { key: 'bao-quan', name: 'Bảo quản, chỉnh pH' },
  { key: 'huong-mau', name: 'Hương và màu' },
]
export const layerName = (k: LayerKey) => LAYERS.find((l) => l.key === k)?.name ?? 'Phần còn lại của công thức'

/** Lớp mỏng nhất vẫn nhìn thấy được, tính theo chiều cao lọ */
const MIN_PART = 0.045

const keyOf = (i: VialItem): LayerKey =>
  i.id === 'ing_aqua' ? 'nuoc' : ((GROUPS.find((g) => i.functions[0] && g.fns.includes(i.functions[0]))?.id ?? 'nen') as LayerKey)

export function vialLayers(items: VialItem[]): Layer[] {
  const sum = new Map<LayerKey, number>()
  for (const i of items) if (i.pct > 0) sum.set(keyOf(i), (sum.get(keyOf(i)) ?? 0) + i.pct)
  const total = [...sum.values()].reduce((a, b) => a + b, 0)
  if (!total) return []
  const raw = LAYERS.filter((l) => sum.has(l.key)).map((l) => ({ key: l.key, pct: sum.get(l.key)! }))
  // Lớp quá mỏng được nâng lên mức tối thiểu, phần bù lấy đều từ các lớp dày
  const thin = raw.filter((l) => l.pct / total < MIN_PART).length
  const thick = raw.reduce((n, l) => n + (l.pct / total < MIN_PART ? 0 : l.pct), 0)
  return raw.map((l) => ({ key: l.key, pct: Math.round(l.pct * 10) / 10, part: l.pct / total < MIN_PART ? MIN_PART : (l.pct / thick) * (1 - thin * MIN_PART) }))
}

/** Trang nguyên liệu: một lọ đầy, phần tô màu là liều cao nhất thường dùng của chất đó */
export function doseLayers(i: VialItem): Layer[] {
  if (!(i.pct > 0) || i.pct > 100) return []
  const key = keyOf(i)
  if (i.pct > 100 - 100 * MIN_PART) return [{ key, pct: i.pct, part: 1 }]
  const part = Math.max(MIN_PART, i.pct / 100)
  return [{ key: 'con-lai', pct: 100 - i.pct, part: 1 - part }, { key, pct: i.pct, part }]
}

/** Chất chưa có liều thường dùng, và nước: cả lọ một màu theo nhóm của chất */
export const wholeLayer = (i: Omit<VialItem, 'pct'>): Layer[] => [{ key: keyOf({ ...i, pct: 0 }), pct: 0, part: 1 }]

/** Kiểu lọ hợp với loại sản phẩm, đoán từ tên và nhóm */
export function vialShape(title: string, category: string, rinseOff: boolean): VialShape {
  const t = foldName(title)
  const has = (...w: string[]) => w.some((x) => t.includes(x))
  if (has('serum', 'tinh chat', 'dau duong', 'dau massage')) return 'dropper'
  if (has('son ', 'lan khu', 'khu mui') || (category === 'lip_care' && !rinseOff)) return 'stick'
  if (has('muoi', ' bot', 'vien', 'dat set')) return 'tin'
  if (has('kem', 'sap', 'mat na', 'tay te bao', 'bo duong')) return 'jar'
  if (rinseOff || has('sua', 'gel')) return 'pump'
  return 'bottle'
}
