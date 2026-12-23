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
import {
  HANDOVER, OFFER_KIND, OFFER_KIND_HINT, OFFER_SELECT, OFFER_STATUS, REGION, REQUEST_STATUS,
  fmtAmount, loadProvinces, myArea, offerPrice, type Offer,
} from '@/lib/sharing'
import { createOffer } from './actions'
import TrustBadge from '@/components/TrustBadge'
import { loadTrust } from '@/lib/trust'
import { WANTED_SELECT, vnToday, wantedPrice, type Wanted } from '@/lib/wanted'

export const dynamic = 'force-dynamic'
export async function generateMetadata(): Promise<Metadata> {
  const market = await loadMarketOpen()
  return {
    title: 'Chia lẻ nguyên liệu',
    description: 'Thành viên OpenCosmetic chia lẻ, tặng hoặc đổi nguyên liệu dư theo tỉnh, thành phố: mua lượng nhỏ gần nhà, không phí bỏ nguyên liệu.',
    alternates: { canonical: '/sharing' },
    // Chưa có tin nào thì đừng đưa trang trống lên máy tìm kiếm
    ...(market.sharing ? {} : { robots: { index: false } }),
  }
}

type SP = { tinh?: string; ing?: string; kind?: string; post?: string }

export default async function SharingPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const [{ supabase, user }, market] = await Promise.all([getViewer(), loadMarketOpen()])
  const [provinces, area] = await Promise.all([loadProvinces(supabase), myArea(supabase, user?.id)])
  const provName = new Map(provinces.map((p) => [p.code, p.name_vi]))
  // Mặc định lọc theo khu vực của tôi; "tinh=all" để xem mọi nơi
  const tinh = sp.tinh === 'all' ? '' : sp.tinh && provName.has(sp.tinh) ? sp.tinh : area ?? ''
  const kind = sp.kind && sp.kind in OFFER_KIND ? sp.kind : ''

  let q = supabase.from('ingredient_offers').select(OFFER_SELECT).in('status', ['open', 'reserved']).order('created_at', { ascending: false }).limit(200)
  if (tinh) q = q.eq('province', tinh)
  if (kind) q = q.eq('kind', kind)
  if (sp.ing) q = q.eq('ingredient_id', sp.ing)
  const [{ data: offerData }, { data: ingData }, { data: countData }] = await Promise.all([
    q,
    loadApproved(),
    supabase.from('offer_request_counts').select('offer_id, pending, accepted'),
  ])
  const offers = (offerData ?? []) as unknown as Offer[]
  let wq = supabase.from('ingredient_wanted').select(WANTED_SELECT).eq('status', 'open').gte('expires_on', vnToday()).order('created_at', { ascending: false }).limit(20)
  if (tinh) wq = wq.eq('province', tinh)
  const { data: wantedData } = await wq
  const wanted = (wantedData ?? []) as unknown as Wanted[]
  const trust = await loadTrust(supabase, offers.map((o) => o.user_id))
  const ings = (ingData ?? []) as { id: string; name_vi: string }[]
  const ingName = new Map(ings.map((i) => [i.id, i.name_vi]))
  const counts = new Map(((countData ?? []) as { offer_id: number; pending: number; accepted: number }[]).map((c) => [c.offer_id, c]))
  const presetIng = sp.post && ingName.has(sp.post) ? sp.post : ''

  const [{ data: mineData }, { data: myReqData }] = user
    ? await Promise.all([
        supabase.from('ingredient_offers').select(OFFER_SELECT).eq('user_id', user.id).order('created_at', { ascending: false }).limit(50),
        supabase.from('offer_requests').select('id, offer_id, status, created_at, offer:ingredient_offers(id, status, ingredient:ingredients(name_vi))').eq('user_id', user.id).order('created_at', { ascending: false }).limit(50),
      ])
    : [{ data: [] }, { data: [] }]
  const mine = (mineData ?? []) as unknown as Offer[]
  type MyReq = { id: number; offer_id: number; status: string; created_at: string; offer: { id: number; status: string; ingredient: { name_vi: string } | null } | null }
  const myReqs = (myReqData ?? []) as unknown as MyReq[]

  const href = (over: Partial<SP>) => {
    const u = new URLSearchParams()
    const m: Record<string, string | undefined> = { tinh: sp.tinh, ing: sp.ing, kind: kind || undefined, ...over }
    for (const [k, v] of Object.entries(m)) if (v) u.set(k, v)
    return `/sharing${u.size ? `?${u}` : ''}`
  }

  return (
    <div className="layout-side">
      <div>
        <header className="page-head">
          <h1>Chia lẻ nguyên liệu</h1>
          <p className="lead">
            Mua một chai 500 g mà công thức chỉ cần 20 g? Thành viên chia lẻ phần dư theo giá gốc, tặng hoặc đổi nguyên liệu với người ở gần.
            Bạn mua đúng lượng cần, người chia không phải bỏ nguyên liệu hết hạn.
          </p>
        </header>
        <Flash />

        <div className="tabs-row mb-m">
          <span className="btn pill small-btn" aria-current="page">Tin chia lẻ</span>
          <Link className="btn secondary pill small-btn" href="/sharing/wanted">Tin cần{wanted.length ? ` (${wanted.length})` : ''}</Link>
        </div>

        {wanted.length > 0 && (
          <div className="share-block mt-0 mb-m">
            <div className="section-head"><h2 className="m-0 h3-size">Thành viên đang cần{tinh ? ` ở ${provName.get(tinh)}` : ''}</h2><Link className="small" href={`/sharing/wanted${tinh ? `?tinh=${tinh}` : '?tinh=all'}`}>Xem tất cả</Link></div>
            <ul className="share-list">
              {wanted.slice(0, 4).map((w) => (
                <li key={w.id}>
                  <Link href={`/sharing/wanted/${w.id}`}>
                    <span className="chip kind-wanted">Cần</span>
                    <strong>{w.ingredient?.name_vi}</strong>
                    <span className="mono">{fmtAmount(w.amount_g)}</span>
                    <span className="small muted">{wantedPrice(w)} · {provName.get(w.province)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        <form method="get" action="/sharing" className="filter-panel">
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
            <select name="kind" defaultValue={kind} aria-label="Hình thức">
              <option value="">Mọi hình thức</option>
              {Object.entries(OFFER_KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <button className="btn" type="submit">Lọc</button>
          </div>
          <p className="small muted m-0 mt-s">
            {offers.length} tin{tinh ? ` ở ${provName.get(tinh)}` : ' trên cả nước'}
            {sp.ing && ingName.has(sp.ing) ? ` · ${ingName.get(sp.ing)}` : ''}
            {tinh && <> · <Link href={href({ tinh: 'all' })}>Xem mọi tỉnh thành</Link></>}
          </p>
        </form>

        {offers.length === 0 ? (
          <div className="empty-state">
            <Icon name="inventory_2" />
            <p>Chưa có tin nào{tinh ? ` ở ${provName.get(tinh)}` : ''}.</p>
            <p className="small">{tinh ? <><Link href={href({ tinh: 'all' })}>Xem các tỉnh khác</Link> hoặc </> : null}<a href="#dang-tin">đăng tin đầu tiên</a> từ nguyên liệu dư trong tủ của bạn.</p>
          </div>
        ) : (
          <>
            <h2 className="sr-only">Tin chia lẻ</h2>
            <ul className="offer-grid">
              {offers.map((o) => {
                const c = counts.get(o.id)
                return (
                  <li key={o.id} className="card offer-card">
                    <div className="offer-top">
                      <Icon name="share" className="tile-icon" />
                      <span className={`chip kind-${o.kind}`}>{OFFER_KIND[o.kind]}</span>
                      {o.status === 'reserved' && <span className="chip">Đã hẹn</span>}
                      <span className="small muted">{provName.get(o.province)}{o.area ? ` · ${o.area}` : ''}</span>
                    </div>
                    <h3 className="m-0"><Link className="title" href={`/sharing/${o.id}`}>{o.ingredient?.name_vi ?? o.ingredient_id}</Link></h3>
                    <div className="offer-facts">
                      <span className="mono">{fmtAmount(o.amount_g)}</span>
                      <strong className="mono">{offerPrice(o)}</strong>
                    </div>
                    <div className="small muted">
                      {HANDOVER[o.handover]}
                      {o.expires_on && <> · HSD {new Date(o.expires_on + 'T00:00:00Z').toLocaleDateString('vi-VN', { timeZone: 'UTC' })}</>}
                    </div>
                    <div className="offer-foot small">
                      <span className="muted">{o.author?.display_name ?? 'Thành viên'}<TrustBadge t={trust.get(o.user_id)} /> · {fmtTime(o.created_at)}</span>
                      {c?.pending ? <span className="muted">{c.pending} người hỏi</span> : null}
                    </div>
                  </li>
                )
              })}
            </ul>
          </>
        )}

        {user && (mine.length > 0 || myReqs.length > 0) && (
          <section className="detail-section" aria-labelledby="cua-toi">
            <div className="section-head"><h2 id="cua-toi">Của tôi</h2></div>
            {mine.length > 0 && (
              <div className="table-wrap data-table mb-m">
                <table>
                  <thead><tr><th>Tin đã đăng</th><th>Tỉnh</th><th>Trạng thái</th><th className="num">Yêu cầu chờ</th></tr></thead>
                  <tbody>
                    {mine.map((o) => (
                      <tr key={o.id}>
                        <td><Link className="row-title" href={`/sharing/${o.id}`}>{OFFER_KIND[o.kind]} {o.ingredient?.name_vi}</Link><div className="row-sub">{fmtAmount(o.amount_g)} · {offerPrice(o)}</div></td>
                        <td className="small">{provName.get(o.province)}</td>
                        <td><span className={`chip${o.status === 'hidden' ? ' danger' : o.status === 'open' ? ' mint' : ''}`}>{OFFER_STATUS[o.status]}</span></td>
                        <td className="num">{counts.get(o.id)?.pending ?? 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {myReqs.length > 0 && (
              <ul className="tight-list small">
                {myReqs.map((r) => (
                  <li key={r.id}>
                    Bạn hỏi nhận <Link href={`/sharing/${r.offer_id}`}>{r.offer?.ingredient?.name_vi ?? `tin #${r.offer_id}`}</Link>: <strong>{REQUEST_STATUS[r.status]}</strong> <span className="muted">· {fmtTime(r.created_at)}</span>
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
            <AreaPicker provinces={provinces} current={area} back="/sharing" />
            <p className="small muted m-0 mt-s">Chỉ bạn thấy khu vực này. Dùng để ưu tiên tin và cửa hàng gần bạn.</p>
          </div>
        )}
        <div className="card panel" id="dang-tin">
          <h2 className="aside-title"><Icon name="add_circle" /> Đăng tin</h2>
          {user ? (
            <form action={createOffer} className="stack">
              <label className="field">
                <span>Nguyên liệu</span>
                <IngredientField name="ingredient_id" required defaultId={presetIng} defaultName={ingName.get(presetIng)} />
              </label>
              <fieldset className="kind-pick">
                <legend className="small">Hình thức</legend>
                {Object.entries(OFFER_KIND).map(([k, v]) => (
                  <label key={k} className="check-line">
                    <input type="radio" name="kind" value={k} defaultChecked={k === 'share'} required />
                    <span><strong>{v}</strong> <span className="muted small">{OFFER_KIND_HINT[k]}</span></span>
                  </label>
                ))}
              </fieldset>
              <div className="form-row">
                <label className="field"><span>Lượng (g)</span><input name="amount_g" inputMode="decimal" required placeholder="50" /></label>
                <label className="field"><span>Giá (đồng)</span><input name="price_vnd" inputMode="numeric" placeholder="Chỉ khi chia lẻ" /></label>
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
              <div className="form-row">
                <label className="field">
                  <span>Giao nhận</span>
                  <select name="handover" defaultValue="both">{Object.entries(HANDOVER).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                </label>
                <label className="field"><span>Hạn dùng</span><input type="date" name="expires_on" /></label>
              </div>
              <label className="field"><span>Ghi chú</span><textarea name="note" rows={3} maxLength={500} placeholder="Hãng, số lô, chiết vào chai gì, mở nắp từ khi nào…" /></label>
              <label className="check-line small">
                <input type="checkbox" name="agree" required />
                <span>Nguyên liệu còn hạn, rõ nguồn gốc; tôi chiết vào chai sạch, dán nhãn tên INCI và hạn dùng.</span>
              </label>
              <p className="small muted m-0">Đừng ghi số điện thoại trong tin. Người muốn nhận sẽ gửi yêu cầu kèm cách liên hệ, chỉ bạn thấy.</p>
              <button className="btn pill block" type="submit">Đăng tin</button>
            </form>
          ) : (
            <p className="small"><Link href="/login?next=/sharing%23dang-tin">Đăng nhập</Link> để đăng tin hoặc gửi yêu cầu nhận.</p>
          )}
        </div>
        <div className="card panel tonal small">
          <h2 className="aside-title"><Icon name="warning" /> Lưu ý an toàn</h2>
          <ul className="tight-list m-0">
            <li>Chỉ nhận nguyên liệu có nhãn tên, hạn dùng và còn kín.</li>
            <li>Không chia lẻ chất bảo quản hay hoạt chất mạnh khi không rõ nồng độ.</li>
            <li>“Chia lẻ” là bán lại theo giá gốc giữa thành viên, không phải kinh doanh.</li>
            <li>Gặp ở nơi công cộng; không chuyển tiền trước cho người lạ.</li>
          </ul>
        </div>
        <p className="small muted">Không thấy nguyên liệu bạn cần? <Link href="/sharing/wanted#dang-tin">Đăng tin cần</Link>, người gần bạn có sẵn sẽ được báo.</p>
        {market.suppliers && <p className="small muted">Cần lượng lớn hoặc hoá đơn? Xem <Link href="/suppliers">danh bạ cửa hàng</Link>.</p>}
      </aside>
    </div>
  )
}
