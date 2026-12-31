import Empty from '@/components/Empty'
import FindBar, { FindCount, SortBox, SortHead } from '@/components/FindBar'
import type { Metadata } from 'next'
import { Suspense } from 'react'
import AutoSubmitSearch from '@/components/AutoSubmitSearch'
import Link from '@/components/Link'
import NavPending from '@/components/NavPending'
import TabStrip from '@/components/TabStrip'
import { Pager } from '@/components/NavIcon'
import { getViewer } from '@/lib/supabase/server'
import { loadLibraryStats, readLibrary } from '@/lib/library-load'
import { loadMarketOpen } from '@/lib/market-open'
import LoginLink from '@/components/auth/LoginLink'
import Icon from '@/components/Icon'
import AutoSubmitSelect from '@/components/AutoSubmitSelect'
import AddMissing, { AddThisToPantry } from '@/components/ingredients/AddMissing'
import PantryIdeas, { PantryIdeasWait } from '@/components/ingredients/PantryIdeas'
import PantryButton from '@/components/ingredients/PantryButton'
import { TrayButton, TrayDock, TrayLink, TrayProvider } from '@/components/ingredients/Tray'
import { cheapestByIngredient, per100g } from '@/lib/suppliers'
import { DEFAULT_SORT, GROUPS, SORTS, countRows, groupOf, groupOfFn, parseSort, sortRows, viewRows, type Sort } from '@/lib/ingredient-library'
import { withExtraFns } from '@/lib/catalog-functions'
import { fnOfQuery, mergeByFn } from '@/lib/function-search'
import { EXTRA_FUNCTION, ING_FUNCTION, ING_PHASE, avg, doseRange, fnLabel, isBanned, type LibraryIngredient } from '@/lib/ingredients'
import { FN_CONCERN, HIGH_SCORE, SKIN_FNS, pinTop } from '@/lib/top-picks'
import { loadTopPicks } from '@/lib/top-picks-load'
import { BENEFITS, benefitOfFn, benefitOfQuery, isBenefit, levelOf, scoresFor, tagsOf, type Benefit } from '@/lib/evidence'
import Flash from '@/components/Flash'
import { TRAY_MAX, parseTray, type TrayIngredient } from '@/lib/tray'
import { functionIcon } from '@/lib/tile-icons'
import { Star } from '@/components/Stars'

export const dynamic = 'force-dynamic'
const META: Metadata = {
  title: 'Thư viện nguyên liệu',
  description: 'Nguyên liệu mỹ phẩm dùng trong công thức OpenCosmetic: chức năng, liều thường dùng, giới hạn pháp lý, cảnh báo và đánh giá của thành viên. Nhặt nguyên liệu vào khay để dựng công thức, ghi sổ nguồn nguyên liệu riêng.',
}

// Mỗi tổ hợp khay là một đường dẫn riêng, nhiều vô hạn: chỉ để người xem dùng, không cho công cụ tìm kiếm lần theo
export async function generateMetadata({ searchParams }: { searchParams: Promise<SP> }): Promise<Metadata> {
  const sp = await searchParams
  if (sp.tray) return { ...META, robots: { index: false, follow: false } }
  // Kết quả tìm kiếm trong trang không cần lên Google; cách sắp xếp chỉ là một góc nhìn của cùng danh sách
  if (sp.q) return { ...META, robots: { index: false } }
  const fn = sp.fn && Object.hasOwn(ING_FUNCTION, sp.fn) ? sp.fn : null
  const group = fn || sp.ban === '1' ? null : groupOf(sp.grp)
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1)
  if (isBenefit(sp.cd)) {
    const b = BENEFITS[sp.cd].name
    return { ...META, title: `Nguyên liệu mỹ phẩm: ${b.toLowerCase()}, xếp theo nghiên cứu`, description: `Nguyên liệu mỹ phẩm có nghiên cứu về ${b.toLowerCase()}, chấm theo mức bằng chứng, kèm liên kết PubMed và nồng độ đã thử.`, alternates: { canonical: `/ingredients?cd=${sp.cd}` } }
  }
  const u = new URLSearchParams()
  if (fn) u.set('fn', fn)
  if (group) u.set('grp', group.id)
  if (sp.ban === '1') u.set('ban', '1')
  if (page > 1) u.set('page', String(page))
  const name = sp.ban === '1' ? 'Chất bị cấm hoặc không nên dùng trong mỹ phẩm' : fn ? `Nguyên liệu mỹ phẩm: ${fnLabel(fn).toLowerCase()}` : group ? `Nguyên liệu mỹ phẩm: ${group.name.toLowerCase()}` : 'Thư viện nguyên liệu mỹ phẩm'
  return {
    ...META,
    title: page > 1 ? `${name}, trang ${page}` : name,
    description: group ? `Danh sách nguyên liệu mỹ phẩm nhóm ${group.name.toLowerCase()} (${group.fns.map(fnLabel).join(', ').toLowerCase()}): tên INCI, liều thường dùng, pha thêm vào và cảnh báo.` : fn ? `Danh sách nguyên liệu mỹ phẩm có chức năng ${fnLabel(fn).toLowerCase()}: tên INCI, liều thường dùng, pha thêm vào, cảnh báo và giới hạn pháp lý.` : META.description,
    alternates: { canonical: `/ingredients${u.size ? `?${u}` : ''}` },
  }
}

