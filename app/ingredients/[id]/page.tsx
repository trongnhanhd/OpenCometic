import { COMEDO_SOURCES } from '@/lib/ingredient-article-refs'
import { KIND_VI } from '@/lib/hlb'
import Term from '@/components/Term'
import Evidence from '@/components/ingredients/Evidence'
import { BENEFITS, tagsOf } from '@/lib/evidence'
import { IngredientField } from '@/components/IngredientPick'
import type { Metadata } from 'next'
import Link from '@/components/Link'
import { OFFER_KIND, fmtAmount, myArea, offerPrice } from '@/lib/sharing'
import { gbDay, gbPerG } from '@/lib/groupbuys'
import { formatVnd } from '@/lib/labels'
import { LISTING_SELECT, PRICE_STAT_SELECT, fmtDay, fmtGram, goHref, isStale, listingVndPerG, loadActivePartners, per100g, webSearch, type Listing, type PriceStat } from '@/lib/suppliers'
import { IngredientShops } from '@/components/ShopPlan'
import { sortLinks } from '@/lib/buy-links'
import { loadBuyLinks } from '@/lib/buy-links-load'
import RulesGate from '@/components/RulesGate'
import Icon from '@/components/Icon'
import MotionToggle from '@/components/MotionToggle'
import Vial from '@/components/recipes/Vial'
import { recipePlants } from '@/lib/plants'
import { doseLayers, layerName, wholeLayer } from '@/lib/vial'
import WatchButton from '@/components/WatchButton'
import UserLink from '@/components/UserLink'
import { notFound } from 'next/navigation'
import ProtectedContent from '@/components/ProtectedContent'
import { viewerMark } from '@/lib/protect'
import { getAuth, getViewer } from '@/lib/supabase/server'
import JsonLd from '@/components/JsonLd'
import { breadcrumbLd, ingredientMeta } from '@/lib/seo'
import ReadMore from '@/components/blog/ReadMore'
import { postsAboutIngredient } from '@/lib/blog'
import { ARTICLE_SOURCES, ingredientArticle, isBaseArticle } from '@/lib/ingredient-articles'
import Flash from '@/components/Flash'
import ReportButton from '@/components/ReportButton'
import HelpfulButton from '@/components/HelpfulButton'
import { loadHelpful } from '@/lib/helpful'
import Warnings from '@/components/Warnings'
import { fmtTime, forumLabel } from '@/lib/forum'
import {
  ING_ORIGIN, ING_PHASE, PRODUCT_SCOPE, REVIEW_CRITERIA, avg, doseRange, isBanned, fnLabel, stars,
  type IngredientReview, type ReviewStats, comedoText,
} from '@/lib/ingredients'
import { deleteReview, moderateReview, saveReview } from '../actions'
import { togglePantryItem } from '@/app/my/pantry/actions'
import { deleteSubstitute, moderateSubstituteAction, suggestSubstitute } from '../substitute-actions'
import ShareButtons from '@/components/ShareButtons'
import { SITE_URL } from '@/lib/supabase/env'
import { SUBSTITUTE_SELECT, otherSide, type Substitute } from '@/lib/substitutes'
import { loadMarketOpen } from '@/lib/market-open'
import { hasActivity, isIngredientId, loadIngredientCore, loadIngredientLists } from '@/lib/ingredient-load'
import { loadLabData } from '@/lib/lab-load'
import { skinScores } from '@/lib/lab'
import { TIER, judgeRow, scorePct } from '@/lib/ingredient-match'
import { rankIngredients } from '@/lib/skin-rank'
import { loadFeedbackInsight } from '@/lib/feedback-insight'
import { SKIN_TYPE, label } from '@/lib/labels'
import { SKIN_PROFILE_COLUMNS, type SkinProfile } from '@/components/SkinProfileFields'
import { SkinScoreBars } from '@/components/lab/charts'
import { parseTray, toggleTray, trayString, TRAY_MAX } from '@/lib/tray'
import { SOURCE_KIND, SOURCE_STAGE } from '@/lib/sources'

export const dynamic = 'force-dynamic'

type Params = { id: string }

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { id } = await params
  const { supabase, userId } = await getAuth()
  const core = await loadIngredientCore(supabase, id, !!userId)
  if (!core) return { title: 'Không tìm thấy' }
  const data = core.ing
  const { title, description } = ingredientMeta(data, ingredientArticle(id)?.lead, core.limits)
  return {
    title: { absolute: title },
    description,
    openGraph: { type: 'article', siteName: 'OpenCosmetic', locale: 'vi_VN', url: `/ingredients/${id}`, title, description, images: ['/opengraph-image'] },
    twitter: { card: 'summary_large_image', title, description },
    alternates: { canonical: `/ingredients/${id}` },
    robots: data.status === 'approved' ? undefined : { index: false, follow: false },
  }
}

type Guide = {
  role_vi: string
  ph_min: number | null
  ph_max: number | null
  ph_note_vi: string | null
  add_phase_vi: string | null
  pairs_note_vi: string | null
  avoid_vi: string | null
  protection_vi: string | null
  notes_vi: string | null
}
type Range = { id: string; effect_vi: string; min_pct: number; max_pct: number; note_vi: string | null }
type Post = { id: number; category: string; title: string; reply_count: number; created_at: string }

const num = (n: number) => Number(n).toLocaleString('vi-VN', { maximumFractionDigits: 3 })

