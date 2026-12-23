import { decodeRows } from './lab'

/** Giỏ đi chợ nằm trên đường dẫn: r= công thức, i= nguyên liệu lẻ, d= bản nháp. b=1 đánh dấu giỏ đã gộp với giỏ đang nhớ. */
export const MAX_RECIPES = 8
export const MAX_ITEMS = 30
export const BASKET_COOKIE = 'basket'
export const RECIPE_STEPS = [30, 50, 100, 200, 250, 500, 1000]
export const ITEM_STEPS = [5, 10, 20, 30, 50, 100, 200, 250, 500, 1000]

export type Pick = { key: string; g: number }
/** Bản nháp chưa đăng (từ khay nguyên liệu hoặc Phòng pha chế): chuỗi f= của /lab, khối lượng mẻ và tên. */
export type Draft = { f: string; g: number; name: string }
export type Basket = { recipes: Pick[]; items: Pick[]; draft: Draft | null; own: boolean }
export type BasketParams = Record<string, string | string[] | undefined>

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)
const many = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? [v] : [])
const SLUG = /^[a-z0-9-]{1,120}$/
const ING = /^[a-z0-9_]{1,100}$/

export function grams(raw: string | undefined, fallback: number): number {
  const g = Number(String(raw ?? '').replace(',', '.'))
  return Number.isFinite(g) && g >= 1 && g <= 100000 ? Math.round(g) : fallback
}

function picks(list: string[], ok: RegExp, max: number, fallback: number): Pick[] {
  const out: Pick[] = []
  for (const v of list) {
    const [key, g] = v.split(':')
    if (!ok.test(key ?? '') || out.some((p) => p.key === key)) continue
    out.push({ key, g: grams(g, fallback) })
    if (out.length >= max) break
  }
  return out
}

function parseDraft(d?: string, dg?: string, dn?: string): Draft | null {
  const rows = decodeRows(d).filter((r) => r.pct > 0)
  if (!rows.length) return null
  return {
    f: rows.map((r) => `${r.id.replace(/^ing_/, '')}:${Math.round(r.pct * 1000) / 1000}`).join(','),
    g: grams(dg, 100),
    name: String(dn ?? '').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Bản nháp công thức',
  }
}

export function parseBasket(sp: BasketParams): Basket {
  return {
    recipes: picks(many(sp.r), SLUG, MAX_RECIPES, 100),
    items: picks(many(sp.i).map((x) => x.replace(/^ing_/, '')), ING, MAX_ITEMS, 50),
    draft: parseDraft(one(sp.d), one(sp.dg), one(sp.dn)),
    own: one(sp.own) !== '0',
  }
}

/** Thêm hoặc đổi khối lượng, giữ nguyên thứ tự; đầy giỏ thì giữ các mục cũ. */
export function setPick(list: Pick[], p: Pick, max: number): Pick[] {
  if (list.some((x) => x.key === p.key)) return list.map((x) => (x.key === p.key ? p : x))
  return list.length < max ? [...list, p] : list
}

export function mergeBasket(base: Basket, add: Basket): Basket {
  return {
    recipes: add.recipes.reduce((l, p) => setPick(l, p, MAX_RECIPES), base.recipes),
    items: add.items.reduce((l, p) => setPick(l, p, MAX_ITEMS), base.items),
    draft: add.draft ?? base.draft,
    own: add.own,
  }
}

export function basketQuery(b: Basket): string {
  const u = new URLSearchParams({ b: '1' })
  for (const p of b.recipes) u.append('r', `${p.key}:${p.g}`)
  for (const p of b.items) u.append('i', `${p.key}:${p.g}`)
  if (b.draft) {
    u.set('d', b.draft.f)
    u.set('dg', String(b.draft.g))
    u.set('dn', b.draft.name)
  }
  if (!b.own) u.set('own', '0')
  return u.toString().replace(/%3A/g, ':').replace(/%2C/g, ',')
}
export const basketHref = (b: Basket) => `/shopping?${basketQuery(b)}`

/** Đọc giỏ đang nhớ trong cookie */
export function basketFromQuery(q: string | undefined): Basket {
  const u = new URLSearchParams(q ?? '')
  const all = (k: string) => u.getAll(k)
  return parseBasket({ r: all('r'), i: all('i'), d: u.get('d') ?? undefined, dg: u.get('dg') ?? undefined, dn: u.get('dn') ?? undefined, own: u.get('own') ?? undefined })
}
