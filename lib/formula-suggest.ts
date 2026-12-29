/**
 * Gợi ý công thức ở Phòng pha chế theo hồ sơ da đang chọn: khung dựng riêng cho hồ sơ, công thức Pro của trang,
 * công thức dịu nhẹ, mẫu mở và công thức trong thư viện, chấm bằng đúng cách tính của thanh chỉ số hợp da.
 * Chạy trên máy chủ (app/lab/goi-y): công thức Pro chỉ gửi tỷ lệ cho thành viên Pro, người khác chỉ thấy tên và điểm.
 * Kiểm thử: scripts/check-formula-suggest.mts.
 */
import { buildWarnings, profileFit, skinScores, type LabData, type Merged, type ProductType } from './lab.ts'
import { NO_SKIN_SCORE } from './skin.ts'
import { buildSkeleton, planActives, type ProfileInput } from './skin-research.ts'

export type FormulaRow = { id: string; pct: number }
export type FormulaKind = 'own' | 'pro' | 'gentle' | 'open' | 'recipe'
/** Một công thức có thể gợi ý; `cats`: các nhóm sản phẩm của Phòng pha chế mà nó hợp */
export type SuggestSource = { kind: FormulaKind; name: string; href: string; cats: string[]; pt: ProductType; ph: number | null; rows: FormulaRow[]; pro: boolean }
export type SuggestedFormula = {
  kind: FormulaKind
  name: string
  /** trang của công thức; khung riêng thì không có */
  href: string | null
  /** điểm hợp hồ sơ da; null với tóc, môi */
  score: number | null
  /** mã vấn đề da mà công thức có chất hỗ trợ */
  helps: string[]
  /** null: công thức Pro, người xem chưa có gói */
  rows: FormulaRow[] | null
  ph: number | null
}

const OPEN_MAX = 5
const LOCKED_MAX = 2
const mid = (r: [number, number]) => Math.round(((r[0] + r[1]) / 2) * 100) / 100
/** Viết cho một nhóm người cụ thể: vẫn gợi ý được nhưng đứng sau công thức dùng chung */
const SPECIAL = /(người|mẹ|bầu|trẻ|thuốc|thợ|nghề|bệnh|sau khi|sau nặn|hình xăm)/i

/** Khung dựng riêng từ hồ sơ; chưa chọn vấn đề da thì chưa có gì để dựng riêng */
function ownFormula(p: ProfileInput): SuggestSource | null {
  if (!p.concerns.some((c) => c !== 'other')) return null
  const sk = buildSkeleton(p)
  const list = sk.phases.flatMap((x) => x.items).filter((it) => it.pct !== 'qs' || it.id === 'ing_aqua')
  const fixed = list.reduce((s, it) => s + (typeof it.pct === 'number' ? it.pct : 0), 0)
  return {
    kind: 'own', name: `${sk.baseName} dựng riêng cho hồ sơ này`, href: '', cats: ['face_care', 'skin_care'], pt: 'leave_on', ph: mid(sk.ph), pro: false,
    rows: list.map((it) => ({ id: it.id, pct: it.pct === 'qs' ? Math.round((100 - fixed) * 1000) / 1000 : it.pct })),
  }
}

export function suggestFormulas(sources: SuggestSource[], o: { data: LabData; profile: ProfileInput; pt: ProductType; category: string; isPro: boolean }): SuggestedFormula[] {
  const { data, profile, pt, category } = o
  const byId = new Map(data.ingredients.map((i) => [i.id, i]))
  const wanted = new Set(planActives(profile).items.map((i) => i.active.id))
  const scored = !NO_SKIN_SCORE.includes(category)
  const own = ownFormula(profile)
  const found = [...(own ? [own] : []), ...sources].flatMap((f) => {
    if (f.pt !== pt || (category !== 'other' && !f.cats.includes(category)) || !f.rows.length) return []
    const items = f.rows.flatMap((r): Merged[] => { const ing = byId.get(r.id); return ing && r.pct > 0 ? [{ ing, pct: r.pct }] : [] })
    // Thiếu một chất trong thư viện là công thức không còn đủ
    if (items.length !== f.rows.length) return []
    const scores = skinScores(items, data, pt, f.ph)
    const fit = profileFit(items, scores, data, profile)
    if (!fit || fit.conflicts.length || (scored && fit.score < 50)) return []
    if (buildWarnings({ items, data, pt, ph: f.ph, profile, fit, scores }).some((w) => w.severity === 'critical' || w.severity === 'serious')) return []
    const rank = fit.score + 2 * Math.min(3, items.filter((x) => wanted.has(x.ing.id)).length) + (f.kind === 'pro' ? 2 : 0) - (SPECIAL.test(f.name) ? 8 : 0)
    return [{ f, fit, rank }]
  }).sort((a, b) => Number(b.f.kind === 'own') - Number(a.f.kind === 'own') || b.rank - a.rank || a.f.name.localeCompare(b.f.name, 'vi'))

  const locked = (x: (typeof found)[number]) => x.f.pro && !o.isPro
  const usable = found.filter((x) => !locked(x)).slice(0, OPEN_MAX)
  // Hai công thức dùng được ngay đứng trước, rồi mới tới công thức Pro còn khoá
  return [...usable.slice(0, 2), ...found.filter(locked).slice(0, LOCKED_MAX), ...usable.slice(2)].map((x) => ({
    kind: x.f.kind, name: x.f.name, href: x.f.href || null, score: scored ? x.fit.score : null, helps: scored ? x.fit.matched : [],
    rows: locked(x) ? null : x.f.rows, ph: locked(x) ? null : x.f.ph,
  }))
}
