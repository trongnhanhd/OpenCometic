import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import Icon from '@/components/Icon'
import { getViewer } from '@/lib/supabase/server'
import { loadRecipe, type FullRecipe } from '@/lib/recipes'
import { formatVnd } from '@/lib/labels'
import { shortfall } from '@/lib/ingredients'
import { PRICE_STAT_SELECT, cheapestByIngredient, fmtGram, per100g, type PriceStat } from '@/lib/suppliers'
import { gbPerG } from '@/lib/groupbuys'
import { decodeRows } from '@/lib/lab'
import { SOURCE_KIND, SOURCE_STAGE } from '@/lib/sources'
import Flash from '@/components/Flash'
import DevFlow from '@/components/DevFlow'
import { addBoughtToPantry } from './actions'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Giỏ đi chợ nhiều công thức',
  description: 'Gộp nguyên liệu của nhiều công thức hoặc bản nháp đang thử, bỏ thứ đã có trong tủ hay tự làm được, và chia danh sách mua theo cửa hàng rẻ nhất.',
  robots: { index: false },
}

const MAX = 8
type Pick = { slug: string; g: number }
type Shop = { id: number; name: string; city: string | null; ships_nationwide: boolean; status: string }

const roundVnd = (n: number) => Math.round(n / 100) * 100
const fmtNeed = (g: number) => `${g < 1 ? g.toFixed(2) : g < 10 ? g.toFixed(1) : Math.round(g).toLocaleString('vi-VN')} g`

function parsePicks(raw: string | string[] | undefined): Pick[] {
  const list = Array.isArray(raw) ? raw : raw ? [raw] : []
  const out: Pick[] = []
  for (const v of list) {
    const [slug, gs] = v.split(':')
    const g = Number(String(gs ?? '').replace(',', '.'))
    if (!/^[a-z0-9-]{1,120}$/.test(slug ?? '') || out.some((p) => p.slug === slug)) continue
    out.push({ slug, g: Number.isFinite(g) && g >= 1 && g <= 100000 ? Math.round(g) : 100 })
    if (out.length >= MAX) break
  }
  return out
}
/** Bản nháp chưa đăng (từ khay nguyên liệu hoặc Phòng pha chế): chuỗi f= của /lab, khối lượng mẻ và tên. */
type Draft = { f: string; g: number; name: string }
const DRAFT_SIZES = [30, 50, 100, 250]
function parseDraft(d?: string, dg?: string, dn?: string): Draft | null {
  const rows = decodeRows(d).filter((r) => r.pct > 0)
  if (!rows.length) return null
  const g = Number(String(dg ?? '').replace(',', '.'))
  const name = String(dn ?? '').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Bản nháp công thức'
  const f = rows.map((r) => `${r.id.replace(/^ing_/, '')}:${Math.round(r.pct * 1000) / 1000}`).join(',')
  return { f, g: Number.isFinite(g) && g >= 5 && g <= 100000 ? Math.round(g) : 100, name }
}
type Opts = { draft?: Draft | null; own?: boolean }
const qs = (picks: Pick[], o: Opts = {}) => {
  const u = new URLSearchParams()
  for (const p of picks) u.append('r', `${p.slug}:${p.g}`)
  if (o.draft) {
    u.set('d', o.draft.f)
    u.set('dg', String(o.draft.g))
    u.set('dn', o.draft.name)
  }
  if (o.own === false) u.set('own', '0')
  const s = u.toString()
  return `/shopping${s ? `?${s}` : ''}`
}

type SP = { r?: string | string[]; add?: string; g?: string; d?: string; dg?: string; dn?: string; own?: string }

