/**
 * Hình lọ của một mẫu công thức: lớp chất và cây lấy từ công thức khởi điểm của mẫu, vẽ cùng kiểu với thư viện mở (lib/vial-load.ts).
 * Không gọi mạng. Kiểm thử: scripts/check-formula-templates.mts.
 */
import { starterRows, type FormulaTemplate } from './formula-templates.ts'
import { foldName } from './ingredient-names.ts'
import { recipePlants } from './plants.ts'
import { vialLayers, vialShape, type Layer, type VialShape } from './vial.ts'

/** Tên INCI và chức năng của các nguyên liệu dùng trong mẫu, theo mã */
export type TemplateIngredients = Record<string, { inci: string; functions: string[] }>

export const templateArt = (t: FormulaTemplate, ings: TemplateIngredients) => rowsArt(starterRows(t), ings)

/** Lớp chất và cây của một danh sách nguyên liệu bất kỳ */
export function rowsArt(all: { id: string; pct: number }[], ings: TemplateIngredients): { layers: Layer[]; plants: string[] } {
  const rows = all.filter((r) => ings[r.id])
  return {
    layers: vialLayers(rows.map((r) => ({ id: r.id, pct: r.pct, functions: ings[r.id].functions }))),
    plants: recipePlants(rows.map((r) => ings[r.id].inci)),
  }
}

/** Kiểu lọ theo tên mẫu: phấn, bột vào hộp dẹt, son và thỏi vào ống xoay, còn lại như thư viện mở */
export function templateShape(t: FormulaTemplate): VialShape {
  const name = foldName(t.name)
  if (/^(phan|bot|ma hong|khay)\b|dang bot/.test(name)) return 'tin'
  if (/^(thoi|son|mascara|but)\b|dang thoi|\blan\b/.test(name)) return 'stick'
  return vialShape(t.name, '', t.productType === 'rinse_off')
}
