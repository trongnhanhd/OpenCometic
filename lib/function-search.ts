/**
 * Ô tìm của thư viện nguyên liệu hiểu cả chức năng: gõ "Dưỡng ẩm" thì ra các chất giữ ẩm.
 * Không gọi mạng nên kiểm thử chạy thẳng bằng Node (scripts/check-function-search.mts).
 */
import { FUNCTION_EN } from './en.ts'
import { foldName } from './ingredient-names.ts'
import { COSING_FN, SPOKEN_FN } from './propose-suggest.ts'

const PHRASES = new Map([...Object.entries(FUNCTION_EN).map(([code, label]) => [foldName(label), code] as const), ...SPOKEN_FN])
/** Cách nói rộng hơn chức năng ghi trong thư viện → vấn đề da (CONCERN): vẫn mở nhóm gần nhất nhưng trang phải nói rõ */
const LOOSE: Record<string, string> = { 'tri mun': 'acne', 'chong lao hoa': 'aging' }
const BEFORE = /^(?:(?:cac|nhung|chat|hoat chat|thanh phan|nguyen lieu|chuc nang|cong dung|co tac dung|giup|de) )+/
const AFTER = / (?:cho (?:da|toc)|da)$/
/** Gõ dở từ ngần này chữ thì đoán, nếu chỉ hợp đúng một chức năng */
const PREFIX_MIN = 4

export type FnMatch = { fn: string; /** Nhóm gần nhất, không đúng hẳn ý người gõ */ loose: boolean; /** vấn đề da người tìm nói tới */ concern: string | null }
const match = (fn: string, phrase: string): FnMatch => ({ fn, loose: phrase in LOOSE, concern: LOOSE[phrase] ?? null })

/** Từ khoá là một chức năng? Không phân biệt hoa thường và dấu. `partial`: nhận cả khi mới gõ dở, dùng khi tìm theo tên không ra gì */
export function fnOfQuery(q: string, partial = false): FnMatch | null {
  const full = foldName(q)
  const bare = full.replace(BEFORE, '')
  for (const t of [full, bare, bare.replace(AFTER, '')]) {
    const fn = PHRASES.get(t)
    if (fn) return match(fn, t)
  }
  if (!partial || bare.length < PREFIX_MIN) return null
  const hits = new Map([...PHRASES].filter(([p]) => p.startsWith(bare)).map(([p, fn]) => [fn, p]))
  if (hits.size !== 1) return null
  const [[fn, phrase]] = hits
  return match(fn, phrase)
}

/** Trong các chức năng `fns`, những cái mà chức năng CosIng của chất đáp ứng */
export const extraFns = (fns: string[], cosing: string[]) => fns.filter((f) => COSING_FN[f]?.some((c) => cosing.includes(c)))

type Row = { id: string; functions: string[]; typical_use_max: number | null }
/** Gộp kết quả theo tên với các chất có chức năng `fn`. Chất cấm chỉ hiện khi khớp theo tên, để không lẫn vào gợi ý theo công dụng */
export function mergeByFn<T extends Row>(byName: T[], library: T[], fn: string): { rows: T[]; hits: number } {
  const names = new Set(byName.map((i) => i.id))
  const found = library.filter((i) => i.functions.includes(fn) && !(i.typical_use_max !== null && Number(i.typical_use_max) === 0))
  return { rows: [...byName, ...found.filter((i) => !names.has(i.id))], hits: found.length }
}
