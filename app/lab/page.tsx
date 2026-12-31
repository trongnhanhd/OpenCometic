import type { Metadata } from 'next'
import { preloadJourney } from '@/lib/recipe-page'
import { loadRecipeRow } from '@/lib/recipes'
import { getAuth, getViewer } from '@/lib/supabase/server'
import { decodeRows, type ProductType } from '@/lib/lab'
import { skinDefaults } from '@/lib/formula-grow'
import { suggestFormulas } from '@/lib/formula-suggest'
import { loadSuggestSources } from '@/lib/formula-suggest-load'
import { loadLabData } from '@/lib/lab-load'
import { grams } from '@/lib/basket'
import { productForm } from '@/lib/design'
import { loadBuyLinks } from '@/lib/buy-links-load'
import { loadOffers } from '@/lib/design-load'
import { CATEGORY } from '@/lib/labels'
import { ACTIVES } from '@/lib/skin-research'
import { SKIN_PROFILE_COLUMNS, type SkinProfile } from '@/components/SkinProfileFields'
import FormulaLab, { type LabProfile } from '@/components/lab/FormulaLab'
import RecipeJourney from '@/components/journey/RecipeJourney'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Phòng pha chế theo hồ sơ da',
  description: 'Thử tỷ lệ nguyên liệu và xem ngay điểm hợp da, biểu đồ đặc tính, liều hoạt chất, khoảng pH và cảnh báo theo hồ sơ da của bạn.',
  alternates: { canonical: '/lab' },
}

type SP = { f?: string; pt?: string; ph?: string; hs?: string; recipe?: string; src?: string; cat?: string; air?: string; g?: string; kit?: string }

