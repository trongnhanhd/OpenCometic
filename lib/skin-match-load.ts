import { SKIN_PROFILE_COLUMNS, type SkinProfile } from '@/components/SkinProfileFields'
import { loadFeedbackInsight } from './feedback-insight'
import { judgeRow, type Match } from './ingredient-match'
import { AVOID, CLIMATE_ZONE, CONCERN, PREFERENCE, SENSITIVITY, SKIN_TYPE, label } from './labels'
import { loadLabData } from './lab-load'
import { avoidCodes, rankIngredients } from './skin-rank'
import type { ProfileInput } from './skin-research'
import { getAuth, getViewer } from './supabase/server'

export type SkinParams = { hs?: string; st?: string; sens?: string; c?: string | string[]; pref?: string | string[]; cz?: string; av?: string | string[]; avt?: string }
export const arr = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? [v] : [])

/** Làn da chọn tay trên địa chỉ trang (st=…); null khi chưa chọn loại da nào */
export function manualProfile(sp: SkinParams): ProfileInput | null {
  if (!Object.hasOwn(SKIN_TYPE, sp.st ?? '')) return null
  return {
    skin_type: sp.st!,
    sensitivity: Object.hasOwn(SENSITIVITY, sp.sens ?? '') ? sp.sens! : 'low',
    concerns: arr(sp.c).filter((c) => Object.hasOwn(CONCERN, c)),
    preferences: arr(sp.pref).filter((x) => Object.hasOwn(PREFERENCE, x)),
    avoid_ingredients: arr(sp.av).filter((c) => Object.hasOwn(AVOID, c)),
    allergies: sp.avt?.trim().slice(0, 300) || null, pregnant_or_nursing: false, age_group: null,
    climate_zone: Object.hasOwn(CLIMATE_ZONE, sp.cz ?? '') ? sp.cz! : null, sun_exposure: null,
  }
}

/** Làn da đang xem: chọn trên URL (st=…), hồ sơ đã lưu (hs=… hoặc hồ sơ mặc định), hoặc null khi chưa biết gì */
export async function loadSkin(sp: SkinParams) {
  const { supabase, userId } = await getAuth()
  const [viewer, data, profRes] = await Promise.all([
    getViewer(),
    loadLabData(),
    userId ? supabase.from('skin_profiles').select(SKIN_PROFILE_COLUMNS).order('is_default', { ascending: false }).order('updated_at', { ascending: false }) : null,
  ])
  const { isPremium } = viewer
  const profiles = (profRes?.data ?? []) as SkinProfile[]
  const manual = manualProfile(sp)
  const saved = manual ? null : profiles.find((x) => x.id === sp.hs) ?? profiles[0] ?? null
  const p: ProfileInput | null = saved ?? manual
  const fb = saved ? await loadFeedbackInsight(supabase, saved.id, data.ingredients, data.traits) : null
  const fbMap = fb && isPremium ? new Map(fb.ingredients.map((x) => [x.id, x])) : undefined
  const ingOf = new Map(data.ingredients.map((i) => [i.id, i]))

  /** Xếp hạng một nhóm; null khi cơ sở dữ liệu báo lỗi. `more`: có thể còn nữa */
  const rank = async (filter: string | null, limit: number, worst = false): Promise<{ items: Match[]; more: boolean } | null> => {
    if (!p) return null
    const rows = await rankIngredients(supabase, p, { filter, limit, worst })
    if (!rows) return null
    const items = rows.flatMap((x) => { const ing = ingOf.get(x.ingredient_id); return ing ? [judgeRow(x, ing, p, fbMap)] : [] })
      .filter((m) => (worst ? m.tier === 'avoid' || m.tier === 'maybe' : m.tier !== 'avoid'))
      .sort((x, y) => (worst ? x.score - y.score : y.score - x.score))
    return { items, more: rows.length >= limit }
  }
  const avoiding = p ? [
    ...avoidCodes(p).map((c) => AVOID[c]?.label ?? c),
    ...(p.preferences.includes('vegan') ? ['Nguồn gốc động vật'] : []),
    ...(p.allergies ?? '').split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean),
  ] : []
  const who = saved ? `hồ sơ “${saved.name}”` : p ? `${label(SKIN_TYPE, p.skin_type).toLowerCase()}, ${label(SENSITIVITY, p.sensitivity).toLowerCase()}` : ''
  return { ...viewer, data, profiles, saved, manual: !!manual, p, fb, rank, avoiding, who }
}

/** Phần mô tả làn da của URL, bỏ các tham số chỉ để xem (nhóm, chiều, số lượng) */
export function skinQuery(sp: SkinParams): URLSearchParams {
  const q = new URLSearchParams()
  for (const k of ['hs', 'st', 'sens', 'c', 'pref', 'cz', 'av', 'avt'] as const) for (const v of arr(sp[k])) q.append(k, v)
  return q
}
