import type { Metadata } from 'next'
import { IngredientField } from '@/components/IngredientPick'
import Link from 'next/link'
import Icon from '@/components/Icon'
import Flash from '@/components/Flash'
import AreaPicker from '@/components/AreaPicker'
import { loadMarketOpen } from '@/lib/market-open'
import { getViewer } from '@/lib/supabase/server'
import { loadApproved } from '@/lib/approved-ingredients'
import { fmtTime } from '@/lib/forum'
import { REGION, fmtAmount, loadProvinces } from '@/lib/sharing'
import { REPLY_STATUS, WANTED_SELECT, WANTED_STATUS, vnToday, wantedPrice, type Wanted } from '@/lib/wanted'
import { createWanted, setWantedAlerts } from '../wanted-actions'

export const dynamic = 'force-dynamic'
export async function generateMetadata(): Promise<Metadata> {
  const market = await loadMarketOpen()
  return {
    title: 'Tin cần nguyên liệu',
    description: 'Cần vài gam nguyên liệu? Đăng tin cần, thành viên cùng tỉnh có sẵn trong tủ sẽ được báo và chia lẻ hoặc tặng cho bạn.',
    alternates: { canonical: '/sharing/wanted' },
    // Chưa có tin nào thì đừng đưa trang trống lên máy tìm kiếm
    ...(market.sharing ? {} : { robots: { index: false } }),
  }
}

type SP = { tinh?: string; ing?: string; post?: string; amount?: string }

