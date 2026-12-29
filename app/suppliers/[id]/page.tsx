import type { Metadata } from 'next'
import { IngredientField } from '@/components/IngredientPick'
import Link from '@/components/Link'
import { notFound } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import RulesGate from '@/components/RulesGate'
import Icon from '@/components/Icon'
import UserLink from '@/components/UserLink'
import { fmtTime, initials } from '@/lib/forum'
import { stars } from '@/lib/ingredients'
import { LISTING_SELECT, PRICE_STAT_SELECT, SUPPLIER_SELECT, SUPPLIER_STATUS, cheapestByIngredient, fmtDay, fmtGram, goHref, host, isStale, loadActivePartners, listingVndPerG, per100g, type Listing, type PriceStat, type Supplier } from '@/lib/suppliers'
import { formatVnd } from '@/lib/labels'
import { addSupplierIngredient, deleteSupplierPrice, deleteSupplierReview, hideSupplierPrice, hideSupplierReview, moderateSupplier, removeSupplierIngredient, saveSupplierPrice, saveSupplierReview } from '../actions'
import ShopOffers from '@/components/ShopOffers'
import { loadOffers } from '@/lib/shops'
import { hideListing } from '../partner-actions'

export const dynamic = 'force-dynamic'

type Params = { id: string }

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { id } = await params
  const { supabase } = await getViewer()
  const { data } = /^\d{1,18}$/.test(id) ? await supabase.from('suppliers').select('name, status, description').eq('id', id).maybeSingle() : { data: null }
  if (!data) return { title: 'Không tìm thấy' }
  return {
    title: `${data.name}: nơi mua nguyên liệu`,
    description: data.description ?? undefined,
    alternates: { canonical: `/suppliers/${id}` },
    robots: data.status === 'visible' ? undefined : { index: false },
  }
}

type Review = { user_id: string; stars: number; body: string | null; status: string; updated_at: string; author: { display_name: string } | null }

