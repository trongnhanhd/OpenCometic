import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import Icon from '@/components/Icon'
import { formatVnd } from '@/lib/labels'
import { loadProvinces } from '@/lib/sharing'
import { LISTING_SELECT, SUPPLIER_SELECT, fmtGram, host, isStale, lastDays, listingVndPerG, per100g, type Listing, type Supplier } from '@/lib/suppliers'
import { deleteListing, saveListing, unlinkPartner, updatePartnerProfile } from '../../partner-actions'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Quản lý cửa hàng', robots: { index: false } }

type Click = { listing_id: number; day: string; clicks: number }

export default async function ManageSupplierPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^\d{1,18}$/.test(id)) notFound()
  const { supabase, user, isStaff, isPremium } = await getViewer()
  if (!user) redirect(`/login?next=/suppliers/${id}/quan-ly`)
  const { data } = await supabase.from('suppliers').select(SUPPLIER_SELECT).eq('id', id).maybeSingle()
  const s = data as Supplier | null
  if (!s) notFound()
  const isOwner = s.owner_id === user.id
  if (!isOwner && !isStaff) {
    return (
      <article>
        <header className="page-head"><h1>Quản lý cửa hàng</h1></header>
        <p>Trang này dành cho chủ cửa hàng liên kết. <Link href={`/suppliers/lien-ket?ch=${s.id}`}>Gửi yêu cầu liên kết</Link> nếu bạn là chủ “{s.name}”.</p>
      </article>
    )
  }
  const since = lastDays(30)[0]
  const [{ data: listRows }, { data: clickRows }, { data: ingRows }, provinces] = await Promise.all([
    supabase.from('supplier_listings').select(`${LISTING_SELECT}, ingredient:ingredients(name_vi, inci_name)`).eq('supplier_id', s.id).order('ingredient_id').order('pack_g'),
    supabase.from('supplier_clicks').select('listing_id, day, clicks').eq('supplier_id', s.id).gte('day', since),
    supabase.from('ingredients').select('id, name_vi, inci_name').order('name_vi').limit(1000),
    loadProvinces(supabase),
  ])
  const listings = ((listRows ?? []) as unknown as (Listing & { ingredient: { name_vi: string; inci_name: string } | null })[])
    .sort((a, b) => (a.ingredient?.name_vi ?? '').localeCompare(b.ingredient?.name_vi ?? '', 'vi') || Number(a.pack_g) - Number(b.pack_g))
  const clicks = (clickRows ?? []) as Click[]
  const totalClicks = clicks.reduce((n, c) => n + c.clicks, 0)
  const siteClicks = clicks.filter((c) => c.listing_id === 0).reduce((n, c) => n + c.clicks, 0)
  const clicksOf = new Map<number, number>()
  for (const c of clicks) clicksOf.set(c.listing_id, (clicksOf.get(c.listing_id) ?? 0) + c.clicks)
  const stale = listings.filter((l) => isStale(l.updated_at)).length
  const ings = (ingRows ?? []) as { id: string; name_vi: string; inci_name: string }[]
  // Lượt bấm 14 ngày gần nhất để vẽ cột
  const days = lastDays(14)
  const perDay = new Map<string, number>()
  for (const c of clicks) perDay.set(c.day, (perDay.get(c.day) ?? 0) + c.clicks)
  const maxDay = Math.max(1, ...days.map((d) => perDay.get(d) ?? 0))

  return (
    <div className="layout-side">
      <article>
        <nav className="crumbs small" aria-label="Đường dẫn">
          <Link href="/suppliers">Nơi mua nguyên liệu</Link><span aria-hidden="true">/</span><Link href={`/suppliers/${s.id}`}>{s.name}</Link><span aria-hidden="true">/</span><span>Quản lý</span>
        </nav>
        <header className="page-head">
          <h1>Quản lý cửa hàng</h1>
          <p className="lead">{s.name}{s.url ? <> · {host(s.url)}</> : null}{!isOwner && <> · <span className="chip">Bạn đang xem với quyền ban quản trị</span></>}</p>
        </header>
        <Flash />
        {!s.owner_id && <p className="status-card small"><Icon name="warning" /><span>Cửa hàng này chưa có chủ liên kết.</span></p>}
        {isOwner && !isPremium && (
          <p className="status-card small">
            <Icon name="warning" />
            <span>Gói Pro của bạn đã hết hạn: huy hiệu, bảng giá niêm yết và việc đếm lượt bấm đang tạm ẩn, bạn chưa sửa được thông tin. <Link href="/nang-cap#goi">Gia hạn Pro</Link> để hiện lại, dữ liệu vẫn được giữ.</span>
          </p>
        )}

        <dl className="hero-stats">
          <div><dt>Lượt bấm 30 ngày</dt><dd>{totalClicks}</dd></div>
          <div><dt>Bấm vào website</dt><dd>{siteClicks}</dd></div>
          <div><dt>Dòng giá niêm yết</dt><dd>{listings.length}</dd></div>
          <div><dt>Cần cập nhật</dt><dd>{stale}</dd></div>
        </dl>

        <section className="detail-section">
          <div className="section-head"><h2 id="thong-ke">Lượt bấm 14 ngày</h2></div>
          <div className="click-bars" role="img" aria-label={`Lượt bấm 14 ngày gần nhất, tổng ${days.reduce((n, d) => n + (perDay.get(d) ?? 0), 0)}`}>
            {days.map((d) => {
              const n = perDay.get(d) ?? 0
              return (
                <div key={d} className="click-bar" title={`${new Date(d + 'T00:00:00Z').toLocaleDateString('vi-VN', { timeZone: 'UTC' })}: ${n} lượt`}>
                  <span style={{ height: `${Math.round((n / maxDay) * 100)}%` }} />
                  <small>{Number(d.slice(8))}</small>
                </div>
              )
            })}
          </div>
          <p className="small muted">Đếm khi khách bấm “Mua” hoặc link website trên OpenCosmetic. Không đếm lượt bấm của bạn và ban quản trị, không lưu ai bấm.</p>
        </section>

        <section className="detail-section">
          <div className="section-head"><h2 id="bang-gia">Bảng giá niêm yết</h2><span className="count-pill">{listings.length}</span></div>
          {listings.length === 0 && <p className="muted">Chưa có dòng giá nào. Thêm nguyên liệu đầu tiên ở khung bên dưới.</p>}
          {listings.length > 0 && (
            <div className="table-wrap data-table">
              <table className="price-table">
                <thead><tr><th>Nguyên liệu</th><th className="num">Gói</th><th className="num">Giá / 100 g</th><th className="num">Bấm</th><th><span className="sr-only">Thao tác</span></th></tr></thead>
                <tbody>
                  {listings.map((l) => (
                    <tr key={l.id} className={l.status === 'hidden' ? 'hidden-item' : undefined}>
                      <td>
                        <Link className="row-title" href={`/ingredients/${l.ingredient_id}#noi-mua`}>{l.ingredient?.name_vi ?? l.ingredient_id}</Link>
                        <div className="row-sub">
                          {l.title ?? l.ingredient?.inci_name}
                          {!l.in_stock && <span className="chip small-chip ml-s">Hết hàng</span>}
                          {l.status === 'hidden' && <span className="chip danger small-chip ml-s">Ban quản trị đã ẩn</span>}
                          {isStale(l.updated_at) && <span className="chip small-chip ml-s">Hơn 90 ngày chưa cập nhật</span>}
                        </div>
                      </td>
                      <td className="num"><span className="mono-num">{formatVnd(l.price_vnd)}</span><div className="row-sub">{fmtGram(l.pack_g)}</div></td>
                      <td className="num mono-num">{per100g(listingVndPerG(l))}</td>
                      <td className="num mono-num">{clicksOf.get(l.id) ?? 0}</td>
                      <td className="price-actions"><div className="price-actions-inner">
                        <details className="price-pop">
                          <summary className="btn secondary pill small-btn">Sửa</summary>
                          <ListingForm supplierId={s.id} listing={l} />
                        </details>
                        <form action={deleteListing} className="inline">
                          <input type="hidden" name="supplier_id" value={s.id} />
                          <input type="hidden" name="listing_id" value={l.id} />
                          <button className="icon-btn small" type="submit" aria-label={`Xoá giá ${l.ingredient?.name_vi ?? ''} ${fmtGram(l.pack_g)}`} title="Xoá dòng giá"><Icon name="delete" /></button>
                        </form>
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="card panel mt-s">
            <h3 className="aside-title"><Icon name="add_circle" /> Thêm dòng giá</h3>
            <ListingForm supplierId={s.id} ingredients={ings} />
          </div>
          <p className="small muted">
            Mỗi cỡ gói một dòng. Link sản phẩm phải thuộc {s.url ? host(s.url) : 'website của cửa hàng'} hoặc Shopee, Lazada, Tiki, Sendo, TikTok Shop.
            Lưu lại một dòng (kể cả không đổi giá) là xác nhận giá còn đúng.
          </p>
        </section>
      </article>

      <aside className="side-panel">
        <form action={updatePartnerProfile} className="card panel review-form" id="thong-tin">
          <h3 className="aside-title"><Icon name="edit" /> Thông tin cửa hàng</h3>
          <input type="hidden" name="supplier_id" value={s.id} />
          <label className="field"><span>Tên cửa hàng</span><input name="name" required minLength={2} maxLength={120} defaultValue={s.name} /></label>
          <label className="field"><span>Tỉnh, thành phố</span>
            <select name="province" defaultValue={s.province ?? ''}>
              <option value="">Chỉ bán online</option>
              {provinces.map((p) => <option key={p.code} value={p.code}>{p.name_vi}</option>)}
            </select>
          </label>
          <label className="field"><span>Địa chỉ ngắn</span><input name="city" maxLength={60} defaultValue={s.city ?? ''} /></label>
          <label className="field"><span>Liên hệ công khai</span><input name="contact" maxLength={120} defaultValue={s.contact ?? ''} placeholder="Hotline, Zalo, email bán hàng" /></label>
          <label className="field"><span>Giới thiệu</span><textarea name="description" rows={4} maxLength={1000} defaultValue={s.description ?? ''} /></label>
          <label className="small"><input type="checkbox" name="ships_nationwide" defaultChecked={s.ships_nationwide} /> Giao hàng toàn quốc</label>
          <label className="small"><input type="checkbox" name="offers_coa" defaultChecked={!!s.offers_coa} /> Cung cấp COA (phiếu kiểm nghiệm) khi khách hỏi</label>
          <button className="btn pill" type="submit" disabled={!isOwner || !isPremium}>Lưu thông tin</button>
          <p className="small muted m-0">Muốn đổi website? Báo ban quản trị qua <Link href="/reports">trang Báo cáo</Link>, vì website là căn cứ xác minh.</p>
        </form>

        <div className="card panel tonal small">
          <h3 className="aside-title"><Icon name="verified" /> Liên kết từ {s.partner_since ? new Date(s.partner_since).toLocaleDateString('vi-VN') : '–'}</h3>
          <p>Báo giá và đánh giá của cộng đồng vẫn độc lập với bảng giá của bạn. Thứ tự hiển thị không phụ thuộc vào việc liên kết.</p>
          {s.owner_id && (
            <form action={unlinkPartner} className="stack">
              <input type="hidden" name="supplier_id" value={s.id} />
              {!isOwner && <label className="field"><span>Lý do gỡ (bắt buộc)</span><input name="note" maxLength={1000} required /></label>}
              <button className="btn secondary pill danger-btn" type="submit">{isOwner ? 'Thôi liên kết' : 'Gỡ liên kết'}</button>
              <span className="muted">Bảng giá niêm yết sẽ bị xoá.</span>
            </form>
          )}
        </div>
      </aside>
    </div>
  )
}

function ListingForm({ supplierId, listing, ingredients }: { supplierId: number; listing?: Listing; ingredients?: { id: string; name_vi: string; inci_name: string }[] }) {
  return (
    <form action={saveListing} className={listing ? 'card pop-form price-form' : 'stack'}>
      <input type="hidden" name="supplier_id" value={supplierId} />
      {listing ? (
        <>
          <input type="hidden" name="listing_id" value={listing.id} />
          <input type="hidden" name="ingredient_id" value={listing.ingredient_id} />
        </>
      ) : (
        <label className="field"><span>Nguyên liệu *</span>
          <select name="ingredient_id" required defaultValue="">
            <option value="" disabled>Chọn nguyên liệu…</option>
            {(ingredients ?? []).map((o) => <option key={o.id} value={o.id}>{o.name_vi} ({o.inci_name})</option>)}
          </select>
        </label>
      )}
      <label className="field"><span>Tên sản phẩm trên cửa hàng</span><input name="title" maxLength={160} defaultValue={listing?.title ?? ''} placeholder="Tuỳ chọn" /></label>
      <div className="form-row">
        <label className="field"><span>Giá gói (đ) *</span><input name="price_vnd" inputMode="numeric" required defaultValue={listing?.price_vnd ?? ''} placeholder="85000" /></label>
        <label className="field"><span>Khối lượng gói (g) *</span><input name="pack_g" inputMode="decimal" required defaultValue={listing ? Number(listing.pack_g) : ''} placeholder="100" /></label>
      </div>
      <label className="field"><span>Link sản phẩm</span><input name="product_url" type="url" pattern="https://.*" maxLength={500} defaultValue={listing?.product_url ?? ''} placeholder="https://…" /></label>
      <label className="field"><span>Ghi chú</span><input name="note" maxLength={200} defaultValue={listing?.note ?? ''} placeholder="Xuất xứ, hãng, có COA…" /></label>
      <label className="small"><input type="checkbox" name="in_stock" defaultChecked={listing ? listing.in_stock : true} /> Còn hàng</label>
      <button className="btn pill small-btn" type="submit">{listing ? 'Lưu' : 'Thêm dòng giá'}</button>
    </form>
  )
}
