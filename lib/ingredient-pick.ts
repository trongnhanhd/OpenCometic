/**
 * Gợi ý khi gõ tên nguyên liệu, dùng chung cho mọi ô chọn (components/IngredientPick.tsx).
 * Thứ tự giống thư viện nguyên liệu: chất có trong nhiều công thức đứng trước, chất cấm chỉ hiện khi gõ đúng tên.
 * Không gọi mạng nên kiểm thử chạy thẳng bằng Node (scripts/check-ingredient-pick.mts).
 */
import { nameOrder } from './ingredient-library.ts'
import { foldName } from './ingredient-names.ts'

export type PickIngredient = {
  id: string
  name_vi: string
  name_en: string | null
  inci: string
  /** 0: chất cấm hoặc không nên dùng */
  typical_max: number | null
  /** Số công thức đang mở có dùng */
  used?: number
}
export type PickOption = { ing: PickIngredient; keys: string[]; used: number; banned: boolean }
export const MAX_SHOWN = 30

/** Hay dùng trước, bằng nhau thì theo tên, chất cấm xuống cuối */
export function byPopular<T extends PickIngredient>(list: T[]): T[] {
  const byName = nameOrder()
  const banned = (i: T) => (i.typical_max === 0 ? 1 : 0)
  return [...list].sort((a, b) => banned(a) - banned(b) || (b.used ?? 0) - (a.used ?? 0) || byName(a.name_vi, b.name_vi))
}

/** Chuẩn bị một lần cho mọi ô: xếp thứ tự, tạo khoá tìm không dấu */
export const pickOptions = (list: PickIngredient[]): PickOption[] =>
  byPopular(list).map((ing) => ({
    ing, used: ing.used ?? 0, banned: ing.typical_max === 0,
    keys: [ing.name_vi, ing.inci, ing.name_en ?? ''].filter(Boolean).map(foldName),
  }))

/** 0 trùng cả tên, 1 đầu tên, 2 đầu một từ, 3 giữa từ, null không khớp */
function fit(keys: string[], q: string): number | null {
  let best: number | null = null
  for (const k of keys) {
    for (let at = k.indexOf(q); at >= 0; at = k.indexOf(q, at + 1)) {
      const f = k === q ? 0 : at === 0 ? 1 : /[\p{L}\p{N}]/u.test(k[at - 1]) ? 3 : 2
      if (best === null || f < best) best = f
    }
  }
  return best
}

/**
 * Các dòng gợi ý. Chưa gõ gì: chất hay dùng trước, bỏ chất cấm và các chất đã có trong bản soạn (`skip`).
 * Đang gõ: tên trùng hẳn, rồi chất hay dùng, rồi chất còn lại, rồi chỗ khớp giữa từ, cuối cùng là chất cấm.
 */
export function findOptions(options: PickOption[], text: string, { exclude, skip }: { exclude?: string[]; skip?: Set<string> } = {}): PickOption[] {
  const list = exclude?.length ? options.filter((o) => !exclude.includes(o.ing.id)) : options
  const q = foldName(text)
  if (!q) return list.filter((o) => !o.banned && !skip?.has(o.ing.id)).slice(0, MAX_SHOWN)
  const groups: PickOption[][] = Array.from({ length: 7 }, () => [])
  for (const o of list) {
    const f = fit(o.keys, q)
    if (f === null) continue
    groups[f === 0 ? 0 : o.banned ? 6 : f === 3 ? 5 : o.used ? f : f + 2].push(o)
  }
  return groups.flat().slice(0, MAX_SHOWN)
}
