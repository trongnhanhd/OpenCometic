import { Suspense } from 'react'
import type { Metadata } from 'next'
import Link from '@/components/Link'
import Form from 'next/form'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import Icon from '@/components/Icon'
import { IconFace } from '@/components/recipes/IconTool'
import { loadMarketOpen } from '@/lib/market-open'
import { getViewer } from '@/lib/supabase/server'
import { loadRecipe, type FullRecipe } from '@/lib/recipes'
import { formatVnd } from '@/lib/labels'
import { shortfall } from '@/lib/ingredients'
import { PRICE_STAT_SELECT, cheapestByIngredient, fmtGram, per100g, webSearch, type PriceStat } from '@/lib/suppliers'
import { gbPerG } from '@/lib/groupbuys'
import { decodeRows } from '@/lib/lab'
import {
  BASKET_COOKIE, ITEM_STEPS, MAX_ITEMS, MAX_RECIPES, RECIPE_STEPS, basketFromQuery, basketHref, basketQuery, grams, mergeBasket, parseBasket, setPick,
  type Basket, type BasketParams,
} from '@/lib/basket'
import { KIT_SELECT, kitPrice, shipText, type Kit } from '@/lib/kits'
import { SOURCE_KIND, SOURCE_STAGE } from '@/lib/sources'
import Flash from '@/components/Flash'
import { IngredientField } from '@/components/IngredientPick'
import AddTabs from '@/components/shopping/AddTabs'
import { ShopPlan } from '@/components/ShopPlan'
import { PLATFORM, planShops } from '@/lib/buy-links'
import { loadBuyLinks } from '@/lib/buy-links-load'
import BasketMemory from '@/components/shopping/BasketMemory'
import MadeLink from '@/components/made/MadeLink'
import CopyList from '@/components/shopping/CopyList'
import GramStep from '@/components/shopping/GramStep'
import OrderBuy from '@/components/shopping/OrderBuy'
import SuggestList from '@/components/shopping/SuggestList'
import { addBoughtToPantry } from './actions'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Giỏ đi chợ',
  description: 'Gộp nguyên liệu cần mua, trừ phần đã có trong tủ, chia theo cửa hàng rẻ nhất.',
  robots: { index: false },
}

type Shop = { id: number; name: string; city: string | null; ships_nationwide: boolean; status: string }

const roundVnd = (n: number) => Math.round(n / 100) * 100
const fmtNeed = (g: number) => `${g.toLocaleString('vi-VN', { maximumFractionDigits: g < 1 ? 2 : g < 10 ? 1 : 0 })} g`

type Pick = Basket['recipes'][number]

