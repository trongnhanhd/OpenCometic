import Link from 'next/link'
import { redirect } from 'next/navigation'
import Icon from '@/components/Icon'
import Flash from '@/components/Flash'
import AreaPicker from '@/components/AreaPicker'
import { getViewer } from '@/lib/supabase/server'
import { PRICE_STAT_SELECT, cheapestByIngredient, per100g, type PriceStat } from '@/lib/suppliers'
import { loadProvinces, myArea } from '@/lib/sharing'
import { unwatchIngredient, updateWatch, watchIngredient } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Theo dõi nguyên liệu', robots: { index: false } }

type Watch = { ingredient_id: string; price_alerts: boolean; local_alerts: boolean; created_at: string; ingredient: { name_vi: string; inci_name: string } | null }

export default async function WatchesPage() {
  const { supabase, user } = await getViewer()
  if (!user) redirect('/login?next=/my/watches')
  const [{ data: wData }, { data: ingData }, provinces, area, { data: pantryData }] = await Promise.all([
    supabase.from('ingredient_watches').select('ingredient_id, price_alerts, local_alerts, created_at, ingredient:ingredients(name_vi, inci_name)').order('created_at', { ascending: false }),
    supabase.from('ingredients').select('id, name_vi').eq('status', 'approved').neq('id', 'ing_aqua').order('name_vi'),
    loadProvinces(supabase),
    myArea(supabase, user.id),
    supabase.from('my_pantry').select('ingredient_id, amount_g'),
  ])
  const watches = (wData ?? []) as unknown as Watch[]
  const ids = watches.map((w) => w.ingredient_id)
  const [{ data: statData }, { data: offerData }, { data: gbData }] = ids.length
    ? await Promise.all([
        supabase.from('supplier_price_stats').select(PRICE_STAT_SELECT).in('ingredient_id', ids),
        area ? supabase.from('ingredient_offers').select('id, ingredient_id').in('ingredient_id', ids).eq('province', area).eq('status', 'open') : Promise.resolve({ data: [] }),
        area ? supabase.from('group_buys').select('id, ingredient_id').in('ingredient_id', ids).eq('province', area).eq('status', 'open') : Promise.resolve({ data: [] }),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }]
  const best = cheapestByIngredient((statData ?? []) as PriceStat[])
  const shops = new Map<string, number>()
  for (const s of (statData ?? []) as PriceStat[]) shops.set(s.ingredient_id, (shops.get(s.ingredient_id) ?? 0) + 1)
  const count = (rows: { ingredient_id: string }[] | null) => {
    const m = new Map<string, number>()
    for (const r of rows ?? []) m.set(r.ingredient_id, (m.get(r.ingredient_id) ?? 0) + 1)
    return m
  }
  const offers = count(offerData as { ingredient_id: string }[] | null)
  const gbs = count(gbData as { ingredient_id: string }[] | null)
  const watched = new Set(ids)
  const choices = ((ingData ?? []) as { id: string; name_vi: string }[]).filter((i) => !watched.has(i.id))
  // Gợi ý: nguyên liệu trong tủ sắp hết mà chưa theo dõi
  const lowStock = ((pantryData ?? []) as { ingredient_id: string; amount_g: number | null }[]).filter((p) => p.amount_g != null && Number(p.amount_g) < 20 && !watched.has(p.ingredient_id))
  const nameOf = new Map(((ingData ?? []) as { id: string; name_vi: string }[]).map((i) => [i.id, i.name_vi]))
  const provName = new Map(provinces.map((p) => [p.code, p.name_vi]))
  const back = '/my/watches'

  return (
    <>
      <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/my">Của tôi</Link><span aria-hidden="true">/</span><span>Theo dõi nguyên liệu</span></nav>
      <header className="page-head">
        <h1>Theo dõi nguyên liệu</h1>
        <p className="lead">
          Theo dõi nguyên liệu bạn hay dùng để được báo khi có cửa hàng rẻ hơn ít nhất 5%, hoặc khi có người ở {area ? provName.get(area) : 'tỉnh của bạn'} chia lẻ, mở đợt mua chung.
          Danh sách chỉ bạn thấy.
        </p>
      </header>
      <Flash />

      <div className="layout-side">
        <div>
          {watches.length === 0 ? (
            <div className="empty-state">
              <Icon name="notifications" />
              <p>Bạn chưa theo dõi nguyên liệu nào.</p>
              <p className="small">Chọn ở bên cạnh, hoặc bấm “Theo dõi giá và nguồn” trên trang nguyên liệu.</p>
            </div>
          ) : (
            <div className="table-wrap data-table">
              <table>
                <thead><tr><th>Nguyên liệu</th><th className="num">Rẻ nhất / 100 g</th><th className="num">Gần bạn</th><th>Báo khi</th><th><span className="sr-only">Bỏ</span></th></tr></thead>
                <tbody>
                  {watches.map((w) => {
                    const b = best.get(w.ingredient_id)
                    const o = offers.get(w.ingredient_id) ?? 0
                    const g = gbs.get(w.ingredient_id) ?? 0
                    return (
                      <tr key={w.ingredient_id}>
                        <td><Link className="row-title" href={`/ingredients/${w.ingredient_id}#noi-mua`}>{w.ingredient?.name_vi}</Link><div className="row-sub mono">{w.ingredient?.inci_name}</div></td>
                        <td className="num">{b ? <><strong className="mono-num">{per100g(b.vndPerG)}</strong><div className="row-sub">{shops.get(w.ingredient_id)} cửa hàng có giá</div></> : <span className="muted small">Chưa có giá</span>}</td>
                        <td className="num small">
                          {!area ? <span className="muted">Chọn khu vực</span> : o + g === 0 ? <span className="muted">Chưa có</span> : (
                            <>
                              {o > 0 && <div><Link href={`/sharing?ing=${encodeURIComponent(w.ingredient_id)}`}>{o} tin chia lẻ</Link></div>}
                              {g > 0 && <div><Link href={`/group-buys?ing=${encodeURIComponent(w.ingredient_id)}`}>{g} đợt mua chung</Link></div>}
                            </>
                          )}
                        </td>
                        <td className="small">
                          <div className="watch-toggles">
                            {(['price_alerts', 'local_alerts'] as const).map((f) => (
                              <form key={f} action={updateWatch}>
                                <input type="hidden" name="ingredient_id" value={w.ingredient_id} />
                                <input type="hidden" name="field" value={f} />
                                <input type="hidden" name="on" value={w[f] ? '0' : '1'} />
                                <input type="hidden" name="back" value={back} />
                                <button className={`chip-toggle${w[f] ? ' on' : ''}`} type="submit" aria-pressed={w[f]}>{w[f] ? '✓ ' : ''}{f === 'price_alerts' ? 'Giá giảm' : 'Nguồn gần bạn'}</button>
                              </form>
                            ))}
                          </div>
                        </td>
                        <td className="right">
                          <form action={unwatchIngredient}>
                            <input type="hidden" name="ingredient_id" value={w.ingredient_id} />
                            <input type="hidden" name="back" value={back} />
                            <button className="btn secondary pill small-btn" type="submit">Bỏ</button>
                          </form>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <aside className="side-panel">
          <div className="card panel">
            <h2 className="aside-title"><Icon name="add_circle" /> Thêm nguyên liệu</h2>
            <form action={watchIngredient} className="stack">
              <input type="hidden" name="back" value={back} />
              <select name="ingredient_id" required defaultValue="" aria-label="Nguyên liệu">
                <option value="" disabled>Chọn nguyên liệu</option>
                {choices.map((i) => <option key={i.id} value={i.id}>{i.name_vi}</option>)}
              </select>
              <button className="btn pill block" type="submit">Theo dõi</button>
            </form>
          </div>
          {lowStock.length > 0 && (
            <div className="card panel tonal">
              <h2 className="aside-title"><Icon name="inventory_2" /> Tủ sắp hết</h2>
              <p className="small m-0">Theo dõi để biết khi có giá tốt hay người gần bạn chia lẻ:</p>
              <ul className="tight-list small">
                {lowStock.map((p) => (
                  <li key={p.ingredient_id}>
                    <form action={watchIngredient} className="inline-form">
                      <input type="hidden" name="ingredient_id" value={p.ingredient_id} />
                      <input type="hidden" name="back" value={back} />
                      {nameOf.get(p.ingredient_id) ?? p.ingredient_id} ({Number(p.amount_g)} g) <button className="link-btn" type="submit">Theo dõi</button>
                    </form>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="card panel">
            <AreaPicker provinces={provinces} current={area} back={back} />
            <p className="small muted m-0 mt-s">Báo “nguồn gần bạn” dùng tỉnh này.</p>
          </div>
        </aside>
      </div>
    </>
  )
}
