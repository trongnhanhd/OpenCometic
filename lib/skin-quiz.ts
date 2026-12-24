/**
 * Bộ chọn làn da 3 bước ở /skin-match: loại da, tối đa 3 mục tiêu, chất loại trừ.
 * Khách: lựa chọn nằm trong URL và lưu trên trình duyệt. Thành viên: ghi vào hồ sơ da (mergeQuiz).
 * File này không import gì từ React để kiểm thử chạy thẳng bằng Node (scripts/check-skin-quiz.mts).
 */
import type { ProfileInput } from './skin-research.ts'
import { AVOID, CLIMATE_ZONE, PREFERENCE_AVOID, SENSITIVITY, SKIN_TYPE } from './labels.ts'

export const QUIZ_TYPES = [
  { code: 'oily', hint: 'Bóng dầu cả mặt sau vài giờ, lỗ chân lông to' },
  { code: 'dry', hint: 'Căng, sần hoặc bong vảy, hiếm khi bóng dầu' },
  { code: 'combination', hint: 'Trán, mũi, cằm bóng dầu, hai má khô hoặc thường' },
  { code: 'normal', hint: 'Không khô, không bóng, ít khi nổi mụn' },
  { code: 'sensitive', hint: 'Dễ đỏ, châm chích hoặc ngứa khi đổi sản phẩm' },
] as const

export const MAX_GOALS = 3
/** Mỗi mục tiêu gom vài vấn đề da của hồ sơ; `code` là mã được ghi khi chọn mới */
export const GOALS = [
  { code: 'acne', label: 'Giảm mụn, bít tắc', covers: ['acne', 'blackheads'] },
  { code: 'dark_spots', label: 'Dưỡng sáng, mờ thâm', covers: ['dark_spots', 'dullness'] },
  { code: 'redness', label: 'Phục hồi, làm dịu', covers: ['redness', 'eczema_prone'] },
  { code: 'dehydration', label: 'Cấp ẩm sâu', covers: ['dehydration'] },
  { code: 'aging', label: 'Chống lão hoá', covers: ['aging'] },
] as const

/** Ba loại trừ của bước 3. `field` là tên tham số trên URL: av = chất cần tránh, pref = ưu tiên */
export const EXCLUDES = [
  { field: 'av', code: 'fragrance', label: 'Không hương liệu, tinh dầu' },
  { field: 'av', code: 'drying_alcohol', label: 'Không cồn khô' },
  { field: 'pref', code: 'vegan', label: 'Không nguồn gốc động vật' },
] as const

/** Hộp chọn nhanh trên thẻ công thức: ngoài loại da chỉ hỏi những điều đổi điểm nhiều nhất */
export const QUICK_NOTES = [{ field: 'c', code: 'acne', label: 'Đang có mụn' }, ...EXCLUDES] as const

export type Quiz = { st: string; c: string[]; av: string[]; pref: string[]; sens?: string; cz?: string; avt?: string }
type Saved = { skin_type: string; concerns: string[]; avoid_ingredients?: string[] | null; preferences: string[] }

export const goalsOf = (concerns: string[]) => GOALS.filter((g) => g.covers.some((c) => concerns.includes(c))).map((g) => g.code as string)

const list = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])

/** Làm sạch lựa chọn đến từ form, URL hoặc bộ nhớ trình duyệt; null nếu chưa có loại da hợp lệ */
export function cleanQuiz(x: unknown): Quiz | null {
  const q = (x ?? {}) as Record<string, unknown>
  const st = typeof q.st === 'string' && Object.hasOwn(SKIN_TYPE, q.st) ? q.st : null
  if (!st) return null
  const pick = (v: unknown, allowed: Record<string, unknown>) => (typeof v === 'string' && Object.hasOwn(allowed, v) ? v : undefined)
  const avt = typeof q.avt === 'string' ? q.avt.trim().slice(0, 300) : ''
  return {
    st,
    c: GOALS.map((g) => g.code as string).filter((c) => list(q.c).includes(c)).slice(0, MAX_GOALS),
    av: Object.keys(AVOID).filter((c) => list(q.av).includes(c)),
    pref: list(q.pref).includes('vegan') ? ['vegan'] : [],
    ...(pick(q.sens, SENSITIVITY) && { sens: q.sens as string }),
    ...(pick(q.cz, CLIMATE_ZONE) && { cz: q.cz as string }),
    ...(avt && { avt }),
  }
}

