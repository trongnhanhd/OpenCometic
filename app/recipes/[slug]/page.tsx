import { recipeMeta } from '@/lib/seo'
import type { Metadata } from 'next'
import { Suspense, type ReactNode } from 'react'
import { IconLink, StepNav } from '@/components/NavIcon'
import Term from '@/components/Term'
import Link from '@/components/Link'
import { SOURCE_STAGE } from '@/lib/sources'
import { PRICE_STAT_SELECT, cheapestByIngredient, type PriceStat } from '@/lib/suppliers'
import UserLink from '@/components/UserLink'
import { notFound, redirect } from 'next/navigation'
import { getAuth, getViewer } from '@/lib/supabase/server'
import { grams } from '@/lib/basket'
import { loadForkTree, loadRecipe, loadRecipeRow, type ForkTree as Tree } from '@/lib/recipes'
import { preloadJourney } from '@/lib/recipe-page'
import SaveAfterLogin from '@/components/auth/SaveAfterLogin'
import RecipePreview from '@/components/recipes/RecipePreview'
import UseNotes from '@/components/recipes/UseNotes'
import ForkTree from '@/components/ForkTree'
import ShareButtons from '@/components/ShareButtons'
import ReportButton from '@/components/ReportButton'
import { loadHelpful } from '@/lib/helpful'
import { CHECK_SELECT, checkSummary, type MakeCheck, type Stability } from '@/lib/batches'
import { PHOTO_SELECT, signPhotos, type Photo } from '@/lib/photos'
import { deletePhoto, moderatePhotoAction, uploadPhoto } from './photo-actions'
import { endorseRecipe, withdrawEndorsement } from './endorse-actions'
import { ENDORSEMENT_SELECT, type Endorsement } from '@/lib/endorsements'
import { SITE_URL } from '@/lib/supabase/env'
import {
  CATEGORY, COST, DIFFICULTY, EXCLUSIVE_LICENSE_NAME, LICENSE_NAME, LICENSE_URL, PREMIUM_LICENSE_NAME, PRODUCT_TYPE, RECIPE_STATUS, SEVERITY, SKIN, SKIN_TYPE, WARNING_CATEGORY, formatVnd, label, viNumber, viPercents,
} from '@/lib/labels'
import Warnings from '@/components/Warnings'
import { splitWarnings, visibleWarnings } from '@/lib/warning-tabs'
import Hazards from '@/components/Hazards'
import HazardRules from '@/components/HazardRules'
import { checkHazards } from '@/lib/hazards'
import SkinCompat, { type FeedbackSummary } from '@/components/SkinCompat'
import ProfileFit, { type Fit, type MyFeedback } from '@/components/ProfileFit'
import EquipIcon from '@/components/make/EquipIcon'
import { ProcessMap, TempChart } from '@/components/make/Process'
import { buildFlow, tempProfile } from '@/lib/process'
import { checkProcess } from '@/lib/process-check'
import type { SkinMatch, SkinScore } from '@/lib/skin'
import { loadMySkin, skinMatches } from '@/lib/my-skin'
import SkinMatchBadge from '@/components/skin/SkinMatchBadge'
import { REGIONS, REGION_CODES, regionName, regionVerdict, type LegalGate, type LegalRegion, type LegalRow } from '@/lib/legal'
import { duplicateReason, type Duplicate } from '@/lib/duplicates'
import Flash from '@/components/Flash'
import { loadMarketOpen } from '@/lib/market-open'
import SelfKit, { type SelfKitRow } from '@/components/SelfKit'
import KitDrawer from '@/components/kit/KitDrawer'
import MadeBanner from '@/components/made/MadeBanner'
import { loadMadeQuote } from '@/lib/made-load'
import { KIT_SELECT, fmtBatch, kitIncludes, kitPrice, shipText, type Kit } from '@/lib/kits'
import Icon from '@/components/Icon'
import MotionToggle from '@/components/MotionToggle'
import RecipeTabs from '@/components/recipes/RecipeTabs'
import ReadMore from '@/components/blog/ReadMore'
import { postsAboutRecipe } from '@/lib/blog'
import RecipeReviews, { type MyReview, type RecipeReview, type ReviewSummary } from '@/components/RecipeReviews'
import BatchCalculator from './BatchCalculator'
import PhHelper from './PhHelper'
import { addToCollection } from '@/app/collections/actions'
import { changeStatusAction, forkRecipeAction, saveRegionsAction, setVisibilityAction } from '../editor-actions'
import { addComment, deleteComment, logMake, moderateComment, proposeWarning, toggleFavorite } from './actions'
import Vial, { VialKey } from '@/components/recipes/Vial'
import { recipePlants } from '@/lib/plants'
import { vialLayers, vialShape } from '@/lib/vial'
import RecipeJourney from '@/components/journey/RecipeJourney'
import IconTool, { IconFace } from '@/components/recipes/IconTool'
import MoreTools from '@/components/recipes/MoreTools'
import ProtectedContent from '@/components/ProtectedContent'
import { viewerMark } from '@/lib/protect'
import { needsRules } from '@/lib/rules'
import RulesGate from '@/components/RulesGate'
import { autoRole } from '@/lib/ingredients'
import { isOpenQs } from '@/lib/qs'

export const dynamic = 'force-dynamic'

type Params = { slug: string }

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params
  const { supabase } = await getAuth()
  const data = await loadRecipeRow(supabase, slug).catch(() => null)
  if (!data) return { title: 'Không tìm thấy' }
  // Chỉ công thức đã xuất bản, công khai hoặc premium mới có thẻ chia sẻ; nháp và công thức độc quyền không cho máy tìm kiếm lập chỉ mục
  const shareable = data.status === 'published' && data.visibility !== 'exclusive'
  const { title, description } = recipeMeta(data)
  return {
    title: shareable ? { absolute: title } : data.title_vi,
    description,
    alternates: {
      canonical: `/recipes/${slug}`,
      // Bản tiếng Anh chỉ có cho công thức mở đang xuất bản
      languages: shareable && data.visibility === 'public' ? { vi: `/recipes/${slug}`, en: `/en/recipes/${slug}` } : undefined,
    },
    robots: shareable ? undefined : { index: false, follow: false },
    openGraph: shareable
      ? { type: 'article', siteName: 'OpenCosmetic', locale: 'vi_VN', url: `/recipes/${slug}`, title, description }
      : undefined,
    twitter: shareable ? { card: 'summary_large_image', title, description } : undefined,
  }
}

/** Một phần của trang cần cây phái sinh; công thức không có bản gốc lẫn bản phái sinh thì không hiện gì */
async function ForkPart({ tree, show }: { tree: Promise<Tree | null>; show: (tree: Tree) => ReactNode }) {
  const t = await tree
  return t && show(t)
}

