import Link from 'next/link'
import Icon from '@/components/Icon'
import { TRAY_MAX, trayString } from '@/lib/tray'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import { loadApproved } from '@/lib/approved-ingredients'
import Flash from '@/components/Flash'
import IngredientNamesBox from '@/components/IngredientNamesBox'
import { ingLabel } from '@/lib/ingredient-names'
import { CATEGORY, label } from '@/lib/labels'
import { PANTRY_SELECT, daysLeft, fnLabel, type PantryItem } from '@/lib/ingredients'
import { addPantryNames, savePantry, updatePantryItem } from './actions'
import { setWantedAlerts } from '@/app/sharing/wanted-actions'
import { vnToday, wantedPrice } from '@/lib/wanted'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Tủ nguyên liệu', robots: { index: false } }

type Ing = { id: string; name_vi: string; functions: string[]; inci_name?: string; name_en?: string | null }
type Match = { recipe_id: string; slug: string; title_vi: string; category: string; required: number; have: number; missing: string[] }

const GROUP_MAX = 40

export default async function PantryPage() {
  const { supabase, user } = await getViewer()
  if (!user) redirect('/login?next=/my/pantry')
  const [{ data: ingData }, { data: mine }, { data: matchData }] = await Promise.all([
    loadApproved(),
    supabase.from('my_pantry').select(PANTRY_SELECT),
    supabase.rpc('pantry_matches', { p_max_missing: 3 }),
  ])
  const ings = ingData.filter((i) => i.id !== 'ing_aqua')
  const items = (mine ?? []) as PantryItem[]
  // Người cùng tỉnh đang cần nguyên liệu có trong tủ
  const { data: areaRow } = await supabase.from('member_areas').select('province, wanted_alerts').eq('user_id', user.id).maybeSingle()
  const { data: needData } = areaRow && items.length
    ? await supabase.from('ingredient_wanted').select('id, ingredient_id, amount_g, max_price_vnd, area').eq('province', areaRow.province).eq('status', 'open')
        .gte('expires_on', vnToday()).neq('user_id', user.id).in('ingredient_id', items.map((r) => r.ingredient_id)).order('created_at', { ascending: false }).limit(20)
    : { data: [] }
  const needs = (needData ?? []) as { id: number; ingredient_id: string; amount_g: number; max_price_vnd: number | null; area: string | null }[]
  const have = new Set(items.map((r) => r.ingredient_id))
  // Nguyên liệu tự nhập (hoặc chưa duyệt) trong tủ không có trong danh sách thư viện
  const listed = new Set(ings.map((i) => i.id))
  const extraIds = items.map((r) => r.ingredient_id).filter((id) => !listed.has(id))
  const { data: extraData } = extraIds.length
    ? await supabase.from('ingredients').select('id, name_vi, functions').in('id', extraIds).order('name_vi')
    : { data: [] }
  const extras = (extraData ?? []) as Ing[]
  const nameOptions = [
    ...ings.map((i) => ({ id: i.id, label: ingLabel(i.name_vi, i.inci_name), inci: i.inci_name, names: [i.name_vi, i.name_en ?? ''].filter(Boolean) })),
    ...extras.map((i) => ({ id: i.id, label: i.name_vi, names: [i.name_vi], custom: true })),
  ]
  const nameOf = new Map([...ings, ...extras].map((i) => [i.id, i.name_vi]))
  const rows = items
    .map((r) => ({ ...r, name: nameOf.get(r.ingredient_id) ?? r.ingredient_id, left: daysLeft(r.expires_on) }))
    .sort((a, b) => (a.left ?? 99999) - (b.left ?? 99999) || a.name.localeCompare(b.name, 'vi'))
  const expired = rows.filter((r) => r.left != null && r.left < 0)
  const soon = rows.filter((r) => r.left != null && r.left >= 0 && r.left <= 30)
  const low = rows.filter((r) => r.amount_g != null && Number(r.amount_g) < 10)
  const fmtG = (g: number | null) => (g == null ? '' : `${Number(g).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} g`)
  const fmtD = (d: string | null) => (d ? new Date(d + 'T00:00:00Z').toLocaleDateString('vi-VN', { timeZone: 'UTC' }) : '')
  const matches = (matchData ?? []) as Match[]
  const ready = matches.filter((m) => m.required === m.have)
  const almost = matches.filter((m) => m.required !== m.have)

  // Nhóm theo chức năng chính (chức năng đầu tiên) cho dễ tìm. Mỗi nhóm hiện mọi thứ đang có trong tủ và
  // GROUP_MAX chất đầu; thư viện có hàng nghìn chất nên phần còn lại thêm bằng ô gõ tên
  const groups = new Map<string, Ing[]>()
  for (const i of ings) {
    const g = i.functions[0] ?? 'other'
    groups.set(g, [...(groups.get(g) ?? []), i])
  }

  return (
    <>
      <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/my">Của tôi</Link><span aria-hidden="true">/</span><span>Tủ nguyên liệu</span></nav>
      <header className="page-head">
      <div className="head-row">
        <h1 className="m-0">Tủ nguyên liệu</h1>
        <a className="btn pill" href="#them-theo-ten"><Icon name="add_circle" /> Thêm nguyên liệu</a>
      </div>
      <p className="lead">
        Đánh dấu nguyên liệu bạn đang có, OpenCosmetic sẽ gợi ý công thức làm được ngay hoặc chỉ thiếu vài thứ. Nước cất coi như luôn có;
        nguyên liệu tuỳ chọn không tính. Chỉ bạn thấy tủ của mình.
      </p>
      </header>
      <Flash />

      <div className="layout-side">
      <div>
        <section className="card panel mb-m" id="them-theo-ten" aria-labelledby="them-theo-ten-h">
          <h2 id="them-theo-ten-h" className="aside-title"><Icon name="add_circle" /> Thêm nguyên liệu</h2>
          <form action={addPantryNames} className="pantry-names">
            <IngredientNamesBox id="pantry-names" name="names" rows={3} options={nameOptions}
              label="Gõ hoặc dán tên nguyên liệu (tiếng Việt, tiếng Anh hoặc INCI), mỗi dòng một tên hoặc cách nhau bằng dấu phẩy. Tên chưa có trong thư viện vẫn được lưu vào tủ dưới dạng nguyên liệu tự nhập."
              placeholder={'Glycerin, Dầu dừa, Niacinamide\nTinh dầu bưởi tự chưng'} />
            <div className="row wrap-row">
              <button className="btn pill small-btn" type="submit"><Icon name="add_circle" /> Thêm vào tủ</button>
              <Link className="btn secondary pill small-btn" href="/ingredients#thu-vien"><Icon name="biotech" /> Chọn từ Thư viện nguyên liệu</Link>
            </div>
          </form>
          <p className="tiny muted m-0">Trong Thư viện nguyên liệu, bấm “+ Tủ” ở từng dòng (hoặc “Thêm vào tủ nguyên liệu” trên trang nguyên liệu) để thêm vào đây.</p>
        </section>
        {(expired.length > 0 || soon.length > 0) && (
          <div className="status-card mb-m">
            <Icon name="warning" />
            <p className="m-0">
              {expired.length > 0 && <><strong>Đã hết hạn:</strong> {expired.map((r) => r.name).join(', ')}. Đừng dùng cho công thức mới. </>}
              {soon.length > 0 && <><strong>Hết hạn trong 30 ngày:</strong> {soon.map((r) => `${r.name} (${r.left} ngày)`).join(', ')}.</>}
            </p>
          </div>
        )}
        {rows.length > 0 && (
          <section className="panel pantry-tray mb-m" aria-labelledby="pha-tu-tu">
            <h2 id="pha-tu-tu" className="pantry-tray-h"><Icon name="science" /> Pha từ tủ</h2>
            <p className="small muted m-0">
              Ngoài các công thức có sẵn bên dưới, bạn có thể tự dựng công thức mới từ những gì đang có: nhặt vào khay, khay tự đề xuất tỷ lệ khởi điểm.
            </p>
            <div className="row wrap-row mt-s">
              <Link className="btn secondary pill small-btn" href="/ingredients?mine=1#thu-vien">Chọn từ đồ trong tủ</Link>
              {soon.length > 0 && (
                <Link className="btn pill small-btn" href={`/ingredients?mine=1&tray=${trayString(soon.map((r) => r.ingredient_id).filter((id) => id !== 'ing_aqua').slice(0, TRAY_MAX))}#khay`}>
                  Dùng {soon.length} thứ sắp hết hạn trước
                </Link>
              )}
            </div>
          </section>
        )}
        {needs.length > 0 && (
          <section className="mb-l" aria-labelledby="dang-can">
            <div className="section-head"><h2 id="dang-can">Người gần bạn đang cần</h2><span className="count-pill">{needs.length}</span></div>
            <ul className="share-list">
              {needs.map((n) => (
                <li key={n.id}>
                  <Link href={`/sharing/wanted/${n.id}`}>
                    <span className="chip kind-wanted">Cần</span>
                    <strong>{nameOf.get(n.ingredient_id) ?? n.ingredient_id}</strong>
                    <span className="mono">{fmtG(n.amount_g)}</span>
                    <span className="small muted">{wantedPrice(n)}{n.area ? ` · ${n.area}` : ''}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="small muted m-0">Tủ có nguyên liệu này nên bạn thấy tin. Người cần không biết tủ của bạn có gì, trừ khi bạn trả lời.</p>
          </section>
        )}
        {areaRow && (
          <form action={setWantedAlerts} className="small muted mb-m">
            <input type="hidden" name="back" value="/my/pantry" />
            <input type="hidden" name="on" value={areaRow.wanted_alerts ? '0' : '1'} />
            {areaRow.wanted_alerts ? 'Bạn nhận thông báo khi người cùng tỉnh cần nguyên liệu có trong tủ.' : 'Bạn đã tắt thông báo tin cần nguyên liệu.'}{' '}
            <button className="link-btn" type="submit">{areaRow.wanted_alerts ? 'Tắt' : 'Bật lại'}</button>
          </form>
        )}
        {rows.length > 0 && (
          <section className="mb-l" aria-labelledby="chi-tiet">
            <div className="section-head"><h2 id="chi-tiet">Lượng còn lại và hạn dùng</h2><span className="count-pill">{rows.length}</span></div>
            <div className="table-wrap data-table">
              <table className="pantry-table">
                <thead><tr><th>Nguyên liệu</th><th className="num">Còn lại</th><th>Mở nắp</th><th>Hạn dùng</th><th><span className="sr-only">Sửa</span></th></tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.ingredient_id} className={r.left != null && r.left < 0 ? 'is-expired' : undefined}>
                      <td>
                        {listed.has(r.ingredient_id)
                          ? <Link className="row-title" href={`/ingredients/${r.ingredient_id}`}>{r.name}</Link>
                          : <span className="row-title">{r.name} <span className="chip small">tự nhập</span></span>}
                        {r.note && <div className="row-sub">{r.note}</div>}
                      </td>
                      <td className="num">{r.amount_g != null ? <span className={Number(r.amount_g) < 10 ? 'low-stock' : undefined}>{Number(r.amount_g) === 0 ? 'Hết' : fmtG(r.amount_g)}</span> : <span className="muted small">Không theo dõi</span>}</td>
                      <td className="small">{fmtD(r.opened_on) || <span className="muted">—</span>}</td>
                      <td className="small">
                        {r.expires_on ? (
                          <>
                            {fmtD(r.expires_on)}
                            <div className={`row-sub${r.left! < 0 ? ' price-up' : r.left! <= 30 ? ' warn-text' : ''}`}>{r.left! < 0 ? `quá hạn ${-r.left!} ngày` : `còn ${r.left} ngày`}</div>
                          </>
                        ) : <span className="muted">—</span>}
                      </td>
                      <td className="price-actions right">
                        <div className="price-actions-inner">
                        {listed.has(r.ingredient_id) && (r.amount_g == null || Number(r.amount_g) >= 5) && (r.left == null || r.left >= 0) && (
                          <Link className="btn secondary pill small-btn" href={`/sharing?post=${encodeURIComponent(r.ingredient_id)}#dang-tin`}>Chia lẻ</Link>
                        )}
                        <details className="price-pop">
                          <summary className="btn secondary pill small-btn" aria-label={`Sửa ${r.name}`}>Sửa</summary>
                          <form action={updatePantryItem} className="card pop-form price-form">
                            <input type="hidden" name="ingredient_id" value={r.ingredient_id} />
                            <label className="field"><span>Còn lại (g)</span><input name="amount_g" inputMode="decimal" defaultValue={r.amount_g ?? ''} placeholder="Để trống nếu không theo dõi" /></label>
                            <div className="form-row">
                              <label className="field"><span>Mở nắp</span><input type="date" name="opened_on" defaultValue={r.opened_on ?? ''} /></label>
                              <label className="field"><span>Hạn dùng</span><input type="date" name="expires_on" defaultValue={r.expires_on ?? ''} /></label>
                            </div>
                            <label className="field"><span>Ghi chú</span><input name="note" maxLength={200} defaultValue={r.note ?? ''} placeholder="Số lô, nơi mua…" /></label>
                            <button className="btn pill small-btn" type="submit">Lưu</button>
                          </form>
                        </details>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="small muted">
              Khi biết lượng còn lại, trang Đi chợ chỉ tính phần còn thiếu. {low.length > 0 && <>Sắp hết (dưới 10 g): {low.map((r) => r.name).join(', ')}.</>}
            </p>
          </section>
        )}
        <div className="section-head"><h2>Nguyên liệu của tôi</h2><span className="count-pill">{have.size}</span></div>
        <form action={savePantry} className="pantry-form">
          {extras.length > 0 && (
            <fieldset className="card pantry-group">
              <legend>Tự nhập, chưa có trong thư viện</legend>
              <div className="check-chips">
                {extras.map((i) => (
                  <label key={i.id} className="check-chip">
                    <input type="checkbox" name="ing" value={i.id} defaultChecked /> <span>{i.name_vi}</span>
                  </label>
                ))}
              </div>
              <p className="small muted m-0">Chưa dùng để gợi ý công thức cho tới khi điều hành viên xác nhận. Bỏ chọn rồi lưu để xoá khỏi tủ.</p>
            </fieldset>
          )}
          {[...groups.entries()].map(([g, list]) => (
            <fieldset key={g} className="card pantry-group">
              <legend>{g === 'other' ? 'Khác' : fnLabel(g)}</legend>
              <div className="check-chips">
                {list.filter((i, k) => k < GROUP_MAX || have.has(i.id)).map((i) => (
                  <label key={i.id} className="check-chip">
                    <input type="checkbox" name="ing" value={i.id} defaultChecked={have.has(i.id)} /> <span>{i.name_vi}</span>
                  </label>
                ))}
              </div>
              {list.length > GROUP_MAX && <p className="small muted m-0">Nhóm này có {list.length} chất. Chất không thấy ở đây: <a href="#them-theo-ten">gõ tên để thêm vào tủ</a>.</p>}
            </fieldset>
          ))}
          <div className="sticky-save"><button className="btn pill" type="submit"><Icon name="inventory_2" /> Lưu tủ nguyên liệu</button></div>
        </form>
      </div>

      <aside className="side-panel" id="goi-y">
        <div className="card panel">
          <h3 className="aside-title"><Icon name="verified" /> Làm được ngay <span className="count-pill small-pill">{ready.length}</span></h3>
          {ready.length === 0 ? (
            <p className="muted small">{have.size === 0 ? 'Đánh dấu nguyên liệu để xem gợi ý.' : 'Chưa có công thức nào đủ nguyên liệu.'}</p>
          ) : (
            <ul className="tool-list">{ready.map((m) => <li key={m.recipe_id}><Link href={`/recipes/${m.slug}`}><strong>{m.title_vi}</strong><span className="small muted">{label(CATEGORY, m.category)}</span></Link></li>)}</ul>
          )}
        </div>
        {have.size > 0 && (
          <div className="card panel">
            <h3 className="aside-title"><Icon name="add_circle" /> Thiếu 1–3 nguyên liệu <span className="count-pill small-pill">{almost.length}</span></h3>
            {almost.length === 0 ? (
              <p className="muted small">Không có.</p>
            ) : (
              <ul className="tool-list">
                {almost.map((m) => (
                  <li key={m.recipe_id}>
                    <Link href={`/recipes/${m.slug}`}><strong>{m.title_vi}</strong><span className="small muted">Có {m.have}/{m.required} · thiếu: {m.missing.join(', ')}</span></Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </aside>
      </div>
    </>
  )
}