export default async function LabPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const { supabase, userId } = await getAuth()
  // Mở công thức của mình thì có bản đồ các bước ở đầu trang: đọc luôn, không đợi phần còn lại
  const openRecipe = async (slug: string) => {
    const row = await loadRecipeRow(supabase, slug)
    if (userId && row?.author_id === userId) preloadJourney(slug)
    return row
  }
  const [{ user, isPremium }, data, profiles, r, prices, buyLinks, sources] = await Promise.all([
    getViewer(),
    loadLabData(),
    userId ? supabase.from('skin_profiles').select(SKIN_PROFILE_COLUMNS).order('is_default', { ascending: false }).order('updated_at', { ascending: false }) : null,
    sp.recipe ? openRecipe(sp.recipe).catch(() => null) : null,
    userId ? loadOffers(supabase) : { offers: [], owned: [] },
    loadBuyLinks('ingredient'),
    loadSuggestSources(),
  ])

  const known = new Set(data.ingredients.map((i) => i.id))
  let rows = decodeRows(sp.f).filter((r) => known.has(r.id))
  let pt: ProductType = sp.pt === 'rinse_off' ? 'rinse_off' : 'leave_on'
  let ph = sp.ph != null && sp.ph !== '' && Number.isFinite(Number(sp.ph)) ? Math.min(14, Math.max(0, Number(sp.ph))) : null
  let category = sp.cat && Object.hasOwn(CATEGORY, sp.cat) ? sp.cat : 'face_care'
  let airborne = sp.air === '1'
  let source: string | null = null
  if (r && !rows.length) {
    rows = (r.recipe_items ?? []).map((x) => ({ id: x.ingredient.id, pct: Number(x.percentage) })).filter((x) => known.has(x.id) && x.pct > 0)
    pt = r.product_type === 'rinse_off' ? 'rinse_off' : 'leave_on'
    category = r.category
    airborne = productForm(r.category, pt, r.title_vi).airborne
    if (r.ph_min != null || r.ph_max != null)
      ph = Math.round((((Number(r.ph_min ?? r.ph_max) + Number(r.ph_max ?? r.ph_min)) / 2)) * 100) / 100
    source = rows.length
      ? `bản sao của công thức “${r.title_vi}” (sửa ở đây không ảnh hưởng công thức gốc)`
      : `chưa xem được thành phần của công thức “${r.title_vi}”`
  }

  if (sp.src === 'tray' && rows.length && !source)
    source = 'bản nháp từ khay nguyên liệu, tỷ lệ khởi điểm theo liều thường dùng. Chỉnh lại tỷ lệ và xem cảnh báo trước khi làm'
  if (sp.src === 'pantry' && rows.length && !source)
    source = 'gợi ý dựng từ tủ nguyên liệu và hồ sơ da của bạn. Xem cảnh báo và pha mẻ nhỏ thử trước'
  if (sp.src === 'template' && rows.length && !source)
    source = 'công thức khởi điểm từ mẫu hồ sơ công thức, chưa qua kiểm nghiệm. Chỉnh dầu, hoạt chất theo hồ sơ da và xem cảnh báo trước khi làm'
  if (sp.src === 'decode' && rows.length && !source)
    source = 'tỷ lệ ước lượng từ nhãn đã phân tích, không phải công thức thật của nhà sản xuất. Chỉnh lại tỷ lệ và thay các chất còn thiếu trước khi làm'

  // Gửi kèm trang phần cần để chấm điểm ngay; FormulaLab tải nốt danh sách đầy đủ (/lab/ingredients) sau khi mở
  const inRows = new Set(rows.map((x) => x.id))
  const firstData = { ...data, ingredients: data.ingredients.filter((i) => inRows.has(i.id) || i.id in ACTIVES || data.hlb?.[i.id]) }

  const labProfiles: LabProfile[] = ((profiles?.data ?? []) as SkinProfile[]).map((p) => ({
    id: p.id, name: p.name, is_default: p.is_default, skin_type: p.skin_type, sensitivity: p.sensitivity, concerns: p.concerns ?? [],
    preferences: p.preferences ?? [], avoid_ingredients: p.avoid_ingredients ?? [], allergies: p.allergies, pregnant_or_nursing: p.pregnant_or_nursing, age_group: p.age_group,
    climate_zone: p.climate_zone, sun_exposure: p.sun_exposure,
  }))

  // Tính gợi ý luôn tại đây: để trình duyệt hỏi sau thì phải đợi tải mã rồi xác thực lại, có lúc mất nhiều giây. Chọn hồ sơ giống FormulaLab
  const first = labProfiles.find((p) => p.id === sp.hs) ?? labProfiles.find((p) => p.is_default) ?? labProfiles[0]
  // Bảng còn trống thì loại sản phẩm, nhóm và pH suy ra từ hồ sơ da, không giữ lựa chọn cũ trong địa chỉ
  if (first && !rows.length && !sp.recipe && data.ingredients.length) ({ pt, category, airborne, ph } = skinDefaults(first, data))
  const suggested = first && !rows.length && data.ingredients.length ? suggestFormulas(sources, { data, profile: first, pt, category, isPro: isPremium }) : null

  return (
    <>
      {user && r?.author_id === user.id && <RecipeJourney slug={sp.recipe} />}
      <header className="page-head">
        <h1>Phòng pha chế</h1>
        <p className="lead">
          Nhập nguyên liệu và tỷ lệ để xem ngay công thức có hợp da không, cần cẩn thận điều gì và sửa thế nào.
        </p>
      </header>
      <FormulaLab
        key={sp.recipe ?? ''}
        data={firstData}
        profiles={labProfiles}
        suggested={suggested}
        createProfile={sp.hs === 'moi'}
        initialProfileId={sp.hs ?? null}
        initialRows={rows}
        initialPt={pt}
        initialPh={ph}
        source={source}
        initialCategory={category}
        initialAirborne={airborne}
        initialBatchG={grams(sp.g, 100)}
        initialOffers={prices.offers}
        owned={prices.owned}
        buyLinks={buyLinks}
        openKit={sp.kit === '1'}
        recipeSlug={sp.recipe}
        loggedIn={!!user}
        pro={isPremium}
      />
    </>
  )
}