export default async function RecipePage({ params, searchParams }: { params: Promise<Params>; searchParams: Promise<{ kv?: string | string[]; hs?: string; rv?: string; me?: string; kit?: string }> }) {
  const { slug } = await params
  const sp = await searchParams
  const { supabase } = await getAuth()
  const [{ user, profile, isStaff, isAdmin, isPremium, agreed }, market, row] = await Promise.all([getViewer(), loadMarketOpen(), loadRecipeRow(supabase, slug)])
  // Khách, máy tìm kiếm và thành viên chưa đồng ý quy tắc cộng đồng chỉ thấy phần giới thiệu; bản nháp hay công thức riêng thì mời đăng nhập
  if (!user || (row && needsRules(row, { user, agreed }))) {
    const preview = await loadRecipe(supabase, slug)
    if (!preview || (!user && preview.status !== 'published')) redirect(`/login?next=${encodeURIComponent(`/recipes/${slug}`)}`)
    const [buyKit, match, made] = await Promise.all([
      preview.visibility === 'public' && market.kit_shop && supabase.rpc('kit_sellable', { p_recipe_id: preview.id }).then((x) => x.data === true),
      loadMySkin().then((skin) => skinMatches(supabase, [preview.id], skin)).then((x) => x.get(preview.id)),
      market.made ? loadMadeQuote(supabase, { recipeId: preview.id }).then((x) => x.quote) : null,
    ])
    return <RecipePreview r={preview} buyKit={buyKit} made={made} match={match} signedIn={!!user} />
  }
  if (!row) notFound()
  preloadJourney(slug)

  // Các cờ dưới đây chỉ cần dòng công thức, nhờ vậy mọi phần của trang được đọc trong cùng một đợt
  const published = row.status === 'published'
  const archived = row.status === 'archived'
  const isAuthor = row.author_id === user.id
  const showChecks = !published && !archived && (isAuthor || isStaff)
  const isPremiumRecipe = row.visibility === 'premium'
  /** Công thức Pro mà người xem chưa có gói: chỉ hiện phần giới thiệu */
  const locked = isPremiumRecipe && !isPremium && !isAuthor
  /** Công thức mở và công thức Pro đang đăng: có điểm hợp da, có bộ kit */
  const listed = published && (row.visibility === 'public' || isPremiumRecipe)
  const ingIds = [...new Set((row.recipe_items ?? []).map((i) => i.ingredient.id))]
  // Khu vực người xem chọn (mặc định là khu vực tác giả xác nhận, hoặc Việt Nam)
  const picked = [sp.kv ?? []].flat().filter((c) => REGION_CODES.includes(c))
  const viewRegions = picked.length ? picked : row.target_regions?.length ? row.target_regions : ['VN']

  const loadFit = async () => {
    const { data } = await supabase.from('skin_profiles').select('id, name, skin_type, sensitivity, is_default').order('is_default', { ascending: false }).order('created_at')
    const profiles = (data ?? []) as { id: string; name: string; skin_type: string; sensitivity: string; is_default: boolean }[]
    const currentProfile = profiles.find((p) => p.id === sp.hs) ?? profiles[0] ?? null
    if (!currentProfile) return { profiles, currentProfile, fit: null, myFb: null }
    const [{ data: fitData }, { data: myFb }] = await Promise.all([
      supabase.rpc('profile_recipe_fit', { p_recipe_id: row.id, p_profile_id: currentProfile.id }),
      supabase.from('recipe_skin_feedback').select('verdict, note, updated_at').eq('recipe_id', row.id).eq('profile_id', currentProfile.id).maybeSingle(),
    ])
    return { profiles, currentProfile, fit: ((fitData ?? []) as Fit[])[0] ?? null, myFb }
  }
  const loadReviews = async () => {
    const { data } = await supabase
      .from('ratings')
      .select('user_id, stars, ease, feel, stability, used_weeks, skin_type, body, status, created_at, updated_at, author:profiles(display_name)')
      .eq('recipe_id', row.id)
      .order('updated_at', { ascending: false })
      .limit(200)
    const reviews = (data ?? []) as unknown as RecipeReview[]
    return { reviews, helpful: await loadHelpful(supabase, 'rating', reviews.filter((x) => x.body).map((x) => `${row.id}:${x.user_id}`), user.id) }
  }
  type M = { id: number; user_id: string; batch_g: number | null; ph_measured: number | null; note: string | null; made_on: string; author: { display_name: string } | null }
  const loadMakeList = async () => {
    const { data } = await supabase
      .from('recipe_makes')
      .select('id, user_id, batch_g, ph_measured, note, made_on, author:profiles(display_name)')
      .eq('recipe_id', row.id)
      .order('created_at', { ascending: false })
      .limit(10)
    const makeList = (data ?? []) as unknown as M[]
    const { data: checks } = makeList.length ? await supabase.from('make_checks').select(CHECK_SELECT).in('make_id', makeList.map((m) => m.id)).order('week', { ascending: false }) : { data: [] }
    return { makeList, makeChecks: (checks ?? []) as MakeCheck[] }
  }
  const loadPhotos = async () => {
    const { data } = await supabase.from('recipe_photos').select(PHOTO_SELECT).eq('recipe_id', row.id).order('created_at', { ascending: false }).limit(60)
    const photos = (data ?? []) as unknown as Photo[]
    return { photos, photoUrls: await signPhotos(supabase, photos.map((p) => p.path)) }
  }
  // Giá cộng đồng của từng nguyên liệu và cửa hàng bán rẻ nhất
  const loadPrices = async () => {
    const { data } = ingIds.length ? await supabase.from('supplier_price_stats').select(PRICE_STAT_SELECT).in('ingredient_id', ingIds) : { data: [] }
    const commStats = (data ?? []) as PriceStat[]
    const cheapest = cheapestByIngredient(commStats)
    const shopIds = [...new Set([...cheapest.values()].map((c) => c.supplierId))]
    const { data: shops } = shopIds.length ? await supabase.from('suppliers').select('id, name, city, status').in('id', shopIds) : { data: [] }
    return { commStats, cheapest, shopOf: new Map(((shops ?? []) as { id: number; name: string; city: string | null; status: string }[]).filter((x) => x.status === 'visible').map((x) => [x.id, x])) }
  }
  // Cây phái sinh phải hỏi từng tầng nối tiếp nhau, nên không bắt cả trang chờ: phần đó hiện sau khi đọc xong
  const forkTree = loadForkTree(supabase, row).catch((e) => { console.error(e); return null })
  const none = { data: null }
  const [
    r, { data: comments }, { data: stats }, { data: myRating }, { makeList, makeChecks }, { data: blockers },
    { reviews, helpful }, { data: makerData }, { data: favData },
    skinMatch, { data: checks }, { data: premiumChecks }, { data: skinData }, { data: fbSummary }, { profiles, currentProfile, fit, myFb }, { data: notesData },
    { data: regionData }, { data: legalData }, { data: dupRows }, { data: quotaRows }, { data: gateRows },
    { data: stabData }, { photos, photoUrls }, { data: priceData }, { commStats, cheapest, shopOf }, { data: mySrcData }, { data: endData },
    { data: myColData }, { data: kitData }, shopKit, made, { data: myEquipment },
  ] = await Promise.all([
    loadRecipe(supabase, slug),
    supabase
      .from('comments')
      .select('id, body, status, created_at, user_id, author:profiles(display_name)')
      .eq('recipe_id', row.id)
      .order('created_at'),
    supabase.from('recipe_stats').select('avg_stars, rating_count, make_count, avg_ease, avg_feel, avg_stability, review_count').eq('recipe_id', row.id).maybeSingle(),
    supabase.from('ratings').select('stars, ease, feel, stability, used_weeks, skin_type, body, status').eq('recipe_id', row.id).eq('user_id', user.id).maybeSingle(),
    loadMakeList(),
    !['published', 'archived'].includes(row.status) ? supabase.rpc('recipe_publish_blockers', { p_recipe_id: row.id }) : none,
    loadReviews(),
    supabase.from('recipe_makes').select('user_id').eq('recipe_id', row.id).limit(2000),
    supabase.from('recipe_favorites').select('recipe_id').eq('recipe_id', row.id).maybeSingle(),
    listed ? loadMySkin().then((skin) => skinMatches(supabase, [row.id], skin)) : new Map<string, SkinMatch>(),
    showChecks ? supabase.rpc('validate_recipe', { p_recipe_id: row.id }) : none,
    isPremiumRecipe && showChecks ? supabase.rpc('premium_check', { p_recipe_id: row.id }) : none,
    supabase.rpc('recipe_skin_scores', { p_recipe_id: row.id }),
    supabase.rpc('recipe_skin_feedback_summary', { p_recipe_id: row.id }),
    // Độ phù hợp với hồ sơ da của người xem
    loadFit(),
    // Ghi chú kiểm duyệt: chỉ tác giả và điều hành viên đọc được
    (isAuthor || isStaff) && !published ? supabase.rpc('recipe_review_notes', { p_recipe_id: row.id }) : none,
    // Tuân thủ pháp lý ở các khu vực đang xem
    supabase.from('legal_regions').select('code, name_vi, framework_vi, authority_vi, limits_status').in('code', viewRegions),
    isPremium && !locked ? supabase.rpc('legal_check', { p_recipe_id: row.id }) : none,
    // Trùng tên / thành phần và số lượt gửi duyệt còn lại; CSDL cũng tự chặn khi gửi
    showChecks ? supabase.rpc('recipe_duplicates', { p_recipe_id: row.id }) : none,
    showChecks ? supabase.rpc('my_review_quota') : none,
    showChecks ? supabase.rpc('recipe_legal_state', { p_ids: [row.id] }) : none,
    supabase.from('recipe_stability').select('*').eq('recipe_id', row.id).maybeSingle(),
    loadPhotos(),
    supabase.from('my_ingredient_prices').select('ingredient_id, price_vnd, pack_g'),
    loadPrices(),
    // Nguồn riêng của người xem cho nguyên liệu trong công thức (để cải tiến bằng nguồn tự làm)
    ingIds.length ? supabase.from('my_ingredient_sources').select('id, name, ingredient_id, stage').in('ingredient_id', ingIds).neq('stage', 'dropped') : none,
    supabase.from('recipe_endorsements').select(ENDORSEMENT_SELECT).eq('recipe_id', row.id).order('created_at'),
    published ? supabase.from('collections').select('id, title').eq('user_id', user.id).order('updated_at', { ascending: false }) : none,
    // Bộ kit nguyên liệu do thành viên Pro đăng bán
    listed ? supabase.from('recipe_kits').select(KIT_SELECT).eq('recipe_id', row.id).in('status', ['open', 'sold_out']).order('price_vnd').limit(30) : none,
    // OpenCosmetic đóng được bộ kit cho công thức này: mọi nguyên liệu đã có giá
    listed && !locked && market.kit_shop && supabase.rpc('kit_sellable', { p_recipe_id: row.id }).then((x) => x.data === true),
    // Đặt làm sẵn: mọi công thức đã đăng, kể cả công thức Pro khi chưa có gói, và bản nháp của tôi
    (market.made || isAdmin) && !archived ? loadMadeQuote(supabase, { recipeId: row.id }).then((x) => x.quote) : null,
    supabase.from('user_equipment').select('equipment_id'),
  ])
  if (!r) notFound()

  const canEdit = isStaff || (isAuthor && ['draft', 'rejected'].includes(r.status))
  /** Bản nháp mở để sửa thẳng; bản đang xuất bản mở qua bản sao nháp (giữ dòng ghi nguồn), bấm lại thì mở bản sao đang soạn */
  const canCopy = published && (r.visibility === 'public' || isStaff)
  const openEditor = canEdit && !published && !archived ? (
    <Link className="btn pill" href={`/recipes/${r.slug}/edit`}>Mở trong trình soạn</Link>
  ) : canCopy ? (
    <form action={forkRecipeAction}>
      <input type="hidden" name="id" value={r.id} />
      <input type="hidden" name="slug" value={r.slug} />
      <button className="btn pill" type="submit" title={isAuthor ? 'Mở bản sao nháp cho phiên bản mới' : 'Mở bản sao nháp của bạn, công thức gốc giữ nguyên'}>Mở trong trình soạn</button>
    </form>
  ) : null
  type ReviewNote = { from_status: string | null; to_status: string; note: string | null; created_at: string }
  const reviewNotes = ((notesData ?? []) as ReviewNote[]).filter((n) => n.note)
  const lastNote = reviewNotes[0] ?? null
  const regionInfo = new Map(((regionData ?? []) as LegalRegion[]).map((g) => [g.code, g]))
  const legalRows = (legalData ?? []) as LegalRow[]
  type PremiumCheck = { code: string; group_vi: string; requirement_vi: string; ok: boolean }
  const premiumList = (premiumChecks ?? []) as PremiumCheck[]
  const premiumMissing = premiumList.filter((c) => !c.ok).length
  const premiumGroups = [...new Set(premiumList.map((c) => c.group_vi))]
  type Check = { level: 'error' | 'notice'; code: string; message: string }
  const checkList = ((checks ?? []) as Check[]).map((c) => ({ ...c, message: viPercents(c.message) }))
  const checkErrors = checkList.filter((c) => c.level === 'error')
  // Bước kiểm pháp lý tự động: chọn khu vực, máy tự kết luận, chỗ không chắc thì điều hành viên xác nhận
  const gate = ((gateRows ?? []) as LegalGate[])[0] ?? null
  const canPickRegions = isStaff || (isAuthor && ['draft', 'rejected'].includes(r.status))
  const dups = (dupRows ?? []) as Duplicate[]
  const quota = ((quotaRows ?? []) as { used: number; max_per_day: number | null }[])[0]
  const dupBlocks = !isStaff && dups.some((d) => d.blocks)
  const outOfQuota = quota?.max_per_day != null && quota.used >= quota.max_per_day
  type C = { id: number; body: string; status: string; created_at: string; user_id: string; author: { display_name: string } | null }
  const stability = (stabData ?? null) as Stability | null
  const myPrices = priceData ? Object.fromEntries((priceData as { ingredient_id: string; price_vnd: number; pack_g: number }[]).map((p) => [p.ingredient_id, Number(p.price_vnd) / Number(p.pack_g)])) : null
  const recipeIngIds = [...new Set(r.phases.flatMap((p) => p.items.map((i) => i.ingredient.id)))]
  const mySources = (mySrcData ?? []) as { id: number; name: string; ingredient_id: string; stage: string }[]
  const ingNameOf = new Map(r.phases.flatMap((p) => p.items.map((i) => [i.ingredient.id, i.ingredient.name_vi] as const)))
  const remixTray = recipeIngIds.filter((x) => x !== 'ing_aqua').slice(0, 20).map((x) => x.replace(/^ing_/, '')).join(',')
  const communityPrices = Object.fromEntries([...cheapest].map(([k, v]) => [k, v.vndPerG]))
  const endorsements = (endData ?? []) as unknown as Endorsement[]
  const canEndorse = !!profile?.expert_title && published && !isAuthor && !endorsements.some((e) => e.expert_id === user.id)
  const myMakes = makeList.filter((m) => m.user_id === user.id)
  const latestCheck = new Map<number, MakeCheck>()
  for (const c of makeChecks) if (!latestCheck.has(c.make_id)) latestCheck.set(c.make_id, c)
  const makers = new Set(((makerData ?? []) as { user_id: string }[]).map((m) => m.user_id))
  const isFavorite = !!favData
  const myCols = (myColData ?? []) as { id: number; title: string }[]
  const ext = (stats ?? null) as ReviewSummary | null
  const kits = (kitData ?? []) as unknown as Kit[]
  const openKits = kits.filter((k) => k.status === 'open')
  // Bộ kit tự gom (mọi công thức đều có): nguyên liệu cần mua cho một mẻ chuẩn và nơi mua rẻ nhất
  const kitBatch = Number(r.default_batch_g ?? 100)
  const selfKitRows: SelfKitRow[] = r.phases.flatMap((p) => p.items.map((i) => {
    const c = cheapest.get(i.ingredient.id)
    const shop = c ? shopOf.get(c.supplierId) ?? null : null
    const st = c ? commStats.find((x) => x.ingredient_id === i.ingredient.id && x.supplier_id === c.supplierId) : undefined
    return {
      key: i.id, phase: p.code, ingredientId: i.ingredient.id, name: i.ingredient.name_vi, inci: i.ingredient.inci_name,
      grams: isOpenQs(i, i.ingredient.id) ? null : (Number(i.percentage) * kitBatch) / 100, qs: isOpenQs(i, i.ingredient.id), optional: i.is_optional,
      shop: shop ? { id: shop.id, name: shop.name, city: shop.city } : null,
      vndPerG: shop && c ? c.vndPerG : null,
      packPrice: shop && st ? Number(st.last_price_vnd) : null,
      packG: shop && st ? Number(st.last_pack_g) : null,
    }
  }))
  const selfKitEstimate = selfKitRows.reduce((n, x) => n + (x.vndPerG != null && x.grams != null ? x.vndPerG * x.grams : 0), 0)

  const flow = buildFlow(r)
  const myKit = new Set((myEquipment ?? []).map((x) => x.equipment_id as string))
  const kitMissing = myKit.size ? r.equipment.filter((e) => !myKit.has(e.id)) : []
  const tempProf = tempProfile(flow)
  const procNotes = checkProcess({
    phases: r.phases.map((p) => ({ ...p, items: p.items.map((it) => ({ pct: Number(it.percentage), ing: { id: it.ingredient.id, name: it.ingredient.name_vi, phase_hint: it.ingredient.phase_hint ?? null, functions: it.ingredient.functions ?? [] } })) })),
    steps: r.steps.map((x) => x.text_vi),
    equipment: r.equipment.map((e) => e.id),
    contains_water: r.contains_water,
  }).filter((x) => !x.addEquip && (!x.author || isAuthor || isStaff))
  const calcPhases = r.phases.map((p) => ({
    code: p.code,
    name_vi: p.name_vi,
    temp_min: p.temp_min,
    temp_max: p.temp_max,
    items: p.items.map((i) => ({
      id: i.id,
      percentage: i.percentage,
      is_qs: i.is_qs,
      is_optional: i.is_optional,
      note: i.note || autoRole(i.ingredient.functions ?? []),
      name_vi: i.ingredient.name_vi,
      inci_name: i.ingredient.inci_name,
      ingredient_id: i.ingredient.id,
    })),
  }))

  const visibleItems = r.phases.flatMap((p) => p.items)
  const hazards = checkHazards(
    visibleItems.length
      ? visibleItems.map((i) => ({ name: i.ingredient.inci_name, pct: isOpenQs(i, i.ingredient.id) ? null : i.percentage }))
      : (r.inci_label ?? []).map((n) => ({ name: n, pct: null })),
    r.product_type === 'rinse_off' ? 'rinse_off' : 'leave_on',
    r.ph_min ?? null,
  )

  const canMake = !locked && r.steps.length > 0
  const feedbackCount = (stats?.rating_count ?? 0) + ((comments ?? []) as { status: string }[]).filter((c) => c.status === 'visible').length

  const shown = visibleWarnings(r.warnings, isStaff)
  const tabWarnings = splitWarnings(shown, locked)
  const skinNotes = tabWarnings['da-phap-ly'].length + (r.allergen_flags.length ? 1 : 0) + (r.contraindications_vi ? 1 : 0)
  /** Lối sang cảnh báo ở các thẻ khác, để người đọc không bỏ sót */
  const otherWarnings = [
    { href: '#canh-bao-cach-lam', text: 'Cách làm', n: tabWarnings['cach-lam'].length },
    { href: '#canh-bao-da-phap-ly', text: 'Da và pháp lý', n: skinNotes },
    { href: '#canh-bao-con-lai', text: 'Đánh giá', n: tabWarnings['danh-gia'].length },
  ].filter((x) => x.n > 0)

  const skinTop = ((skinData ?? []) as SkinScore[]).filter((x) => x.score >= 65).sort((a, b) => b.score - a.score).slice(0, 3)
  const hazardFails = hazards.filter((h) => h.level === 'fail').length
  const procWarns = procNotes.filter((n) => n.level === 'warn').length
  /** Tóm tắt đánh giá tự động của công thức, mỗi dòng dẫn sang thẻ có chi tiết */
  const analysis: { title: string; href: string; ok: boolean | null; text: string }[] = [
    {
      title: 'Thành phần', href: '#muc-thanh-phan', ok: !hazards.length,
      text: hazardFails ? `${hazardFails} chất cấm hoặc vượt giới hạn` : hazards.length ? `${hazards.length} phối hợp cần lưu ý` : 'Không thấy chất cấm hay phối hợp nguy hiểm',
    },
    ...(locked ? [] : [{ title: 'Cách làm', href: '#muc-cach-lam', ok: !procWarns, text: procWarns ? `${procWarns} lưu ý về quy trình` : 'Quy trình không có lưu ý' }]),
    { title: 'Loại da', href: '#loai-da', ok: skinTop.length ? true : null, text: skinTop.length ? `Hợp với ${skinTop.map((x) => `${label(SKIN_TYPE, x.skin_type).toLowerCase()} (${x.score}/100)`).join(', ')}` : 'Chưa có loại da nào đạt mức hợp' },
    ...viewRegions.map((c) => {
      const v = regionVerdict(legalRows.filter((x) => x.region_code === c))
      return isPremium && !locked
        ? { title: `Pháp lý ${regionName(c)}`, href: '#tuan-thu', ok: v.cls === 'pass', text: v.text }
        : { title: `Pháp lý ${regionName(c)}`, href: '#tuan-thu', ok: null, text: 'Dành cho thành viên Pro' }
    }),
  ]

  /**
   * Hàng nút dưới bảng thành phần (công thức bị khoá thì trong khung giới thiệu gói Pro): việc hay làm là nút có chữ, việc phụ chỉ còn biểu tượng, còn lại trong Công cụ khác.
   */
  const warnCount = hazards.length + tabWarnings['thanh-phan'].length + otherWarnings.reduce((s, x) => s + x.n, 0)
  const mainTools = (
    <>
      {locked && <Link className="btn secondary pill" href={`/recipes/${r.slug}/mua`}>Đi chợ cho một mẻ</Link>}
      {recipeIngIds.length > 0 && <Link className="btn secondary pill" href={`/lab?recipe=${r.slug}`}>Sửa tỷ lệ ở Phòng pha chế</Link>}
      <Link className="btn secondary pill" href={`/recipes/${r.slug}/optimize`}>Tối ưu và cải tiến</Link>
    </>
  )
  const buyTools = (
    <>
      {listed && !locked && <button type="button" className="btn secondary pill" data-kit-open aria-haspopup="dialog">Tính giá vốn &amp; Mua bộ kit</button>}
      {canMake && <Link className="btn secondary pill" href={`/recipes/${r.slug}/make`}>Làm từng bước</Link>}
    </>
  )
  const saveTool = (published || archived) && (user ? (
    <form action={toggleFavorite}>
      <input type="hidden" name="slug" value={r.slug} />
      <input type="hidden" name="recipe_id" value={r.id} />
      <input type="hidden" name="on" value={isFavorite ? '0' : '1'} />
      <button className="ico-tool" type="submit" aria-label={isFavorite ? 'Bỏ lưu công thức' : 'Lưu công thức'} aria-pressed={isFavorite}><IconFace icon="favorite" fill={isFavorite} text={isFavorite ? 'Đã lưu' : 'Lưu'} /></button>
    </form>
  ) : (
    <IconTool icon="favorite" text="Lưu" href={`/login?next=/recipes/${r.slug}`} />
  ))
  const moreTools = (
    <>
      <IconTool icon="warning" text="Cảnh báo an toàn" href="#an-toan" count={warnCount} />
      <MoreTools>
        {(published || isFavorite) && <div>
          <strong>Lưu và ghi lại</strong>
          {published && <Link href={user ? `/my/batches?recipe=${encodeURIComponent(r.id)}#them-me` : `/login?next=${encodeURIComponent(`/my/batches?recipe=${r.id}`)}`}>Thêm vào nhật ký mẻ</Link>}
          {isFavorite && <Link href="/my/collections#yeu-thich">Xem công thức đã lưu</Link>}
          {user && published && (
            <details>
              <summary>Lưu vào bộ sưu tập</summary>
              <form action={addToCollection} className="stack small">
                <input type="hidden" name="slug" value={r.slug} />
                <input type="hidden" name="recipe_id" value={r.id} />
                {myCols.length > 0 && (
                  <select name="collection_id" defaultValue={myCols[0].id} aria-label="Bộ sưu tập">
                    {myCols.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                  </select>
                )}
                <input name="new_title" maxLength={100} aria-label="Tên bộ sưu tập mới" placeholder={myCols.length ? 'hoặc tạo bộ mới: tên bộ' : 'Tên bộ sưu tập mới'} required={myCols.length === 0} />
                <input name="note" maxLength={300} aria-label="Ghi chú" placeholder="Ghi chú (không bắt buộc)" />
                <button className="btn small" type="submit">Lưu</button>
              </form>
            </details>
          )}
        </div>}
        {(recipeIngIds.length > 0 || canCopy) && <div>
          <strong>Dùng lại</strong>
          {recipeIngIds.length > 0 && <Link href={`/ingredients?tray=${encodeURIComponent(remixTray)}#khay`}>Đưa nguyên liệu vào khay</Link>}
          {canCopy && (
            <form action={forkRecipeAction}>
              <input type="hidden" name="id" value={r.id} />
              <input type="hidden" name="slug" value={r.slug} />
              <button type="submit" aria-describedby="ghi-chu-ban-sao">{isAuthor ? `Tạo phiên bản mới (bản ${r.version + 1})` : 'Tạo bản phái sinh'}</button>
            </form>
          )}
        </div>}
        <div>
          <strong>Hồ sơ</strong>
          <Link href={`/recipes/${r.slug}/history`}>Lịch sử phiên bản</Link>
          {isAuthor || r.visibility === 'public'
            ? <Link href={`/my/pif?recipe=${r.slug}#xem-truoc`}>Lập hồ sơ sản phẩm (PIF)</Link>
            : <span className="muted small">Hồ sơ sản phẩm (PIF): cần giấy phép thương mại, sắp có</span>}
          {user && !isAuthor && published && <ReportButton type="recipe" id={r.id} back={`/recipes/${r.slug}`} label="Báo cáo công thức" />}
        </div>
        {canCopy && (
          <p className="wide muted small" id="ghi-chu-ban-sao">
            {isAuthor
              ? 'Tạo phiên bản mới: công thức đã xuất bản không sửa trực tiếp, bản sao được duyệt lại rồi mới thay bản hiện tại.'
              : 'Tạo bản phái sinh: sao chép công thức thành bản nháp của bạn, tự ghi nguồn bản gốc theo CC BY-SA.'}
          </p>
        )}
        {published && r.visibility !== 'exclusive' && <ShareButtons url={`${SITE_URL}/recipes/${r.slug}`} title={r.title_vi} />}
      </MoreTools>
    </>
  )

  const ingredientsTab = (
    <div className="layout-2">
      <div>
        {locked ? (
          // Công thức Pro còn khoá thì không có thẻ Cách làm: bản đồ bấm bước 3 sẽ tới đây
          <div className="card paywall" id="muc-cach-lam">
            <h2 className="mt-0">Công thức chi tiết dành cho thành viên Pro</h2>
            <p>
              Tỷ lệ từng thành phần theo pha và nhiệt độ, quy trình từng bước, danh sách dụng cụ, công cụ tính theo khối lượng mẻ,
              bản in và file tải về chỉ mở cho thành viên Pro.
            </p>
            <div className="row">
              <Link className="btn" href="/nang-cap#goi" data-pro="recipe" aria-haspopup="dialog">Mở khóa Công thức Pro ✦</Link>
              <Link className="btn secondary" href="/nang-cap">Xem các công thức Pro</Link>
            </div>
            <div className="row no-print formula-actions bare">{mainTools}<div className="icon-tools">{saveTool}{moreTools}</div></div>
          </div>
        ) : (
          <>
            <h2 className="sr-only">Thành phần</h2>
            <BatchCalculator slug={r.slug} phases={calcPhases} defaultBatch={r.default_batch_g} startBatch={grams(sp.me, r.default_batch_g)} prices={myPrices} community={communityPrices} editor={openEditor} tools={{ main: mainTools, buy: buyTools, save: saveTool, more: moreTools }} />
          </>
        )}
        {showChecks && (
          <div className="card validation tool-card" id="gui-duyet">
            <h3 className="aside-title"><Icon name="verified" /> Kiểm tra tự động</h3>
            <Flash echo />
            {checkList.length === 0 ? (
              <p className="small m-s">Đạt tất cả quy tắc: tổng 100%, chất bảo quản, pH, giới hạn EU/ASEAN.</p>
            ) : (
              <ul className="small">
                {checkList.map((c, i) => (
                  <li key={i} className={c.level === 'error' ? 'error-item' : 'notice-item'}>
                    {c.level === 'error' ? 'Lỗi: ' : 'Lưu ý: '}{c.message}
                  </li>
                ))}
              </ul>
            )}
            {gate && (
              <div className="legal-gate" id="khu-vuc">
                <strong className="small"><Icon name="gavel" /> Pháp lý theo khu vực</strong>
                {gate.regions.length > 0 && (
                  <ul className="small">
                    {gate.regions.map((g) => (
                      <li key={g.code}>
                        {regionName(g.code)}: <span className={`verdict ${g.state === 'pass' ? 'pass' : g.state === 'fail' ? 'fail' : 'warn'}`}>{g.state === 'pass' ? 'Đạt' : g.state === 'fail' ? 'Không đạt' : gate.confirmed_at ? 'Đã xác nhận' : 'Chờ điều hành viên xác nhận'}</span>
                        {g.notes.map((n) => <div key={n} className="muted">{n}</div>)}
                      </li>
                    ))}
                  </ul>
                )}
                {canPickRegions && (
                  <details open={gate.state === 'none' || undefined}>
                    <summary className="small">{gate.state === 'none' ? 'Chọn khu vực trước khi gửi duyệt' : 'Đổi khu vực'}</summary>
                    <form action={saveRegionsAction}>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="slug" value={r.slug} />
                      {gate.state === 'none' && gate.suggest.length > 0 && <p className="small muted m-s">Hệ thống tự kiểm: thành phần đang đạt {gate.suggest.map(regionName).join(', ')}.</p>}
                      <div className="row small">
                        {REGIONS.map((g) => (
                          <label key={g.code} className="check"><input type="checkbox" name="kv" value={g.code} defaultChecked={(gate.state === 'none' ? gate.suggest : r.target_regions ?? []).includes(g.code)} /> {g.name}</label>
                        ))}
                        <button className="btn secondary small pill" type="submit">Lưu khu vực</button>
                      </div>
                    </form>
                  </details>
                )}
              </div>
            )}
            {dups.length > 0 && (
              <div className="dup-note">
                <strong className="small"><Icon name="content_copy" /> {dupBlocks ? 'Trùng với công thức đã có, cần sửa trước khi gửi duyệt' : 'Gần giống công thức đã có'}</strong>
                <ul className="small">
                  {dups.slice(0, 5).map((d) => (
                    <li key={d.id}>
                      <Link href={`/recipes/${d.slug}`}>{d.title_vi}</Link>: {duplicateReason(d)}{' · '}
                      <Link href={`/recipes/${r.slug}/compare?with=${d.slug}`}>So sánh</Link>
                    </li>
                  ))}
                </ul>
                {dupBlocks && r.status === 'draft' && <p className="small muted mb-0">{dups.some((d) => d.blocks && d.same_name) ? 'Đổi sang tên khác' : 'Sửa thành phần hoặc tỷ lệ'} trong phần Sửa rồi gửi lại.</p>}
              </div>
            )}
            {quota?.max_per_day != null && isAuthor && ['draft', 'pending_review'].includes(r.status) && (
              <p className={`small m-s ${outOfQuota ? 'quota-out' : 'muted'}`}>
                {outOfQuota ? `Hôm nay đã dùng hết ${quota.max_per_day} lượt gửi duyệt. Mai gửi tiếp nhé.` : `Hôm nay còn ${quota.max_per_day - quota.used}/${quota.max_per_day} lượt gửi duyệt.`}
                {r.status === 'pending_review' && ' Rút về rồi gửi lại sẽ tính một lượt mới.'}
                {!isPremium && outOfQuota && <> Tài khoản <Link href="/nang-cap" data-pro="pro" aria-haspopup="dialog">Pro</Link> gửi được 3 lần mỗi ngày.</>}
              </p>
            )}
            <div className="row">
              {canEdit && <Link className="btn secondary small pill" href={`/recipes/${r.slug}/edit`}>Sửa</Link>}
              {r.status === 'draft' && (isAuthor || isStaff) && (
                <form action={changeStatusAction} className="send-review">
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="slug" value={r.slug} />
                  <input type="hidden" name="status" value="pending_review" />
                  {isAuthor && (
                    <>
                      <label className="small"><input type="checkbox" name="giay-phep" value="1" required /> <span>{r.visibility === 'public' ? <>Tôi đồng ý chia sẻ theo giấy phép <a href={LICENSE_URL} target="_blank" rel="noreferrer">{LICENSE_NAME}</a></> : `Tôi đồng ý đăng theo điều kiện “${r.visibility === 'premium' ? PREMIUM_LICENSE_NAME : EXCLUSIVE_LICENSE_NAME}”`}</span></label>
                      <label className="small"><input type="checkbox" name="da-thu" value="1" required /> <span>Tôi đã tự làm thử công thức này</span></label>
                    </>
                  )}
                  <button className="btn small pill" type="submit" disabled={checkErrors.length > 0 || premiumMissing > 0 || dupBlocks || outOfQuota}>Gửi duyệt</button>
                </form>
              )}
              {r.status === 'pending_review' && isAuthor && (
                <form action={changeStatusAction}>
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="slug" value={r.slug} />
                  <input type="hidden" name="status" value="draft" />
                  <button className="btn secondary small pill" type="submit">Rút về nháp để sửa</button>
                </form>
              )}
            </div>
            {isAuthor && !makeList.some((m) => m.user_id === user?.id) && (r.status === 'pending_review' || (r.status === 'draft' && checkErrors.length === 0)) && (
              <div className="next-stop">
                <Icon name="science" />
                <div>
                  <strong>{r.status === 'draft' ? 'Bước sau: làm mẻ thử' : 'Đã gửi duyệt, sang bước làm mẻ thử'}</strong>
                  <div className="small muted">{r.status === 'draft' ? 'Gửi duyệt xong là làm được ngay, hoặc thử trước rồi mới gửi.' : 'Không cần đợi kết quả duyệt. Làm một mẻ nhỏ và ghi lại để theo dõi.'}</div>
                </div>
                <div className="row">
                  <Link className="btn secondary small pill" href={`/recipes/${r.slug}/mua`}>Đi chợ nguyên liệu</Link>
                  <Link className={`btn small pill${r.status === 'draft' ? ' secondary' : ''}`} href={`/recipes/${r.slug}/make`}>Làm mẻ thử</Link>
                </div>
              </div>
            )}
            {r.contains_water && r.status === 'draft' && (
              <p className="muted small mb-0">
                Khi gửi duyệt, hệ thống tự thêm một cảnh báo bảo quản mức nguy hiểm. Công thức chỉ được xuất bản sau khi cảnh báo này được duyệt.
              </p>
            )}
          </div>
        )}
        {premiumList.length > 0 && (
          <div className="card premium-standards tool-card">
            <h3 className="aside-title"><Icon name="auto_awesome" /> Tiêu chuẩn công thức Pro{' '}
            <span className={`chip ${premiumMissing ? 'danger' : 'mint'}`}>
              {premiumMissing ? `Còn thiếu ${premiumMissing}/${premiumList.length}` : `Đạt ${premiumList.length}/${premiumList.length}`}
            </span></h3>
            <div className="standards-grid">
              {premiumGroups.map((g) => (
                <div key={g}>
                  <div className="small"><strong>{g}</strong></div>
                  <ul className="small standards">
                    {premiumList.filter((c) => c.group_vi === g).map((c) => (
                      <li key={c.code} className={c.ok ? 'pass' : 'fail'}>{c.ok ? '✓' : '✗'} {c.requirement_vi}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <p className="muted small mb-0">
              Công thức Pro chỉ gửi duyệt và xuất bản được khi đạt đủ các tiêu chuẩn trên.
            </p>
          </div>
        )}
        {!locked && r.contains_water && r.ph_min != null && r.ph_max != null && <PhHelper min={Number(r.ph_min)} max={Number(r.ph_max)} defaultBatch={r.default_batch_g} />}

        <h2>Nhãn thành phần (<Term k="inci" />)</h2>
        <p className="small">{r.inci_label.join(', ')}</p>
        <p className="muted small">Thứ tự được sắp tự động: trên 1% giảm dần, từ 1% trở xuống xếp sau, chất chỉnh pH cuối cùng.</p>

        <UseNotes benefits={r.benefits_vi} usage={r.usage_vi} users={r.target_users_vi} />
        <section id="bo-kit" className="no-print">
          <h2>Mua nguyên liệu</h2>
          {kits.length > 0 && (
            <>
              <h3 className="h3-size">Bộ kit đóng gói sẵn</h3>
              <p className="small muted">Nguyên liệu đã cân sẵn, do thành viên Pro đăng bán. Đặt mua rồi làm theo các bước ở trên.</p>
              <ul className="kit-list">
                {kits.map((k) => (
                  <li key={k.id} className="card kit-row">
                    <div>
                      <Link className="title" href={`/kits/${k.id}`}><strong>{k.title}</strong></Link>
                      {k.status === 'sold_out' && <span className="chip"> Tạm hết hàng</span>}
                      <div className="small muted">{fmtBatch(k.batch_g)} thành phẩm · {kitIncludes(k)} · phí gửi {shipText(k.ship_fee_vnd)} · {k.seller?.display_name ?? 'Thành viên'}</div>
                    </div>
                    <div className="row-actions">
                      <span className="kit-price mono">{kitPrice(k)}</span>
                      {k.status === 'open' && k.seller_id !== user?.id && <Link className="btn pill small-btn" href={`/kits/${k.id}/mua`}>Mua nhanh</Link>}
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
          <details className="card self-kit-box">
            <summary><strong>{openKits.length ? 'Hoặc tự gom bộ kit' : 'Tự gom bộ kit'}</strong> <span className="small muted">· {selfKitRows.length} nguyên liệu cho mẻ {kitBatch} g{selfKitEstimate > 0 && <>, ước tính {formatVnd(Math.round(selfKitEstimate / 100) * 100)}</>}</span></summary>
            {openKits.length === 0 && <p className="small muted mt-s">Mua đủ các món dưới đây là làm được một mẻ.</p>}
            <SelfKit slug={r.slug} batch={kitBatch} rows={selfKitRows} inciOnly={r.inci_label ?? []} equipment={r.equipment} lockedNote={locked} sharing={market.sharing} />
          </details>
          {listed && (isPremium || market.kits) && (
            <p className="small mt-s">
              {isPremium
                ? <Link className="btn secondary pill small-btn" href={`/kits/new?recipe=${r.slug}`}><Icon name="add_circle" /> Đăng bán bộ kit đóng gói sẵn</Link>
                : <>Bạn làm thành thạo công thức này? <Link href="/nang-cap#goi" data-pro="kit" aria-haspopup="dialog">Thành viên Pro</Link> đăng bán được bộ kit đóng gói sẵn.</>}
              {market.kits && <>{' '}<Link className="link-btn" href="/kits">Xem mọi bộ kit</Link></>}
            </p>
          )}
        </section>

        <section id="an-toan" className="tab-warnings">
          <h2>Cảnh báo về thành phần{locked && ' và cách làm'}</h2>
          {hazards.length > 0 && (
            <>
              <p className="small mb-0"><strong>Kiểm tra tự động chất cấm và phối hợp</strong></p>
              <Hazards hazards={hazards} />
              {hazardFails > 0 && (
                <details className="small"><summary>Xem quy tắc chất cấm và giới hạn cộng dồn</summary><HazardRules heading="h3" /></details>
              )}
            </>
          )}
          {tabWarnings['thanh-phan'].length > 0
            ? <Warnings warnings={tabWarnings['thanh-phan']} showAll />
            : hazards.length === 0 && <p className="muted">Không có cảnh báo riêng về thành phần.</p>}
          {otherWarnings.length > 0 && (
            <p className="small no-print">Còn cảnh báo ở: {otherWarnings.map((x, i) => <span key={x.href}>{i > 0 && ', '}<a href={x.href}>{x.text} ({x.n})</a></span>)}.</p>
          )}
        </section>
      </div>

      <aside className="recipe-aside">
        <div className="panel">
          <div className="panel-head">
            <span className="spark"><Icon name="science" /></span>
            <div>
              <h2>Thông số công thức</h2>
              <p className="small muted">Bảo quản, pH và tác giả</p>
            </div>
          </div>
          <dl className="facts">
            {r.ph_min != null && <><dt>pH mục tiêu</dt><dd>{viNumber(r.ph_min)}–{viNumber(r.ph_max ?? r.ph_min)}</dd></>}
            <dt>Chứa nước</dt><dd>{r.contains_water ? 'Có, bắt buộc chất bảo quản' : 'Không'}</dd>
            {r.preservative_system.length > 0 && <><dt>Hệ bảo quản</dt><dd>{r.preservative_system.join(', ')}</dd></>}
            {r.estimated_shelf_life_months != null && <><dt>Hạn dùng ước tính</dt><dd>{r.estimated_shelf_life_months} tháng</dd></>}
            {r.storage_vi && <><dt>Bảo quản</dt><dd>{r.storage_vi}</dd></>}
            {r.active_time_min != null && <><dt>Thời gian làm</dt><dd>~{r.active_time_min} phút</dd></>}
            {r.cost_tier && <><dt>Chi phí</dt><dd>{label(COST, r.cost_tier)}</dd></>}
            {r.skin_types.length > 0 && <><dt>Tác giả đề xuất</dt><dd>{r.skin_types.map((s) => label(SKIN, s)).join(', ')}</dd></>}
            <dt>Thuần chay</dt><dd>{r.is_vegan ? 'Có' : 'Không'}</dd>
            <dt>Mẻ chuẩn</dt><dd>{r.default_batch_g} g</dd>
            <dt>Tác giả</dt><dd>{r.author_id ? <UserLink id={r.author_id} name={r.author_display} /> : r.author_display}</dd>
            <dt>Phiên bản</dt><dd><Link href={`/recipes/${r.slug}/history`}>{r.version}</Link></dd>
            {r.tags.length > 0 && <><dt>Nhãn</dt><dd>{r.tags.map((t, i) => <span key={t.id}>{i > 0 && ', '}<Link href={`/?tag=${t.id}`}>{t.label_vi}</Link></span>)}</dd></>}
          </dl>
        </div>
        {mySources.length > 0 && (
          <div className="card no-print">
              <p className="small m-0 mt-s"><strong>Bạn có nguồn riêng</strong> cho nguyên liệu trong công thức:</p>
              <ul className="small m-0">
                {mySources.map((x) => (
                  <li key={x.id}>
                    <Link href={`/my/sources#nguon-${x.id}`}>{x.name}</Link>
                    <span className="muted"> · thay {ingNameOf.get(x.ingredient_id) ?? x.ingredient_id} · {(SOURCE_STAGE[x.stage] ?? x.stage).toLowerCase()}</span>
                  </li>
                ))}
              </ul>
              <p className="small muted m-0 mt-s">Làm mẻ rồi ghi nguồn ở trang mẻ để so kết quả với hàng mua.</p>
          </div>
        )}
        {isPremiumRecipe ? (
        <div className="license">
          <strong>Công thức Pro · {PREMIUM_LICENSE_NAME}.</strong> Công thức do ban biên tập OpenCosmetic soạn và kiểm tra theo bộ
          tiêu chuẩn Pro (công thức, quy trình, công dụng, đối tượng sử dụng). Thành viên Pro được tự làm để dùng cho bản thân;
          không chia sẻ lại công thức.
        </div>
        ) : r.visibility === 'exclusive' ? (
        <div className="license">
          <strong>Công thức độc quyền · {EXCLUSIVE_LICENSE_NAME}.</strong> Công thức được thiết kế riêng theo hồ sơ da của người đặt.
          Chỉ dùng cho bản thân; không chia sẻ lại, không bán công thức hay sản phẩm làm từ công thức này.
          {r.request_id && (isStaff || user?.id === r.exclusive_for) && (
            <div className="mt-s"><Link href={`/exclusive/${r.request_id}`}>Xem yêu cầu và hồ sơ da</Link></div>
          )}
        </div>
        ) : (
        <div className="license">
          <strong>Giấy phép {LICENSE_NAME}.</strong> Bạn được tự do sao chép, chỉnh sửa và chia sẻ lại công thức này, kể cả
          cho mục đích thương mại, miễn là ghi nguồn và chia sẻ bản phái sinh theo cùng giấy phép.{' '}
          <a href={LICENSE_URL} rel="license">Xem giấy phép</a>
          <div className="muted mt-s">
            Ghi nguồn: “{r.title_vi}” – {r.author_display}, OpenCosmetic, phiên bản {r.version}
            {r.origin && !r.is_new_version && <>; phái sinh từ “{r.origin.title_vi}” – {r.origin.author_display}</>}.
          </div>
        </div>
        )}
      </aside>
    </div>
  )

  const stepsTab = (
    <>
      <h2 className="sr-only">Cách làm</h2>
      {procNotes.length > 0 && (
        <ul className="proc-notes">
          {procNotes.map((n) => <li key={n.text} className={n.level}>{n.level === 'warn' ? 'Lưu ý: ' : ''}{n.text}</li>)}
        </ul>
      )}
      <ol className="recipe-steps">{r.steps.map((s) => <li key={s.step_no}>{s.text_vi}</li>)}</ol>
      {canMake && <StepNav className="no-print" back={<span className="muted small">Có lượng cân theo mẻ, nhiệt độ và hẹn giờ.</span>}><Link className="btn pill" href={`/recipes/${r.slug}/make`}>Bắt đầu làm từng bước <Icon name="arrow_forward" /></Link></StepNav>}

      <h2>Dụng cụ</h2>
      {myKit && myKit.size > 0 && r.equipment.length > 0 && (
        <p className={`small ${kitMissing.length ? 'notice' : 'ok-text'}`}>
          {kitMissing.length
            ? <>Bạn có {r.equipment.length - kitMissing.length}/{r.equipment.length} dụng cụ. Còn thiếu: <strong>{kitMissing.map((e) => e.name_vi).join(', ')}</strong>.</>
            : <>Bạn có đủ {r.equipment.length} dụng cụ cho công thức này.</>}{' '}
          <IconLink href="/my/equipment" icon="handyman" label="Bộ dụng cụ của tôi" />
        </p>
      )}
      <ul className="equip-list">
        {r.equipment.map((e) => (
          <li key={e.id} className={myKit && myKit.size ? (myKit.has(e.id) ? 'have' : 'lack') : ''}>
            <EquipIcon id={e.id} size={36} />
            <span>{e.name_vi}{e.note && <span className="muted small"> – {e.note}</span>}
              {myKit && myKit.size > 0 && <span className="tiny block">{myKit.has(e.id) ? '✓ Bạn có' : '✕ Còn thiếu'}</span>}
            </span>
          </li>
        ))}
      </ul>
      <p className="small"><Link href="/equipment">Cách dùng dụng cụ và các thao tác cơ bản</Link>{user && (!myKit || !myKit.size) && <> · <Link href="/my/equipment">Đánh dấu dụng cụ bạn có</Link></>}</p>

      <details id="quy-trinh" className="card">
        <summary><strong>Sơ đồ thứ tự các pha và nhiệt độ</strong></summary>
        <ProcessMap flow={flow} />
        {tempProf && (
          <>
            <h3>Nhiệt độ theo thời gian</h3>
            <TempChart p={tempProf} />
          </>
        )}
      </details>

      {tabWarnings['cach-lam'].length > 0 && (
        <section id="canh-bao-cach-lam" className="tab-warnings">
          <h2>Cảnh báo về cách làm</h2>
          <Warnings warnings={tabWarnings['cach-lam']} showAll />
        </section>
      )}
    </>
  )

  const fitTab = (
    <>
      <div id="loai-da">
        <SkinCompat scores={(skinData ?? []) as SkinScore[]} declared={r.skin_types.filter((x) => x in SKIN_TYPE)} feedback={(fbSummary ?? []) as FeedbackSummary[]} />
        {((skinData ?? []) as SkinScore[]).length > 0 && (
          <ProfileFit
            slug={r.slug}
            recipeId={r.id}
            loggedIn={!!user}
            canFeedback={published || archived}
            profiles={profiles}
            current={currentProfile}
            fit={fit}
            mine={(myFb ?? null) as MyFeedback | null}
          />
        )}
      </div>
      <section id="tuan-thu" className="compliance">
        <h2>Tuân thủ pháp lý</h2>
        <p className="small">
          {r.target_regions?.length
            ? <>Công thức hướng tới khung pháp lý: <strong>{r.target_regions.map(regionName).join(', ')}</strong>.{published && ' Giới hạn thành phần được kiểm trước khi đăng.'}</>
            : <>Chưa chọn khu vực pháp lý áp dụng.</>}
        </p>
        <form method="get" action={`/recipes/${r.slug}#tuan-thu`} className="row small no-print">
          <span>Xem theo khu vực:</span>
          {REGION_CODES.map((c) => (
            <label key={c} className="check"><input type="checkbox" name="kv" value={c} defaultChecked={viewRegions.includes(c)} /> {regionName(c)}</label>
          ))}
          <button className="btn secondary small pill" type="submit">Xem</button>
        </form>
        <table className="small">
          <thead><tr><th>Khu vực</th><th>Khung pháp lý áp dụng</th><th>Đánh giá</th></tr></thead>
          <tbody>
            {viewRegions.map((c) => {
              const g = regionInfo.get(c)
              const rows = legalRows.filter((x) => x.region_code === c)
              const v = regionVerdict(rows)
              return (
                <tr key={c}>
                  <td><strong>{regionName(c)}</strong>{r.target_regions?.includes(c) && <div className="muted">khu vực đã chọn</div>}</td>
                  <td>{g?.framework_vi}<div className="muted">{g?.authority_vi}</div></td>
                  <td>
                    {isPremium && !locked ? (
                      <><span className={`verdict ${v.cls}`}>{v.text}</span>{' '}<Link href={`/recipes/${r.slug}/legal#${c.toLowerCase()}`}>Chi tiết</Link></>
                    ) : (
                      <span className="muted">Dành cho thành viên Pro</span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {!isPremium && (
          <p className="small">
            <Link href="/nang-cap#goi" data-pro="legal" aria-haspopup="dialog">Nâng cấp Pro</Link> để xem công thức đạt hay không đạt theo giới hạn thành phần của từng khu vực.
          </p>
        )}
        <p className="muted small">
          Đánh giá chỉ xét giới hạn thành phần (chất bảo quản, chất gây dị ứng…) trong dữ liệu OpenCosmetic; muốn bán sản phẩm vẫn cần
          hoàn tất thủ tục công bố / đăng ký và ghi nhãn của thị trường đó. Không phải tư vấn pháp lý.
        </p>
        <div className="row no-print">
          <Link className="btn secondary small pill" href={`/recipes/${r.slug}/legal`}>Tra cứu 6 khu vực</Link>
        </div>
      </section>
      {published && (
        <section id="gui-duyet" className="card tonal">
          <h2 className="mt-0"><Icon name="verified" /> Đã duyệt và đăng</h2>
          <p className="small">
            {r.published_at ? <>Đăng ngày <strong>{new Date(r.published_at).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</strong>, phiên bản {r.version}.</> : <>Phiên bản {r.version}.</>}{' '}
            {isAuthor ? 'Công thức đã đăng thì không sửa thẳng được, để người đang làm theo không bị đổi giữa chừng. Muốn sửa thì tạo phiên bản mới.' : 'Mọi người xem và làm theo được.'}
          </p>
          <div className="row no-print">
            {isAuthor && <a className="btn small pill" href="#cong-cu">Tạo phiên bản mới</a>}
            <Link className="btn secondary small pill" href={`/recipes/${r.slug}/history`}>Lịch sử phiên bản</Link>
            <Link className="btn secondary small pill" href="/transparency">Cách kiểm duyệt</Link>
          </div>
        </section>
      )}
      {skinNotes > 0 && (
        <section id="canh-bao-da-phap-ly" className="tab-warnings">
          <h2>Cảnh báo về da và pháp lý</h2>
          {r.allergen_flags.length > 0 && <p className="small"><span className="chip danger">Dị ứng: {r.allergen_flags.join(', ')}</span></p>}
          {r.contraindications_vi && <div className="notice"><strong>Không dùng cho / thận trọng:</strong> <span className="prewrap">{r.contraindications_vi}</span></div>}
          {tabWarnings['da-phap-ly'].length > 0 && <Warnings warnings={tabWarnings['da-phap-ly']} showAll />}
        </section>
      )}
    </>
  )

  const communityTab = (
    <>
      <section id="phan-tich" className="card mb-m">
        <h2 className="mt-0 h3-size">Phân tích công thức</h2>
        <ul className="finish-list bare">
          {analysis.map((a) => (
            <li key={a.title} className={a.ok ? 'done' : a.ok === false ? 'wait' : ''}>
              <Icon name={a.ok ? 'check_circle' : a.ok === false ? 'warning' : 'remove_circle'} />
              <a href={a.href}>{a.title}</a>
              <span className="small">{a.text}</span>
            </li>
          ))}
        </ul>
        <div className="row no-print mt-s">
          <Link className="btn secondary small pill" href={`/giai-ma-nhan?recipe=${r.slug}#khoang-toi-uu`}>Phân tích khoảng tối ưu</Link>
          <Link className="btn secondary small pill" href={`/recipes/${r.slug}/optimize`}>Tối ưu và cải tiến</Link>
        </div>
      </section>
      <section id="cong-dong">
        <h2 className="sr-only">Đánh giá và bình luận</h2>
        {published && (
          <p className="small">
            <Link href={`/community?recipe=${encodeURIComponent(r.id)}`}>Thảo luận về công thức này</Link> ·{' '}
            <Link href={`/community/new?recipe=${encodeURIComponent(r.id)}`}>Mở chủ đề mới</Link>
          </p>
        )}
        {!published && <p className="muted">Bình luận, đánh giá và “đã làm thử” mở khi công thức được xuất bản.</p>}
        {published && !agreed && <RulesGate next={`/recipes/${r.slug}#cong-dong`} to="bình luận và đánh giá" />}

        {(published || archived) && (
          <RecipeReviews
            slug={r.slug}
            recipeId={r.id}
            hairCare={r.category === 'hair_care'}
            canReview={published && agreed}
            loggedIn={!!user}
            userId={user?.id ?? null}
            isStaff={isStaff}
            hasMade={!!user && makers.has(user.id)}
            mine={(myRating ?? null) as MyReview | null}
            reviews={reviews}
            makers={makers}
            summary={ext}
            avgStars={stats?.rating_count ? Number(stats.avg_stars) : null}
            ratingCount={stats?.rating_count ?? 0}
            filterSkin={sp.rv ?? null}
            helpful={helpful}
          />
        )}

        {published && user && (
          <div className="layout-2">
            <form action={logMake} className="card">
              <input type="hidden" name="slug" value={r.slug} />
              <input type="hidden" name="recipe_id" value={r.id} />
              <strong>Tôi đã làm thử</strong>
              <div className="row mt-s">
                <input name="batch_g" type="number" min={1} placeholder="Mẻ (g)" className="input-s" />
                {r.contains_water && <input name="ph_measured" inputMode="decimal" placeholder="pH đo được" className="input-s" />}
                <button className="btn small pill" type="submit">Ghi lại</button>
              </div>
              <textarea name="note" placeholder="Kết quả, mẹo, điều chỉnh (tuỳ chọn)" className="mt-s note-input" />
              <label className="small check-line mt-xs">
                <input type="checkbox" name="deduct" value="1" defaultChecked />
                <span>Trừ lượng đã dùng khỏi <Link href="/my/pantry#chi-tiet">tủ nguyên liệu</Link> <span className="muted">(chỉ món có ghi lượng còn lại)</span></span>
              </label>
            </form>
          </div>
        )}

        {stability && stability.tracked_makes > 0 && (
          <div className="card small stability-card" id="on-dinh">
            <strong>Độ ổn định từ cộng đồng</strong>
            <p className="m-s">
              {stability.tracked_makes} mẻ có nhật ký theo dõi ({stability.tracked_4w} mẻ theo dõi từ 4 tuần trở lên, lâu nhất {stability.max_week} tuần).
              Ở lần kiểm tra gần nhất: {stability.mold} mẻ có mốc, {stability.separated} tách lớp, {stability.smell_changed} đổi mùi, {stability.color_changed} đổi màu.
            </p>
            {stability.mold > 0 && <p className="error m-0">Có mẻ bị mốc: kiểm tra kỹ vệ sinh và hệ bảo quản trước khi làm.</p>}
            <p className="muted m-0">Số liệu do thành viên tự ghi, không thay cho kiểm nghiệm độ ổn định.</p>
          </div>
        )}
        {makeList.length > 0 && (
          <>
            <h3>Mẻ làm thử gần đây</h3>
            <ul className="small">
              {makeList.map((m) => {
                const c = latestCheck.get(m.id)
                return (
                  <li key={m.id}>
                    <strong><UserLink id={m.user_id} name={m.author?.display_name} /></strong> · {m.made_on}
                    {m.batch_g ? ` · ${m.batch_g} g` : ''}
                    {m.ph_measured != null ? ` · pH ${String(m.ph_measured).replace('.', ',')}` : ''}
                    {c && <> · <em>tuần {c.week}: {checkSummary(c)}</em></>}
                    {m.note && <> – {m.note}</>}
                    {user?.id === m.user_id && <> · <Link href={`/my/batches#me-${m.id}`}>ghi nhật ký</Link></>}
                  </li>
                )
              })}
            </ul>
          </>
        )}

        <h3>Bình luận</h3>
        {((comments ?? []) as unknown as C[]).length === 0 && <p className="muted">Chưa có bình luận.</p>}
        {((comments ?? []) as unknown as C[]).map((c) => (
          <div key={c.id} className={`comment ${c.status === 'hidden' ? 'hidden' : ''}`}>
            <div className="small">
              <strong><UserLink id={c.user_id} name={c.author?.display_name} /></strong>{' '}
              <span className="muted">{new Date(c.created_at).toLocaleString('vi-VN')}</span>
              {c.status === 'hidden' && <span className="muted"> · đã ẩn</span>}
            </div>
            <div className="prewrap">{c.body}</div>
            <div className="row small">
              {user?.id === c.user_id && (
                <form action={deleteComment}>
                  <input type="hidden" name="slug" value={r.slug} />
                  <input type="hidden" name="id" value={c.id} />
                  <button className="btn secondary small pill" type="submit">Xoá</button>
                </form>
              )}
              {user && user.id !== c.user_id && c.status === 'visible' && (
                <ReportButton type="comment" id={c.id} back={`/recipes/${r.slug}#cong-dong`} />
              )}
              {isStaff && (
                <form action={moderateComment}>
                  <input type="hidden" name="slug" value={r.slug} />
                  <input type="hidden" name="id" value={c.id} />
                  <input type="hidden" name="status" value={c.status === 'hidden' ? 'visible' : 'hidden'} />
                  <button className="btn secondary small pill" type="submit">{c.status === 'hidden' ? 'Hiện lại' : 'Ẩn'}</button>
                </form>
              )}
            </div>
          </div>
        ))}
        {published && agreed && (
          <form action={addComment} className="comment-form">
            <input type="hidden" name="slug" value={r.slug} />
            <input type="hidden" name="recipe_id" value={r.id} />
            <textarea name="body" required maxLength={4000} placeholder="Chia sẻ câu hỏi hoặc kinh nghiệm của bạn…" />
            <button className="btn pill mt-s" type="submit">Gửi bình luận</button>
          </form>
        )}

        {user && (
          <details className="propose-warning">
            <summary>Đề xuất cảnh báo an toàn cho công thức này</summary>
            <form action={proposeWarning} className="card pop-form wide">
              <input type="hidden" name="slug" value={r.slug} />
              <input type="hidden" name="recipe_id" value={r.id} />
              <div className="row">
                <select name="severity" defaultValue="warning">
                  {Object.entries(SEVERITY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
                <select name="category" defaultValue="usage">
                  {Object.entries(WARNING_CATEGORY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
              <textarea name="text_vi" required minLength={10} placeholder="Mô tả rủi ro và cách phòng tránh, kèm nguồn nếu có" className="mt-s" />
              <p className="muted small">Đề xuất sẽ ở trạng thái chờ duyệt cho đến khi điều hành viên xem xét. Bạn không thể tự duyệt đề xuất của mình.</p>
              <button className="btn small pill" type="submit">Gửi đề xuất</button>
            </form>
          </details>
        )}
      </section>

      {(photos.length > 0 || (published && user)) && (
        <section id="anh">
          <h2>Ảnh thành phẩm</h2>
          {photos.length === 0 && <p className="muted small">Chưa có ảnh. Làm thử rồi chia sẻ ảnh thành phẩm của bạn nhé.</p>}
          <div className="photo-grid">
            {photos.map((p) => {
              const url = photoUrls.get(p.path)
              return (
                <figure key={p.id} className={`photo${p.status !== 'visible' ? ' pending' : ''}`}>
                  {url ? (
                    <a href={url} target="_blank" rel="noopener noreferrer">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt={p.caption ?? `Ảnh ${r.title_vi}`} loading="lazy" />
                    </a>
                  ) : (
                    <div className="photo-missing small muted">Không tải được ảnh</div>
                  )}
                  <figcaption className="small">
                    {p.caption && <>{p.caption} · </>}
                    <UserLink id={p.user_id} name={p.author?.display_name} />
                    {p.status === 'pending' && <> · <strong>chờ duyệt</strong></>}
                    {p.status === 'hidden' && <> · <strong>đã ẩn</strong></>}
                  </figcaption>
                  <div className="row-actions small">
                    {(user?.id === p.user_id || isStaff) && (
                      <form action={deletePhoto}><input type="hidden" name="slug" value={r.slug} /><input type="hidden" name="id" value={p.id} /><button className="linkish" type="submit">Xoá</button></form>
                    )}
                    {isStaff && p.status !== 'visible' && (
                      <form action={moderatePhotoAction}><input type="hidden" name="slug" value={r.slug} /><input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value="visible" /><button className="linkish" type="submit">Duyệt</button></form>
                    )}
                    {isStaff && p.status === 'visible' && (
                      <form action={moderatePhotoAction}><input type="hidden" name="slug" value={r.slug} /><input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value="hidden" /><button className="linkish" type="submit">Ẩn</button></form>
                    )}
                    {user && user.id !== p.user_id && p.status === 'visible' && <ReportButton type="photo" id={p.id} back={`/recipes/${r.slug}#anh`} />}
                  </div>
                </figure>
              )
            })}
          </div>
          {published && user && (
            <details className="no-print mt-s">
              <summary>Đăng ảnh thành phẩm</summary>
              <form action={uploadPhoto} className="card stack small pop-form">
                <input type="hidden" name="slug" value={r.slug} />
                <input type="hidden" name="recipe_id" value={r.id} />
                <input type="file" name="photo" accept="image/jpeg,image/png,image/webp" required />
                <input name="caption" maxLength={300} placeholder="Chú thích (không bắt buộc)" />
                {myMakes.length > 0 && (
                  <select name="make_id" defaultValue="">
                    <option value="">Không gắn với mẻ nào</option>
                    {myMakes.map((m) => <option key={m.id} value={m.id}>Mẻ ngày {m.made_on}{m.batch_g ? `, ${m.batch_g} g` : ''}</option>)}
                  </select>
                )}
                <p className="muted m-0">JPEG, PNG hoặc WebP, tối đa 3 MB. Ảnh hiện công khai sau khi điều hành viên duyệt. Không đăng ảnh có khuôn mặt hay thông tin cá nhân của người khác.</p>
                <div><button className="btn small-btn" type="submit">Tải ảnh lên</button></div>
              </form>
            </details>
          )}
        </section>
      )}

      {(endorsements.length > 0 || canEndorse) && (
        <section id="tham-dinh">
          <h2>Thẩm định chuyên môn</h2>
          <p className="small muted">
            Chuyên gia (dược sĩ, kỹ sư hoá mỹ phẩm…) do ban quản trị xác minh đọc công thức và ghi nhận xét. Thẩm định không thay cho kiểm nghiệm
            vi sinh hay độ ổn định.
          </p>
          <ul className="forum-list">
            {endorsements.map((e) => (
              <li key={e.id} className="card">
                <strong><UserLink id={e.expert_id} name={e.expert?.display_name} /></strong>
                {e.expert?.expert_title && <span className="chip">{e.expert.expert_title}</span>}
                <span className="small muted"> · phiên bản {e.version} · {new Date(e.created_at).toLocaleDateString('vi-VN')}</span>
                {e.version !== r.version && <span className="small muted"> (công thức đã sửa sau khi thẩm định)</span>}
                <div className="prewrap small">{e.note}</div>
                {(e.expert_id === user?.id || isAdmin) && (
                  <form action={withdrawEndorsement}>
                    <input type="hidden" name="slug" value={r.slug} />
                    <input type="hidden" name="id" value={e.id} />
                    <button className="btn secondary small-btn" type="submit">{e.expert_id === user?.id ? 'Rút lại thẩm định' : 'Gỡ thẩm định'}</button>
                  </form>
                )}
              </li>
            ))}
          </ul>
          {canEndorse && (
            <details>
              <summary>Thẩm định công thức này</summary>
              <form action={endorseRecipe} className="card stack small pop-form wide">
                <input type="hidden" name="slug" value={r.slug} />
                <input type="hidden" name="recipe_id" value={r.id} />
                <textarea name="note" required minLength={20} maxLength={2000} rows={4}
                  placeholder="Nhận xét: tỷ lệ, hệ bảo quản, pH, độ an toàn, điều kiện dùng; điểm cần lưu ý." />
                <button className="btn" type="submit">Ghi nhận thẩm định</button>
              </form>
            </details>
          )}
        </section>
      )}

      {tabWarnings['danh-gia'].length > 0 && (
        <section id="canh-bao-con-lai" className="tab-warnings">
          <h2>Cảnh báo khác</h2>
          <Warnings warnings={tabWarnings['danh-gia']} showAll />
        </section>
      )}

      <Suspense><ForkPart tree={forkTree} show={(t) => <ForkTree tree={t} currentId={r.id} currentSlug={r.slug} />} /></Suspense>
    </>
  )

  // Công thức Pro và độc quyền: chặn sao chép và đóng dấu chìm tên người xem (tác giả và ban quản trị không bị chặn)
  const layers = vialLayers(r.phases.flatMap((p) => p.items.map((i) => ({ id: i.ingredient.id, pct: Number(i.percentage), functions: i.ingredient.functions ?? [] }))))
  const plants = recipePlants(r.phases.flatMap((p) => p.items.map((i) => i.ingredient.inci_name)))
  const protect = (isPremiumRecipe || r.visibility === 'exclusive') && !locked && !isAuthor && !isStaff
  const page = (
    <article>
      <nav className="crumbs small" aria-label="Đường dẫn">
        {isPremiumRecipe ? <Link href="/nang-cap">Công thức Pro</Link> : <Link href="/">Công thức mở</Link>}
        <span aria-hidden="true">/</span><span>{r.title_vi}</span>
      </nav>
      <RecipeJourney slug={r.slug} />

      {archived && (
        <div className="notice status-notice">
          <strong>Đây là phiên bản cũ (phiên bản {r.version}).</strong>{' '}
          {r.successor ? (
            <>Đã có <Link href={`/recipes/${r.successor.slug}`}>phiên bản {r.successor.version}</Link>. Hãy dùng bản mới nhất khi làm. <Link href={`/recipes/${r.slug}/history`}>Xem lịch sử phiên bản</Link>.</>
          ) : (
            <>Công thức này đã được lưu trữ và không còn được khuyến nghị.</>
          )}
        </div>
      )}

      {!published && !archived && (
        <div className="notice status-notice">
          <strong>Trạng thái: {label(RECIPE_STATUS, r.status)}.</strong> Chỉ tác giả và điều hành viên thấy trang này.
          {(blockers as string[] | null)?.length ? (
            <> Chưa thể xuất bản vì còn {(blockers as string[]).length} cảnh báo nguy hiểm chưa duyệt.</>
          ) : (
            <> Không còn cảnh báo nguy hiểm nào chặn xuất bản.</>
          )}
          {isStaff && <> <Link href={(blockers as string[] | null)?.length ? `/admin/warnings#${(blockers as string[])[0]}` : `/admin/recipes?q=${r.id}`}>{(blockers as string[] | null)?.length ? 'Xử lý cảnh báo này' : 'Mở trong trang kiểm duyệt'}</Link>.</>}
          {r.status === 'rejected' && isAuthor && (
            <div className="mt-s">
              Điều hành viên đã trả công thức về để sửa. Bấm <Link href={`/recipes/${r.slug}/edit`}>Sửa</Link>: khi lưu, công thức chuyển về nháp,
              sau đó bạn gửi duyệt lại.
            </div>
          )}
          {lastNote && (
            <div className="review-note mt-s" id="ghi-chu-duyet">
              <strong>Ghi chú của người duyệt</strong> <span className="muted small">({label(RECIPE_STATUS, lastNote.to_status)}, {new Date(lastNote.created_at).toLocaleString('vi-VN')})</span>
              <div className="prewrap">{lastNote.note}</div>
              {reviewNotes.length > 1 && (
                <details className="small">
                  <summary>Ghi chú trước ({reviewNotes.length - 1})</summary>
                  <ul>
                    {reviewNotes.slice(1).map((n, i) => (
                      <li key={i}>{new Date(n.created_at).toLocaleString('vi-VN')} · {label(RECIPE_STATUS, n.to_status)}: {n.note}</li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          )}
        </div>
      )}

      {isStaff && !published && !archived && r.visibility !== 'exclusive' && (
        <form action={setVisibilityAction} className="small no-print row tool-row">
          <input type="hidden" name="id" value={r.id} />
          <input type="hidden" name="slug" value={r.slug} />
          <input type="hidden" name="visibility" value={isPremiumRecipe ? 'public' : 'premium'} />
          <button className="btn secondary small pill" type="submit">
            {isPremiumRecipe ? 'Chuyển thành công thức mở' : 'Chuyển thành công thức Pro'}
          </button>
          <span className="muted">
            Loại hiện tại: {isPremiumRecipe ? 'công thức Pro (chỉ thành viên Pro xem đủ)' : 'công thức mở (CC BY-SA 4.0)'}. Chỉ đổi được trước khi xuất bản.
          </span>
        </form>
      )}
      <Flash />
      {listed && !locked && <KitDrawer source={{ recipeId: r.id }} title={r.title_vi} selfBuyHref={`/recipes/${r.slug}/mua`} openNow={sp.kit === '1'} />}

      <header className="recipe-hero">
        <div className="recipe-hero-text">
          <div className="hero-badges">
            {r.visibility === 'exclusive' && <span className="badge">Công thức độc quyền</span>}
            {isPremiumRecipe && <span className="badge premium">Pro</span>}
            {endorsements.length > 0 && <a href="#tham-dinh" className="badge endorsed">✓ Đã thẩm định bởi {endorsements.length} chuyên gia</a>}
          </div>
          <h1>{r.title_vi}</h1>
          {r.description_vi && <p className="lead">{r.description_vi}</p>}
          <p className="small muted m-0">
            {label(CATEGORY, r.category)} · {label(PRODUCT_TYPE, r.product_type)}
            {!!stats?.rating_count && <> · <a href="#danh-gia">★ {Number(stats.avg_stars).toFixed(1).replace('.', ',')} ({stats.rating_count} đánh giá)</a></>}
            {!!stats?.make_count && <> · {stats.make_count} lượt làm thử</>}
          </p>
          {listed && <SkinMatchBadge match={skinMatch.get(r.id)} category={r.category} />}
          {r.origin && (
            <div className="muted small">
              {r.is_new_version ? `Phiên bản ${r.version}, thay cho ` : 'Bản phái sinh của '}
              <Link href={`/recipes/${r.origin.slug}`}>
                {r.is_new_version ? `phiên bản ${r.origin.version}` : `“${r.origin.title_vi}” – ${r.origin.author_display}`}
              </Link>
              {' · '}<Link href={`/recipes/${r.slug}/compare`}>{r.is_new_version ? 'Xem thay đổi' : 'So sánh với bản gốc'}</Link>
              <Suspense><ForkPart tree={forkTree} show={() => <> · <a href="#cay-phai-sinh">Xem cây phái sinh</a></>} /></Suspense>
              {r.is_new_version && <> · <Link href={`/recipes/${r.slug}/history`}>Lịch sử phiên bản</Link></>}
            </div>
          )}
          {!r.origin && (
            <Suspense>
              <ForkPart tree={forkTree} show={(t) => (
                <div className="muted small">
                  Có {t.size - 1} bản phái sinh từ công thức này · <a href="#cay-phai-sinh">Xem cây phái sinh</a>
                </div>
              )} />
            </Suspense>
          )}
          <dl className="hero-stats">
            <div><dt>Độ khó</dt><dd>{label(DIFFICULTY, r.difficulty)}</dd></div>
            {r.active_time_min != null && <div><dt>Thời gian làm</dt><dd className="mono">~{r.active_time_min} phút</dd></div>}
            {r.ph_min != null && <div><dt>pH mục tiêu</dt><dd className="mono">{viNumber(r.ph_min)}–{viNumber(r.ph_max ?? r.ph_min)}</dd></div>}
            {r.estimated_shelf_life_months != null && <div><dt>Hạn dùng</dt><dd className="mono">{r.estimated_shelf_life_months} tháng</dd></div>}
          </dl>
        </div>
        <figure className="recipe-hero-pic" data-cat={r.category}>
          <Vial layers={layers} plants={plants} shape={vialShape(r.title_vi, r.category, r.product_type === 'rinse_off')} live />
          {layers.length > 0 && <figcaption><VialKey layers={layers} /></figcaption>}
          <MotionToggle corner />
        </figure>
      </header>

      {made && <MadeBanner quote={made} slug={r.slug} admin={isAdmin} />}

      {shopKit && (
        <div className="card buy-banner no-print">
          <Icon name="inventory_2" />
          <div>
            <strong>Mua bộ kit nguyên liệu cho công thức này</strong>
            <div className="small muted">Chọn cỡ mẻ, bỏ món đã có ở nhà, kèm dụng cụ nếu cần</div>
          </div>
          <button type="button" className="btn pill small-btn" data-kit-open aria-haspopup="dialog">Mua bộ kit</button>
        </div>
      )}

      {openKits.length > 0 && (
        <div className="card buy-banner no-print">
          <Icon name="shopping_cart" />
          <div>
            <strong>Mua bộ kit cân sẵn, nhận về là làm</strong>
            <div className="small muted">{openKits.length} bộ kit từ {kitPrice(openKits[0])} · không phải mua cả chai lớn cho một mẻ nhỏ</div>
          </div>
          <div className="row-actions">
            <Link className="btn pill small-btn" href={`/kits/${openKits[0].id}/mua`}>Mua nhanh</Link>
            {openKits.length > 1 && <Link className="btn secondary pill small-btn" href="#bo-kit">So sánh {openKits.length} bộ</Link>}
          </div>
        </div>
      )}

      {user && published && <SaveAfterLogin recipeId={r.id} slug={r.slug} saved={isFavorite} />}
      <RecipeTabs
        tabs={[
          { key: 'thanh-phan', label: 'Thành phần', content: ingredientsTab },
          ...(locked ? [] : [{ key: 'cach-lam', label: 'Cách làm', content: stepsTab }]),
          { key: 'hop-da-phap-ly', label: 'Da và pháp lý', content: fitTab },
          { key: 'cong-dong-danh-gia', label: `Đánh giá${feedbackCount ? ` (${feedbackCount})` : ''}`, content: communityTab },
        ]}
      />
      <ReadMore posts={postsAboutRecipe(r.slug)} title="Bài viết hướng dẫn" />

    </article>
  )
  return protect ? <ProtectedContent owner={viewerMark(user, profile)}>{page}</ProtectedContent> : page
}
