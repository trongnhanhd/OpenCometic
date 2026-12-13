import type { Metadata } from 'next'
import { getViewer } from '@/lib/supabase/server'
import { decodeRows, type LabData, type LabIngredient, type LabLimit, type ProductType } from '@/lib/lab'
import { SKIN_PROFILE_COLUMNS, type SkinProfile } from '@/components/SkinProfileFields'
import FormulaLab, { type LabProfile } from '@/components/lab/FormulaLab'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Phòng pha chế theo hồ sơ da',
  description: 'Thử tỷ lệ nguyên liệu và xem ngay điểm hợp da, biểu đồ đặc tính, liều hoạt chất, cửa sổ pH và cảnh báo theo hồ sơ da của bạn.',
}

type SP = { f?: string; pt?: string; ph?: string; hs?: string; recipe?: string }

export default async function LabPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const { supabase, user } = await getViewer()

  const [traits, weights, concernTraits, ingTraits, ings, limits, profiles, recipe] = await Promise.all([
    supabase.from('skin_traits').select('code, name_vi, ref_pct, rinse_off_full'),
    supabase.from('skin_trait_weights').select('trait, skin_type, weight'),
    supabase.from('skin_concern_traits').select('concern, trait'),
    supabase.from('ingredient_skin_traits').select('ingredient_id, traits, full_pct, comedogenic'),
    supabase.from('ingredients').select('id, name_vi, name_en, inci_name, functions, allergens, is_vegan, phase_hint, typical_use_min, typical_use_max').eq('status', 'approved'),
    supabase.from('regulatory_limits').select('ingredient_id, product_type, max_pct, acid_factor, ref').eq('jurisdiction', 'EU'),
    user ? supabase.from('skin_profiles').select(SKIN_PROFILE_COLUMNS).order('is_default', { ascending: false }).order('updated_at', { ascending: false }) : null,
    sp.recipe
      ? supabase.from('recipes').select('title_vi, product_type, ph_min, ph_max, recipe_items(ingredient_id, percentage)').eq('slug', sp.recipe).maybeSingle()
      : null,
  ])

  const tmap = new Map((ingTraits.data ?? []).map((t) => [t.ingredient_id as string, t]))
  const w: LabData['weights'] = {}
  for (const x of weights.data ?? []) (w[x.trait as string] ??= {})[x.skin_type as string] = Number(x.weight)
  const ct: LabData['concernTraits'] = {}
  for (const x of concernTraits.data ?? []) (ct[x.concern as string] ??= []).push(x.trait as string)

  const data: LabData = {
    traits: (traits.data ?? []).map((t) => ({ code: t.code, name_vi: t.name_vi, ref_pct: Number(t.ref_pct), rinse_off_full: !!t.rinse_off_full })),
    weights: w,
    concernTraits: ct,
    ingredients: (ings.data ?? []).map((i): LabIngredient => {
      const t = tmap.get(i.id)
      return {
        id: i.id,
        name_vi: i.name_vi,
        name_en: i.name_en,
        inci: i.inci_name,
        functions: i.functions ?? [],
        allergens: i.allergens ?? [],
        is_vegan: i.is_vegan !== false,
        phase_hint: i.phase_hint,
        typical_min: i.typical_use_min == null ? null : Number(i.typical_use_min),
        typical_max: i.typical_use_max == null ? null : Number(i.typical_use_max),
        traits: t ? ((t.traits as string[]) ?? []) : null,
        full_pct: t?.full_pct == null ? null : Number(t.full_pct),
        comedogenic: t?.comedogenic == null ? 0 : Number(t.comedogenic),
      }
    }),
    limits: (limits.data ?? []).map((l): LabLimit => ({ ...l, max_pct: Number(l.max_pct), acid_factor: Number(l.acid_factor) })),
  }

  const known = new Set(data.ingredients.map((i) => i.id))
  let rows = decodeRows(sp.f).filter((r) => known.has(r.id))
  let pt: ProductType = sp.pt === 'rinse_off' ? 'rinse_off' : 'leave_on'
  let ph = sp.ph != null && sp.ph !== '' && Number.isFinite(Number(sp.ph)) ? Math.min(14, Math.max(0, Number(sp.ph))) : null
  let source: string | null = null
  const r = recipe?.data as { title_vi: string; product_type: string; ph_min: number | null; ph_max: number | null; recipe_items: { ingredient_id: string; percentage: number }[] } | null | undefined
  if (r && !rows.length) {
    rows = (r.recipe_items ?? []).map((x) => ({ id: x.ingredient_id, pct: Number(x.percentage) })).filter((x) => known.has(x.id) && x.pct > 0)
    pt = r.product_type === 'rinse_off' ? 'rinse_off' : 'leave_on'
    if (r.ph_min != null || r.ph_max != null)
      ph = Math.round((((Number(r.ph_min ?? r.ph_max) + Number(r.ph_max ?? r.ph_min)) / 2)) * 100) / 100
    source = rows.length
      ? `bản sao của công thức “${r.title_vi}” (sửa ở đây không ảnh hưởng công thức gốc)`
      : `chưa xem được thành phần của công thức “${r.title_vi}”`
  }

  const labProfiles: LabProfile[] = ((profiles?.data ?? []) as SkinProfile[]).map((p) => ({
    id: p.id, name: p.name, is_default: p.is_default, skin_type: p.skin_type, sensitivity: p.sensitivity, concerns: p.concerns ?? [],
    preferences: p.preferences ?? [], allergies: p.allergies, pregnant_or_nursing: p.pregnant_or_nursing, age_group: p.age_group,
    climate_zone: p.climate_zone, sun_exposure: p.sun_exposure,
  }))

  return (
    <>
      <header className="page-head">
        <h1>Phòng pha chế theo hồ sơ da</h1>
        <p className="lead">
          Chọn hồ sơ da, nạp khung gợi ý hoặc tự nhập tỷ lệ. Mỗi lần sửa, điểm hợp da, biểu đồ đặc tính, liều hoạt chất, cửa sổ pH và
          cảnh báo được tính lại ngay, kèm giải thích vì sao và cách sửa.
        </p>
      </header>
      <FormulaLab
        data={data}
        profiles={labProfiles}
        initialProfileId={sp.hs ?? null}
        initialRows={rows}
        initialPt={pt}
        initialPh={ph}
        source={source}
        loggedIn={!!user}
      />
    </>
  )
}
