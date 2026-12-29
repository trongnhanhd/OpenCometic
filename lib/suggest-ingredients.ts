/**
 * "Trang gợi ý" ở bước Thành phần: tìm các mẫu công thức gần với sản phẩm đang soạn (nhóm, tên, chất đã thêm)
 * rồi đưa ra nguyên liệu các mẫu đó hay dùng mà công thức chưa có, kèm tỷ lệ của mẫu.
 * Chất trái yêu cầu, vượt quy định hoặc không còn chỗ trong 100% thì không gợi ý.
 * Hàm thuần, chạy trên trình duyệt; kiểm thử ở scripts/check-suggest-ingredients.mts.
 */
import { breaksRule, checkLegal, findCandidates, legalMax, legalState, skinFit, startPct, tidy, type Brief, type DesignIng, type LegalLimit } from './design.ts'
import { foldName } from './ingredient-names.ts'
import { WATER } from './qs.ts'

/** Mẫu công thức rút gọn: [tên, loại, lưu trên da 0/1, có nước 0/1, thành phần không kể nước] */
export type Sample = [string, string, 0 | 1, 0 | 1, [string, number][]]

/** Nhóm của trình soạn ứng với loại mẫu nào; nhóm "Khác" không giới hạn */
const FITS: Record<string, string[]> = {
  lip_care: ['moi'],
  body_care: ['duong-the', 'lam-sach', 'massage', 'bao-ve'],
  skin_care: ['duong-mat', 'duong-the', 'lam-sach', 'bao-ve'],
  face_care: ['duong-mat', 'lam-sach'],
  hair_care: ['toc'],
}
/** Chữ có ở quá nhiều tên nên không nói lên loại sản phẩm */
const COMMON = new Set(['cho', 'da', 'va', 'khong', 'nguoi', 'cong', 'thuc', 'moi', 'cua', 'tu', 'lam', 'sau', 'khi', 'duong', 'mau', 'nhe', 'goc'])
/** "môi" bỏ dấu trùng với "mới" nên xét trước khi bỏ dấu; "da dầu" là loại da, không phải dầu */
const words = (s: string) => new Set([
  ...foldName(s).replace(/\bda dau\b/g, 'dadau').split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !COMMON.has(w)),
  ...(/(^|[^\p{L}])môi(?!\p{L})/iu.test(s.normalize('NFC')) ? ['môi'] : []),
])
/** Chất phụ trợ: mẫu nào cũng có nên nhường chỗ cho chất làm nên sản phẩm */
const HELPERS = ['preservative_booster', 'ph_adjuster', 'antioxidant']
/** Số mẫu gần nhất được tính */
const NEAR = 10

export type Suggestion = { ing: DesignIng; pct: number; /** chức năng công thức đang thiếu mà chất này bù được */ need: string | null; /** số mẫu gần giống có dùng */ seen: number; why: string }
export type PageSuggestions = { list: Suggestion[]; /** tên các mẫu làm căn cứ, gần nhất trước */ from: string[] }

