import type { Metadata } from 'next'
import Link from '@/components/Link'
import { notFound } from 'next/navigation'
import Icon from '@/components/Icon'
import { IconFace } from '@/components/recipes/IconTool'
import RecipeJourney from '@/components/journey/RecipeJourney'
import { loadRecipePage } from '@/lib/recipe-page'
import { formatVnd, viNumber } from '@/lib/labels'
import { shortfall } from '@/lib/ingredients'
import { OFFER_KIND, fmtAmount, myArea, offerPrice } from '@/lib/sharing'
import { ShopPlan } from '@/components/ShopPlan'
import { planShops } from '@/lib/buy-links'
import { loadBuyLinks } from '@/lib/buy-links-load'
import BuyTabs from '@/components/recipes/BuyTabs'
import OrderBuy from '@/components/shopping/OrderBuy'
import { needText } from '@/lib/kit-orders'
import { sellsKit } from '@/lib/market-open'
import { KIT_SELECT, kitPrice, shipText, type Kit } from '@/lib/kits'
import { LISTING_SELECT, PRICE_STAT_SELECT, cheapestListing, fmtGram, goHref, listingVndPerG, per100g, webSearch, type Listing, type PriceStat } from '@/lib/suppliers'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Đi chợ nguyên liệu', robots: { index: false } }

type Shop = { id: number; name: string; city: string | null; ships_nationwide: boolean }

const roundVnd = (n: number) => Math.round(n / 100) * 100