export default async function WantedPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const { supabase, user } = await getViewer()
  const [provinces, { data: areaRow }] = await Promise.all([
    loadProvinces(supabase),
    user ? supabase.from('member_areas').select('province, wanted_alerts').eq('user_id', user.id).maybeSingle() : Promise.resolve({ data: null }),
  ])
  const area = (areaRow?.province as string | undefined) ?? null
  const alertsOn = (areaRow?.wanted_alerts as boolean | undefined) ?? true
  const provName = new Map(provinces.map((p) => [p.code, p.name_vi]))
  const tinh = sp.tinh === 'all' ? '' : sp.tinh && provName.has(sp.tinh) ? sp.tinh : area ?? ''
  const today = vnToday()

  let q = supabase.from('ingredient_wanted').select(WANTED_SELECT).eq('status', 'open').gte('expires_on', today).order('created_at', { ascending: false }).limit(200)
  if (tinh) q = q.eq('province', tinh)
  if (sp.ing) q = q.eq('ingredient_id', sp.ing)
  const [{ data: wData }, { data: ingData }, { data: countData }, { data: pantryData }] = await Promise.all([
    q,
    loadApproved(),
    supabase.from('wanted_reply_counts').select('wanted_id, replies'),
    user ? supabase.from('my_pantry').select('ingredient_id') : Promise.resolve({ data: [] }),
  ])
  const list = (wData ?? []) as unknown as Wanted[]
  const ings = (ingData ?? []) as { id: string; name_vi: string }[]
  const ingName = new Map(ings.map((i) => [i.id, i.name_vi]))
  const counts = new Map(((countData ?? []) as { wanted_id: number; replies: number }[]).map((c) => [c.wanted_id, c.replies]))
  const inPantry = new Set(((pantryData ?? []) as { ingredient_id: string }[]).map((p) => p.ingredient_id))
  const presetIng = sp.post && ingName.has(sp.post) ? sp.post : ''
  const presetAmount = sp.amount && /^\d{1,5}(\.\d+)?$/.test(sp.amount) ? sp.amount : ''
  // Tin mình có thể giúp xếp trước
  list.sort((a, b) => Number(inPantry.has(b.ingredient_id)) - Number(inPantry.has(a.ingredient_id)))

  const [{ data: mineData }, { data: myRepData }] = user
    ? await Promise.all([
        supabase.from('ingredient_wanted').select(WANTED_SELECT).eq('user_id', user.id).order('created_at', { ascending: false }).limit(50),
        supabase.from('wanted_replies').select('id, wanted_id, status, created_at, wanted:ingredient_wanted(id, ingredient:ingredients(name_vi))').eq('user_id', user.id).order('created_at', { ascending: false }).limit(50),
      ])
    : [{ data: [] }, { data: [] }]
  const mine = (mineData ?? []) as unknown as Wanted[]
  type MyRep = { id: number; wanted_id: number; status: string; created_at: string; wanted: { id: number; ingredient: { name_vi: string } | null } | null }
  const myReps = (myRepData ?? []) as unknown as MyRep[]

  const href = (over: Partial<SP>) => {
    const u = new URLSearchParams()
    const m: Record<string, string | undefined> = { tinh: sp.tinh, ing: sp.ing, ...over }
    for (const [k, v] of Object.entries(m)) if (v) u.set(k, v)
    return `/sharing/wanted${u.size ? `?${u}` : ''}`
  }

  return (
    <div className="layout-side">
      <div>
        <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/sharing">Chia lẻ nguyên liệu</Link><span aria-hidden="true">/</span><span>Tin cần</span></nav>
        <header className="page-head">
          <h1>Tin cần nguyên liệu</h1>
          <p className="lead">
            Chỉ cần 20 g mà cửa hàng bán chai 500 g? Đăng tin cần, thành viên cùng tỉnh có sẵn nguyên liệu đó trong tủ sẽ được báo
            và chia lẻ hoặc tặng cho bạn. Tủ của họ vẫn riêng tư: bạn chỉ thấy người chủ động trả lời.
          </p>
        </header>
        <Flash />

        <div className="tabs-row mb-m">
          <Link className="btn secondary pill small-btn" href="/sharing">Tin chia lẻ</Link>
          <span className="btn pill small-btn" aria-current="page">Tin cần</span>
        </div>

        <form method="get" action="/sharing/wanted" className="filter-panel">
          <div className="filter-selects">
            <select name="tinh" defaultValue={tinh || 'all'} aria-label="Tỉnh, thành phố">
              <option value="all">Mọi tỉnh thành</option>
              {Object.keys(REGION).map((r) => (
                <optgroup key={r} label={REGION[r]}>
                  {provinces.filter((p) => p.region === r).map((p) => <option key={p.code} value={p.code}>{p.name_vi}{p.code === area ? ' (khu vực của tôi)' : ''}</option>)}
                </optgroup>
              ))}
            </select>
            <IngredientField name="ing" defaultId={sp.ing && ingName.has(sp.ing) ? sp.ing : ''} defaultName={ingName.get(sp.ing ?? '')} placeholder="Mọi nguyên liệu" />
            <button className="btn" type="submit">Lọc</button>
          </div>
          <p className="small muted m-0 mt-s">
            {list.length} tin đang tìm{tinh ? ` ở ${provName.get(tinh)}` : ' trên cả nước'}
            {tinh && <> · <Link href={href({ tinh: 'all' })}>Xem mọi tỉnh thành</Link></>}
          </p>
        </form>

        {list.length === 0 ? (
          <div className="empty-state">
            <Icon name="search" />
            <p>Chưa có ai cần nguyên liệu{tinh ? ` ở ${provName.get(tinh)}` : ''}.</p>
            <p className="small"><a href="#dang-tin">Đăng tin cần</a> khi bạn thiếu nguyên liệu cho một mẻ.</p>
          </div>
        ) : (
          <ul className="offer-grid">
            {list.map((w) => (
              <li key={w.id} className="card offer-card">
                <div className="offer-top">
                  <Icon name="search" className="tile-icon" />
                  <span className="chip kind-wanted">Cần</span>
                  {inPantry.has(w.ingredient_id) && <span className="chip mint">Tủ bạn có</span>}
                  <span className="small muted">{provName.get(w.province)}{w.area ? ` · ${w.area}` : ''}</span>
                </div>
                <h3 className="m-0"><Link className="title" href={`/sharing/wanted/${w.id}`}>{w.ingredient?.name_vi ?? w.ingredient_id}</Link></h3>
                <div className="offer-facts">
                  <span className="mono">{fmtAmount(w.amount_g)}</span>
                  <strong className="small">{wantedPrice(w)}</strong>
                </div>
                <div className="offer-foot small">
                  <span className="muted">{w.author?.display_name ?? 'Thành viên'} · {fmtTime(w.created_at)}</span>
                  {counts.get(w.id) ? <span className="muted">{counts.get(w.id)} trả lời</span> : null}
                </div>
              </li>
            ))}
          </ul>
        )}

        {user && (mine.length > 0 || myReps.length > 0) && (
          <section className="detail-section" aria-labelledby="cua-toi">
            <div className="section-head"><h2 id="cua-toi">Của tôi</h2></div>
            {mine.length > 0 && (
              <div className="table-wrap data-table mb-m">
                <table>
                  <thead><tr><th>Tin cần đã đăng</th><th>Trạng thái</th><th className="num">Đã báo</th><th className="num">Trả lời</th></tr></thead>
                  <tbody>
                    {mine.map((w) => (
                      <tr key={w.id}>
                        <td><Link className="row-title" href={`/sharing/wanted/${w.id}`}>{w.ingredient?.name_vi}</Link><div className="row-sub">{fmtAmount(w.amount_g)} · {wantedPrice(w)}</div></td>
                        <td><span className={`chip${w.status === 'open' ? ' mint' : w.status === 'hidden' ? ' danger' : ''}`}>{w.expires_on < today && w.status === 'open' ? 'Hết hạn' : WANTED_STATUS[w.status]}</span></td>
                        <td className="num">{w.alerted}</td>
                        <td className="num">{counts.get(w.id) ?? 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {myReps.length > 0 && (
              <ul className="tight-list small">
                {myReps.map((r) => (
                  <li key={r.id}>
                    Bạn trả lời tin cần <Link href={`/sharing/wanted/${r.wanted_id}`}>{r.wanted?.ingredient?.name_vi ?? `#${r.wanted_id}`}</Link>: <strong>{REPLY_STATUS[r.status]}</strong> <span className="muted">· {fmtTime(r.created_at)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>

      <aside className="side-panel">
        {user && (
          <div className="card panel">
            <AreaPicker provinces={provinces} current={area} back="/sharing/wanted" />
            {area && (
              <form action={setWantedAlerts} className="mt-s">
                <input type="hidden" name="back" value="/sharing/wanted" />
                <input type="hidden" name="on" value={alertsOn ? '0' : '1'} />
                <p className="small m-0">
                  {alertsOn ? 'Bạn đang nhận báo khi người cùng tỉnh cần nguyên liệu có trong tủ của bạn.' : 'Bạn đã tắt báo tin cần nguyên liệu.'}{' '}
                  <button className="link-btn" type="submit">{alertsOn ? 'Tắt' : 'Bật lại'}</button>
                </p>
              </form>
            )}
          </div>
        )}
        <div className="card panel" id="dang-tin">
          <h2 className="aside-title"><Icon name="add_circle" /> Đăng tin cần</h2>
          {user ? (
            <form action={createWanted} className="stack">
              <label className="field">
                <span>Nguyên liệu</span>
                <IngredientField name="ingredient_id" required defaultId={presetIng} defaultName={ingName.get(presetIng)} />
              </label>
              <div className="form-row">
                <label className="field"><span>Cần (g)</span><input name="amount_g" inputMode="decimal" required placeholder="20" defaultValue={presetAmount} /></label>
                <label className="field"><span>Trả tối đa (đ)</span><input name="max_price_vnd" inputMode="numeric" placeholder="Để trống: thoả thuận" /></label>
              </div>
              <div className="form-row">
                <label className="field">
                  <span>Tỉnh, thành phố</span>
                  <select name="province" required defaultValue={area ?? ''}>
                    <option value="" disabled>Chọn</option>
                    {provinces.map((p) => <option key={p.code} value={p.code}>{p.name_vi}</option>)}
                  </select>
                </label>
                <label className="field"><span>Khu vực</span><input name="area" maxLength={80} placeholder="Quận, phường" /></label>
              </div>
              <label className="field"><span>Ghi chú</span><textarea name="note" rows={3} maxLength={500} placeholder="Làm công thức gì, cần trước ngày nào, nhận ở đâu…" /></label>
              <p className="small muted m-0">Ghi 0 đ nếu xin tặng. Tin tự hết hạn sau 30 ngày. Đừng ghi số điện thoại trong tin.</p>
              <button className="btn pill block" type="submit">Đăng tin cần</button>
            </form>
          ) : (
            <p className="small"><Link href="/login?next=/sharing/wanted%23dang-tin">Đăng nhập</Link> để đăng tin cần hoặc trả lời.</p>
          )}
        </div>
        <p className="small muted">Cần nhiều hơn? <Link href="/group-buys">Rủ mua chung</Link> gói lớn với người cùng tỉnh.</p>
      </aside>
    </div>
  )
}