export function suggestIngredients(o: {
  samples: Sample[]
  title: string
  category: string
  brief: Brief
  /** nước hay khan, từ formulaBase */
  base: 'water' | 'dry' | 'unsure'
  items: { ing: DesignIng; pct: number }[]
  /** % còn trống, không tính dòng tự bù */
  room: number
  library: Map<string, DesignIng>
  limits: Map<string, LegalLimit[]>
  prices: Map<string, number>
  owned: Set<string>
  /** vai trò còn thiếu, từ missingRoles */
  missing: { fn: string; why: string }[]
  /** thêm chất này có sinh cảnh báo phối hợp không */
  clash: (ing: DesignIng, pct: number) => boolean
  max?: number
}): PageSuggestions {
  const max = o.max ?? 6
  const used = new Set(o.items.map((i) => i.ing.id))
  const mine = [...used].filter((id) => id !== WATER)
  const title = words(o.title)
  const leave = o.brief.kind === 'leave_on' ? 1 : 0
  const cats = FITS[o.category]

  const ranked = o.samples.flatMap((s) => {
    const [name, cat, keep, water, rows] = s
    if (keep !== leave || (o.base === 'water' && !water) || (o.base === 'dry' && water)) return []
    if (cats && !cats.includes(cat)) return []
    const shared = [...words(name)].filter((w) => title.has(w)).length
    const have = rows.filter(([id]) => used.has(id)).length
    // Tên nói rõ loại sản phẩm nhất, rồi tới các chất đã chọn; nhóm chính của loại đứng trước nhóm phụ
    const w = 1 + (cats?.[0] === cat ? 0.5 : 0) + 3 * (title.size ? shared / title.size : 0) + 3 * (mine.length ? have / (mine.length + rows.length - have) : 0)
    return [{ s, w }]
  }).sort((a, b) => b.w - a.w).slice(0, NEAR)
  // Đã rõ là sản phẩm gì thì bỏ các mẫu kém giống hẳn, vẫn giữ vài mẫu để có cái so
  const near = ranked.filter((x, i) => i < 4 || x.w >= ranked[0].w / 2)
  if (!near.length) return { list: [], from: [] }

  const votes = new Map<string, { w: number; pcts: number[] }>()
  for (const { s, w } of near) {
    for (const [id, pct] of s[4]) {
      const v = votes.get(id) ?? { w: 0, pcts: [] }
      v.w += w
      v.pcts.push(pct)
      votes.set(id, v)
    }
  }
  const all = near.reduce((n, x) => n + x.w, 0)

  /** Tỷ lệ dùng được, null nếu không nên gợi ý */
  const dose = (ing: DesignIng, want: number): number | null => {
    if (used.has(ing.id) || ing.id === WATER || ing.max === 0 || breaksRule(ing, o.brief.avoid)) return null
    const { kind, areas, form } = o.brief
    const cap = legalMax(checkLegal(ing, 0, kind, areas, o.limits, form))
    const pct = startPct(ing, cap, want)
    const hits = checkLegal(ing, pct, kind, areas, o.limits, form)
    if (!(pct > 0) || pct > o.room + 1e-9 || legalState(hits) === 'fail' || hits.some((h) => h.status === 'not_listed')) return null
    return o.clash(ing, pct) ? null : pct
  }
  const lacks = (ing: DesignIng) => o.missing.find((m) => ing.functions.includes(m.fn))

  const found = [...votes].flatMap(([id, v]) => {
    const ing = o.library.get(id)
    if (!ing) return []
    const mid = [...v.pcts].sort((a, b) => a - b)[Math.floor((v.pcts.length - 1) / 2)]
    const pct = dose(ing, tidy(mid))
    if (pct === null) return []
    return [{ ing, pct, seen: v.pcts.length, score: (v.w / all) * (HELPERS.includes(ing.functions[0]) ? 0.5 : 1) * (0.5 + (skinFit(ing, o.brief.skin) ?? 55) / 100) }]
  }).sort((a, b) => b.score - a.score || a.ing.name.localeCompare(b.ing.name, 'vi'))

  const out: Suggestion[] = []
  const taken = (id: string) => out.some((x) => x.ing.id === id)
  // Mỗi vai trò còn thiếu một chất, theo cách chọn của bảng so sánh (đủ phổ kháng khuẩn, đúng pha), ưu tiên chất các mẫu gần giống đã dùng
  for (const m of o.missing) {
    if (out.length >= max) break
    if (out.some((x) => x.ing.functions.includes(m.fn))) continue
    const pool = findCandidates({ fn: m.fn, ings: [...o.library.values()], brief: o.brief, limits: o.limits, prices: o.prices, owned: o.owned, used, phase: m.fn === 'thickener' && o.base === 'water' ? 'water' : null })
    // Chất bảo quản: chỉ xét chất chống được mọi vi sinh còn hở như chất đứng đầu bảng so sánh, trong đó lấy chất các mẫu hay dùng
    const full = (i: DesignIng) => m.fn !== 'preservative' || (pool[0]?.ing.covers ?? []).every((g) => i.covers?.includes(g))
    const hit = found.find((f) => f.ing.functions[0] === m.fn && !taken(f.ing.id) && full(f.ing)) ?? pool.flatMap((c) => {
      const pct = dose(c.ing, c.pct)
      return pct === null || taken(c.ing.id) ? [] : [{ ing: c.ing, pct, seen: votes.get(c.ing.id)?.pcts.length ?? 0 }]
    })[0]
    if (hit) out.push({ ing: hit.ing, pct: hit.pct, seen: hit.seen, need: m.fn, why: m.why })
  }
  // Đã đủ bảo quản thì không mời thêm chất bảo quản
  const kept = o.items.some((i) => i.ing.functions.includes('preservative'))
  // Vòng đầu mỗi chức năng một chất để đủ bộ khung, vòng sau mới thêm chất thứ hai; vai trò đang thiếu đã có một chất ở trên
  for (const each of [1, 2]) {
    for (const f of found) {
      if (out.length >= max) break
      const main = f.ing.functions[0]
      if (taken(f.ing.id) || (kept && main === 'preservative') || lacks(f.ing)?.fn === main || out.filter((x) => x.ing.functions[0] === main).length >= each) continue
      out.push({ ing: f.ing, pct: f.pct, seen: f.seen, need: null, why: `${f.seen}/${near.length} mẫu có dùng` })
    }
  }
  return { list: out, from: near.map((x) => x.s[0]) }
}
