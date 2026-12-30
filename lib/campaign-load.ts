import type { FormulaCard } from './campaign'
import { GIFT_SLUGS } from './campaign'
import { GENTLE_PATH, gentleBySlug, gentleItems, gentleLabHref, gentleRows, gentleShape, isProGentle } from './gentle-list'
import { gentleCategory, gentleDifficulty, needsHeat } from './gentle-library'
import { mergeRows, type LabData } from './lab'
import { loadGentleLab } from './lab-load'
import { DIFFICULTY } from './labels'
import { calculateLiveFormulaSkinMatch } from './live-skin-match'
import { sharedCache } from './shared-cache'
import { QUIZ_TYPES, quizProfile } from './skin-quiz'
import { createPublicClient } from './supabase/server'
import { rowsArt } from './template-art'
import { loadTemplateIngredients } from './template-load'

/** Điểm hợp da của một công thức dịu nhẹ, chấm cùng cách với thư viện; null khi món không chấm theo da (son, tóc) hoặc chưa đọc được dữ liệu */
function skinScore(slug: string, st: string, data: LabData): number | null {
  const g = gentleBySlug(slug)
  if (!g || !data.ingredients.length) return null
  const items = mergeRows(gentleRows(g).map((r) => ({ key: r.id, ...r })), data)
  const ph = g.ph ? (g.ph[0] + g.ph[1]) / 2 : null
  return calculateLiveFormulaSkinMatch(items, quizProfile({ st, c: [], av: [], pref: [] }), { data, productType: g.productType, ph, category: gentleCategory(g) }).score
}

/** Tên và vài dữ kiện của các công thức phễu có thể đưa ra, để bước điền email nói rõ khách sắp nhận gì */
export async function loadFormulaCards(): Promise<Record<string, FormulaCard>> {
  const data = await loadGentleLab()
  return Object.fromEntries(GIFT_SLUGS.flatMap((slug) => {
    const g = gentleBySlug(slug)
    if (!g || isProGentle(g)) return []
    const scores = Object.fromEntries(QUIZ_TYPES.flatMap(({ code }) => { const n = skinScore(slug, code, data); return n == null ? [] : [[code, n]] }))
    return [[slug, { name: g.name, summary: g.summary, count: gentleItems(g).length, batch: g.batch, level: DIFFICULTY[gentleDifficulty(g)], heat: needsHeat(g), scores }]]
  }))
}

/** Đủ một công thức để hiện ngay trên trang đích; không có hoặc là Công thức Pro thì null */
export async function loadGift(slug: string, st?: string) {
  const g = gentleBySlug(slug)
  if (!g || isProGentle(g)) return null
  const items = gentleItems(g)
  const [names, ings, data] = await Promise.all([loadNames(), loadTemplateIngredients(), st ? loadGentleLab() : null])
  const art = rowsArt(gentleRows(g), ings)
  return {
    slug, name: g.name, summary: g.summary, category: g.category, href: `${GENTLE_PATH}/${g.slug}`, lab: gentleLabHref(g), shape: gentleShape(g), art, rinse: g.productType === 'rinse_off', ph: g.ph ?? null, pao: g.pao, batch: g.batch,
    level: DIFFICULTY[gentleDifficulty(g)], count: items.length, steps: g.steps, use: g.use, caution: g.caution ?? null,
    phases: g.phases.map((p) => ({ name: p.name, items: p.items.map(([id, pct, name]) => ({ id, pct, name: name ?? names[id] ?? ings[id]?.inci ?? id })) })),
    score: st && data ? skinScore(slug, st, data) : null,
  }
}
export type GiftData = NonNullable<Awaited<ReturnType<typeof loadGift>>>

const cachedNames = sharedCache(async (): Promise<Record<string, string>> => {
  const ids = [...new Set(GIFT_SLUGS.flatMap((s) => { const g = gentleBySlug(s); return g ? gentleItems(g).map((x) => x[0]) : [] }))]
  const { data, error } = await createPublicClient().from('ingredients').select('id, name_vi').in('id', ids).limit(1000)
  if (error) throw new Error(error.message)
  return Object.fromEntries(data.map((i) => [i.id, i.name_vi]))
}, ['campaign-names'], { revalidate: 3600, tags: ['ingredients'] })
const loadNames = () => cachedNames().catch((e): Record<string, string> => { console.error(e); return {} })

export type CampaignSettings = { zalo: string | null; tiktok_pixel: string | null }
const cachedSettings = sharedCache(async (): Promise<CampaignSettings> => {
  const { data, error } = await createPublicClient().from('campaign_settings').select('zalo, tiktok_pixel').maybeSingle()
  if (error) throw new Error(error.message)
  return { zalo: data?.zalo ?? null, tiktok_pixel: data?.tiktok_pixel ?? null }
}, ['campaign-settings'], { revalidate: 3600, tags: ['campaign'] })
/** Chưa đọc được thì coi như chưa cài: không hiện nút Zalo, không hỏi về quảng cáo */
export const loadCampaignSettings = () => cachedSettings().catch((e): CampaignSettings => { console.error(e); return { zalo: null, tiktok_pixel: null } })