export function quizQuery(q: Quiz): string {
  const s = new URLSearchParams({ st: q.st })
  for (const k of ['c', 'av', 'pref'] as const) for (const v of q[k]) s.append(k, v)
  for (const k of ['sens', 'cz', 'avt'] as const) if (q[k]) s.set(k, q[k]!)
  return s.toString()
}

/**
 * Ghi lựa chọn vào hồ sơ đang có mà không làm mất phần bộ chọn không hỏi tới: vấn đề da khác (lỗ chân lông, nắng…),
 * chất cần tránh khác (dị ứng hạt, đậu nành…) và ưu tiên kết cấu.
 */
export function mergeQuiz(old: Saved | null, q: Quiz): Required<Saved> & { avoid_ingredients: string[] } {
  const had = old?.concerns ?? []
  const grouped: string[] = GOALS.flatMap((g) => g.covers)
  const concerns = [
    ...GOALS.filter((g) => q.c.includes(g.code)).flatMap((g) => {
      const kept = g.covers.filter((c) => had.includes(c))
      return kept.length ? kept : [g.code]
    }),
    ...had.filter((c) => !grouped.includes(c)),
  ]
  const asked: string[] = EXCLUDES.filter((e) => e.field === 'av').map((e) => e.code)
  const oldPrefs = old?.preferences ?? []
  const oldAvoid = [...(old?.avoid_ingredients ?? []), ...oldPrefs.flatMap((x) => PREFERENCE_AVOID[x] ?? [])]
  const avoid = [...new Set([...oldAvoid.filter((c) => !asked.includes(c)), ...q.av])]
  return {
    skin_type: q.st,
    concerns,
    avoid_ingredients: avoid,
    preferences: [
      ...oldPrefs.filter((x) => x !== 'vegan' && !PREFERENCE_AVOID[x]),
      ...(q.pref.includes('vegan') ? ['vegan'] : []),
      // Ba ưu tiên cũ luôn đi theo chất cần tránh tương ứng
      ...Object.keys(PREFERENCE_AVOID).filter((k) => avoid.includes(PREFERENCE_AVOID[k])),
    ],
  }
}

/** Lựa chọn của bộ chọn thành hồ sơ để chấm điểm */
export const quizProfile = (q: Quiz): ProfileInput => ({
  skin_type: q.st, sensitivity: q.sens ?? 'low', concerns: q.c, preferences: q.pref, avoid_ingredients: q.av, allergies: q.avt ?? null,
  pregnant_or_nursing: false, age_group: null, climate_zone: q.cz ?? null, sun_exposure: null,
})

const KEY = 'oc-skin'
/** Cùng lựa chọn đó ở dạng cookie, để máy chủ vẽ sẵn huy hiệu hợp da trên thẻ công thức */
export const SKIN_COOKIE = KEY
export const SKIN_STORAGE = KEY
export function quizFromCookie(v: string | undefined): Quiz | null {
  if (!v) return null
  try {
    return cleanQuiz(JSON.parse(v.startsWith('%') ? decodeURIComponent(v) : v))
  } catch {
    return null
  }
}

export function rememberQuiz(q: Quiz | null) {
  document.cookie = `${SKIN_COOKIE}=${q ? encodeURIComponent(JSON.stringify(q)) : ''}; path=/; max-age=${q ? 31536000 : 0}; samesite=lax${location.protocol === 'https:' ? '; secure' : ''}`
  try {
    if (q) localStorage.setItem(KEY, JSON.stringify(q))
    else localStorage.removeItem(KEY)
  } catch { /* chế độ riêng tư hoặc hết chỗ */ }
  window.dispatchEvent(new CustomEvent(QUIZ_EVENT, { detail: q }))
}
/** Phát ra mỗi khi lựa chọn trên trình duyệt đổi, để SkinProfileProvider cập nhật mọi huy hiệu đang hiện */
export const QUIZ_EVENT = 'oc-skin-change'
export function recallQuiz(): Quiz | null {
  try {
    return cleanQuiz(JSON.parse(localStorage.getItem(KEY) ?? 'null'))
  } catch {
    return null
  }
}