export default async function SupplierPage({ params }: { params: Promise<Params> }) {
  const { id } = await params
  if (!/^\d{1,18}$/.test(id)) notFound()
  const { supabase, user, isStaff, agreed } = await getViewer()
  const { data } = await supabase.from('suppliers').select(SUPPLIER_SELECT).eq('id', id).maybeSingle()
  const s = data as Supplier | null
  if (!s) notFound()
  const partner = (await loadActivePartners(supabase, [s.id])).has(s.id)
  const [{ data: ingRows }, { data: reviewRows }, { data: statRows }, { data: priceRows }, { data: listingRows }] = await Promise.all([
    supabase.from('supplier_ingredients').select('ingredient_id, added_by, ingredient:ingredients(name_vi, inci_name)').eq('supplier_id', s.id),
    supabase.from('supplier_reviews').select('user_id, stars, body, status, updated_at, author:profiles(display_name)').eq('supplier_id', s.id).order('updated_at', { ascending: false }),
    supabase.from('supplier_price_stats').select(PRICE_STAT_SELECT).eq('supplier_id', s.id),
    user ? supabase.from('supplier_prices').select('ingredient_id, user_id, price_vnd, pack_g, note, status, reported_on').eq('supplier_id', s.id) : Promise.resolve({ data: [] }),
    partner ? supabase.from('supplier_listings').select(`${LISTING_SELECT}, ingredient:ingredients(name_vi, inci_name)`).eq('supplier_id', s.id) : Promise.resolve({ data: [] }),
  ])
  const offers = partner && s.owner_id ? (await loadOffers(supabase, s.owner_id)).filter((o) => o.channel === 'kits' || o.supplier_id === s.id) : []
  const listings = ((listingRows ?? []) as unknown as (Listing & { ingredient: { name_vi: string; inci_name: string } | null })[])
    .sort((a, b) => (a.ingredient?.name_vi ?? '').localeCompare(b.ingredient?.name_vi ?? '', 'vi') || Number(a.pack_g) - Number(b.pack_g))
  const statOf = new Map(((statRows ?? []) as PriceStat[]).map((x) => [x.ingredient_id, x]))
  const pricedIds = [...statOf.keys()]
  const { data: otherRows } = pricedIds.length ? await supabase.from('supplier_price_stats').select(PRICE_STAT_SELECT).in('ingredient_id', pricedIds) : { data: [] }
  const others = (otherRows ?? []) as PriceStat[]
  const bestOf = cheapestByIngredient(others)
  const shopsPricing = new Map<string, number>()
  for (const o of others) shopsPricing.set(o.ingredient_id, (shopsPricing.get(o.ingredient_id) ?? 0) + 1)
  const vsBest = (ingId: string) => {
    const st = statOf.get(ingId)
    const b = bestOf.get(ingId)
    if (!st || !b || (shopsPricing.get(ingId) ?? 0) < 2) return null
    return Math.round((Number(st.median_vnd_per_g) / b.vndPerG - 1) * 100)
  }
  const cheapestHere = pricedIds.filter((x) => vsBest(x) === 0).length
  type PriceRow = { ingredient_id: string; user_id: string; price_vnd: number; pack_g: number; note: string | null; status: string; reported_on: string }
  const prices = (priceRows ?? []) as PriceRow[]
  const myPrice = new Map(prices.filter((p) => p.user_id === user?.id).map((p) => [p.ingredient_id, p]))
  const ings = ((ingRows ?? []) as unknown as { ingredient_id: string; added_by: string | null; ingredient: { name_vi: string; inci_name: string } | null }[])
    .sort((a, b) => (a.ingredient?.name_vi ?? '').localeCompare(b.ingredient?.name_vi ?? '', 'vi'))
  const reviews = (reviewRows ?? []) as unknown as Review[]
  const visible = reviews.filter((r) => r.status === 'visible')
  const avgStars = visible.length ? visible.reduce((n, r) => n + r.stars, 0) / visible.length : null
  const mine = reviews.find((r) => r.user_id === user?.id)
  const listed = new Set(ings.map((i) => i.ingredient_id))
  const isOwner = !!user && s.created_by === user.id
  const isPartnerOwner = !!user && s.owner_id === user.id
  const { data: gbRows } = s.status === 'visible'
    ? await supabase.from('group_buys').select('id, ingredient_id, pack_g, pack_price_vnd, shipping_vnd, deadline, province, ingredient:ingredients(name_vi)').eq('supplier_id', s.id).eq('status', 'open').order('deadline').limit(20)
    : { data: [] }
  const gbs = (gbRows ?? []) as unknown as { id: number; ingredient_id: string; pack_g: number; pack_price_vnd: number; shipping_vnd: number; deadline: string; province: string; ingredient: { name_vi: string } | null }[]
  const { data: provRow } = s.province ? await supabase.from('vn_provinces').select('name_vi').eq('code', s.province).maybeSingle() : { data: null }
  const provinceName = (provRow?.name_vi as string | undefined) ?? null

  const canReview = !!user && s.status === 'visible' && !isOwner && !isPartnerOwner && mine?.status !== 'hidden'

  return (
    <div className="layout-side">
      <article>
        <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/suppliers">Nơi mua nguyên liệu</Link><span aria-hidden="true">/</span><span>{s.name}</span></nav>
        <Flash />
        <header className="supplier-hero">
          <span className="supplier-icon" aria-hidden="true"><Icon name="storefront" /></span>
          <div className="supplier-hero-main">
            <div className="chips">
              {(provinceName || s.city) && <span className="chip">{provinceName ?? s.city}</span>}
              {partner && <span className="chip partner-chip"><Icon name="verified" fill /> Cửa hàng liên kết</span>}
              {s.ships_nationwide && <span className="chip mint">Giao toàn quốc</span>}
              {partner && s.offers_coa && <span className="chip">Có COA</span>}
              {s.status !== 'visible' && <span className="chip danger">{SUPPLIER_STATUS[s.status]}</span>}
            </div>
            <h1>{s.name}</h1>
            {s.description && <p className="lead prewrap">{s.description}</p>}
          </div>
        </header>
        <dl className="hero-stats">
          <div><dt>Điểm trung bình</dt><dd>{avgStars != null ? <>{avgStars.toFixed(1)} <small className="stars">{stars(avgStars)}</small></> : '–'}</dd></div>
          <div><dt>Đánh giá</dt><dd>{visible.length}</dd></div>
          <div><dt>Nguyên liệu có bán</dt><dd>{ings.length}</dd></div>
          <div><dt>Rẻ nhất cho</dt><dd>{cheapestHere}<small> món</small></dd></div>
        </dl>

        {offers.length > 0 && (
          <section className="detail-section">
            <div className="section-head"><h2 id="khuyen-mai">Khuyến mãi</h2><span className="count-pill">{offers.length}</span></div>
            <ShopOffers offers={offers} showChannel />
            {offers.some((o) => o.channel === 'kits') && <p className="small"><Link href={`/kits?ch=${s.owner_id}`}>Xem bộ kit của cửa hàng</Link></p>}
          </section>
        )}

        {partner && (listings.length > 0 || isPartnerOwner) && (
          <section className="detail-section">
            <div className="section-head">
              <h2 id="bang-gia">Bảng giá niêm yết</h2>
              <span className="count-pill">{listings.length}</span>
              {isPartnerOwner && <Link className="btn secondary pill small-btn" href={`/suppliers/${s.id}/quan-ly#bang-gia`}><Icon name="edit" /> Cập nhật</Link>}
            </div>
            {listings.length === 0 ? (
              <p className="muted small">Bạn chưa đăng dòng giá nào. <Link href={`/suppliers/${s.id}/quan-ly#bang-gia`}>Thêm bảng giá</Link>.</p>
            ) : (
              <div className="table-wrap data-table">
                <table className="price-table">
                  <thead><tr><th>Nguyên liệu</th><th className="num">Gói</th><th className="num">Giá / 100 g</th><th><span className="sr-only">Mua</span></th></tr></thead>
                  <tbody>
                    {listings.map((l) => (
                      <tr key={l.id} className={l.status === 'hidden' ? 'hidden-item' : undefined}>
                        <td>
                          <Link className="row-title" href={`/ingredients/${l.ingredient_id}#noi-mua`}>{l.ingredient?.name_vi ?? l.ingredient_id}</Link>
                          <div className="row-sub">
                            {l.title ?? l.ingredient?.inci_name}{l.note && <> · {l.note}</>}
                            {!l.in_stock && <span className="chip small-chip ml-s">Hết hàng</span>}
                            {isStale(l.updated_at) && <span className="chip small-chip ml-s">Có thể đã cũ</span>}
                            {l.status === 'hidden' && <span className="chip danger small-chip ml-s">Đã ẩn</span>}
                          </div>
                        </td>
                        <td className="num"><span className="mono-num">{formatVnd(l.price_vnd)}</span><div className="row-sub">{fmtGram(l.pack_g)}</div></td>
                        <td className="num mono-num per-100">{per100g(listingVndPerG(l))}</td>
                        <td className="price-actions"><div className="price-actions-inner">
                          {l.product_url && l.in_stock && <a className="btn pill small-btn" href={goHref(s.id, l.id)} rel="nofollow noopener" target="_blank"><Icon name="shopping_cart" /> Mua</a>}
                          {isStaff && (
                            <form action={hideListing} className="inline">
                              <input type="hidden" name="supplier_id" value={s.id} />
                              <input type="hidden" name="listing_id" value={l.id} />
                              <button className="linkish small" type="submit" name="status" value={l.status === 'hidden' ? 'visible' : 'hidden'}>{l.status === 'hidden' ? 'Hiện lại' : 'Ẩn'}</button>
                            </form>
                          )}
                        </div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="small muted">Giá do cửa hàng tự niêm yết, cập nhật lần cuối {listings.length ? new Date(Math.max(...listings.map((l) => new Date(l.updated_at).getTime()))).toLocaleDateString('vi-VN') : '–'}. Báo giá của cộng đồng ở bảng dưới là nguồn độc lập để đối chiếu.</p>
          </section>
        )}

        <section className="detail-section">
          <div className="section-head"><h2 id="nguyen-lieu">Nguyên liệu có bán</h2><span className="count-pill">{ings.length}</span></div>
          {ings.length === 0 && <p className="muted">Chưa ai ghi nguyên liệu cho cửa hàng này.</p>}
          {ings.length > 0 && (
            <div className="table-wrap data-table">
              <table className="price-table">
                <thead><tr><th>Nguyên liệu</th><th className="num">Giá / 100 g</th><th className="num">Gói gần nhất</th><th>Cập nhật</th><th><span className="sr-only">Thao tác</span></th></tr></thead>
                <tbody>
                  {ings.map((i) => {
                    const st = statOf.get(i.ingredient_id)
                    const mineP = myPrice.get(i.ingredient_id)
                    const staffRows = isStaff ? prices.filter((p) => p.ingredient_id === i.ingredient_id) : []
                    return (
                      <tr key={i.ingredient_id}>
                        <td>
                          <Link className="row-title" href={`/ingredients/${i.ingredient_id}`}>{i.ingredient?.name_vi ?? i.ingredient_id}</Link>
                          <div className="row-sub">{i.ingredient?.inci_name}</div>
                        </td>
                        <td className="num">
                          {st ? (
                            <>
                              <strong className="mono-num">{per100g(st.median_vnd_per_g)}</strong>
                              <div className="row-sub">{st.reports} báo giá{st.reports > 1 && <>, thấp nhất {per100g(st.min_vnd_per_g)}</>}</div>
                              {(() => {
                                const d = vsBest(i.ingredient_id)
                                if (d == null) return null
                                return d === 0
                                  ? <span className="chip mint small-chip">Rẻ nhất</span>
                                  : <div className="row-sub price-up"><Link href={`/ingredients/${i.ingredient_id}#noi-mua`}>đắt hơn nơi rẻ nhất {d}%</Link></div>
                              })()}
                            </>
                          ) : <span className="muted">Chưa có giá</span>}
                        </td>
                        <td className="num">{st ? <><span className="mono-num">{formatVnd(st.last_price_vnd)}</span><div className="row-sub">{fmtGram(st.last_pack_g)}</div></> : '–'}</td>
                        <td className="muted small">{st ? fmtDay(st.last_reported_on) : ''}</td>
                        <td className="price-actions"><div className="price-actions-inner">
                          {user && s.status === 'visible' && !isPartnerOwner && (
                            <details className="price-pop">
                              <summary className="btn secondary pill small-btn">{mineP ? 'Sửa giá' : 'Báo giá'}</summary>
                              <form action={saveSupplierPrice} className="card pop-form price-form">
                                <input type="hidden" name="supplier_id" value={s.id} />
                                <input type="hidden" name="ingredient_id" value={i.ingredient_id} />
                                <div className="form-row">
                                  <label className="field"><span>Giá gói (đ)</span><input name="price_vnd" inputMode="numeric" required defaultValue={mineP?.price_vnd ?? ''} placeholder="ví dụ 85000" /></label>
                                  <label className="field"><span>Khối lượng gói (g)</span><input name="pack_g" inputMode="decimal" required defaultValue={mineP?.pack_g ?? ''} placeholder="ví dụ 100" /></label>
                                </div>
                                <label className="field"><span>Ghi chú <span className="muted">(tuỳ chọn)</span></span><input name="note" maxLength={200} defaultValue={mineP?.note ?? ''} placeholder="Loại, xuất xứ, có COA không…" /></label>
                                <div className="form-foot">
                                  {mineP && <button className="btn secondary pill small-btn danger-btn" type="submit" formAction={deleteSupplierPrice}>Xoá giá của tôi</button>}
                                  <button className="btn pill small-btn" type="submit">Lưu giá</button>
                                </div>
                                <p className="small muted m-0">Giá bạn thấy gần đây. Mỗi người một giá cho mỗi nguyên liệu, báo lại sẽ thay bản cũ.</p>
                              </form>
                            </details>
                          )}
                          {user && (i.added_by === user.id || isStaff) && (
                            <form action={removeSupplierIngredient} className="inline">
                              <input type="hidden" name="supplier_id" value={s.id} />
                              <input type="hidden" name="ingredient_id" value={i.ingredient_id} />
                              <button className="icon-btn small" type="submit" aria-label={`Gỡ ${i.ingredient?.name_vi ?? ''} khỏi cửa hàng`} title="Gỡ khỏi cửa hàng"><Icon name="delete" /></button>
                            </form>
                          )}
                          {staffRows.length > 0 && (
                            <details className="price-pop">
                              <summary className="small linkish">{staffRows.length} báo giá</summary>
                              <ul className="card pop-form staff-prices small">
                                {staffRows.map((p) => (
                                  <li key={p.user_id}>
                                    <span className="mono-num">{formatVnd(p.price_vnd)} / {fmtGram(p.pack_g)}</span> · <UserLink id={p.user_id} name={null} /> · {fmtDay(p.reported_on)}
                                    {p.status === 'hidden' && <span className="chip danger ml-s">Đã ẩn</span>}
                                    <form action={hideSupplierPrice} className="inline">
                                      <input type="hidden" name="supplier_id" value={s.id} />
                                      <input type="hidden" name="ingredient_id" value={i.ingredient_id} />
                                      <input type="hidden" name="user_id" value={p.user_id} />
                                      {' '}<button className="linkish" type="submit" name="status" value={p.status === 'hidden' ? 'visible' : 'hidden'}>{p.status === 'hidden' ? 'Hiện lại' : 'Ẩn'}</button>
                                    </form>
                                  </li>
                                ))}
                              </ul>
                            </details>
                          )}
                        </div></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
          <p className="small muted">Giá do thành viên báo, tính trung vị trên các báo giá trong 12 tháng qua. Giá thực tế có thể đã đổi.</p>
          {user && s.status === 'visible' && (
            <form action={addSupplierIngredient} className="inline-add">
              <input type="hidden" name="supplier_id" value={s.id} />
              <IngredientField name="ingredient_id" required exclude={[...listed]} placeholder="Gõ tên nguyên liệu cửa hàng có bán" />
              <button className="btn secondary pill" type="submit"><Icon name="add_circle" /> Thêm</button>
            </form>
          )}
        </section>

        {s.status === 'visible' && (
          <section className="detail-section">
            <div className="section-head"><h2 id="mua-chung">Mua chung từ cửa hàng này</h2>{gbs.length > 0 && <span className="count-pill">{gbs.length}</span>}</div>
            {gbs.length === 0 ? (
              <p className="small muted">Chưa có đợt mua chung nào đang mở. Gói lớn thường rẻ hơn mỗi gam: <Link href={`/group-buys?ncc=${s.id}#mo-dot`}>rủ thành viên mua chung</Link>.</p>
            ) : (
              <>
                <ul className="share-list">
                  {gbs.map((g) => (
                    <li key={g.id}>
                      <Link href={`/group-buys/${g.id}`}>
                        <strong>{g.ingredient?.name_vi ?? g.ingredient_id}</strong>
                        <span className="mono">{fmtGram(g.pack_g)} · {formatVnd(g.pack_price_vnd)}</span>
                        <span className="mono">{per100g((g.pack_price_vnd + g.shipping_vnd) / Number(g.pack_g))} / 100 g</span>
                        <span className="small muted">chốt {new Date(g.deadline + 'T00:00:00Z').toLocaleDateString('vi-VN', { timeZone: 'UTC' })}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <p className="small"><Link href={`/group-buys?ncc=${s.id}&tinh=all`}>Xem tất cả</Link> · <Link href={`/group-buys?ncc=${s.id}#mo-dot`}>Mở đợt mới</Link></p>
              </>
            )}
          </section>
        )}

        <section className="detail-section">
          <div className="section-head"><h2 id="danh-gia">Đánh giá</h2><span className="count-pill">{reviews.length}</span></div>
          {reviews.length === 0 && (
            <div className="empty-state"><Icon name="thumb_up" /><p>Chưa có đánh giá. Bạn đã mua ở đây? Hãy chấm điểm giúp mọi người.</p></div>
          )}
          <ol className="reply-list">
            {reviews.map((r) => (
              <li key={r.user_id} className={`reply-card${r.status === 'hidden' ? ' hidden-item' : ''}`}>
                <span className="avatar" aria-hidden="true">{initials(r.author?.display_name)}</span>
                <div className="reply-main">
                  <div className="reply-meta small">
                    <UserLink id={r.user_id} name={r.author?.display_name} />
                    <span className="stars">{stars(r.stars)}</span>
                    <span className="muted">{fmtTime(r.updated_at)}</span>
                    {r.status === 'hidden' && <span className="chip danger">Đã ẩn</span>}
                  </div>
                  {r.body && <div className="reply-body prewrap">{r.body}</div>}
                  {isStaff && (
                    <form action={hideSupplierReview} className="reply-tools small">
                      <input type="hidden" name="supplier_id" value={s.id} />
                      <input type="hidden" name="user_id" value={r.user_id} />
                      <button className="linkish" type="submit" name="status" value={r.status === 'hidden' ? 'visible' : 'hidden'}>
                        {r.status === 'hidden' ? 'Hiện lại' : 'Ẩn'}
                      </button>
                    </form>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </section>
      </article>

      <aside className="side-panel">
        <div className="card panel">
          <h3 className="aside-title"><Icon name="storefront" /> Thông tin cửa hàng</h3>
          <dl className="kv">
            {(s.province || s.city) && <><dt>Khu vực</dt><dd>{[provinceName, s.city].filter(Boolean).join(' · ')}</dd></>}
            <dt>Giao hàng</dt><dd>{s.ships_nationwide ? 'Toàn quốc' : 'Hỏi cửa hàng'}</dd>
            {s.url && <><dt>Trang web</dt><dd><a href={partner ? goHref(s.id) : s.url} rel={partner ? 'nofollow noopener' : 'nofollow noopener ugc'} target="_blank">{host(s.url)}</a></dd></>}
            {partner && s.contact && <><dt>Liên hệ</dt><dd>{s.contact}</dd></>}
            {partner && <><dt>COA</dt><dd>{s.offers_coa ? 'Có, khi khách hỏi' : 'Chưa cam kết'}</dd></>}
          </dl>
          <p className="small muted mt-s">
            {partner ? 'Thông tin do chủ cửa hàng cập nhật và đã được xác minh. ' : 'Thông tin do cộng đồng đóng góp. '}Hãy hỏi COA và hạn dùng khi mua.
          </p>
        </div>

        {isPartnerOwner && (
          <div className="card panel tonal">
            <h3 className="aside-title"><Icon name="verified" /> Bạn là chủ cửa hàng này</h3>
            {partner
              ? <p className="small">Cập nhật thông tin, bảng giá niêm yết và xem lượt bấm.</p>
              : <p className="small">Gói Pro của bạn đã hết hạn nên huy hiệu và bảng giá đang tạm ẩn. <Link href="/nang-cap#goi">Gia hạn Pro</Link> để hiện lại.</p>}
            <Link className="btn pill block" href={`/suppliers/${s.id}/quan-ly`}>Trang quản lý</Link>
          </div>
        )}
        {isStaff && s.owner_id && !isPartnerOwner && (
          <p className="small"><Link href={`/suppliers/${s.id}/quan-ly`}>Xem trang quản lý của cửa hàng</Link></p>
        )}
        {!s.owner_id && s.status === 'visible' && (
          <div className="card panel small">
            <h3 className="aside-title"><Icon name="storefront" /> Bạn là chủ cửa hàng?</h3>
            <p className="m-0">Thành viên gói Pro liên kết cửa hàng để tự cập nhật thông tin, đăng bảng giá kèm link mua và xem lượt khách bấm sang. <Link href={`/suppliers/lien-ket?ch=${s.id}`}>Tìm hiểu và gửi yêu cầu</Link>.</p>
          </div>
        )}

        {canReview && !agreed && <RulesGate next={`/suppliers/${s.id}`} to="đánh giá cửa hàng" />}
        {canReview && agreed && (
          <form action={saveSupplierReview} className="card panel review-form">
            <h3 className="aside-title"><Icon name="thumb_up" /> {mine ? 'Sửa đánh giá của bạn' : 'Bạn đã mua ở đây?'}</h3>
            <input type="hidden" name="supplier_id" value={s.id} />
            <label className="field">
              <span>Số sao</span>
              <select name="stars" required defaultValue={mine?.stars ?? ''}>
                <option value="" disabled>Chọn số sao</option>
                {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{stars(n)} {n}</option>)}
              </select>
            </label>
            <label className="field">
              <span>Nhận xét</span>
              <textarea name="body" rows={4} maxLength={1000} defaultValue={mine?.body ?? ''} placeholder="Chất lượng hàng, đóng gói, thời gian giao, có COA không…" />
            </label>
            <div className="manage-grid">
              <button className="btn pill" type="submit">Lưu đánh giá</button>
              {mine && <button className="btn secondary pill danger-btn" type="submit" formAction={deleteSupplierReview}>Xoá đánh giá</button>}
            </div>
          </form>
        )}
        {!user && (
          <div className="card panel tonal">
            <p className="m-0"><Link href={`/login?next=/suppliers/${s.id}`}>Đăng nhập</Link> để thêm nguyên liệu hoặc đánh giá cửa hàng.</p>
          </div>
        )}

        {isStaff && (
          <form action={moderateSupplier} className="card panel review-form">
            <h3 className="aside-title"><Icon name="gavel" /> Kiểm duyệt</h3>
            <input type="hidden" name="id" value={s.id} />
            <input type="hidden" name="back" value="detail" />
            <label className="field"><span>Lý do <span className="muted">(bắt buộc khi ẩn)</span></span><input name="note" maxLength={1000} /></label>
            <div className="manage-grid">
              {s.status !== 'visible' && <button className="btn pill" type="submit" name="status" value="visible">Duyệt / hiện</button>}
              {s.status !== 'hidden' && <button className="btn secondary pill" type="submit" name="status" value="hidden">Ẩn cửa hàng</button>}
            </div>
          </form>
        )}
      </aside>
    </div>
  )
}