export default async function ShoppingPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ g?: string; kit?: string }> }) {
  const { slug } = await params
  const sp = await searchParams
  const { supabase, user, isPremium, isStaff, isAdmin, r } = await loadRecipePage(slug, true)
  if (!r) notFound()
  const locked = r.visibility === 'premium' && !isPremium && !isStaff && r.author_id !== user?.id
  const gRaw = Number(String(sp.g ?? '').replace(',', '.'))
  const batch = Number.isFinite(gRaw) && gRaw >= 1 && gRaw <= 100000 ? gRaw : r.default_batch_g

  const crumbs = (
    <nav className="crumbs small" aria-label="Đường dẫn">
      <Link href="/">Công thức</Link><span aria-hidden="true">/</span><Link href={`/recipes/${r.slug}`}>{r.title_vi}</Link><span aria-hidden="true">/</span><span>Đi chợ</span>
    </nav>
  )
  if (locked) {
    return (
      <article>
        {crumbs}
        <BuyTabs recipe={r} grams={batch} here="mua" />
        <header className="page-head"><h1>Đi chợ nguyên liệu</h1></header>
        <div className="card paywall">
          <strong>Danh sách mua cho công thức Pro dành cho thành viên Pro.</strong>
          <p className="small">Đăng ký để xem tỷ lệ chi tiết, danh sách nguyên liệu cần mua và ước tính chi phí theo cửa hàng.</p>
          <Link className="btn pill" href="/nang-cap#goi" data-pro="recipe" aria-haspopup="dialog">Nâng cấp Pro</Link>
        </div>
      </article>
    )
  }

  const items = r.phases.flatMap((p) => p.items.map((i) => ({ ...i, phase: p.code, grams: (Number(i.percentage) * batch) / 100 })))
  const ids = [...new Set(items.map((i) => i.ingredient.id))]
  const [{ data: statRows }, { data: carryRows }, { data: pantryRows }, { data: listingRows }, area, { data: offerRows }, { data: kitData }, shopKit, buyMap] = await Promise.all([
    supabase.from('supplier_price_stats').select(PRICE_STAT_SELECT).in('ingredient_id', ids),
    supabase.from('supplier_ingredients').select('ingredient_id, supplier:suppliers(id, name, city, ships_nationwide, status)').in('ingredient_id', ids),
    user ? supabase.from('my_pantry').select('ingredient_id, amount_g').in('ingredient_id', ids) : Promise.resolve({ data: [] }),
    supabase.from('supplier_listings').select(LISTING_SELECT).in('ingredient_id', ids).eq('status', 'visible').eq('in_stock', true),
    myArea(supabase, user?.id),
    supabase.from('ingredient_offers').select('id, ingredient_id, kind, amount_g, price_vnd, province, area').eq('status', 'open').in('ingredient_id', ids).limit(200),
    // Bộ kit cân sẵn cho công thức này (mua nhanh thay vì đi chợ từng món)
    supabase.from('recipe_kits').select(KIT_SELECT).eq('recipe_id', r.id).eq('status', 'open').order('price_vnd').limit(3),
    sellsKit(r.id, r.status),
    loadBuyLinks('ingredient'),
  ])
  // Giá niêm yết của cửa hàng liên kết: chỉ dùng khi nguyên liệu chưa có báo giá của cộng đồng
  const listed = cheapestListing((listingRows ?? []) as Listing[])
  const stats = (statRows ?? []) as PriceStat[]
  const carries = ((carryRows ?? []) as unknown as { ingredient_id: string; supplier: (Shop & { status: string }) | null }[])
    .filter((c) => c.supplier && c.supplier.status === 'visible')
  const shops = new Map<number, Shop>()
  for (const c of carries) shops.set(c.supplier!.id, c.supplier!)
  const pantry = new Map(((pantryRows ?? []) as { ingredient_id: string; amount_g: number | null }[]).map((p) => [p.ingredient_id, p.amount_g]))
  // Tổng lượng mỗi nguyên liệu cần (một nguyên liệu có thể nằm ở nhiều pha)
  const needTotal = new Map<string, number>()
  for (const i of items) needTotal.set(i.ingredient.id, (needTotal.get(i.ingredient.id) ?? 0) + i.grams)

  // Giá tốt nhất cho từng nguyên liệu
  const best = new Map<string, PriceStat>()
  for (const s of stats) {
    const cur = best.get(s.ingredient_id)
    if (!cur || Number(s.median_vnd_per_g) < Number(cur.median_vnd_per_g)) best.set(s.ingredient_id, s)
  }
  const sellerCount = new Map<string, number>()
  for (const c of carries) sellerCount.set(c.ingredient_id, (sellerCount.get(c.ingredient_id) ?? 0) + 1)

  const rows = items.map((i) => {
    const b = best.get(i.ingredient.id)
    const l = b ? undefined : listed.get(i.ingredient.id)
    const inPantry = pantry.has(i.ingredient.id)
    const amt = pantry.get(i.ingredient.id) ?? null
    const total = needTotal.get(i.ingredient.id) ?? i.grams
    // Phần thiếu chia theo tỷ lệ của dòng này trong tổng nhu cầu
    const buy = inPantry ? (shortfall(total, amt) * i.grams) / Math.max(total, 1e-9) : i.grams
    const have = inPantry && buy <= 1e-9
    return { ...i, best: b, buy, amt, partial: inPantry && !have, listing: l, cost: b ? Number(b.median_vnd_per_g) * buy : l ? listingVndPerG(l) * buy : null, have, sellers: sellerCount.get(i.ingredient.id) ?? 0 }
  })
  // Danh bạ chưa có cửa hàng nào bán các món này thì bỏ cột giá và các ô chi phí trống
  const anyShop = rows.some((x) => x.best || x.listing || x.sellers > 0)
  const toBuy = rows.filter((x) => !x.have)
  const orderLines = [...needTotal].map(([id, need]) => {
    const amt = pantry.get(id)
    const short = pantry.has(id) ? shortfall(need, amt) : need
    return pantry.has(id) && short <= 1e-9 ? { id, g: need, have: `Có trong tủ${amt != null ? `, còn ${Math.round(Number(amt))} g` : ''}` } : { id, g: short }
  })
  // Chia các món cần mua cho ít shop trên sàn nhất; một chất nằm ở nhiều pha thì gộp lại
  const buyG = new Map<string, { id: string; name: string; g: number }>()
  for (const x of toBuy) {
    if (x.ingredient.id === 'ing_aqua') continue // nước cất tự chuẩn bị, không tính là món còn thiếu shop
    const cur = buyG.get(x.ingredient.id)
    buyG.set(x.ingredient.id, { id: x.ingredient.id, name: x.ingredient.name_vi, g: (cur?.g ?? 0) + x.buy })
  }
  const plan = planShops([...buyG.values()], buyMap)
  const planOf = new Map(plan.groups.flatMap((s) => s.lines.map((l) => [l.id, s.seller] as const)))
  const priced = toBuy.filter((x) => x.cost != null)
  const total = priced.reduce((n, x) => n + x.cost!, 0)
  const packTotal = priced.reduce((n, x) => n + Number(x.best ? x.best.last_price_vnd : x.listing!.price_vnd), 0)

  // Mua ở ít chỗ nhất: cửa hàng có nhiều nguyên liệu cần mua nhất
  const need = new Set(toBuy.map((x) => x.ingredient.id))
  const coverage = [...shops.values()].map((s) => {
    const got = new Set(carries.filter((c) => c.supplier!.id === s.id && need.has(c.ingredient_id)).map((c) => c.ingredient_id))
    const cost = toBuy.filter((x) => got.has(x.ingredient.id)).reduce((n, x) => {
      const st = stats.find((y) => y.supplier_id === s.id && y.ingredient_id === x.ingredient.id)
      return st ? n + Number(st.median_vnd_per_g) * x.buy : n
    }, 0)
    return { ...s, n: got.size, cost }
  }).filter((s) => s.n > 0).sort((a, b) => b.n - a.n || a.cost - b.cost).slice(0, 5)
  const shopName = (id: number) => shops.get(id)?.name ?? `Cửa hàng ${id}`
  // Thành viên chia lẻ các món cần mua, ưu tiên khu vực của tôi
  const nearOffers = ((offerRows ?? []) as { id: number; ingredient_id: string; kind: string; amount_g: number; price_vnd: number | null; province: string; area: string | null }[])
    .filter((o) => need.has(o.ingredient_id) && (!area || o.province === area))
    .slice(0, 6)
  const ingNameOf = new Map(rows.map((x) => [x.ingredient.id, x.ingredient.name_vi]))
  const kits = ((kitData ?? []) as unknown as Kit[]).filter((k) => k.seller_id !== user?.id)

  return (
    <article>
      {crumbs}
      <RecipeJourney slug={r.slug} />
      <BuyTabs recipe={r} grams={batch} here="mua" />
      <header className="page-head">
        <h1>Đi chợ nguyên liệu</h1>
        <p className="lead">Danh sách cần mua cho mẻ <strong>{fmtGram(batch)}</strong> “{r.title_vi}”{anyShop && ', kèm cửa hàng có giá tốt nhất theo báo giá của cộng đồng'}.</p>
        <form method="get" className="chips shop-batch" aria-label="Khối lượng mẻ">
          {[50, 100, 250, 500].map((g) => (
            <Link key={g} className={`chip big${batch === g ? ' active' : ''}`} href={`/recipes/${r.slug}/mua?g=${g}`}>{g} g</Link>
          ))}
          <label className="field inline-field"><span className="sr-only">Khối lượng khác (g)</span><input name="g" inputMode="decimal" defaultValue={[50, 100, 250, 500].includes(batch) ? '' : batch} placeholder="Khác (g)" className="input-xs" /></label>
          <button className="btn secondary pill small-btn" type="submit">Tính</button>
        </form>
      </header>

      {anyShop && <dl className="hero-stats">
        <div><dt>Cần mua</dt><dd>{toBuy.length}<small> / {rows.length}</small></dd></div>
        <div><dt>Chi phí theo lượng dùng</dt><dd className="mono-num">{priced.length ? formatVnd(roundVnd(total)) : '–'}</dd></div>
        <div><dt>Nếu mua mỗi thứ một gói</dt><dd className="mono-num">{priced.length ? formatVnd(packTotal) : '–'}</dd></div>
        <div><dt>Chưa có giá</dt><dd>{toBuy.length - priced.length}</dd></div>
      </dl>}

      {kits.length > 0 && (
        <div className="card buy-banner">
          <Icon name="shopping_cart" />
          <div>
            <strong>Mua nhanh: bộ kit đã cân sẵn</strong>
            <ul className="tight-list small m-0">
              {kits.map((k) => (
                <li key={k.id}><Link href={`/kits/${k.id}`}>{k.title}</Link>: <strong className="mono">{kitPrice(k)}</strong> cho {Number(k.batch_g)} g, phí gửi {shipText(k.ship_fee_vnd)}</li>
              ))}
            </ul>
          </div>
          <Link className="btn pill small-btn" href={`/kits/${kits[0].id}/mua`}>Mua bộ rẻ nhất</Link>
        </div>
      )}

      {!anyShop && kits.length === 0 && !shopKit && plan.groups.length === 0 && (
        <p className="notice small">Công thức này chưa có giá và bộ kit. Bạn vẫn xem được lượng cần mua của từng nguyên liệu và nơi tìm mua ở dưới.</p>
      )}

      <div className="layout-side">
        <section>
          {plan.groups.length > 0 && (
            <>
              <div className="section-head"><h2>Mua ở shop</h2><span className="count-pill">{planOf.size}/{buyG.size} món · {plan.groups.length} shop</span></div>
              <ShopPlan groups={plan.groups} source="recipe" />
            </>
          )}
          <div className="section-head"><h2>Danh sách mua</h2>{user && pantry.size > 0 && <span className="count-pill">{rows.filter((x) => x.have).length} đủ trong tủ</span>}</div>
          <div className="table-wrap data-table">
            <table className="shop-table">
              <thead><tr><th className="phase-col">Pha</th><th>Nguyên liệu</th><th className="num">Cần</th><th>{anyShop ? 'Mua ở đâu rẻ nhất' : 'Mua ở đâu'}</th>{anyShop && <th className="num">Chi phí</th>}</tr></thead>
              <tbody>
                {rows.map((x) => (
                  <tr key={x.id} className={x.have ? 'is-have' : undefined}>
                    <td className="phase-col"><span className={`phase-badge p-${x.phase.toLowerCase()}`}>{x.phase}</span></td>
                    <td>
                      <div className="buy-more">
                        <div>
                          <Link className="row-title" href={`/ingredients/${x.ingredient.id}#noi-mua`}>{x.ingredient.name_vi}</Link>
                          <div className="row-sub">
                            {x.ingredient.inci_name}
                            {x.have && <> · <strong>đủ trong tủ</strong>{x.amt != null && <> (còn {Math.round(Number(x.amt))} g)</>}</>}
                            {x.partial && <> · <strong>tủ còn {Math.round(Number(x.amt))} g, mua thêm {viNumber(x.buy < 10 ? Math.round(x.buy * 10) / 10 : Math.round(x.buy))} g</strong></>}
                          </div>
                        </div>
                        {x.have && <button type="button" className="ico-tool" data-kit-open data-kit-pick={x.ingredient.id} aria-haspopup="dialog" aria-label={`Mua thêm ${x.ingredient.name_vi}`}><IconFace icon="add_shopping_cart" text="Mua thêm" /></button>}
                      </div>
                    </td>
                    <td className={x.grams > 0 ? 'num mono-num' : 'num small'}>{x.grams > 0 ? `${viNumber(x.grams < 1 ? Math.round(x.grams * 100) / 100 : x.grams < 10 ? Math.round(x.grams * 10) / 10 : Math.round(x.grams))} g` : needText(0)}</td>
                    <td>
                      {x.best ? (
                        <>
                          <Link href={`/suppliers/${x.best.supplier_id}`}>{shopName(x.best.supplier_id)}</Link>
                          <div className="row-sub">{per100g(x.best.median_vnd_per_g)} / 100 g · gói {fmtGram(x.best.last_pack_g)} {formatVnd(x.best.last_price_vnd)}</div>
                        </>
                      ) : x.listing ? (
                        <>
                          <Link href={`/suppliers/${x.listing.supplier_id}`}>{shopName(x.listing.supplier_id)}</Link>
                          <div className="row-sub">
                            Giá niêm yết {per100g(listingVndPerG(x.listing))} / 100 g · gói {fmtGram(x.listing.pack_g)} {formatVnd(x.listing.price_vnd)}
                            {x.listing.product_url && <> · <a href={goHref(x.listing.supplier_id, x.listing.id)} rel="nofollow noopener" target="_blank">Mua</a></>}
                          </div>
                        </>
                      ) : x.sellers > 0 ? (
                        <span className="small">{x.sellers} cửa hàng có bán, <Link href={`/ingredients/${x.ingredient.id}#noi-mua`}>chưa có giá</Link></span>
                      ) : !x.have && planOf.has(x.ingredient.id) ? (
                        <span className="small">{planOf.get(x.ingredient.id)}</span>
                      ) : (
                        !x.have && <a className="small nowrap" href={webSearch(x.ingredient.name_vi, x.ingredient.inci_name)} target="_blank" rel="noopener noreferrer" title="Tìm trên Google">Tìm nơi bán</a>
                      )}
                    </td>
                    {anyShop && <td className="num mono-num">{x.have ? <span className="muted">–</span> : x.cost != null ? formatVnd(Math.max(100, roundVnd(x.cost))) : '–'}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="small muted">
            {anyShop && 'Chi phí tính theo trung vị giá mỗi gam ở cửa hàng rẻ nhất, chưa gồm phí giao hàng. Nguyên liệu chưa có báo giá của cộng đồng thì dùng giá niêm yết của cửa hàng liên kết. '}Nước cất và nguyên liệu phổ thông có thể mua ở hiệu thuốc.
            {user ? <> Đánh dấu nguyên liệu đã có trong <Link href="/my/pantry">tủ nguyên liệu</Link> để bỏ khỏi danh sách.</> : <> <Link href={`/login?next=/recipes/${r.slug}/mua`}>Đăng nhập</Link> để bỏ qua nguyên liệu đã có trong tủ.</>}
          </p>
        </section>

        <aside>
          <OrderBuy lines={orderLines} title={`${r.title_vi}, mẻ ${fmtGram(batch)}`} from={`Đi chợ cho “${r.title_vi}”`} next={`/recipes/${r.slug}/mua?g=${batch}`} loggedIn={!!user} admin={isAdmin} openNow={sp.kit === '1'} />
          {coverage.length > 0 && <div className="card side-panel">
            <h2 className="aside-title"><Icon name="storefront" /> Mua ở ít chỗ nhất</h2>
              <ol className="rank-list shop-cover">
                {coverage.map((s, i) => (
                  <li key={s.id}>
                    <span className="rank-no">{i + 1}</span>
                    <div>
                      <Link className="row-title" href={`/suppliers/${s.id}`}>{s.name}</Link>
                      <div className="row-sub">Có {s.n}/{need.size} thứ cần mua{s.cost > 0 && <> · ≈ {formatVnd(roundVnd(s.cost))}</>}{s.ships_nationwide ? ' · giao toàn quốc' : s.city ? ` · ${s.city}` : ''}</div>
                      <span className="usage-bar" aria-hidden="true"><span style={{ width: `${Math.round((s.n / Math.max(1, need.size)) * 100)}%` }} /></span>
                    </div>
                  </li>
                ))}
              </ol>
          </div>}
          {nearOffers.length > 0 && (
            <div className="card side-panel">
              <h2 className="aside-title"><Icon name="groups" /> Thành viên chia lẻ{area ? ' gần bạn' : ''}</h2>
              <ul className="tool-list">
                {nearOffers.map((o) => (
                  <li key={o.id}>
                    <Link href={`/sharing/${o.id}`}>
                      <strong>{ingNameOf.get(o.ingredient_id)} · {fmtAmount(o.amount_g)}</strong>
                      <span className="small muted">{OFFER_KIND[o.kind]} · {offerPrice(o)}{o.area ? ` · ${o.area}` : ''}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="small muted m-0">Mua lượng nhỏ từ người gần nhà, khỏi mua cả chai.</p>
            </div>
          )}
          <div className="card side-panel">
            <h2 className="aside-title"><Icon name="science" /> Làm nhiều công thức?</h2>
            <p className="small">Gộp công thức này với các công thức khác để mua một lần{anyShop && ', chia theo từng cửa hàng'}.</p>
            <Link className="btn pill block" href={`/shopping?r=${r.slug}:${batch}`}>Thêm vào giỏ đi chợ</Link>
          </div>
          {anyShop && <div className="card side-panel tonal small">
            <h2 className="aside-title"><Icon name="payments" /> Giúp giá chính xác hơn</h2>
            <p className="m-0">Bạn vừa mua nguyên liệu? Vào trang cửa hàng, bấm <strong>Báo giá</strong> ở dòng nguyên liệu. Mỗi báo giá giúp người sau ước tính chi phí đúng hơn.</p>
          </div>}
        </aside>
      </div>
    </article>
  )
}