type SP = { q?: string; cd?: string; grp?: string; fn?: string; sold?: string; sort?: string; mine?: string; ban?: string; page?: string; /** hồ sơ da dùng cho phần gợi ý từ tủ */ hs?: string; tray?: string | string[] }
const PER_PAGE = 40
const PHASE_SHORT: Record<string, string> = { water: 'Nước', oil: 'Dầu', cool_down: 'Nguội', solid: 'Rắn' }
const nf = (n: number) => n.toLocaleString('vi-VN')
/** Chỉ gửi xuống trình duyệt phần khay cần để dựng bản nháp */
const trayItem = (i: TrayIngredient): TrayIngredient => ({ id: i.id, name_vi: i.name_vi, functions: i.functions, phase_hint: i.phase_hint, typical_use_min: i.typical_use_min, typical_use_max: i.typical_use_max })

export default async function IngredientsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const [{ supabase, user, isPremium }, market] = await Promise.all([getViewer(), loadMarketOpen()])
  const q = (sp.q ?? '').trim().slice(0, 100)
  const ban = sp.ban === '1'
  const fn = !ban && sp.fn && Object.hasOwn(ING_FUNCTION, sp.fn) ? sp.fn : null
  const cd = !ban && isBenefit(sp.cd) ? sp.cd : null
  const group = ban ? null : groupOfFn(fn) ?? groupOf(sp.grp)
  const sold = sp.sold === '1'
  const sort = parseSort(sp.sort)
  const mine = !!user && sp.mine === '1'
  const pageNo = Math.max(1, Math.floor(Number(sp.page)) || 1)
  const trayIds = parseTray(sp.tray)

  const [main, bannedList, { used, stats: statData, prices: priceData, sellers: sellerData }, { data: pantryData }, { data: srcData }, { data: trayData }] = await Promise.all([
    readLibrary({ q, ban: false }),
    // Khi tìm thì kết quả đã gồm cả chất cấm
    q ? Promise.resolve({ data: [] as LibraryIngredient[], error: null }) : readLibrary({ q: '', ban: true }),
    loadLibraryStats(),
    user ? supabase.from('my_pantry').select('ingredient_id') : Promise.resolve({ data: [] }),
    user ? supabase.from('my_ingredient_sources').select('ingredient_id, stage') : Promise.resolve({ data: [] }),
    // Khay đọc riêng để không bị bộ lọc tìm kiếm làm rơi nguyên liệu đã nhặt
    trayIds.length
      ? supabase.from('ingredients').select('id, name_vi, functions, phase_hint, typical_use_min, typical_use_max').eq('status', 'approved').in('id', trayIds)
      : Promise.resolve({ data: [] }),
  ])
  // Cùng một ô tìm cả tên lẫn chức năng: "Dưỡng ẩm" ra các chất giữ ẩm (đọc từ bản đệm chung của thư viện)
  const spoken = q ? fnOfQuery(q, !main.error && !main.data.length) : null
  // "Trị mụn", "chống lão hoá" đã có thẻ công dụng riêng nên khỏi mở cả nhóm Hoạt chất
  const meant = spoken?.loose ? null : spoken
  // Công dụng ("Chống lão hoá", "Trị mụn") tìm theo nghiên cứu đã đối chiếu; chức năng gần nghĩa ("Dưỡng ẩm") thì dùng cả hai
  const byStudy: Benefit | null = cd ?? (q ? benefitOfQuery(q, !main.error && !main.data.length && !fnOfQuery(q, true)) : null) ?? benefitOfFn(meant?.fn ?? (q ? null : fn))
  const library = meant || (q && byStudy) ? await readLibrary({ q: '', ban: false }) : null
  const error = main.error ?? bannedList.error ?? library?.error
  // Chức năng thêm sau chưa ghi trong thư viện nên dựa vào danh mục CosIng
  const extra = [fn, meant?.fn].filter((f) => f != null && Object.hasOwn(EXTRA_FUNCTION, f)) as string[]
  const [named, byFn] = await Promise.all([withExtraFns(main.data, extra), withExtraFns(library?.data ?? [], extra)])
  const evidence = byStudy ? scoresFor(byStudy) : null
  const merged = meant ? mergeByFn(named, byFn, meant.fn) : { rows: named, hits: 0 }
  const have = new Set(merged.rows.map((i) => i.id))
  const studied = q && evidence ? (library?.data ?? []).filter((i) => evidence.has(i.id) && !isBanned(i)) : []
  const found = { rows: [...merged.rows, ...studied.filter((i) => !have.has(i.id))], hits: merged.hits + studied.length }
  const pantry = new Set(((pantryData ?? []) as { ingredient_id: string }[]).map((r) => r.ingredient_id))
  const sourced = new Set(((srcData ?? []) as { ingredient_id: string | null; stage: string }[]).filter((r) => r.ingredient_id && r.stage !== 'dropped').map((r) => r.ingredient_id!))
  const trayById = new Map(((trayData ?? []) as TrayIngredient[]).map((i) => [i.id, i]))
  const trayItems = trayIds.map((id) => trayById.get(id)).filter((x) => x != null)
  const stats = new Map(statData.map((s) => [s.ingredient_id, s]))
  const cheapest = cheapestByIngredient(priceData)
  const sellers = new Map<string, number>()
  for (const r of sellerData) sellers.set(r.ingredient_id, (sellers.get(r.ingredient_id) ?? 0) + 1)

  const rows = [...found.rows, ...bannedList.data].filter((i) => (!sold || (sellers.get(i.id) ?? 0) > 0) && (!mine || pantry.has(i.id) || sourced.has(i.id)))
  const count = countRows(rows, !!q)
  const inView = viewRows(rows, { group, fn, ban }, !!q).filter((i) => !cd || evidence!.has(i.id))
  const ordered = sortRows(inView, sort, {
    used: new Map(used.map((u) => [u.ingredient_id, u.recipe_count])),
    price: new Map([...cheapest].map(([id, c]) => [id, c.vndPerG])),
    stars: new Map(statData.map((s) => [s.ingredient_id, Number(s.avg_stars ?? 0)])),
    sellers,
  })
  // Đang tìm theo chức năng: đưa 5 chất điểm cao lên đầu. Người xem tự chọn cách sắp xếp khác thì theo ý họ
  const wanted = meant?.fn ?? (q ? null : fn)
  // Có thẻ công dụng thì chất có nghiên cứu đứng trước, điểm bằng chứng cao trước
  const sorted = evidence && sort === DEFAULT_SORT ? [...ordered].sort((a, b) => (evidence.get(b.id) ?? 0) - (evidence.get(a.id) ?? 0)) : ordered
  const topFn = wanted && !byStudy && !ban && sort === DEFAULT_SORT && SKIN_FNS.has(wanted) ? wanted : null
  const picks = byStudy && evidence && sort === DEFAULT_SORT ? await loadTopPicks(supabase, {
    fn: byStudy, concern: null, signedIn: !!user, isPremium, evidence, ids: sorted.filter((i) => evidence.has(i.id) && !isBanned(i)).map((i) => i.id),
  }) : topFn ? await loadTopPicks(supabase, {
    fn: topFn, concern: meant?.concern ?? FN_CONCERN[topFn] ?? null, signedIn: !!user, isPremium,
    ids: sorted.filter((i) => i.functions.includes(topFn) && !isBanned(i)).map((i) => i.id),
  }) : null
  const items = picks ? pinTop(sorted, picks.top) : sorted
  const topScore = new Map(byStudy ? [] : picks?.top.map((t) => [t.id, t.score]))
  const pages = Math.max(1, Math.ceil(items.length / PER_PAGE))
  const page = Math.min(pageNo, pages)
  const shown = items.slice((page - 1) * PER_PAGE, page * PER_PAGE)
  // Cột giá chỉ có ích khi đang tìm nơi mua; ngoài ra giá nằm ở dòng phụ của nguyên liệu đã có giá
  const showPrice = sold || sort === 'price' || sort === 'price_desc' || sort === 'sellers'
  const pantryItems = main.data.filter((i) => pantry.has(i.id) && i.id !== 'ing_aqua' && !isBanned(i)).slice(0, TRAY_MAX).map(trayItem)

  // Khay do trình duyệt giữ (components/ingredients/Tray) nên các liên kết trong trang không cần mang theo
  const href = (over: Partial<Record<keyof SP, string>>, hash = '') => {
    const u = new URLSearchParams()
    const m = {
      q: q || undefined, grp: group && !fn ? group.id : undefined, fn: fn ?? undefined, ban: ban ? '1' : undefined, sold: sold ? '1' : undefined, mine: mine ? '1' : undefined,
      cd: cd ?? undefined, hs: mine ? sp.hs : undefined, sort: sort === DEFAULT_SORT ? undefined : sort, ...over,
    }
    for (const [k, v] of Object.entries(m)) if (v) u.set(k, v)
    return `/ingredients${u.size ? `?${u}` : ''}${hash}`
  }
  const tab = (over: Partial<Record<keyof SP, string>>) => href({ grp: undefined, fn: undefined, ban: undefined, cd: undefined, ...over })
  const by = (s: Sort) => href({ sort: s === DEFAULT_SORT ? undefined : s, page: undefined })
  const isAll = !group && !ban

  return (
    <TrayProvider initial={trayItems}>
      <div className="lib-page">
        <header className="page-head">
          <h1>Thư viện nguyên liệu</h1>
          <p className="lead">Tìm nguyên liệu, nhặt vào khay để dựng công thức hoặc ghi vào {user ? <Link href="/my/pantry">tủ của bạn</Link> : 'tủ của bạn'}.</p>
        </header>
        <Flash />
        {user ? <AddMissing /> : (
          <p className="lib-missing"><LoginLink className="btn lib-missing-btn" why="pantry"><Icon name="add_circle" /> Thêm nguyên liệu còn thiếu vào tủ</LoginLink></p>
        )}

        <div className="lib-filter" id="thu-vien">
          <FindBar action="/ingredients">
            {fn ? <input type="hidden" name="fn" value={fn} /> : group && <input type="hidden" name="grp" value={group.id} />}
            {cd && <input type="hidden" name="cd" value={cd} />}
            {ban && <input type="hidden" name="ban" value="1" />}
            {sold && <input type="hidden" name="sold" value="1" />}
            {mine && <input type="hidden" name="mine" value="1" />}
            <AutoSubmitSearch value={q} maxLength={100} placeholder="Tìm tên, INCI hoặc chức năng" aria-label="Tìm nguyên liệu theo tên, INCI hoặc chức năng" />
              <Link className={`chip${sold ? ' active' : ''}`} href={href({ sold: sold ? undefined : '1' })} scroll={false} aria-current={sold || undefined}>
                <Icon name="storefront" /> Có nơi bán<NavPending />
              </Link>
              {user && (
                <Link className={`chip${mine ? ' active' : ''}`} href={href({ mine: mine ? undefined : '1' })} scroll={false} aria-current={mine || undefined}>
                  <Icon name="inventory_2" /> Tôi đang có<NavPending />
                </Link>
              )}
            <SortBox>
              <AutoSubmitSelect name="sort" defaultValue={sort}>
                {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </AutoSubmitSelect>
            </SortBox>
            <NavPending />
          </FindBar>

          <TabStrip className="lib-tabs" label="Nhóm nguyên liệu" current={ban ? 'ban' : group?.id ?? ''}>
            <Link className={isAll ? 'on' : undefined} href={tab({})} scroll={false} aria-current={isAll ? 'page' : undefined}>Tất cả <span className="mono">{nf(count.all)}</span><NavPending /></Link>
            {GROUPS.map((g) => (
              <Link key={g.id} className={group === g ? 'on' : undefined} href={tab({ grp: g.id })} scroll={false} aria-current={group === g ? 'page' : undefined}>
                {g.name} <span className="mono">{nf(count.groups.get(g.id) ?? 0)}</span><NavPending />
              </Link>
            ))}
            <Link className={`ban${ban ? ' on' : ''}`} href={tab({ ban: '1' })} scroll={false} aria-current={ban ? 'page' : undefined}>
              <Icon name="warning" /> Chất cấm / Không dùng được <span className="mono">{nf(count.ban)}</span><NavPending />
            </Link>
          </TabStrip>
          {group && (
            <TabStrip className="lib-fns" label={`Chức năng trong nhóm ${group.name}`} current={fn ?? group.id}>
              <Link className={fn ? undefined : 'on'} href={tab({ grp: group.id })} scroll={false} aria-current={fn ? undefined : 'page'}>Cả nhóm<NavPending /></Link>
              {group.fns.filter((f) => f === fn || count.fns.get(f)).map((f) => (
                <Link key={f} className={f === fn ? 'on' : undefined} href={tab({ fn: f })} scroll={false} aria-current={f === fn ? 'page' : undefined}>
                  {fnLabel(f)} <span className="mono">{nf(count.fns.get(f) ?? 0)}</span><NavPending />
                </Link>
              ))}
            </TabStrip>
          )}
          <TabStrip className="lib-fns lib-cd" label="Công dụng có nghiên cứu" current={byStudy ?? ''}>
            <span className="small muted">Theo nghiên cứu:</span>
            {(Object.keys(BENEFITS) as Benefit[]).filter((b) => scoresFor(b).size).map((b) => (
              <Link key={b} className={b === byStudy ? 'on' : undefined} href={b === cd ? tab({ q: undefined }) : tab({ q: undefined, cd: b })} scroll={false} aria-current={b === cd ? 'page' : undefined}>
                {BENEFITS[b].name} <span className="mono">{scoresFor(b).size}</span><NavPending />
              </Link>
            ))}
          </TabStrip>
          {ban && <p className="small muted lib-note">Chất bị cấm hoặc có độc, ghi lại để cảnh báo khi gặp trên nhãn.</p>}
          {meant?.loose && <p className="small muted lib-note">Thư viện chưa có nhóm riêng cho “{q}”. Đang hiện cả nhóm {fnLabel(meant.fn)}, nên đọc công dụng từng chất trước khi chọn.</p>}
          {byStudy && evidence && (
            <p className="small muted lib-note">
              {picks?.pool ? `${picks.top.length} chất đầu lấy ngẫu nhiên trong ${nf(picks.pool)} chất trên ${HIGH_SCORE} điểm. ` : ''}{sort === DEFAULT_SORT ? 'Xếp theo điểm bằng chứng, thang 100,' : 'Điểm bằng chứng, thang 100,'} cho công dụng “{BENEFITS[byStudy].name}”. Điểm nói nghiên cứu chắc đến đâu, không phải tác dụng mạnh đến đâu. Bấm vào tên chất để đọc nguồn. {meant || fn ? 'Chất không ghi điểm là chưa tìm thấy nghiên cứu phù hợp cho công dụng này.' : ''}
            </p>
          )}
          {!byStudy && picks && picks.top.length > 0 && page === 1 && (
            <p className="small muted lib-note">
              {picks.pool ? `${picks.top.length} chất đầu lấy ngẫu nhiên trong ${nf(picks.pool)} chất trên ${HIGH_SCORE} điểm` : `${picks.top.length} chất đầu có điểm hợp da cao nhất`}, chấm cho {picks.who}. Cách chấm giống trang <Link href="/skin-match">Hợp với làn da</Link>.
            </p>
          )}
          {(q || sold || mine) && (
            <FindCount total={items.length} noun="nguyên liệu" on reset="/ingredients">
              {[q ? (byStudy && !meant ? ` cho “${q}”, công dụng ${BENEFITS[byStudy].name}` : meant ? ` cho “${q}”, chức năng ${fnLabel(meant.fn)}${named.length ? ' hoặc khớp tên' : ''}` : ` khớp “${q}”`) : '', sold ? ' · có nơi bán' : '', mine ? ' · trong tủ hoặc sổ nguồn của tôi' : ''].join('')}
            </FindCount>
          )}
        </div>

        {mine && !ban && !q && page === 1 && (
          <Suspense fallback={<PantryIdeasWait />}><PantryIdeas profileId={sp.hs} href={(hs) => href({ hs }, '#goi-y-tu')} /></Suspense>
        )}
        {error && <p className="error">Không tải được thư viện: {error.message}</p>}
        {!error && items.length === 0 && (
          <div className="empty-state">
            <Icon name="biotech" />
            <p>{sold && !sellerData.length ? 'Chưa có nguyên liệu nào được ghi nơi bán.' : meant && !found.hits ? `Chưa có nguyên liệu nào được ghi chức năng ${fnLabel(meant.fn)}.` : 'Không có nguyên liệu nào khớp.'}</p>
            {/* Cả thư viện không có tên này (không phải do bộ lọc): cho ghi luôn vào tủ */}
            {user && !meant && q.length >= 2 && !rows.length && !sold && !mine && <AddThisToPantry key={q} name={q} />}
            <p className="small">
              {!isAll && count.all > 0 && <><Link href={tab({})} scroll={false}>Xem {nf(count.all)} kết quả ở mọi nhóm</Link> · </>}
              {sold ? <Link href="/suppliers#gui">Đề xuất nơi bán</Link> : <Link href="/ingredients/propose">{meant ? 'Đề xuất nguyên liệu' : 'Đề xuất thêm nguyên liệu này'}</Link>}
            </p>
          </div>
        )}

        {items.length > 0 && (
          <>
          <h2 className="sr-only">{ban ? 'Chất cấm hoặc không dùng được' : fn ? fnLabel(fn) : group?.name ?? 'Tất cả nguyên liệu dùng được'}</h2>
          <div className="table-wrap data-table ing-lib">
            <table>
              <thead>
                <tr>
                  <SortHead now={sort === 'name' ? 'up' : sort === 'name_desc' ? 'down' : null} up={by('name')} down={by('name_desc')}>Nguyên liệu</SortHead>
                  <th>Chức năng</th><th className="num">Liều</th><th>Pha</th>
                  {showPrice && <SortHead num now={sort === 'price' ? 'up' : sort === 'price_desc' ? 'down' : null} up={by('price')} down={by('price_desc')}>Giá/100 g</SortHead>}
                  <th><span className="sr-only">Thêm vào tủ hoặc khay</span></th></tr>
              </thead>
              <tbody>
                {shown.map((i) => {
                  const s = stats.get(i.id)
                  const c = cheapest.get(i.id)
                  const n = sellers.get(i.id) ?? 0
                  const banned = isBanned(i)
                  // Chức năng đang tìm đứng đầu, để thấy ngay vì sao chất này có mặt
                  const fns = meant && i.functions.includes(meant.fn) ? [meant.fn, ...i.functions.filter((f) => f !== meant.fn)] : i.functions
                  return (
                    <tr key={i.id} id={`r-${i.id}`}>
                      <td className="name-cell">
                        <Icon name={functionIcon(i.functions[0])} className="row-icon" /><TrayLink className="row-title" href={`/ingredients/${i.id}`}>{i.name_vi}</TrayLink>
                        {topScore.has(i.id) && <span className="chip fit-high ml-xs" title="Điểm hợp da, thang 100">{topScore.get(i.id)} điểm</span>}
                        {banned && <span className="chip danger ml-xs">Không dùng</span>}
                        {sourced.has(i.id) && <span className="chip ml-xs">Nguồn riêng</span>}
                        {s?.review_count ? <span className="row-rating mono"><Star /> {avg(s.avg_stars)}</span> : null}
                        <div className="row-sub">
                          {byStudy && evidence?.has(i.id) && <span className={`chip fit-${levelOf(evidence.get(i.id)!).tone} mr-xs`} title={`Điểm bằng chứng ${evidence.get(i.id)}/100`}>{evidence.get(i.id)} · {levelOf(evidence.get(i.id)!).name}</span>}
                          {i.inci_name}{!showPrice && c && <> · từ {per100g(c.vndPerG)}/100 g</>}
                        </div>
                      </td>
                      <td className="fn-cell">
                        {fns.slice(0, 2).map(fnLabel).join(', ')}{fns.length > 2 && <span className="muted" title={fns.slice(2).map(fnLabel).join(', ')}> +{fns.length - 2}</span>}
                        {!banned && tagsOf(i.id).length > 0 && <div className="lib-cds">{tagsOf(i.id).filter((t) => t.benefit !== byStudy).slice(0, 3).map((t) => <Link key={t.benefit} href={`/ingredients?cd=${t.benefit}`} prefetch={false}>{BENEFITS[t.benefit].name}</Link>)}</div>}
                      </td>
                      <td className="num dose-cell">{banned ? <span className="muted">0%</span> : doseRange(i.typical_use_min, i.typical_use_max) || <Empty />}</td>
                      <td className="phase-cell" title={i.phase_hint ? ING_PHASE[i.phase_hint] : undefined}>{i.phase_hint ? PHASE_SHORT[i.phase_hint] ?? i.phase_hint : <Empty />}</td>
                      {showPrice && (
                        <td className="num price-cell">
                          {c ? <><span className="mono">từ {per100g(c.vndPerG)}</span><div className="row-sub">{n} nơi bán</div></>
                            : <span className="muted small">{n > 0 ? `${n} nơi bán, chưa có giá` : 'Chưa có giá'}{!banned && <> · <Link href="/suppliers#gui" prefetch={false}>Đề xuất nơi bán</Link></>}</span>}
                        </td>
                      )}
                      <td className="tray-cell">
                        {banned ? <TrayLink className="small" href={`/ingredients/${i.id}`}>Xem cảnh báo</TrayLink> : i.id !== 'ing_aqua' && (
                          <div className="lib-actions">
                            {user ? <PantryButton id={i.id} name={i.name_vi} initial={pantry.has(i.id)} />
                              : <LoginLink className="btn secondary small" why="pantry"><Icon name="add" /> Tủ</LoginLink>}
                            <TrayButton item={trayItem(i)} />
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <Pager page={page} pages={pages} href={(n) => href({ page: n > 1 ? String(n) : undefined }, '#thu-vien')} total={items.length} per={PER_PAGE} noun="nguyên liệu" />
          </>
        )}
        <p className="muted small">
          Liều thường dùng là khoảng tham khảo trong công thức tự làm, không thay cho giới hạn pháp lý.
        </p>
        <nav className="lib-tools lib-more" aria-label="Tra cứu thêm">
          {market.suppliers && <Link href="/suppliers"><Icon name="storefront" /> Nơi mua nguyên liệu</Link>}
          <Link href="/shopping"><Icon name="shopping_cart" /> Giỏ đi chợ</Link>
          <Link href="/my/sources"><Icon name="spa" /> Sổ nguồn nguyên liệu riêng</Link>
          <Link href="/my/pantry"><Icon name="inventory_2" /> Tủ nguyên liệu của tôi</Link>
          <Link href="/ingredients/propose"><Icon name="add_circle" /> Đề xuất nguyên liệu mới</Link>
        </nav>
      </div>
      <TrayDock pantry={pantryItems} />
    </TrayProvider>
  )
}