export default async function IngredientPage({ params, searchParams }: { params: Promise<Params>; searchParams: Promise<{ tray?: string | string[] }> }) {
  const { id } = await params
  if (!isIngredientId(id)) notFound()
  const tray = parseTray((await searchParams).tray)
  const inTray = tray.includes(id)
  const nextTray = trayString(toggleTray(tray, id))
  const trayHref = `/ingredients${nextTray ? `?tray=${encodeURIComponent(nextTray)}` : ''}#khay`
  const { supabase, userId } = await getAuth()
  // Bắt đầu đọc ngay, cùng lúc với người xem; lỗi (nếu có) được báo ở chỗ chờ kết quả bên dưới
  const reading = loadIngredientCore(supabase, id, !!userId)
  reading.catch(() => {})
  const [{ user, profile, isStaff, isPremium, agreed }, market] = await Promise.all([getViewer(), loadMarketOpen()])

  // Khách mở nguyên liệu chưa có nhận xét, bài viết hay nơi bán nào thì khỏi hỏi các bảng đó.
  // Người đã đăng nhập luôn được đọc thẳng, để thấy ngay phần mình vừa thêm.
  const active = !!user || (await hasActivity(id))
  const none = Promise.resolve({ data: null })

  // Lab và hồ sơ da mặc định, rồi điểm của nguyên liệu này với hồ sơ đó
  const loadFit = async () => {
    const [lab, profRes] = await Promise.all([
      loadLabData(),
      user ? supabase.from('skin_profiles').select(SKIN_PROFILE_COLUMNS).order('is_default', { ascending: false }).order('updated_at', { ascending: false }).limit(1) : null,
    ])
    const labIng = lab.ingredients.find((x) => x.id === id) ?? null
    const myProfile = ((profRes?.data ?? []) as SkinProfile[])[0] ?? null
    const [myFb, myRow] = labIng && myProfile ? await Promise.all([
      isPremium ? loadFeedbackInsight(supabase, myProfile.id, lab.ingredients, lab.traits) : null,
      rankIngredients(supabase, myProfile, { ids: [id] }).then((r) => r?.[0]),
    ]) : [null, undefined]
    return { lab, labIng, myProfile, myFb, myRow }
  }
  // Cửa hàng đang bán, kèm cửa hàng nào là đối tác còn hạn
  type Seller = { id: number; name: string; city: string | null; province: string | null; ships_nationwide: boolean; status: string; owner_id: string | null }
  const loadSellers = async () => {
    const { data } = active ? await supabase.from('supplier_ingredients').select('supplier:suppliers(id, name, city, province, ships_nationwide, status, owner_id)').eq('ingredient_id', id).limit(50) : { data: null }
    const rows = ((data ?? []) as unknown as { supplier: Seller | null }[]).map((r) => r.supplier).filter((x): x is Seller => !!x && x.status === 'visible')
    const owned = rows.filter((x) => x.owner_id).map((x) => x.id)
    return { rows, partners: owned.length ? await loadActivePartners(supabase, owned) : new Set<number>() }
  }
  const loadReviews = async () => {
    const { data } = active ? await supabase.from('ingredient_reviews').select('id, user_id, stars, quality, ease, scent, where_to_buy, body, status, created_at, updated_at, author:profiles(display_name)').eq('ingredient_id', id).order('created_at', { ascending: false }) : { data: null }
    const reviewsRaw = (data ?? []) as unknown as IngredientReview[]
    return { reviewsRaw, helpful: await loadHelpful(supabase, 'ingredient_review', reviewsRaw.map((x) => String(x.id)), user?.id ?? null) }
  }

  // Các truy vấn không phụ thuộc nhau: gửi cùng lúc thay vì chờ từng đợt
  const [
    core,
    [
      lists, { data: guideData }, { data: rangeData }, { data: postData }, { reviewsRaw, helpful }, { data: statData },
    ],
    { data: mySrcData },
    { lab, labIng, myProfile, myFb, myRow },
    [{ rows: sellerRows, partners }, { data: priceStatRows }, { data: offerRows }, area, { data: gbRows }, { data: listingRows }],
    [{ data: watchRow }, { data: pantryRow }],
    { data: subData },
    buyMap,
  ] = await Promise.all([
    reading,
    Promise.all([
      loadIngredientLists(),
      isPremium ? supabase.from('ingredient_guides').select('role_vi, ph_min, ph_max, ph_note_vi, add_phase_vi, pairs_note_vi, avoid_vi, protection_vi, notes_vi').eq('ingredient_id', id).maybeSingle() : Promise.resolve({ data: null }),
      isPremium ? supabase.from('ingredient_effect_ranges').select('id, effect_vi, min_pct, max_pct, note_vi').eq('ingredient_id', id).order('position') : Promise.resolve({ data: [] }),
      active ? supabase.from('forum_posts').select('id, category, title, reply_count, created_at').eq('ingredient_id', id).eq('status', 'visible').order('last_activity_at', { ascending: false }).limit(5) : none,
      loadReviews(),
      active ? supabase.from('ingredient_review_stats').select('ingredient_id, review_count, avg_stars, avg_quality, avg_ease, avg_scent').eq('ingredient_id', id).maybeSingle() : none,
    ]),
    user ? supabase.from('my_ingredient_sources').select('id, name, kind, stage').eq('ingredient_id', id).order('updated_at', { ascending: false }) : Promise.resolve({ data: [] }),
    loadFit(),
    Promise.all([
      loadSellers(),
      active ? supabase.from('supplier_price_stats').select(PRICE_STAT_SELECT).eq('ingredient_id', id) : none,
      active ? supabase.from('ingredient_offers').select('id, kind, amount_g, price_vnd, province, area, status, created_at').eq('ingredient_id', id).eq('status', 'open').order('created_at', { ascending: false }).limit(30) : none,
      myArea(supabase, user?.id),
      active ? supabase.from('group_buys').select('id, pack_g, pack_price_vnd, shipping_vnd, province, area, deadline, status').eq('ingredient_id', id).eq('status', 'open').order('deadline').limit(20) : none,
      active ? supabase.from('supplier_listings').select(LISTING_SELECT).eq('ingredient_id', id).eq('status', 'visible').limit(200) : none,
    ]),
    Promise.all([
      user ? supabase.from('ingredient_watches').select('ingredient_id').eq('ingredient_id', id).maybeSingle() : Promise.resolve({ data: null }),
      user ? supabase.from('my_pantry').select('ingredient_id').eq('ingredient_id', id).maybeSingle() : Promise.resolve({ data: null }),
    ]),
    active ? supabase.from('ingredient_substitutes').select(SUBSTITUTE_SELECT).or(`ingredient_id.eq.${id},substitute_id.eq.${id}`).order('created_at') : none,
    loadBuyLinks('ingredient'),
  ])
  const ing = core?.ing
  if (!core || !ing || (ing.status !== 'approved' && !isStaff)) notFound()
  const mySources = (mySrcData ?? []) as { id: number; name: string; kind: string; stage: string }[]

  // Hợp với loại da nào: chấm nguyên liệu dùng riêng, theo mô hình phòng pha chế
  const hlbInfo = lab.hlb?.[id] ?? null
  // Công thức thử: dầu 20% trong nước để xem HLB cần; chất bảo quản 1% trong nền 25% dầu
  const short = id.replace(/^ing_/, '')
  const hlbDemo = `/lab?pt=leave_on&f=${encodeURIComponent(
    hlbInfo?.kind === 'preservative' ? `aqua:74,cct:25,${short}:1` : hlbInfo?.kind === 'oil' ? `aqua:80,${short}:20` : `aqua:78,cct:20,${short}:2`,
  )}`
  const fitPct = labIng ? scorePct(labIng) : 0
  const fitScores = labIng ? skinScores([{ ing: labIng, pct: fitPct }], lab, 'leave_on', null) : []
  const myFit = labIng && myProfile && myRow ? judgeRow(myRow, labIng, myProfile, myFb ? new Map(myFb.ingredients.map((x) => [x.id, x])) : undefined) : null
  const bestFor = [...fitScores].sort((a, b) => b.score - a.score).filter((x) => x.score >= 65).map((x) => label(SKIN_TYPE, x.skin_type).toLowerCase())

  const regionName = new Map(lists.regions.map((r) => [r.code, r.name_vi]))
  const { limits, traits, usedIn, warnings, sources } = core
  const comedoSources = COMEDO_SOURCES.filter(([name]) => ing.comedogenic_note?.includes(name))
  const traitName = new Map(lists.traits.map((t) => [t.code, t.name_vi]))
  const guide = (guideData ?? null) as Guide | null
  const ranges = (rangeData ?? []) as Range[]
  // Giá niêm yết của cửa hàng liên kết: các cỡ gói của mỗi cửa hàng, rẻ nhất mỗi gam trước
  const listingsOf = new Map<number, Listing[]>()
  for (const l of ((listingRows ?? []) as Listing[]).sort((a, b) => Number(b.in_stock) - Number(a.in_stock) || listingVndPerG(a) - listingVndPerG(b))) {
    listingsOf.set(l.supplier_id, [...(listingsOf.get(l.supplier_id) ?? []), l])
  }
  const gbs = ((gbRows ?? []) as { id: number; pack_g: number; pack_price_vnd: number; shipping_vnd: number; province: string; area: string | null; deadline: string }[])
  const provName = new Map(lists.provinces.map((p) => [p.code, p.name_vi]))
  const offers = ((offerRows ?? []) as { id: number; kind: string; amount_g: number; price_vnd: number | null; province: string; area: string | null }[])
    .sort((a, b) => Number(b.province === area) - Number(a.province === area))
  const priceOf = new Map(((priceStatRows ?? []) as PriceStat[]).map((x) => [x.supplier_id, x]))
  const sellers = [...sellerRows]
    .sort((a, b) => {
      const near = Number(!!area && b.province === area) - Number(!!area && a.province === area)
      if (near) return near
      const pa = priceOf.get(a.id), pb = priceOf.get(b.id)
      if (pa && pb) return Number(pa.median_vnd_per_g) - Number(pb.median_vnd_per_g)
      if (pa || pb) return pa ? -1 : 1
      return a.name.localeCompare(b.name, 'vi')
    })
  const cheapest = sellers.find((x) => priceOf.has(x.id))
  const shownWarnings = isStaff ? warnings : warnings.filter((w) => w.status === 'approved' || (w.severity === 'danger' && w.status !== 'rejected'))
  const posts = (postData ?? []) as Post[]
  // Nhận xét được nhiều người thấy hữu ích lên trước, rồi mới nhất
  const reviews = [...reviewsRaw].sort((a, b) => (helpful.counts.get(String(b.id)) ?? 0) - (helpful.counts.get(String(a.id)) ?? 0) || b.created_at.localeCompare(a.created_at))
  const stat = (statData ?? null) as ReviewStats | null
  const mine = user ? reviews.find((r) => r.user_id === user.id) ?? null : null
  const banned = isBanned(ing)
  const article = banned ? null : ingredientArticle(id)
  const range = banned ? '' : doseRange(ing.typical_use_min, ing.typical_use_max)
  const dose = banned || id === 'ing_aqua' ? [] : doseLayers({ id, pct: Number(ing.typical_use_max ?? 0), functions: ing.functions })
  // Chưa có liều thì vẽ lọ đầy để minh hoạ; chất cấm không có hình
  const vial = banned ? [] : dose.length ? dose : wholeLayer({ id, functions: ing.functions })
  const plants = recipePlants([ing.inci_name])
  const inPantry = !!pantryRow
  // Link mua trên sàn; chất cấm đã được bỏ từ lúc đọc
  const buyLinks = sortLinks(buyMap[id] ?? [])
  const fromVnd = buyLinks.find((l) => l.price_vnd)
  const subs = (subData ?? []) as unknown as Substitute[]
  const taken = subs.map((s) => otherSide(s, id)?.id).filter((x) => x != null)

  return (
    <article>
      {ing.status === 'approved' && <JsonLd data={breadcrumbLd([['Nguyên liệu', '/ingredients'], [ing.name_vi, `/ingredients/${id}`]])} />}
      <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/ingredients">Thư viện nguyên liệu</Link><span aria-hidden="true">/</span><span>{ing.name_vi}</span></nav>
      <Flash />
      {ing.status !== 'approved' && <p className="notice">Nguyên liệu này chưa được duyệt; chỉ ban quản trị thấy trang này.</p>}
      <header className="recipe-hero">
        <div className="recipe-hero-text">
          <h1 className="hero-name">{ing.name_vi}</h1>
          <div className="hero-inci"><Term k="inci" /> {ing.inci_name}{ing.name_en && ing.name_en !== ing.name_vi && ing.name_en !== ing.inci_name ? <span className="muted"> · {ing.name_en}</span> : null}</div>
          {banned ? (
            <div className="warning danger" role="note">
              <div className="meta"><Icon name="warning" /> Không dùng trong mỹ phẩm tự làm</div>
              <div className="prewrap">{ing.notes ?? 'Chất này bị cấm hoặc không an toàn để tự pha.'}</div>
            </div>
          ) : article ? <p className="lead">{article.lead}</p> : ing.notes && <p className="lead prewrap">{ing.notes}</p>}
          <div className="chips">
            {ing.functions.map((f) => <Link key={f} className="chip" href={`/ingredients?fn=${f}`}>{fnLabel(f)}</Link>)}
            {!banned && tagsOf(id).map((t) => <a key={t.benefit} className="chip mint" href="#nghien-cuu">{BENEFITS[t.benefit].name}: {t.score} điểm bằng chứng</a>)}
            {ing.is_vegan ? <span className="chip mint">Thuần chay</span> : <span className="chip">Không thuần chay</span>}
            {ing.allergens.map((a) => <span key={a} className="chip danger">Dị ứng: {a}</span>)}
          </div>
          <dl className="hero-stats">
            <div><dt>Liều thường dùng</dt><dd className="mono">{banned ? 'Không dùng' : range || '—'}</dd></div>
            {guide && (guide.ph_min != null || guide.ph_max != null) && isPremium && <div><dt>pH hiệu quả</dt><dd className="mono accent">{guide.ph_min ?? '?'}–{guide.ph_max ?? '?'}</dd></div>}
            <div><dt>Đánh giá</dt><dd className="mono">{stat?.review_count ? <>★ {avg(stat.avg_stars)}<small> ({stat.review_count})</small></> : '—'}</dd></div>
            {hlbInfo?.hlb != null && <div><dt><Term k="hlb" /></dt><dd className="mono">{num(hlbInfo.hlb)}</dd></div>}
            {hlbInfo?.required_hlb != null && <div><dt><Term k="hlb_can" /></dt><dd className="mono">{num(hlbInfo.required_hlb)}</dd></div>}
            {ing.comedogenic_rating != null && <div><dt>Bít tắc</dt><dd className="mono">{ing.comedogenic_basis === 'estimate' ? <>~{ing.comedogenic_rating}/5 <small>ước tính</small></> : `${ing.comedogenic_rating}/5`}</dd></div>}
            <div><dt>Công thức dùng</dt><dd className="mono">{usedIn.length}</dd></div>
            {limits.length > 0 && <div><dt>Giới hạn pháp lý</dt><dd className="mono">{limits.length} <small>khu vực</small></dd></div>}
          </dl>
          {shownWarnings.length > 0 && (
            <p className="small"><a className="safety-link" href="#an-toan"><Icon name="warning" /> Đọc {shownWarnings.length} cảnh báo an toàn của nguyên liệu này</a></p>
          )}
        </div>
        {vial.length > 0 && (
          <figure className="recipe-hero-pic" data-cat={plants[0] === 'bot-nuoc' ? 'other' : 'skin_care'}>
            <Vial layers={vial} plants={plants} shape="bottle" live />
            <figcaption>
              <ul className="vial-key">
                <li><i style={{ background: `var(--lop-${vial[vial.length - 1].key})` }} aria-hidden="true" /><span>{ing.name_vi}</span>{range && <strong>{range}</strong>}</li>
                {dose.length > 1 && <li><i style={{ background: 'var(--lop-con-lai)' }} aria-hidden="true" /><span>{layerName('con-lai')}</span></li>}
              </ul>
              <p className="small muted">{dose.length ? 'Hình vẽ theo liều cao nhất thường dùng.' : id === 'ing_aqua' ? 'Nước là phần nền của công thức, thêm cho đủ 100%.' : 'Hình minh hoạ. Chưa có số liệu liều thường dùng.'}</p>
            </figcaption>
            <MotionToggle corner />
          </figure>
        )}
      </header>
      {ing.status === 'approved' && id !== 'ing_aqua' && (!banned || inPantry) && (
        <div className="row wrap-row mb-s">
          {user ? (
            <form action={togglePantryItem} className="lib-add">
              <input type="hidden" name="ingredient_id" value={id} />
              <input type="hidden" name="op" value={inPantry ? 'remove' : 'add'} />
              <input type="hidden" name="back" value={`/ingredients/${id}`} />
              <button type="submit" className={`btn pill small-btn${inPantry ? ' secondary' : ''}`}>
                <Icon name="inventory_2" /> {inPantry ? 'Đang có trong tủ · bỏ ra' : 'Thêm vào tủ nguyên liệu'}
              </button>
            </form>
          ) : (
            <Link className="btn secondary pill small-btn" href={`/login?next=/ingredients/${id}`}><Icon name="inventory_2" /> Đăng nhập để thêm vào tủ</Link>
          )}
          {buyLinks.length > 0 && <a className="btn secondary pill small-btn" href="#noi-mua"><Icon name="shopping_cart" /> {fromVnd ? `Mua, ${fromVnd.pack_g ? `${fmtGram(fromVnd.pack_g)} ` : ''}${formatVnd(fromVnd.price_vnd!)}` : 'Xem nơi mua'}</a>}
          {inPantry && <Link className="small" href="/my/pantry">Xem tủ nguyên liệu</Link>}
          {user && !banned && <Link className="small" href={`/my/prices?ing=${encodeURIComponent(id)}#them-gia`}>Ghi giá mua</Link>}
        </div>
      )}
      {ing.status === 'approved' && (
        <ShareButtons url={`${SITE_URL}/ingredients/${id}`} title={`${ing.name_vi} (${ing.inci_name})`} text={`${ing.name_vi} – công dụng, liều dùng, giới hạn pháp lý trên OpenCosmetic`} />
      )}

      <div className="layout-2">
        <div>
          {article && (
            <section className="ing-article" aria-labelledby="tim-hieu">
              <h2 id="tim-hieu">Tìm hiểu {ing.name_vi}</h2>
              <h3><Icon name="science" /> {isBaseArticle(id) ? 'Vai trò' : 'Tác dụng'}</h3>
              <p>{article.does}</p>
              <h3><Icon name="person" /> {isBaseArticle(id) ? 'Khi nào dùng' : 'Hợp với ai'}</h3>
              <p>{article.suits}</p>
              <h3><Icon name="blender" /> Khi tự pha</h3>
              <p>{article.making}</p>
              {ing.notes && <p className="prewrap">{ing.notes}</p>}
              {article.src.length > 0 && (
                <details className="small">
                  <summary>Nguồn tham khảo ({article.src.length})</summary>
                  <ul>{article.src.map((k) => <li key={k}><a href={ARTICLE_SOURCES[k][1]} target="_blank" rel="noopener noreferrer" lang="en">{ARTICLE_SOURCES[k][0]}</a></li>)}</ul>
                </details>
              )}
              <p className="small muted">Số phần trăm ở phần {isBaseArticle(id) ? 'vai trò' : 'tác dụng'} là nồng độ trong nghiên cứu. Khi pha, theo liều thường dùng và giới hạn pháp lý trên trang này. Bài viết không thay lời khuyên của bác sĩ da liễu.</p>
            </section>
          )}
          {!banned && id !== 'ing_aqua' && <Evidence id={id} name={ing.name_vi} inci={ing.inci_name} functions={ing.functions} />}
          {!banned && <ReadMore posts={postsAboutIngredient(id)} title={`Bài viết về ${ing.name_vi}`} />}

          {!banned && labIng && fitScores.length > 0 && (
            <section className="ing-fit" aria-labelledby="hop-da">
              <h2 id="hop-da">Hợp với loại da nào?</h2>
              <p className="small muted mt-0">
                Chấm khi dùng riêng ở mức {num(fitPct)}% trong sản phẩm để lại trên da, bằng cùng mô hình của phòng pha chế (thang 5–98, 60 là trung tính).
                {bestFor.length === fitScores.length ? ' Hợp với cả năm loại da.' : bestFor.length ? <> Hợp nhất với {bestFor.join(', ')}.</> : ' Không nổi bật với loại da nào, chọn theo chức năng trong công thức.'}
                {' '}Trong công thức thật, điểm còn phụ thuộc các nguyên liệu đi cùng.
              </p>
              {myFit && myProfile ? (
                <div className={`card ing-fit-mine mtier-${myFit.tier}`}>
                  <div className="row ing-fit-head">
                    <span className="match-tier"><span aria-hidden="true">{TIER[myFit.tier].icon}</span> {TIER[myFit.tier].label}</span>
                    <span className="small muted">với hồ sơ “{myProfile.name}” ({label(SKIN_TYPE, myProfile.skin_type).toLowerCase()})</span>
                    <span className="match-score ing-fit-score">
                      <span className="match-track" aria-hidden="true"><span className="match-fill" style={{ width: `${myFit.score}%` }} /></span>
                      <strong className="mono">{myFit.score}</strong>
                    </span>
                  </div>
                  <ul className="ing-fit-why small">
                    <li><span aria-hidden="true">{myFit.flagged ? '⚑' : '✓'}</span> {myFit.reason}</li>
                    {myFit.pros.map((x) => <li key={`p${x}`}><span aria-hidden="true">+</span> {x}</li>)}
                    {myFit.cons.map((x) => <li key={`c${x}`}><span aria-hidden="true">−</span> {x}</li>)}
                    {myFit.note && <li className="muted"><span aria-hidden="true">i</span> {myFit.note}</li>}
                  </ul>
                  <p className="small mb-0">
                    <Link href={`/skin-match?hs=${myProfile.id}`}>Xem mọi nguyên liệu hợp hồ sơ này</Link>
                    {' · '}<Link href={`/lab?f=${encodeURIComponent(`aqua:${Math.round((100 - fitPct) * 100) / 100},${id.replace(/^ing_/, '')}:${fitPct}`)}&pt=leave_on&hs=${myProfile.id}`}>Thử trong phòng pha chế</Link>
                  </p>
                </div>
              ) : !myProfile && (
                <p className="small">
                  {user
                    ? <><Link href="/my/skin">Tạo hồ sơ da</Link> để xem nguyên liệu này hợp với bạn đến đâu.</>
                    : <><Link href={`/login?next=/ingredients/${id}`}>Đăng nhập</Link> và tạo hồ sơ da để xem đánh giá riêng, hoặc <Link href="/skin-match">thử nhanh không cần tài khoản</Link>.</>}
                </p>
              )}
              <SkinScoreBars scores={fitScores} mine={myProfile?.skin_type ?? ''} />
            </section>
          )}

          <h2>Giới hạn pháp lý</h2>
          {limits.length === 0 ? (
            <p className="muted small">Thư viện chưa ghi giới hạn nồng độ cho nguyên liệu này. Tra thêm ở <Link href="/legal">Pháp lý và chức năng</Link>.</p>
          ) : (
            <table className="small">
              <thead><tr><th>Khu vực</th><th>Áp dụng</th><th className="num">Tối đa</th><th>Điều kiện, nguồn</th></tr></thead>
              <tbody>
                {limits.map((l) => (
                  <tr key={l.id}>
                    <td><strong>{regionName.get(l.jurisdiction) ?? l.jurisdiction}</strong>{l.ref && <div className="muted">{l.ref}</div>}</td>
                    <td>{PRODUCT_SCOPE[l.product_type] ?? l.product_type}</td>
                    <td className="num">{num(l.max_pct)}%{l.basis === 'as_acid' && <div className="muted">tính theo axit</div>}</td>
                    <td>
                      {l.conditions}
                      {l.note && <div className="muted">{l.note}</div>}
                      {l.source && (l.source.url ? <div><a href={l.source.url} rel="noopener noreferrer" target="_blank">{l.source.title}</a></div> : <div className="muted">{l.source.title}</div>)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {hlbInfo && (
            <>
              <h2>Pha dầu và nước</h2>
              <dl className="facts">
                <dt>Nhóm</dt><dd>{KIND_VI[hlbInfo.kind]}</dd>
                {hlbInfo.hlb != null && <><dt><Term k="hlb" /></dt><dd>{num(hlbInfo.hlb)}{hlbInfo.kind === 'lc' || hlbInfo.kind === 'cationic' ? <span className="muted small"> (không dùng để tính cặp nhũ hoá)</span> : null}</dd></>}
                {hlbInfo.required_hlb != null && <><dt><Term k="hlb_can" /></dt><dd>{num(hlbInfo.required_hlb)} <span className="muted small">để nhũ hoá dầu trong nước</span></dd></>}
                {hlbInfo.partition_k != null && <><dt>Phân bố dầu/nước</dt><dd>K ≈ {num(hlbInfo.partition_k)} <span className="muted small">(có dầu thì phần lớn chất này tan sang pha dầu)</span></dd></>}
                {hlbInfo.note && <><dt>Ghi chú</dt><dd>{hlbInfo.note}</dd></>}
                {hlbInfo.source_url && <><dt>Nguồn</dt><dd><a href={hlbInfo.source_url} target="_blank" rel="noreferrer">{new URL(hlbInfo.source_url).hostname}</a></dd></>}
              </dl>
              <p className="small muted">Phòng pha chế dùng các số này để tính HLB cần của pha dầu, gợi ý cặp nhũ hoá và liều bảo quản. <Link href={hlbDemo}>Thử trong phòng pha chế</Link></p>
            </>
          )}

          <h2>Hướng dẫn dùng</h2>
          {isPremium ? (
            guide || ranges.length ? (
              <ProtectedContent owner={isStaff ? 'Ban quản trị' : viewerMark(user, profile)}>
                {guide && (
                  <dl className="facts">
                    <dt>Vai trò</dt><dd>{guide.role_vi}</dd>
                    {(guide.ph_min != null || guide.ph_max != null) && <><dt>pH hiệu quả</dt><dd>{guide.ph_min ?? '?'}–{guide.ph_max ?? '?'}{guide.ph_note_vi && <div className="muted small">{guide.ph_note_vi}</div>}</dd></>}
                    {guide.add_phase_vi && <><dt>Thêm vào</dt><dd>{guide.add_phase_vi}</dd></>}
                    {guide.pairs_note_vi && <><dt>Nên kết hợp</dt><dd>{guide.pairs_note_vi}</dd></>}
                    {guide.avoid_vi && <><dt>Cần tránh</dt><dd>{guide.avoid_vi}</dd></>}
                    {guide.protection_vi && <><dt>Bảo vệ</dt><dd>{guide.protection_vi}</dd></>}
                    {guide.notes_vi && <><dt>Ghi chú</dt><dd>{guide.notes_vi}</dd></>}
                  </dl>
                )}
                {ranges.length > 0 && (
                  <>
                    <p className="small range-title"><strong>Khoảng tối ưu theo tác dụng</strong></p>
                    <ul className="range-list small">
                      {ranges.map((r) => (
                        <li key={r.id}>
                          <div>{r.effect_vi}{r.note_vi && <div className="muted">{r.note_vi}</div>}</div>
                          <div className="range-value"><strong>{num(r.min_pct)}–{num(r.max_pct)}%</strong></div>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </ProtectedContent>
            ) : (
              <p className="muted small">Chưa có hướng dẫn biên tập cho nguyên liệu này.</p>
            )
          ) : (
            <div className="card paywall">
              <p className="mt-0">
                Khoảng pH hiệu quả, nồng độ tối ưu theo từng tác dụng, nên kết hợp với chất nào và cần tránh gì dành cho thành viên Pro.
              </p>
              {user ? <Link className="btn" href="/nang-cap#goi" data-pro="guide" aria-haspopup="dialog">Nâng cấp Pro</Link> : <Link className="btn" href={`/login?next=/ingredients/${id}`}>Đăng nhập để nâng cấp Pro</Link>}
            </div>
          )}

          <h2>Công thức đang dùng</h2>
          {usedIn.length === 0 ? (
            <p className="muted small">Chưa có công thức đã xuất bản nào dùng nguyên liệu này.</p>
          ) : (
            <ul className="link-cols">{usedIn.map((r) => <li key={r.slug}><Link href={`/recipes/${r.slug}`}>{r.title_vi}</Link>{r.visibility === 'premium' && <span className="muted small"> · Pro</span>}</li>)}</ul>
          )}
        </div>

        <aside className="recipe-aside">
          <div className="panel">
            <div className="panel-head">
              <span className="spark"><Icon name="biotech" /></span>
              <div>
                <h2>Hồ sơ hoạt chất</h2>
                <p className="small muted">Chức năng, pha và đặc tính với da</p>
              </div>
            </div>
            <dl className="facts">
              <dt>Chức năng</dt><dd>{ing.functions.map(fnLabel).join(', ') || '–'}</dd>
              {ing.phase_hint && <><dt>Pha thêm vào</dt><dd>{ING_PHASE[ing.phase_hint] ?? ing.phase_hint}</dd></>}
              {(banned || range) && <><dt>Liều thường dùng</dt><dd>{banned ? 'Không dùng' : range}</dd></>}
              {ing.origin && <><dt>Nguồn gốc</dt><dd>{ING_ORIGIN[ing.origin] ?? ing.origin}</dd></>}
              <dt>Thuần chay</dt><dd>{ing.is_vegan ? 'Có' : 'Không'}</dd>
              {ing.is_blend && <><dt>Hỗn hợp gồm</dt><dd>{ing.inci_components.join(', ')}</dd></>}
              {traits && traits.traits.length > 0 && <><dt>Đặc tính với da</dt><dd>{traits.traits.map((t) => traitName.get(t) ?? t).join(', ')}</dd></>}
              {ing.comedogenic_rating != null && <><dt>Chỉ số gây bít tắc</dt><dd>{comedoText(ing.comedogenic_rating, ing.comedogenic_basis)}{ing.comedogenic_note && <span className="small muted">. {ing.comedogenic_note}</span>}</dd></>}
            </dl>
            {ing.comedogenic_rating != null && (
              <p className="tiny muted">
                {ing.comedogenic_basis === 'estimate'
                  ? 'Chưa có nghiên cứu nào đo riêng chất này. Mức ước tính lấy từ các chất cùng nhóm hoá học, nên thử trên vùng da nhỏ trước khi dùng nhiều.'
                  : 'Chỉ số bít tắc phần lớn đo trên tai thỏ, nhạy hơn da người, và thay đổi theo nồng độ. Chỉ nên dùng để tham khảo.'}
                {comedoSources.length > 0 && <> Nguồn: {comedoSources.map(([name, href], n) => <span key={href}>{n > 0 && ', '}<a href={href} target="_blank" rel="noopener noreferrer">{name}</a></span>)}.</>}
              </p>
            )}
            {id !== 'ing_aqua' && (inTray || (!banned && tray.length < TRAY_MAX)) && (
              <Link className="btn pill block mb-xs" href={trayHref} rel="nofollow">
                <Icon name="science" /> {inTray ? 'Bỏ khỏi khay công thức' : tray.length ? `Thêm vào khay (đang có ${tray.length})` : 'Lên công thức với nguyên liệu này'}
              </Link>
            )}
            <Link className="btn secondary pill block" href={`/ingredients/compare?id=${encodeURIComponent(id)}`}><Icon name="compare_arrows" /> So sánh với nguyên liệu khác</Link>
          </div>
          <div className="card">
            <h3 className="aside-title"><Icon name="spa" /> Nguồn riêng của bạn</h3>
            {!user ? (
              <p className="small muted"><Link href={`/login?next=/ingredients/${encodeURIComponent(id)}`}>Đăng nhập</Link> để ghi sổ nguồn nguyên liệu tự tìm hoặc tự làm.</p>
            ) : mySources.length === 0 ? (
              <p className="small muted">{banned ? 'Không ghi nguồn mới cho chất không được dùng.' : 'Bạn tự chiết, tự ngâm hay tìm được nơi bán riêng? Ghi lại cách làm, tài liệu và giá vốn.'}</p>
            ) : (
              <ul className="small">
                {mySources.map((s) => (
                  <li key={s.id}><Link href={`/my/sources#nguon-${s.id}`}>{s.name}</Link> <span className="muted">· {SOURCE_KIND[s.kind] ?? s.kind} · {SOURCE_STAGE[s.stage] ?? s.stage}</span></li>
                ))}
              </ul>
            )}
            {user && !banned && <Link className="small" href={`/my/sources?ing=${encodeURIComponent(id)}#them`}>Thêm nguồn cho nguyên liệu này</Link>}
          </div>
          {sources.length > 0 && (
            <div className="card">
              <h3 className="aside-title">Nguồn</h3>
              <ul className="small">{sources.map((s) => <li key={s.id}>{s.url ? <a href={s.url} rel="noopener noreferrer" target="_blank">{s.title}</a> : s.title}</li>)}</ul>
            </div>
          )}
          <div className="card">
            <h3 className="aside-title"><Icon name="chat_bubble_outline" /> Thảo luận</h3>
            {posts.length === 0 ? (
              <p className="small muted">Chưa có bài thảo luận nào về nguyên liệu này.</p>
            ) : (
              <ul className="small">
                {posts.map((p) => <li key={p.id}><Link href={`/community/${p.id}`}>{p.title}</Link> <span className="muted">· {forumLabel(p.category)} · {p.reply_count} trả lời</span></li>)}
              </ul>
            )}
            <div className="row small">
              <Link href={`/community?ingredient=${encodeURIComponent(id)}`}>Xem tất cả</Link>
              <Link href={`/community/new?ingredient=${encodeURIComponent(id)}&c=active`}>Mở chủ đề mới</Link>
            </div>
          </div>
        </aside>
      </div>

      <section id="thay-the">
        <h2>Nguyên liệu thay thế tương đương</h2>
        <p className="small muted">
          Thành viên gợi ý, điều hành viên duyệt. Thay nguyên liệu có thể đổi kết cấu, độ ổn định và giới hạn pháp lý: hãy kiểm tra lại công thức
          và cảnh báo sau khi đổi.
        </p>
        {subs.length === 0 && <p className="muted small">Chưa có gợi ý nào.</p>}
        <ul className="forum-list">
          {subs.map((s) => {
            const o = otherSide(s, id)
            return (
              <li key={s.id} className="card">
                <strong>{o ? <Link href={`/ingredients/${o.id}`}>{o.name_vi}</Link> : '–'}</strong>
                {o && <Link className="chip" href={`/ingredients/compare?id=${encodeURIComponent(id)}&id=${encodeURIComponent(o.id)}`}><Icon name="compare_arrows" /> So sánh</Link>}
                {s.status === 'pending' && <span className="chip">Chờ duyệt</span>}
                {s.status === 'hidden' && <span className="chip danger">Đã ẩn</span>}
                <div className="prewrap small">{s.note}</div>
                <div className="small muted">
                  Gợi ý bởi <UserLink id={s.user_id} name={s.author?.display_name} /> · {fmtTime(s.created_at)}
                </div>
                {(isStaff || (user?.id === s.user_id && s.status === 'pending')) && (
                  <div className="row-actions">
                    {isStaff && (
                      <form action={moderateSubstituteAction} className="row-actions">
                        <input type="hidden" name="id" value={s.id} />
                        <input type="hidden" name="back_id" value={id} />
                        <input name="note" placeholder="Lý do (khi ẩn)" maxLength={500} />
                        {s.status !== 'visible' && <button className="btn small-btn" type="submit" name="status" value="visible">Duyệt</button>}
                        {s.status !== 'hidden' && <button className="btn secondary small-btn" type="submit" name="status" value="hidden">Ẩn</button>}
                      </form>
                    )}
                    <form action={deleteSubstitute}>
                      <input type="hidden" name="id" value={s.id} />
                      <input type="hidden" name="back_id" value={id} />
                      <button className="btn secondary small-btn" type="submit">Xoá</button>
                    </form>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
        {ing.status === 'approved' && (user ? (
          <details>
            <summary>Gợi ý nguyên liệu thay thế</summary>
            <form action={suggestSubstitute} className="card stack small pop-form wide">
              <input type="hidden" name="ingredient_id" value={id} />
              <label>
                Nguyên liệu thay được
                <IngredientField name="substitute_id" required exclude={[id, ...taken]} label="Nguyên liệu thay được" />
              </label>
              <label>
                Cách đổi và khác biệt
                <textarea name="note" required minLength={10} maxLength={1000} rows={3} placeholder="Ví dụ: thay 1:1 trong pha dầu; kết cấu nhẹ hơn, hạn dùng ngắn hơn." />
              </label>
              <button className="btn" type="submit">Gửi gợi ý</button>
            </form>
          </details>
        ) : (
          <p className="small"><Link href={`/login?next=/ingredients/${id}%23thay-the`}>Đăng nhập</Link> để gợi ý nguyên liệu thay thế.</p>
        ))}
      </section>

      {!banned && <section id="noi-mua">
        <div className="section-head">
          <h2>Nơi mua</h2>
          <div className="row-actions">
            {sellers.length > 0 && <span className="count-pill">{sellers.length} cửa hàng</span>}
            <WatchButton ingredientId={id} watching={!!watchRow} signedIn={!!user} back={`/ingredients/${id}#noi-mua`} />
          </div>
        </div>
        {buyLinks.length > 0 && <IngredientShops id={id} name={ing.name_vi} links={buyLinks} />}
        {sellers.length === 0 ? buyLinks.length === 0 && (
          <p className="small">
            <a href={webSearch(ing.name_vi, ing.inci_name)} target="_blank" rel="noopener noreferrer">Tìm nơi bán trên Google</a>
            {market.suppliers && <span className="muted">. Chưa có cửa hàng nào được ghi là bán nguyên liệu này: <Link href="/suppliers">xem danh bạ cửa hàng</Link> và thêm nếu bạn biết.</span>}
          </p>
        ) : (
          <>
            {cheapest && (
              <p className="status-card on small">
                <Icon name="payments" />
                <span>Rẻ nhất hiện tại: <strong>{cheapest.name}</strong>, khoảng <strong className="mono-num">{per100g(priceOf.get(cheapest.id)!.median_vnd_per_g)}</strong> cho 100 g.</span>
              </p>
            )}
            <div className="table-wrap data-table">
              <table className="price-table">
                <thead><tr><th>Cửa hàng</th><th className="num">Giá / 100 g</th><th className="num">Gói gần nhất</th><th>Cập nhật</th></tr></thead>
                <tbody>
                  {sellers.map((x) => {
                    const st = priceOf.get(x.id)
                    return (
                      <tr key={x.id}>
                        <td>
                          <Link className="row-title" href={`/suppliers/${x.id}`}>{x.name}</Link>
                          {partners.has(x.id) && <span className="chip partner-chip small-chip ml-s" title="Chủ cửa hàng đã xác minh"><Icon name="verified" fill /> Liên kết</span>}
                          <div className="row-sub">
                            {[x.province ? provName.get(x.province) : x.city, x.ships_nationwide ? 'giao toàn quốc' : null].filter(Boolean).join(' · ')}
                            {area && x.province === area && <span className="chip mint small-chip ml-s">Gần bạn</span>}
                          </div>
                          {(listingsOf.get(x.id) ?? []).length > 0 && (
                            <ul className="listing-packs small">
                              {listingsOf.get(x.id)!.slice(0, 4).map((l) => (
                                <li key={l.id}>
                                  <span className="muted">Niêm yết:</span> <span className="mono-num">{fmtGram(l.pack_g)} {formatVnd(l.price_vnd)}</span>
                                  <span className="muted"> ({per100g(listingVndPerG(l))}/100 g)</span>
                                  {!l.in_stock ? <span className="chip small-chip ml-s">Hết hàng</span>
                                    : l.product_url ? <> · <a href={goHref(x.id, l.id)} rel="nofollow noopener" target="_blank">Mua</a></> : null}
                                  {isStale(l.updated_at) && <span className="muted"> · có thể đã cũ</span>}
                                </li>
                              ))}
                            </ul>
                          )}
                        </td>
                        <td className="num">{st ? <><strong className="mono-num">{per100g(st.median_vnd_per_g)}</strong><div className="row-sub">{st.reports} báo giá</div></> : <Link className="small" href={`/suppliers/${x.id}#nguyen-lieu`}>Báo giá</Link>}</td>
                        <td className="num">{st ? <><span className="mono-num">{formatVnd(st.last_price_vnd)}</span><div className="row-sub">{fmtGram(st.last_pack_g)}</div></> : '–'}</td>
                        <td className="muted small">{st ? fmtDay(st.last_reported_on) : ''}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <p className="small muted">
              Giá do thành viên báo trên trang từng cửa hàng, tính trung vị trong 12 tháng qua.{area ? ' Cửa hàng ở khu vực của bạn xếp trước.' : ''}
              {listingsOf.size > 0 && <> Dòng “Niêm yết” là giá do <Link href="/suppliers/lien-ket">cửa hàng liên kết</Link> tự đăng, không ảnh hưởng thứ tự.</>}
            </p>
          </>
        )}
        {(offers.length > 0 || market.sharing) && <div className="share-block">
          <div className="section-head"><h3 className="m-0">Thành viên chia lẻ</h3>{offers.length > 0 && <span className="count-pill">{offers.length} tin</span>}</div>
          {offers.length === 0 ? (
            <p className="small muted">
              Chưa ai chia lẻ nguyên liệu này. Bạn có phần dư? <Link href={`/sharing?post=${encodeURIComponent(id)}#dang-tin`}>Đăng tin chia lẻ</Link> cho người ở gần.
              {' '}Bạn đang cần? <Link href={`/sharing/wanted?post=${encodeURIComponent(id)}#dang-tin`}>Đăng tin cần</Link>, người gần bạn có sẵn sẽ được báo.
            </p>
          ) : (
            <>
              <ul className="share-list">
                {offers.slice(0, 6).map((o) => (
                  <li key={o.id}>
                    <Link href={`/sharing/${o.id}`}>
                      <span className={`chip kind-${o.kind}`}>{OFFER_KIND[o.kind]}</span>
                      <strong className="mono">{fmtAmount(o.amount_g)}</strong>
                      <span className="mono">{offerPrice(o)}</span>
                      <span className="small muted">{provName.get(o.province)}{o.area ? ` · ${o.area}` : ''}</span>
                      {area && o.province === area && <span className="chip mint small-chip">Gần bạn</span>}
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="small"><Link href={`/sharing?ing=${encodeURIComponent(id)}&tinh=all`}>Xem tất cả tin chia lẻ</Link> · <Link href={`/sharing?post=${encodeURIComponent(id)}#dang-tin`}>Đăng tin của bạn</Link> · <Link href={`/sharing/wanted?post=${encodeURIComponent(id)}#dang-tin`}>Đăng tin cần</Link></p>
            </>
          )}
        </div>}
        {(gbs.length > 0 || market.group_buys) && <div className="share-block">
          <div className="section-head"><h3 className="m-0">Mua chung</h3>{gbs.length > 0 && <span className="count-pill">{gbs.length} đợt</span>}</div>
          {gbs.length === 0 ? (
            <p className="small muted">
              Chưa có đợt mua chung nào. Định mua gói lớn? <Link href={`/group-buys?post=${encodeURIComponent(id)}#mo-dot`}>Rủ thành viên mua chung</Link> để chia giá theo gam.
            </p>
          ) : (
            <>
              <ul className="share-list">
                {[...gbs].sort((a, b) => Number(b.province === area) - Number(a.province === area)).slice(0, 6).map((g) => (
                  <li key={g.id}>
                    <Link href={`/group-buys/${g.id}`}>
                      <span className="chip mint">Mua chung</span>
                      <strong className="mono">{fmtAmount(g.pack_g)}</strong>
                      <span className="mono">{per100g(gbPerG(g))} / 100 g</span>
                      <span className="small muted">{provName.get(g.province)}{g.area ? ` · ${g.area}` : ''} · chốt {gbDay(g.deadline)}</span>
                      {area && g.province === area && <span className="chip mint small-chip">Gần bạn</span>}
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="small"><Link href={`/group-buys?ing=${encodeURIComponent(id)}&tinh=all`}>Xem tất cả đợt mua chung</Link> · <Link href={`/group-buys?post=${encodeURIComponent(id)}#mo-dot`}>Mở đợt mới</Link></p>
            </>
          )}
        </div>}
      </section>}

      <section id="danh-gia">
        <h2>Đánh giá của thành viên</h2>
        {stat?.review_count ? (
          <p className="small">
            <span className="stars">{stars(Number(stat.avg_stars))}</span> {avg(stat.avg_stars)} / 5 từ {stat.review_count} đánh giá
            {REVIEW_CRITERIA.map((c) => {
              const v = stat[`avg_${c.key}` as const]
              return v != null ? <span key={c.key}> · {c.label}: {avg(v)}</span> : null
            })}
          </p>
        ) : null}

        {ing.status === 'approved' && (user && !agreed ? <RulesGate next={`/ingredients/${id}#danh-gia`} to="đánh giá nguyên liệu" /> : user ? (
          <form action={saveReview} className="card tool-card">
            <input type="hidden" name="ingredient_id" value={id} />
            <strong>{mine ? 'Sửa đánh giá của bạn' : 'Đánh giá nguyên liệu này'}</strong>
            <div className="review-criteria">
              <label>Tổng thể
                <select name="stars" defaultValue={String(mine?.stars ?? 5)}>
                  {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)} ({n})</option>)}
                </select>
              </label>
              {REVIEW_CRITERIA.map((c) => (
                <label key={c.key}>{c.label}
                  <select name={c.key} defaultValue={mine?.[c.key] != null ? String(mine[c.key]) : ''}>
                    <option value="">Không chấm</option>
                    {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                </label>
              ))}
            </div>
            <input name="where_to_buy" maxLength={200} defaultValue={mine?.where_to_buy ?? ''} placeholder="Mua ở đâu (cửa hàng, sàn thương mại…), tuỳ chọn" className="w-full" />
            <textarea name="body" maxLength={4000} defaultValue={mine?.body ?? ''} placeholder="Kinh nghiệm dùng: độ tan, mùi, cảm giác trên da, lô hàng… (tuỳ chọn)" className="mt-s w-full" />
            <p className="muted small m-s">Không quảng cáo hay để thông tin liên hệ bán hàng. Điều hành viên có thể ẩn đánh giá vi phạm.</p>
            <button className="btn small" type="submit">{mine ? 'Lưu thay đổi' : 'Gửi đánh giá'}</button>
          </form>
        ) : (
          <p><Link href={`/login?next=/ingredients/${id}`}>Đăng nhập</Link> để đánh giá nguyên liệu này.</p>
        ))}

        {reviews.length === 0 && <p className="muted">Chưa có đánh giá nào.</p>}
        {reviews.map((r) => (
          <div key={r.id} className={`comment ${r.status === 'hidden' ? 'hidden' : ''}`}>
            <div className="small">
              <strong><UserLink id={r.user_id} name={r.author?.display_name} /></strong> <span className="stars">{stars(r.stars)}</span>{' '}
              <span className="muted">{fmtTime(r.created_at)}{r.status === 'hidden' && ' · đã ẩn'}</span>
            </div>
            {REVIEW_CRITERIA.some((c) => r[c.key] != null) && (
              <div className="small muted">{REVIEW_CRITERIA.filter((c) => r[c.key] != null).map((c) => `${c.label}: ${r[c.key]}/5`).join(' · ')}</div>
            )}
            {r.body && <div className="prewrap">{r.body}</div>}
            {r.where_to_buy && <div className="small"><span className="muted">Nơi mua:</span> {r.where_to_buy}</div>}
            <div className="row small">
              {user?.id === r.user_id && (
                <form action={deleteReview}>
                  <input type="hidden" name="ingredient_id" value={id} />
                  <input type="hidden" name="id" value={r.id} />
                  <button className="btn secondary small" type="submit">Xoá</button>
                </form>
              )}
              {r.status === 'visible' && (
                <HelpfulButton type="ingredient_review" id={String(r.id)} back={`/ingredients/${encodeURIComponent(id)}#danh-gia`}
                  count={helpful.counts.get(String(r.id)) ?? 0} voted={helpful.mine.has(String(r.id))} canVote={!!user && user.id !== r.user_id} />
              )}
              {user && user.id !== r.user_id && r.status === 'visible' && (
                <ReportButton type="ingredient_review" id={r.id} back={`/ingredients/${encodeURIComponent(id)}`} />
              )}
              {isStaff && (
                <form action={moderateReview} className="row">
                  <input type="hidden" name="ingredient_id" value={id} />
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="status" value={r.status === 'hidden' ? 'visible' : 'hidden'} />
                  <input name="note" placeholder="Lý do (tuỳ chọn)" className="input-m" />
                  <button className="btn secondary small" type="submit">{r.status === 'hidden' ? 'Hiện lại' : 'Ẩn'}</button>
                </form>
              )}
            </div>
          </div>
        ))}
      </section>

      <section id="an-toan">
        <h2>Cảnh báo an toàn</h2>
        {shownWarnings.length ? <Warnings warnings={shownWarnings} showAll /> : <p className="muted">Chưa có cảnh báo riêng cho nguyên liệu này. Vẫn đọc cảnh báo chung của từng công thức.</p>}
      </section>
    </article>
  )
}
