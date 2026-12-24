import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import { decodeRows, type ProductType } from '@/lib/lab'
import { loadLabData } from '@/lib/lab-load'
import { grams } from '@/lib/basket'
import { productForm } from '@/lib/design'
import { loadBuyLinks } from '@/lib/buy-links-load'
import { loadOffers } from '@/lib/design-load'
import { CATEGORY, DIFFICULTY, label } from '@/lib/labels'
import { ACTIVES } from '@/lib/skin-research'
import { SKIN_PROFILE_COLUMNS, type SkinProfile } from '@/components/SkinProfileFields'
import { SkinBadge, SkinWarning } from '@/components/recipes/SkinBadge'
import { searchRecipes, type RecipeCard } from '@/lib/api/recipes.service'
import { loadMySkin } from '@/lib/my-skin'
import FormulaLab, { type LabProfile } from '@/components/lab/FormulaLab'
import RecipeJourney from '@/components/journey/RecipeJourney'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Phòng pha chế theo hồ sơ da',
  description: 'Thử tỷ lệ nguyên liệu và xem ngay điểm hợp da, biểu đồ đặc tính, liều hoạt chất, khoảng pH và cảnh báo theo hồ sơ da của bạn.',
  alternates: { canonical: '/lab' },
}

type SP = { f?: string; pt?: string; ph?: string; hs?: string; recipe?: string; src?: string; cat?: string; air?: string; g?: string }

export default async function LabPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const { supabase, user, isPremium } = await getViewer()
  // Mở từ một công thức thì cần tỷ lệ thật, khách không đọc được
  if (sp.recipe && !user) redirect(`/login?next=${encodeURIComponent(`/lab?recipe=${encodeURIComponent(sp.recipe)}`)}`)

  const [data, profiles, recipe, prices, buyLinks, mySkin] = await Promise.all([
    loadLabData(),
    user ? supabase.from('skin_profiles').select(SKIN_PROFILE_COLUMNS).order('is_default', { ascending: false }).order('updated_at', { ascending: false }) : null,
    sp.recipe
      ? supabase.from('recipes').select('author_id, title_vi, category, product_type, ph_min, ph_max, recipe_items(ingredient_id, percentage)').eq('slug', sp.recipe).maybeSingle()
      : null,
    user ? loadOffers(supabase) : { offers: [], owned: [] },
    loadBuyLinks('ingredient'),
    loadMySkin(),
  ])

  const known = new Set(data.ingredients.map((i) => i.id))
  let rows = decodeRows(sp.f).filter((r) => known.has(r.id))
  let pt: ProductType = sp.pt === 'rinse_off' ? 'rinse_off' : 'leave_on'
  let ph = sp.ph != null && sp.ph !== '' && Number.isFinite(Number(sp.ph)) ? Math.min(14, Math.max(0, Number(sp.ph))) : null
  let category = sp.cat && Object.hasOwn(CATEGORY, sp.cat) ? sp.cat : 'face_care'
  let airborne = sp.air === '1'
  let source: string | null = null
  const r = recipe?.data as { author_id: string | null; title_vi: string; category: string; product_type: string; ph_min: number | null; ph_max: number | null; recipe_items: { ingredient_id: string; percentage: number }[] } | null | undefined
  if (r && !rows.length) {
    rows = (r.recipe_items ?? []).map((x) => ({ id: x.ingredient_id, pct: Number(x.percentage) })).filter((x) => known.has(x.id) && x.pct > 0)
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

  // Bảng tính còn trống: gợi ý công thức có sẵn để mở ra chỉnh, hợp da nhất trước
  const starters = rows.length ? [] : await searchRecipes(supabase, { isPro: false, sort: mySkin ? 'skin_match' : 'rating', skin: mySkin?.profile, limit: 6 })
    .then((x) => x.items, (e) => { console.error(e); return [] as RecipeCard[] })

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
        loggedIn={!!user}
        guestSkin={mySkin?.name == null ? mySkin?.profile : undefined}
        starters={starters.length > 0 && <Starters items={starters} scored={!!mySkin} />}
        pro={isPremium}
      />
    </>
  )
}

function Starters({ items, scored }: { items: RecipeCard[]; scored: boolean }) {
  return (
    <section aria-labelledby="mo-cong-thuc">
      <h3 id="mo-cong-thuc">Hoặc mở một công thức có sẵn để chỉnh</h3>
      {!scored && <p className="small muted"><Link href="/skin-match">Chọn làn da</Link> để xem điểm hợp da trên từng công thức.</p>}
      <ul className="plain-list lab-starters">
        {items.map((r) => (
          <li key={r.id} className="card">
            <div className="tile-top"><strong>{r.title}</strong><SkinBadge match={r.skinMatch} /></div>
            <SkinWarning match={r.skinMatch} />
            <p className="small muted m-0">{label(CATEGORY, r.category)} · {label(DIFFICULTY, r.difficulty)}</p>
            <div className="row wrap">
              <Link className="btn small" href={`/lab?recipe=${encodeURIComponent(r.slug)}`} rel="nofollow">Mở để chỉnh</Link>
              <Link className="btn small secondary" href={`/recipes/${r.slug}`}>Xem công thức</Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