export default async function MultiShoppingPage({ searchParams }: { searchParams: Promise<BasketParams & { kit?: string }> }) {
  const sp = await searchParams
  let basket = parseBasket(sp)
  // Đường dẫn từ trang khác (không có b=1): thêm vào giỏ đang nhớ thay vì thay cả giỏ
  if (sp.b !== '1') redirect(basketHref(mergeBasket(basketFromQuery((await cookies()).get(BASKET_COOKIE)?.value), basket)))
  const g = String(sp.g ?? '')
  if (sp.add || sp.addi) {
    const extra = parseBasket({ r: sp.add ? `${sp.add}:${grams(g, 100)}` : undefined, i: sp.addi ? `${sp.addi}:${grams(g, 50)}` : undefined, own: basket.own ? undefined : '0' })
    redirect(basketHref(mergeBasket(basket, extra)))
  }

  const [{ supabase, user, isPremium, isStaff, isAdmin }, market] = await Promise.all([getViewer(), loadMarketOpen()])
  const draftRows = basket.draft ? decodeRows(basket.draft.f) : []
  const [{ data: recipeOpts }, { data: favData }, { data: usageRows }, { data: kitRows }, { data: itemRows }, { data: pantryAll }, { data: draftIngData }, loaded] = await Promise.all([
    supabase.from('recipes').select('slug, title_vi').eq('status', 'published').eq('visibility', 'public').order('title_vi').limit(400),
    user ? supabase.from('recipe_favorites').select('recipe:recipes(slug, title_vi, status)').eq('user_id', user.id).limit(100) : Promise.resolve({ data: [] }),
    supabase.from('ingredient_usage').select('ingredient_id').neq('ingredient_id', 'ing_aqua').order('recipe_count', { ascending: false }).order('ingredient_id').limit(40),
    supabase.from('recipe_kits').select(KIT_SELECT).eq('status', 'open').order('price_vnd').limit(30),
    basket.items.length ? supabase.from('ingredients').select('id, name_vi, inci_name').in('id', basket.items.map((p) => `ing_${p.key}`)) : Promise.resolve({ data: [] }),
    user ? supabase.from('my_pantry').select('ingredient_id, amount_g').limit(1000) : Promise.resolve({ data: [] }),
    draftRows.length ? supabase.from('ingredients').select('id, name_vi, inci_name').in('id', draftRows.map((r) => r.id)) : Promise.resolve({ data: [] }),
    Promise.all(basket.recipes.map(async (p) => ({ pick: p, recipe: await loadRecipe(supabase, p.key) }))),
  ])
  const itemInfo = new Map(((itemRows ?? []) as { id: string; name_vi: string; inci_name: string }[]).map((x) => [x.id, x]))
  basket = { ...basket, items: basket.items.filter((p) => itemInfo.has(`ing_${p.key}`)) }
  const { recipes: picks, items, draft, own: useOwn } = basket
  const here = basketHref(basket)
  const options = (recipeOpts ?? []) as { slug: string; title_vi: string }[]
  const favs = ((favData ?? []) as unknown as { recipe: { slug: string; title_vi: string; status: string } | null }[])
    .map((f) => f.recipe)
    .filter((r): r is { slug: string; title_vi: string; status: string } => !!r && r.status === 'published')

  const usable: { pick: Pick; recipe: FullRecipe }[] = []
  const skipped: { slug: string; title: string; why: string }[] = []
  for (const { pick, recipe } of loaded) {
    if (!recipe) skipped.push({ slug: pick.key, title: pick.key, why: 'không tìm thấy' })
    else if (recipe.visibility === 'premium' && !isPremium && !isStaff && recipe.author_id !== user?.id)
      skipped.push({ slug: pick.key, title: recipe.title_vi, why: 'công thức Pro' })
    else usable.push({ pick, recipe })
  }

  // Cộng dồn khối lượng mỗi nguyên liệu qua các công thức
  // extra: phần thêm bằng Mua nhanh, luôn mua đủ dù tủ đang có. short: phần công thức cần mà tủ chưa đủ
  type Need = { id: string; name: string; inci: string; grams: number; uses: string[]; extra?: number; short?: number; buy?: number; stock?: number | null }
  const needs = new Map<string, Need>()
  const draftIng = new Map(((draftIngData ?? []) as { id: string; name_vi: string; inci_name: string }[]).map((i) => [i.id, i]))
  if (draft) {
    for (const r of draftRows) {
      const ing = draftIng.get(r.id)
      const g = (r.pct * draft.g) / 100
      if (!ing || !(g > 0)) continue
      const cur = needs.get(r.id) ?? { id: r.id, name: ing.name_vi, inci: ing.inci_name, grams: 0, uses: [] }
      cur.grams += g
      if (!cur.uses.includes(draft.name)) cur.uses.push(draft.name)
      needs.set(r.id, cur)
    }
  }
  for (const p of items) {
    const ing = itemInfo.get(`ing_${p.key}`)!
    needs.set(ing.id, { id: ing.id, name: ing.name_vi, inci: ing.inci_name, grams: (needs.get(ing.id)?.grams ?? 0) + p.g, extra: p.g, uses: [...(needs.get(ing.id)?.uses ?? []), 'Mua lẻ'] })
  }
  for (const { pick, recipe } of usable) {
    for (const ph of recipe.phases) {
      for (const it of ph.items) {
        const g = (Number(it.percentage) * pick.g) / 100
        if (!(g > 0)) continue
        const cur = needs.get(it.ingredient.id) ?? { id: it.ingredient.id, name: it.ingredient.name_vi, inci: it.ingredient.inci_name, grams: 0, uses: [] }
        cur.grams += g
        if (!cur.uses.includes(recipe.title_vi)) cur.uses.push(recipe.title_vi)
        needs.set(it.ingredient.id, cur)
      }
    }
  }
  const ids = [...needs.keys()]
  const pantryList = (pantryAll ?? []) as { ingredient_id: string; amount_g: number | null }[]
  // Mua nhanh: nguyên liệu dùng nhiều nhất mà tủ và giỏ chưa có
  const haveIds = new Set([...pantryList.map((p) => p.ingredient_id), ...ids])
  const quickIds = ((usageRows ?? []) as { ingredient_id: string }[]).map((u) => u.ingredient_id).filter((id) => !haveIds.has(id)).slice(0, 8)
  const none = Promise.resolve({ data: [] })
  const [{ data: quickRows }, { data: statRows }, { data: carryRows }, { data: gbRows }, { data: srcRows }, buyMap] = await Promise.all([
    quickIds.length ? supabase.from('ingredients').select('id, name_vi').in('id', quickIds) : none,
    ids.length ? supabase.from('supplier_price_stats').select(PRICE_STAT_SELECT).in('ingredient_id', ids) : none,
    ids.length ? supabase.from('supplier_ingredients').select('ingredient_id, supplier:suppliers(id, name, city, ships_nationwide, status)').in('ingredient_id', ids) : none,
    ids.length ? supabase.from('group_buys').select('id, ingredient_id, pack_g, pack_price_vnd, shipping_vnd, province, deadline').in('ingredient_id', ids).eq('status', 'open').order('deadline').limit(100) : none,
    ids.length && user ? supabase.from('my_ingredient_sources').select('id, name, ingredient_id, kind, stage').in('ingredient_id', ids).neq('stage', 'dropped') : none,
    loadBuyLinks('ingredient'),
  ])
  // Nguồn riêng: đang dùng hoặc đang thử thì coi như tự lo được, không cần mua; đang tìm hiểu thì chỉ nhắc
  type Src = { id: number; name: string; ingredient_id: string; kind: string; stage: string }
  const srcOf = new Map<string, Src[]>()
  for (const r of (srcRows ?? []) as Src[]) srcOf.set(r.ingredient_id, [...(srcOf.get(r.ingredient_id) ?? []), r])
  const selfMade = (id: string) => (srcOf.get(id) ?? []).some((r) => r.stage === 'in_use' || r.stage === 'testing')
  const openGb = new Map<string, { id: number; pack_g: number; pack_price_vnd: number; shipping_vnd: number; province: string; deadline: string }[]>()
  for (const g of (gbRows ?? []) as { id: number; ingredient_id: string; pack_g: number; pack_price_vnd: number; shipping_vnd: number; province: string; deadline: string }[]) {
    openGb.set(g.ingredient_id, [...(openGb.get(g.ingredient_id) ?? []), g])
  }
  const stats = (statRows ?? []) as PriceStat[]
  const best = cheapestByIngredient(stats)
  const shops = new Map<number, Shop>()
  const sellers = new Map<string, number>()
  for (const c of (carryRows ?? []) as unknown as { ingredient_id: string; supplier: Shop | null }[]) {
    if (!c.supplier || c.supplier.status !== 'visible') continue
    shops.set(c.supplier.id, c.supplier)
    sellers.set(c.ingredient_id, (sellers.get(c.ingredient_id) ?? 0) + 1)
  }
  const pantry = new Map(pantryList.map((p) => [p.ingredient_id, p.amount_g]))
  const all = [...needs.values()]
    .map((n) => {
      const extra = n.extra ?? 0
      const has = pantry.has(n.id)
      const stock = has ? pantry.get(n.id) ?? null : null
      const short = has ? shortfall(n.grams - extra, stock) : n.grams - extra
      return { ...n, short, buy: (useOwn && selfMade(n.id) ? 0 : short) + extra, stock }
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'vi'))
  const ownCovered = all.filter((n) => n.short > 1e-9 && selfMade(n.id))
  const toBuy = all.filter((n) => n.buy > 1e-9)
  const owned = all.filter((n) => pantry.has(n.id))

  // Chia theo cửa hàng rẻ nhất cho từng nguyên liệu
  type Line = Need & { cost: number; stat: PriceStat }
  const groups = new Map<number, Line[]>()
  const noQuote: Need[] = []
  for (const n of toBuy) {
    const b = best.get(n.id)
    const stat = b && stats.find((s) => s.supplier_id === b.supplierId && s.ingredient_id === n.id)
    if (!b || !stat) {
      noQuote.push(n)
      continue
    }
    const list = groups.get(b.supplierId) ?? []
    list.push({ ...n, cost: b.vndPerG * (n.buy ?? n.grams), stat })
    groups.set(b.supplierId, list)
  }
  const shopGroups = [...groups.entries()]
    .map(([id, lines]) => ({ id, shop: shops.get(id), lines, total: lines.reduce((s, l) => s + l.cost, 0) }))
    .sort((a, b) => b.lines.length - a.lines.length || b.total - a.total)
  // Món cộng đồng chưa báo giá: chia cho ít shop trên sàn nhất
  const plan = planShops(noQuote.map((n) => ({ id: n.id, name: n.name, g: n.buy ?? n.grams })), buyMap)
  const left = new Set(plan.left.map((n) => n.id))
  const unpriced = noQuote.filter((n) => left.has(n.id))
  const shopCount = shopGroups.length + plan.groups.length
  const total = shopGroups.reduce((s, g) => s + g.total, 0) + plan.groups.reduce((s, g) => s + g.cost, 0)
  const shopName = (id: number) => shops.get(id)?.name ?? `Cửa hàng ${id}`

  const buyG = (n: Need) => n.buy ?? n.grams
  const text = [
    'Danh sách đi chợ',
    ...shopGroups.flatMap((x) => [`\n${shopName(x.id)}:`, ...x.lines.map((l) => `- ${l.name} (${l.inci}): ${fmtNeed(buyG(l))}`)]),
    ...plan.groups.flatMap((x) => [`\n${x.seller} (${PLATFORM[x.platform]}):`, ...x.lines.map((l) => `- ${l.name} (${needs.get(l.id)!.inci}): ${fmtNeed(l.g)}`)]),
    ...(unpriced.length ? [shopCount ? '\nChưa rõ nơi mua:' : '', ...unpriced.map((n) => `- ${n.name} (${n.inci}): ${fmtNeed(buyG(n))}`)] : []),
  ].join('\n')

  const inBasket = new Set(picks.map((p) => p.key))
  const quickName = new Map(((quickRows ?? []) as { id: string; name_vi: string }[]).map((x) => [x.id, x.name_vi]))
  const kits = ((kitRows ?? []) as unknown as Kit[])
    .filter((k) => k.recipe && k.seller_id !== user?.id)
    .sort((a, b) => Number(inBasket.has(b.recipe!.slug)) - Number(inBasket.has(a.recipe!.slug)))
    .slice(0, 4)

  const withItem = (id: string, grams = 50) => basketHref({ ...basket, items: setPick(items, { key: id.replace(/^ing_/, ''), g: grams }, MAX_ITEMS) })
  // GramStep thay __G__ bằng số gam; đặt sẵn số hiếm gặp rồi đổi để không phải ghép tay đường dẫn
  const stepHref = (b: Basket) => basketHref(b).replace(':99999', ':__G__').replace('dg=99999', 'dg=__G__')
  const keep = (
    <>
      <input type="hidden" name="b" value="1" />
      {picks.map((p) => <input key={p.key} type="hidden" name="r" value={`${p.key}:${p.g}`} />)}
      {items.map((p) => <input key={p.key} type="hidden" name="i" value={`${p.key}:${p.g}`} />)}
      {draft && <><input type="hidden" name="d" value={draft.f} /><input type="hidden" name="dg" value={draft.g} /><input type="hidden" name="dn" value={draft.name} /></>}
      {!useOwn && <input type="hidden" name="own" value="0" />}
    </>
  )
  const count = picks.length + items.length + (draft ? 1 : 0)
  const full = picks.length >= MAX_RECIPES
  const removeLink = (href: string, name: string) => (
    <Link prefetch={false} className="mini-act danger-act" href={href} scroll={false} replace title="Bỏ khỏi giỏ" aria-label={`Bỏ ${name} khỏi giỏ`}><Icon name="delete" /></Link>
  )
  /** Các việc làm được với một dòng cần mua, bằng biểu tượng */
  const actions = (n: Need) => (
    <span className="buy-acts">
      <a className="mini-act" href={webSearch(n.name, n.inci)} target="_blank" rel="noopener noreferrer" title="Tìm nơi bán trên Google" aria-label={`Tìm nơi bán ${n.name} trên Google`}><Icon name="search" /></a>
      {market.sharing && <Link prefetch={false} className="mini-act" href={`/sharing/wanted?post=${encodeURIComponent(n.id)}&amount=${Math.ceil(buyG(n))}#dang-tin`} title="Hỏi thành viên chia lẻ" aria-label={`Hỏi thành viên chia lẻ ${n.name}`}><Icon name="groups" /></Link>}
      <Link prefetch={false} className="mini-act" href={`/ingredients/${n.id}#noi-mua`} title="Xem nguyên liệu" aria-label={`Xem ${n.name}`}><Icon name="visibility" /></Link>
      {user && (
        <form action={addBoughtToPantry}>
          <input type="hidden" name="ing" value={`${n.id}:${buyG(n)}`} /><input type="hidden" name="back" value={here} />
          <button type="submit" className="mini-act" title="Đã mua, đưa vào tủ" aria-label={`Đã mua ${n.name}, đưa vào tủ`}><Icon name="check_circle" /></button>
        </form>
      )}
    </span>
  )

  return (
    <article>
      <BasketMemory query={basketQuery(basket)} />
      <header className="page-head">
        <h1>Giỏ đi chợ</h1>
        <p className="lead">Nguyên bộ thì trang trừ phần đã có trong tủ. Mua nhanh thì mua đủ số gam bạn chọn.</p>
      </header>
      <Flash />

      <div className="shop-top">
        <section className="card" aria-label="Thêm vào giỏ">
          <AddTabs tabs={[
            {
              key: 'le', icon: 'bolt', label: 'Mua nhanh', body: (
                <>
                  <Form prefetch={false} action="/shopping" scroll={false} replace className="add-line" key={`i${items.map((p) => p.key).join()}`}>
                    {keep}
                    <IngredientField name="addi" label="Nguyên liệu cần mua" placeholder="Gõ tên nguyên liệu" required />
                    <input className="add-g" name="g" inputMode="numeric" defaultValue="50" aria-label="Số gam" title="Số gam" />
                    <button className="cand-add" type="submit" title="Thêm vào giỏ" aria-label="Thêm nguyên liệu vào giỏ"><Icon name="add" /></button>
                  </Form>
                  {quickName.size > 0 && (
                    <div className="quick-chips" aria-label="Nguyên liệu hay dùng">
                      {quickIds.filter((id) => quickName.has(id)).map((id) => <Link key={id} className="chip" href={withItem(id)} scroll={false} replace prefetch={false} title="Thêm 50 g vào giỏ"><Icon name="add" /> {quickName.get(id)}</Link>)}
                    </div>
                  )}
                </>
              ),
            },
            {
              key: 'bo', icon: 'inventory_2', label: 'Nguyên bộ', body: (
                <>
                  {full ? <p className="small muted m-0">Giỏ đã đủ {MAX_RECIPES} công thức.</p> : (
                    <Form prefetch={false} action="/shopping" scroll={false} replace className="add-line" key={`r${picks.map((p) => p.key).join()}`}>
                      {keep}
                      <select name="add" required defaultValue="" aria-label="Công thức cần mua nguyên bộ">
                        <option value="" disabled>Chọn công thức</option>
                        {favs.length > 0 && <optgroup label="Đã lưu">{favs.map((f) => <option key={`f-${f.slug}`} value={f.slug}>{f.title_vi}</option>)}</optgroup>}
                        <optgroup label="Công thức mở">
                          {options.filter((o) => !inBasket.has(o.slug)).map((o) => <option key={o.slug} value={o.slug}>{o.title_vi}</option>)}
                        </optgroup>
                      </select>
                      <input className="add-g" name="g" inputMode="numeric" defaultValue="100" aria-label="Khối lượng mẻ (g)" title="Khối lượng mẻ (g)" />
                      <button className="cand-add" type="submit" title="Thêm đủ bộ vào giỏ" aria-label="Thêm đủ bộ nguyên liệu vào giỏ"><Icon name="add" /></button>
                    </Form>
                  )}
                  {kits.length > 0 && (
                    <ul className="buy-list">
                      {kits.map((k) => (
                        <li key={k.id}>
                          <span className="buy-name"><Link prefetch={false} className="row-title" href={`/kits/${k.id}`}>{k.title}</Link><span className="row-sub block">Cân sẵn {Number(k.batch_g)} g · gửi {shipText(k.ship_fee_vnd)}</span></span>
                          <strong className="buy-num mono-num">{kitPrice(k)}</strong>
                          <Link prefetch={false} className="cand-add" href={`/kits/${k.id}/mua`} title="Mua bộ cân sẵn" aria-label={`Mua ${k.title}`}><Icon name="shopping_cart" /></Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              ),
            },
            {
              key: 'goi-y', icon: 'auto_awesome', label: 'Gợi ý', body: full ? <p className="small muted m-0">Giỏ đã đủ {MAX_RECIPES} công thức.</p> : (
                // Gợi ý tính lâu hơn phần còn lại: khoá theo giỏ để đổi số gam không phải chờ gợi ý
                <Suspense key={here} fallback={<p className="small muted m-0">Đang tìm gợi ý…</p>}>
                  <SuggestList basket={basket} />
                </Suspense>
              ),
            },
          ]} />
        </section>

        <section className="card" aria-labelledby="picks-title">
          <div className="section-head">
            <h2 id="picks-title" className="aside-title m-0"><Icon name="shopping_cart" /> Trong giỏ ({count})</h2>
            {count > 0 && <Link prefetch={false} className="mini-act danger-act" href="/shopping?b=1" scroll={false} title="Xoá cả giỏ" aria-label="Xoá cả giỏ"><Icon name="delete_forever" /></Link>}
          </div>
          {count === 0 ? <p className="small muted m-0">Giỏ đang trống. Chọn một cách mua để bắt đầu.</p> : (
            <ul className="buy-list">
              {draft && (
                <li>
                  <span className="buy-name"><Link prefetch={false} className="row-title" href={`/lab?f=${encodeURIComponent(draft.f)}&pt=leave_on`}>{draft.name}</Link><span className="row-sub block">Bản nháp <MadeLink className="chip" href={`/lab/dat-lam?f=${encodeURIComponent(draft.f)}&g=${draft.g}`} name={draft.name} /></span></span>
                  <GramStep value={draft.g} steps={RECIPE_STEPS} href={stepHref({ ...basket, draft: { ...draft, g: 99999 } })} label={draft.name} />
                  {removeLink(basketHref({ ...basket, draft: null }), draft.name)}
                </li>
              )}
              {usable.map(({ pick, recipe }) => (
                <li key={pick.key}>
                  <span className="buy-name"><Link prefetch={false} className="row-title" href={`/recipes/${pick.key}`}>{recipe.title_vi}</Link><span className="row-sub block">Nguyên bộ <MadeLink className="chip" href={`/recipes/${pick.key}/dat-lam?g=${pick.g}`} name={recipe.title_vi} /></span></span>
                  <GramStep value={pick.g} steps={RECIPE_STEPS} href={stepHref({ ...basket, recipes: setPick(picks, { ...pick, g: 99999 }, MAX_RECIPES) })} label={recipe.title_vi} />
                  {removeLink(basketHref({ ...basket, recipes: picks.filter((p) => p.key !== pick.key) }), recipe.title_vi)}
                </li>
              ))}
              {items.map((p) => {
                const name = itemInfo.get(`ing_${p.key}`)!.name_vi
                return (
                  <li key={p.key}>
                    <span className="buy-name"><Link prefetch={false} className="row-title" href={`/ingredients/ing_${p.key}`}>{name}</Link></span>
                    <GramStep value={p.g} steps={ITEM_STEPS} href={stepHref({ ...basket, items: setPick(items, { ...p, g: 99999 }, MAX_ITEMS) })} label={name} />
                    {removeLink(basketHref({ ...basket, items: items.filter((x) => x.key !== p.key) }), name)}
                  </li>
                )
              })}
              {skipped.map((x) => (
                <li key={x.slug} className="muted">
                  <span className="buy-name">{x.title} <span className="small">({x.why}, không tính)</span></span>
                  {removeLink(basketHref({ ...basket, recipes: picks.filter((p) => p.key !== x.slug) }), x.title)}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {all.length > 0 && (
        <div className="layout-side">
          <section>
            <div className="section-head">
              <h2>Cần mua {toBuy.length}<small className="muted">/{all.length} món</small></h2>
              <div className="nav-icons">
                {shopCount > 0 && <span className="count-pill">{total > 0 && `≈ ${formatVnd(roundVnd(total))} · `}{shopCount} cửa hàng</span>}
                {toBuy.length > 0 && <CopyList text={text} />}
              </div>
            </div>
            {toBuy.length === 0 && <p className="notice">Tủ đã có đủ cho các công thức này. Muốn trữ thêm thì bấm <Icon name="add_shopping_cart" label="Mua thêm" /> ở phần Đã có trong tủ.</p>}

            {shopGroups.map((x) => (
              <div key={x.id} className="card shop-group">
                <div className="shop-group-head">
                  <div>
                    <Link prefetch={false} className="row-title" href={`/suppliers/${x.id}`}>{shopName(x.id)}</Link>
                    <div className="row-sub">{x.lines.length} món{x.shop?.ships_nationwide ? ' · giao toàn quốc' : x.shop?.city ? ` · ${x.shop.city}` : ''}</div>
                  </div>
                  <strong className="mono-num">≈ {formatVnd(Math.max(100, roundVnd(x.total)))}</strong>
                </div>
                <ul className="buy-list shop-lines">
                  {x.lines.map((l) => (
                    <li key={l.id}>
                      <span className="buy-name">
                        <strong>{l.name}</strong>
                        <span className="row-sub block">{per100g(l.stat.median_vnd_per_g)}/100 g · gói {fmtGram(l.stat.last_pack_g)} {formatVnd(l.stat.last_price_vnd)}{l.stock != null && <> · tủ còn {fmtNeed(Number(l.stock))}</>}</span>
                      </span>
                      <span className="buy-num mono-num">{fmtNeed(buyG(l))}<span className="row-sub block">{formatVnd(Math.max(100, roundVnd(l.cost)))}</span></span>
                      {actions(l)}
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            <ShopPlan groups={plan.groups} source="basket" />

            {unpriced.length > 0 && (
              <div className="card shop-group">
                {shopCount > 0 && <div className="shop-group-head"><strong>Chưa có giá</strong></div>}
                <ul className="buy-list shop-lines">
                  {unpriced.map((n) => (
                    <li key={n.id}>
                      <span className="buy-name">
                        <strong>{n.name}</strong>
                        <span className="row-sub block">{n.inci}{sellers.get(n.id) ? ` · ${sellers.get(n.id)} cửa hàng có bán` : ''}{n.stock != null && <> · tủ còn {fmtNeed(Number(n.stock))}</>}</span>
                      </span>
                      <span className="buy-num mono-num">{fmtNeed(buyG(n))}</span>
                      {actions(n)}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {toBuy.some((n) => openGb.has(n.id)) && (
              <div className="card shop-group">
                <div className="shop-group-head"><strong>Đang mua chung</strong></div>
                <ul className="tight-list">
                  {toBuy.filter((n) => openGb.has(n.id)).map((n) => {
                    const x = openGb.get(n.id)![0]
                    return <li key={n.id}><Link prefetch={false} href={`/group-buys/${x.id}`}>{n.name}</Link><span className="small muted"> · gói {fmtNeed(x.pack_g)}, khoảng {per100g(gbPerG(x))}/100 g</span></li>
                  })}
                </ul>
              </div>
            )}
            {shopGroups.length > 0 && <p className="small muted">Giá trung vị do cộng đồng báo, chưa gồm phí giao hàng.</p>}
          </section>

          <aside>
            <OrderBuy
              lines={all.map((n) => (n.buy > 1e-9 ? { id: n.id, g: n.buy } : { id: n.id, g: n.grams, have: pantry.has(n.id) ? `Có trong tủ${n.stock != null ? `, còn ${fmtNeed(Number(n.stock))}` : ''}` : 'Bạn tự làm được' }))}
              title={`${toBuy.length} món cần mua, ${all.length} món trong giỏ`} from="Đặt từ Giỏ đi chợ" next={here} loggedIn={!!user} admin={isAdmin} openNow={sp.kit === '1'}
            />
            {user && toBuy.length > 0 && (
              <form action={addBoughtToPantry} className="card side-panel">
                <h2 className="aside-title"><Icon name="check_circle" /> Mua xong rồi?</h2>
                {toBuy.map((n) => <input key={n.id} type="hidden" name="ing" value={`${n.id}:${buyG(n)}`} />)}
                <input type="hidden" name="back" value={here} />
                <button className="btn secondary pill block" type="submit"><Icon name="inventory_2" /> Đưa cả {toBuy.length} món vào tủ</button>
                <p className="small muted m-0 mt-s"><Link prefetch={false} href="/my/prices">Ghi giá đã mua</Link> để tính chi phí mỗi mẻ.</p>
              </form>
            )}
            {ownCovered.length > 0 && (
              <div className="card side-panel">
                <div className="section-head m-0">
                  <h2 className="aside-title m-0"><Icon name="spa" /> Tự làm được</h2>
                  <Link prefetch={false} className="mini-act" href={basketHref({ ...basket, own: !useOwn })} scroll={false} replace title={useOwn ? 'Vẫn mua những thứ này' : 'Bỏ khỏi danh sách mua'} aria-label={useOwn ? 'Vẫn mua những thứ này' : 'Bỏ khỏi danh sách mua'}><Icon name={useOwn ? 'shopping_cart' : 'remove_circle'} /></Link>
                </div>
                <p className="small muted m-0">{useOwn ? 'Không tính vào danh sách mua.' : 'Đang tính vào danh sách mua.'}</p>
                <ul className="tight-list small">
                  {ownCovered.map((n) => (
                    <li key={n.id}>
                      {n.name} · {fmtNeed(n.short)}
                      {(srcOf.get(n.id) ?? []).filter((x) => x.stage !== 'researching').map((x) => (
                        <span key={x.id} className="muted"> · <Link prefetch={false} href={`/my/sources#nguon-${x.id}`}>{x.name}</Link> ({(SOURCE_KIND[x.kind] ?? x.kind).toLowerCase()}, {(SOURCE_STAGE[x.stage] ?? x.stage).toLowerCase()})</span>
                      ))}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {owned.length > 0 && (
              <div className="card side-panel">
                <div className="section-head m-0">
                  <h2 className="aside-title m-0"><Icon name="inventory_2" /> Đã có trong tủ</h2>
                  <Link prefetch={false} className="mini-act" href="/my/pantry" title="Sửa tủ nguyên liệu" aria-label="Sửa tủ nguyên liệu"><Icon name="edit" /></Link>
                </div>
                <ul className="tight-list small">
                  {owned.map((n) => (
                    <li key={n.id} className="own-line buy-more">
                      <span>{n.name}{n.stock != null && <span className={n.short > 1e-9 ? 'warn-text' : 'muted'}> · còn {fmtNeed(Number(n.stock))}{n.short > 1e-9 && `, thiếu ${fmtNeed(n.short)}`}</span>}</span>
                      {n.extra ? <span className="muted nowrap">mua thêm {fmtNeed(n.extra)}</span>
                        : <Link prefetch={false} className="ico-tool" href={withItem(n.id)} scroll={false} replace aria-label={`Mua thêm 50 g ${n.name}`}><IconFace icon="add_shopping_cart" text="Mua thêm 50 g" /></Link>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      )}
    </article>
  )
}
