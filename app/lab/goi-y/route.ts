import { NextResponse } from 'next/server'
import { suggestFormulas } from '@/lib/formula-suggest'
import { loadSuggestSources } from '@/lib/formula-suggest-load'
import { CATEGORY, SKIN_TYPE } from '@/lib/labels'
import { loadLabData } from '@/lib/lab-load'
import type { ProfileInput } from '@/lib/skin-research'
import { getViewer } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

const text = (v: unknown, max = 200) => (typeof v === 'string' && v ? v.slice(0, max) : null)
const codes = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.length <= 40).slice(0, 40) : [])

/** Công thức gợi ý cho hồ sơ da đang chọn ở Phòng pha chế. Hồ sơ gửi trong thân yêu cầu, chỉ dùng để tính rồi bỏ. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null) as { profile?: Record<string, unknown>; pt?: unknown; category?: unknown } | null
  const p = body?.profile
  const skin = text(p?.skin_type)
  const category = text(body?.category)
  if (!p || !skin || !Object.hasOwn(SKIN_TYPE, skin) || !category || !Object.hasOwn(CATEGORY, category))
    return NextResponse.json({ error: 'Thiếu hồ sơ da hoặc nhóm sản phẩm' }, { status: 400 })
  const profile: ProfileInput = {
    skin_type: skin, sensitivity: text(p.sensitivity) ?? 'low', concerns: codes(p.concerns), preferences: codes(p.preferences), avoid_ingredients: codes(p.avoid_ingredients),
    allergies: text(p.allergies, 500), pregnant_or_nursing: p.pregnant_or_nursing === true, age_group: text(p.age_group), climate_zone: text(p.climate_zone), sun_exposure: text(p.sun_exposure),
  }
  // Công thức mở của thư viện chỉ gợi ý cho người đã đồng ý quy tắc cộng đồng
  const [{ isPremium, agreed }, data, sources] = await Promise.all([getViewer(), loadLabData(), loadSuggestSources()])
  if (!data.ingredients.length) return NextResponse.json({ error: 'Không đọc được thư viện nguyên liệu' }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
  const list = suggestFormulas(agreed ? sources : sources.filter((s) => s.kind !== 'recipe'), { data, profile, pt: body.pt === 'rinse_off' ? 'rinse_off' : 'leave_on', category, isPro: isPremium })
  return NextResponse.json(list, { headers: { 'Cache-Control': 'private, no-store' } })
}