export default async function MultiShoppingPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  let picks = parsePicks(sp.r)
  const draft = parseDraft(sp.d, sp.dg, sp.dn)
  const useOwn = sp.own !== '0'
  const state: Opts = { draft, own: useOwn }
  const here = qs(picks, state)
  if (sp.add) {
    const added = parsePicks(`${sp.add}:${sp.g ?? 100}`)[0]
    if (added) picks = [...picks.filter((p) => p.slug !== added.slug), added].slice(-MAX)
    redirect(qs(picks, state))
  }

  const { supabase, user, isPremium, isStaff } = await getViewer()
  const [{ data: recipeOpts }, { data: favData }] = await Promise.all([
    supabase.from('recipes').select('slug, title_vi').eq('status', 'published').eq('visibility', 'public').order('title_vi').limit(400),
    user ? supabase.from('recipe_favorites').select('recipe:recipes(slug, title_vi, status)').eq('user_id', user.id).limit(100) : Promise.resolve({ data: [] }),
  ])
  const options = (recipeOpts ?? []) as { slug: string; title_vi: string }[]
  const favs = ((favData ?? []) as unknown as { recipe: { slug: string; title_vi: string; status: string } | null }[])
    .map((f) => f.recipe)
    .filter((r): r is { slug: string; title_vi: string; status: string } => !!r && r.status === 'published')

  const loaded = await Promise.all(picks.map(async (p) => ({ pick: p, recipe: await loadRecipe(supabase, p.slug) })))
  const usable: { pick: Pick; recipe: FullRecipe }[] = []
  const skipped: { slug: string; title: string; why: string }[] = []
  for (const { pick, recipe } of loaded) {
    if (!recipe) skipped.push({ slug: pick.slug, title: pick.slug, why: 'không tìm thấy' })
    else if (recipe.visibility === 'premium' && !isPremium && !isStaff && recipe.author_id !== user?.id)
      skipped.push({ slug: pick.slug, title: recipe.title_vi, why: 'công thức Pro' })
    else usable.push({ pick, recipe })
  }

  // Cộng dồn khối lượng mỗi nguyên liệu qua các công thức
  type Need = { id: string; name: string; inci: string; grams: number; uses: string[]; buy?: number; stock?: number | null }
  const needs = new Map<string, Need>()
  const draftRows = draft ? decodeRows(draft.f) : []
  const { data: draftIngData } = draftRows.length
    ? await supabase.from('ingredients').select('id, name_vi, inci_name').in('id', draftRows.map((r) => r.id))
    : { data: [] }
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
  const [{ data: statRows }, { data: carryRows }, { data: pantryRows }, { data: gbRows }, { data: srcRows }] = ids.length
    ? await Promise.all([
        supabase.from('supplier_price_stats').select(PRICE_STAT_SELECT).in('ingredient_id', ids),
        supabase.from('supplier_ingredients').select('ingredient_id, supplier:suppliers(id, name, city, ships_nationwide, status)').in('ingredient_id', ids),
        user ? supabase.from('my_pantry').select('ingredient_id, amount_g').in('ingredient_id', ids) : Promise.resolve({ data: [] }),
        supabase.from('group_buys').select('id, ingredient_id, pack_g, pack_price_vnd, shipping_vnd, province, deadline').in('ingredient_id', ids).eq('status', 'open').order('deadline').limit(100),
        user ? supabase.from('my_ingredient_sources').select('id, name, ingredient_id, kind, stage').in('ingredient_id', ids).neq('stage', 'dropped') : Promise.resolve({ data: [] }),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }, { data: [] }, { data: [] }]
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
  const pantry = new Map(((pantryRows ?? []) as { ingredient_id: string; amount_g: number | null }[]).map((p) => [p.ingredient_id, p.amount_g]))
  const all = [...needs.values()]
    .map((n) => {
      if (!pantry.has(n.id)) return { ...n, buy: n.grams, stock: null as number | null }
      const stock = pantry.get(n.id) ?? null
      return { ...n, buy: shortfall(n.grams, stock), stock }
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'vi'))
  const ownCovered = all.filter((n) => n.buy > 1e-9 && selfMade(n.id))
  const toBuy = all.filter((n) => n.buy > 1e-9 && !(useOwn && selfMade(n.id)))
  const owned = all.filter((n) => pantry.has(n.id))

  // Chia theo cửa hàng rẻ nhất cho từng nguyên liệu
  type Line = Need & { cost: number; stat: PriceStat }
  const groups = new Map<number, Line[]>()
  const unpriced: Need[] = []
  for (const n of toBuy) {
    const b = best.get(n.id)
    const stat = b && stats.find((s) => s.supplier_id === b.supplierId && s.ingredient_id === n.id)
    if (!b || !stat) {
      unpriced.push(n)
      continue
    }
    const list = groups.get(b.supplierId) ?? []
    list.push({ ...n, cost: b.vndPerG * (n.buy ?? n.grams), stat })
    groups.set(b.supplierId, list)
  }
  const shopGroups = [...groups.entries()]
    .map(([id, lines]) => ({ id, shop: shops.get(id), lines, total: lines.reduce((s, l) => s + l.cost, 0) }))
    .sort((a, b) => b.lines.length - a.lines.length || b.total - a.total)
  const total = shopGroups.reduce((s, g) => s + g.total, 0)
  const shopName = (id: number) => shops.get(id)?.name ?? `Cửa hàng ${id}`

  const text = [
    `Danh sách đi chợ (${[...usable.map((u) => `${u.recipe.title_vi} ${u.pick.g} g`), ...(draft ? [`${draft.name} ${draft.g} g`] : [])].join('; ')})`,
    ...shopGroups.flatMap((g) => [`\n${shopName(g.id)}:`, ...g.lines.map((l) => `- ${l.name}: ${fmtNeed(l.buy ?? l.grams)}`)]),
    ...(unpriced.length ? ['\nChưa rõ nơi mua:', ...unpriced.map((n) => `- ${n.name}: ${fmtNeed(n.buy ?? n.grams)}`)] : []),
  ].join('\n')

  return (
    <article>
      <nav className="crumbs small" aria-label="Đường dẫn">
        <Link href="/ingredients">Nguyên liệu</Link><span aria-hidden="true">/</span><span>Giỏ đi chợ</span>
      </nav>
      <DevFlow current={4} slug={picks.length === 1 && !draft ? picks[0].slug : null} />
      <header className="page-head">
        <h1>Giỏ đi chợ nhiều công thức</h1>
        <p className="lead">
          Chọn các công thức định làm, hoặc mang bản nháp từ khay nguyên liệu và Phòng pha chế sang để mua đủ cho một mẻ thử. Trang cộng dồn
          nguyên liệu, trừ thứ đã có trong tủ hay bạn tự làm được, rồi chia danh sách theo cửa hàng rẻ nhất mà cộng đồng đã báo giá.
        </p>
      </header>
      <Flash />

      <section className="card multi-picks" aria-labelledby="picks-title">
        <h2 id="picks-title" className="aside-title"><Icon name="science" /> Công thức trong giỏ ({usable.length + (draft ? 1 : 0)}/{MAX + 1})</h2>
        {(picks.length > 0 || draft) && (
          <ul className="pick-list">
            {draft && (
              <li>
                <span>
                  <Link className="row-title" href={`/lab?f=${encodeURIComponent(draft.f)}&pt=leave_on`}>{draft.name}</Link>
                  <span className="chip ml-xs">Bản nháp, mẻ thử</span>
                </span>
                <span className="chips">
                  {DRAFT_SIZES.map((g) => (
                    <Link key={g} className={`chip${draft.g === g ? ' active' : ''}`} href={qs(picks, { ...state, draft: { ...draft, g } })}>{g} g</Link>
                  ))}
                  {!DRAFT_SIZES.includes(draft.g) && <span className="chip active">{draft.g} g</span>}
                </span>
                <Link className="icon-btn" href={qs(picks, { ...state, draft: null })} aria-label={`Bỏ ${draft.name} khỏi giỏ`} title="Bỏ khỏi giỏ"><Icon name="remove_circle" /></Link>
              </li>
            )}
            {usable.map(({ pick, recipe }) => (
              <li key={pick.slug}>
                <Link className="row-title" href={`/recipes/${pick.slug}`}>{recipe.title_vi}</Link>
                <span className="chips">
                  {[50, 100, 250, 500].map((g) => (
                    <Link key={g} className={`chip${pick.g === g ? ' active' : ''}`} href={qs(picks.map((p) => (p.slug === pick.slug ? { ...p, g } : p)), state)}>{g} g</Link>
                  ))}
                  {![50, 100, 250, 500].includes(pick.g) && <span className="chip active">{pick.g} g</span>}
                </span>
                <Link className="icon-btn" href={qs(picks.filter((p) => p.slug !== pick.slug), state)} aria-label={`Bỏ ${recipe.title_vi} khỏi giỏ`} title="Bỏ khỏi giỏ"><Icon name="remove_circle" /></Link>
              </li>
            ))}
            {skipped.map((s) => (
              <li key={s.slug} className="muted">
                <span>{s.title} <span className="small">({s.why}, không tính)</span></span>
                <Link className="icon-btn" href={qs(picks.filter((p) => p.slug !== s.slug), state)} aria-label={`Bỏ ${s.title} khỏi giỏ`} title="Bỏ khỏi giỏ"><Icon name="remove_circle" /></Link>
              </li>
            ))}
          </ul>
        )}
        {picks.length < MAX && (
          <form method="get" action="/shopping" className="pick-form">
            {picks.map((p) => <input key={p.slug} type="hidden" name="r" value={`${p.slug}:${p.g}`} />)}
            {draft && <><input type="hidden" name="d" value={draft.f} /><input type="hidden" name="dg" value={draft.g} /><input type="hidden" name="dn" value={draft.name} /></>}
            {!useOwn && <input type="hidden" name="own" value="0" />}
            <label className="field">
              <span>Thêm công thức</span>
              <select name="add" required defaultValue="">
                <option value="" disabled>Chọn công thức</option>
                {favs.length > 0 && (
                  <optgroup label="Đã lưu">
                    {favs.map((f) => <option key={`f-${f.slug}`} value={f.slug}>{f.title_vi}</option>)}
                  </optgroup>
                )}
                <optgroup label="Công thức mở">
                  {options.filter((o) => !picks.some((p) => p.slug === o.slug)).map((o) => <option key={o.slug} value={o.slug}>{o.title_vi}</option>)}
                </optgroup>
              </select>
            </label>
            <label className="field">
              <span>Mẻ (g)</span>
              <input name="g" inputMode="numeric" defaultValue="100" className="input-xs" />
            </label>
            <button className="btn pill" type="submit">Thêm vào giỏ</button>
          </form>
        )}
      </section>

      {usable.length === 0 && !draft ? (
        <div className="empty-state">
          <Icon name="storefront" />
          <p>Giỏ đang trống. Thêm một vài công thức để xem cần mua gì và mua ở đâu.</p>
          <p className="small">Đang thử công thức của riêng bạn? Nhặt nguyên liệu vào <Link href="/ingredients#khay">khay công thức</Link> rồi bấm “Đi chợ cho bản nháp”.</p>
        </div>
      ) : (
        <>
          <dl className="hero-stats">
            <div><dt>Cần mua</dt><dd>{toBuy.length}<small> / {all.length}</small></dd></div>
            <div><dt>Chi phí ước tính</dt><dd className="mono-num">{shopGroups.length ? formatVnd(roundVnd(total)) : '–'}</dd></div>
            <div><dt>Số cửa hàng</dt><dd>{shopGroups.length}</dd></div>
            <div><dt>Chưa có giá</dt><dd>{unpriced.length}</dd></div>
          </dl>

          <div className="layout-side">
            <section>
              <div className="section-head"><h2>Mua theo cửa hàng</h2></div>
              {shopGroups.map((g) => (
                <div key={g.id} className="shop-group">
                  <div className="shop-group-head">
                    <div>
                      <Link className="row-title" href={`/suppliers/${g.id}`}>{shopName(g.id)}</Link>
                      <div className="row-sub">
                        {g.lines.length} nguyên liệu
                        {g.shop?.ships_nationwide ? ' · giao toàn quốc' : g.shop?.city ? ` · ${g.shop.city}` : ''}
                      </div>
                    </div>
                    <strong className="mono-num">≈ {formatVnd(Math.max(100, roundVnd(g.total)))}</strong>
                  </div>
                  <div className="table-wrap data-table">
                    <table>
                      <thead><tr><th>Nguyên liệu</th><th className="num">Cần mua</th><th className="num">Giá / 100 g</th><th className="num">Chi phí</th></tr></thead>
                      <tbody>
                        {g.lines.map((l) => (
                          <tr key={l.id}>
                            <td>
                              <Link className="row-title" href={`/ingredients/${l.id}#noi-mua`}>{l.name}</Link>
                              <div className="row-sub">{l.uses.join(', ')}</div>
                            </td>
                            <td className="num mono-num">
                              {fmtNeed(l.buy ?? l.grams)}
                              {l.stock != null && <div className="row-sub">tủ còn {fmtNeed(Number(l.stock))}</div>}
                            </td>
                            <td className="num">
                              <span className="mono">{per100g(l.stat.median_vnd_per_g)}</span>
                              <div className="row-sub">gói {fmtGram(l.stat.last_pack_g)} {formatVnd(l.stat.last_price_vnd)}</div>
                              {Number(l.stat.last_pack_g) >= 5 * (l.buy ?? l.grams) && (
                                <Link className="row-sub" href={`/sharing/wanted?post=${encodeURIComponent(l.id)}&amount=${Math.ceil(l.buy ?? l.grams)}#dang-tin`}>
                                  Cần ít hơn nhiều so với gói, hỏi chia lẻ
                                </Link>
                              )}
                            </td>
                            <td className="num mono-num">{formatVnd(Math.max(100, roundVnd(l.cost)))}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}

              {toBuy.some((n) => openGb.has(n.id)) && (
                <div className="shop-group">
                  <div className="shop-group-head"><div><strong>Có đợt mua chung đang mở</strong><div className="row-sub">Đăng ký phần cần mua, chia giá gói lớn với thành viên khác</div></div></div>
                  <ul className="tight-list">
                    {toBuy.filter((n) => openGb.has(n.id)).map((n) => {
                      const g = openGb.get(n.id)![0]
                      return (
                        <li key={n.id}>
                          <Link href={`/group-buys/${g.id}`}>{n.name}</Link> · cần {fmtNeed(n.buy ?? n.grams)}
                          <span className="small muted"> · gói {fmtNeed(g.pack_g)}, khoảng {per100g(gbPerG(g))} / 100 g{openGb.get(n.id)!.length > 1 ? ` · ${openGb.get(n.id)!.length} đợt` : ''}</span>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )}

              {unpriced.length > 0 && (
                <div className="shop-group">
                  <div className="shop-group-head"><div><strong>Chưa có giá</strong><div className="row-sub">Cộng đồng chưa báo giá ở cửa hàng nào</div></div></div>
                  <ul className="tight-list">
                    {unpriced.map((n) => (
                      <li key={n.id}>
                        <Link href={`/ingredients/${n.id}#noi-mua`}>{n.name}</Link> · {fmtNeed(n.buy ?? n.grams)}
                        <span className="small muted"> · {sellers.get(n.id) ? `${sellers.get(n.id)} cửa hàng có bán` : 'chưa có nơi bán trong danh bạ'}</span>
                        {' '}<Link className="small" href={`/sharing/wanted?post=${encodeURIComponent(n.id)}&amount=${Math.ceil(n.buy ?? n.grams)}#dang-tin`}>Hỏi thành viên</Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="small muted">
                Chi phí theo trung vị giá mỗi gam ở cửa hàng rẻ nhất cho từng nguyên liệu, chưa gồm phí giao hàng. Khi mua nhiều chỗ, gộp đơn ở
                một cửa hàng có thể rẻ hơn nhờ tiết kiệm phí ship.
              </p>
            </section>

            <aside>
              {ownCovered.length > 0 && (
                <div className="card side-panel">
                  <h2 className="aside-title"><Icon name="spa" /> Nguồn riêng của bạn</h2>
                  <p className="small m-0">
                    {useOwn ? 'Không tính vào danh sách mua vì bạn đang dùng hoặc đang thử nguồn tự làm:' : 'Đang tính vào danh sách mua dù bạn có nguồn riêng:'}
                  </p>
                  <ul className="tight-list small">
                    {ownCovered.map((n) => (
                      <li key={n.id}>
                        {n.name} · cần {fmtNeed(n.buy)}
                        {(srcOf.get(n.id) ?? []).filter((r) => r.stage !== 'researching').map((r) => (
                          <span key={r.id} className="muted"> · <Link href={`/my/sources#nguon-${r.id}`}>{r.name}</Link> ({(SOURCE_KIND[r.kind] ?? r.kind).toLowerCase()}, {(SOURCE_STAGE[r.stage] ?? r.stage).toLowerCase()})</span>
                        ))}
                      </li>
                    ))}
                  </ul>
                  <Link className="small" href={qs(picks, { ...state, own: !useOwn })}>{useOwn ? 'Vẫn mua những thứ này' : 'Bỏ ra, tôi tự làm'}</Link>
                </div>
              )}
              {user && toBuy.some((n) => (srcOf.get(n.id) ?? []).some((r) => r.stage === 'researching')) && (
                <div className="card side-panel tonal small">
                  <p className="m-0">
                    <strong>Đang tìm hiểu nguồn riêng:</strong>{' '}
                    {toBuy.filter((n) => (srcOf.get(n.id) ?? []).some((r) => r.stage === 'researching')).map((n) => n.name).join(', ')}.
                    Mua một lượng nhỏ để so với bản tự làm, rồi ghi kết quả vào <Link href="/my/sources?stage=researching">sổ nguồn</Link>.
                  </p>
                </div>
              )}
              {user && toBuy.length > 0 && (
                <form action={addBoughtToPantry} className="card side-panel">
                  <h2 className="aside-title"><Icon name="check_circle" /> Mua xong rồi?</h2>
                  {toBuy.map((n) => <input key={n.id} type="hidden" name="ing" value={n.id} />)}
                  <input type="hidden" name="back" value={here} />
                  <p className="small m-0">Đánh dấu {toBuy.length} nguyên liệu vừa mua là đang có trong tủ, để lần sau trang tự trừ ra và gợi ý công thức làm được.</p>
                  <button className="btn pill block mt-s" type="submit">Thêm vào tủ nguyên liệu</button>
                  <p className="small muted m-0 mt-s">
                    Rồi <Link href="/my/prices">ghi giá đã mua</Link> để tính chi phí mỗi mẻ{draft ? <>, và quay lại <Link href={`/lab?f=${encodeURIComponent(draft.f)}&pt=leave_on`}>Phòng pha chế</Link> để làm mẻ thử</> : ''}.
                  </p>
                </form>
              )}
              {user ? (
                owned.length > 0 && (
                  <div className="card side-panel">
                    <h2 className="aside-title"><Icon name="inventory_2" /> Đã có trong tủ</h2>
                    <ul className="tight-list small">
                      {owned.map((n) => (
                        <li key={n.id}>
                          {n.name} · cần {fmtNeed(n.grams)}
                          {n.stock != null ? (n.buy > 1e-9 ? <span className="warn-text"> · còn {fmtNeed(Number(n.stock))}, thiếu {fmtNeed(n.buy)}</span> : <span className="muted"> · còn {fmtNeed(Number(n.stock))}, đủ</span>) : <span className="muted"> · đủ</span>}
                        </li>
                      ))}
                    </ul>
                    <p className="small muted m-0">Kiểm tra lượng còn lại trong <Link href="/my/pantry">tủ nguyên liệu</Link>.</p>
                  </div>
                )
              ) : (
                <div className="card side-panel tonal small">
                  <p className="m-0"><Link href={`/login?next=${encodeURIComponent(here)}`}>Đăng nhập</Link> để bỏ qua nguyên liệu đã có trong tủ.</p>
                </div>
              )}
              <details className="card side-panel">
                <summary className="aside-title">Dạng văn bản để gửi tin nhắn</summary>
                <label className="field mt-s">
                  <span className="sr-only">Danh sách dạng văn bản</span>
                  <textarea readOnly rows={Math.min(18, text.split('\n').length + 1)} defaultValue={text} className="w-full mono-text" />
                </label>
              </details>
            </aside>
          </div>
        </>
      )}
    </article>
  )
}
