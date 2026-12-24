import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Icon from '@/components/Icon'
import Flash from '@/components/Flash'
import UserLink from '@/components/UserLink'
import TrustBadge from '@/components/TrustBadge'
import KitOrderCard from '@/components/KitOrderCard'
import KitForm from '@/components/KitForm'
import { getViewer } from '@/lib/supabase/server'
import { loadRecipe, loadRecipePreview } from '@/lib/recipes'
import { fmtTime } from '@/lib/forum'
import { loadProvinces } from '@/lib/sharing'
import { loadTrust, myFeedback } from '@/lib/trust'
import { KIT_REQUEST_SELECT, KIT_SELECT, KIT_STATUS, PAY_SHORT, fmtBatch, kitIncludes, kitPrice, shipText, type Kit, type KitRequest } from '@/lib/kits'
import ShareButtons from '@/components/ShareButtons'
import ShopOffers from '@/components/ShopOffers'
import { kitOffers, loadOffers } from '@/lib/shops'
import { SITE_URL } from '@/lib/supabase/env'
import { deleteKit, hideKit, setKitStatus, updateKit } from '../actions'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Bộ kit nguyên liệu', robots: { index: false } }

const fmtG = (g: number) => (g >= 10 ? g.toFixed(1) : g >= 1 ? g.toFixed(2) : g.toFixed(3)).replace('.', ',')

export default async function KitPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ sua?: string }> }) {
  const { id: raw } = await params
  const sp = await searchParams
  const id = Number(raw)
  if (!Number.isInteger(id) || id <= 0) notFound()
  const { supabase, user, isStaff, isPremium } = await getViewer()
  const { data } = await supabase.from('recipe_kits').select(KIT_SELECT).eq('id', id).maybeSingle()
  const k = data as unknown as Kit | null
  if (!k || !k.recipe) notFound()
  const isSeller = user?.id === k.seller_id
  const back = `/kits/${id}`
  const [r, provinces, { data: reqData }, { data: countData }, offers, { data: affiliate }] = await Promise.all([
    // Khách chưa đăng nhập (tới từ liên kết tiếp thị) chỉ thấy tên nguyên liệu, không có tỷ lệ
    user ? loadRecipe(supabase, k.recipe.slug) : loadRecipePreview(supabase, k.recipe.slug),
    loadProvinces(supabase),
    user ? supabase.from('kit_requests').select(KIT_REQUEST_SELECT).eq('kit_id', id).order('created_at', { ascending: false }) : Promise.resolve({ data: [] }),
    supabase.from('kit_request_counts').select('accepted').eq('kit_id', id).maybeSingle(),
    loadOffers(supabase, k.seller_id),
    // Người đang tiếp thị cho cửa hàng này lấy liên kết riêng của bộ kit
    user && !isSeller ? supabase.rpc('my_kit_link', { p_kit: id }).maybeSingle<{ code: string; commission_pct: number }>() : Promise.resolve({ data: null }),
  ])
  if (!r) notFound()
  const reqs = (reqData ?? []) as unknown as KitRequest[]
  const mine = isSeller ? [] : reqs.filter((x) => x.user_id === user?.id)
  const [trust, given] = await Promise.all([loadTrust(supabase, [k.seller_id, ...reqs.map((x) => x.user_id)]), myFeedback(supabase, user?.id, 'kit', id)])
  const provName = new Map(provinces.map((p) => [p.code, p.name_vi]))
  const excluded = new Set(k.excluded_ids)
  const scale = Number(k.batch_g) / 100
  const items = r.phases.flatMap((p) => p.items.map((i) => ({ ...i, phase: p.code })))
  const editing = isSeller && sp.sua === '1' && k.status !== 'hidden'
  const seen = new Set<string>()
  const ingredients = items.map((i) => i.ingredient).filter((i) => (seen.has(i.id) ? false : (seen.add(i.id), true)))
  const accepted = (countData as { accepted: number } | null)?.accepted ?? 0

  return (
    <div className="layout-side">
      <article>
        <nav className="crumbs small" aria-label="Đường dẫn">
          <Link href="/kits">Bộ kit</Link><span aria-hidden="true">/</span><Link href={`/recipes/${r.slug}#bo-kit`}>{r.title_vi}</Link><span aria-hidden="true">/</span><span>{k.title}</span>
        </nav>
        <Flash />
        <header className="page-head">
          <div className="chips">
            <span className={`chip${k.status === 'open' ? ' mint' : k.status === 'hidden' ? ' danger' : ''}`}>{KIT_STATUS[k.status]}</span>
            {r.visibility === 'premium' && <span className="badge premium">Công thức Pro</span>}
          </div>
          <h1>{k.title}</h1>
          <p className="lead">
            Bộ nguyên liệu để làm <Link href={`/recipes/${r.slug}`}>{r.title_vi}</Link>. Người bán <UserLink id={k.seller_id} name={k.seller?.display_name} /><TrustBadge t={trust.get(k.seller_id)} /> · {fmtTime(k.created_at)}
          </p>
        </header>
        {k.status === 'hidden' && k.hidden_reason && <p className="notice">Bộ kit bị ẩn: {k.hidden_reason}</p>}
        {isSeller && !isPremium && k.status !== 'hidden' && (
          <p className="notice">Gói Pro của bạn đã hết hạn nên bộ kit không còn hiện với người khác. <Link href="/nang-cap#goi">Gia hạn Pro</Link> để bán tiếp.</p>
        )}

        <dl className="hero-stats">
          <div><dt>Giá một bộ</dt><dd className="mono-num">{kitPrice(k)}</dd></div>
          <div><dt>Làm được</dt><dd className="mono-num">{fmtBatch(k.batch_g)}</dd></div>
          <div><dt>Gửi từ</dt><dd className="small-dd">{provName.get(k.province) ?? k.province}{k.ships_nationwide && <small> · toàn quốc</small>}</dd></div>
          <div><dt>Đã bán</dt><dd className="mono-num">{accepted} đơn</dd></div>
        </dl>

        {editing ? (
          <section className="detail-section">
            <h2>Sửa bộ kit</h2>
            <div className="card">
              <KitForm action={updateKit} provinces={provinces} ingredients={ingredients} area={k.province} defaultBatch={Number(k.batch_g)} hidden={{ id: String(k.id) }} kit={k} submit="Lưu thay đổi" />
            </div>
            <p className="small"><Link href={back}>Huỷ</Link></p>
          </section>
        ) : (
          <>
            <section className="detail-section">
              <h2>Trong bộ kit có gì</h2>
              <p className="small">{kitIncludes(k)}.</p>
              {items.length > 0 ? (
                <div className="table-wrap data-table">
                  <table>
                    <thead><tr><th>Pha</th><th>Nguyên liệu</th>{user && <th className="num">Lượng</th>}<th>Trong bộ</th></tr></thead>
                    <tbody>
                      {items.map((i) => (
                        <tr key={i.id} className={excluded.has(i.ingredient.id) ? 'muted' : ''}>
                          <td>{i.phase}</td>
                          <td>{i.ingredient.name_vi} <span className="muted small mono">{i.ingredient.inci_name}</span></td>
                          {user && <td className="num mono">{i.is_qs || !('percentage' in i) ? 'vừa đủ' : `${fmtG(Number(i.percentage) * scale)} g`}</td>}
                          <td>{excluded.has(i.ingredient.id) ? 'Tự chuẩn bị' : '✓'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="small">
                  Thành phần theo nhãn: {r.inci_label.join(', ')}.{' '}
                  {r.visibility === 'premium' && <>Khối lượng từng nguyên liệu và quy trình dành cho thành viên Pro. <Link href="/nang-cap#goi">Nâng cấp Pro</Link></>}
                </p>
              )}
              {!user && <p className="small muted"><Link href={`/login?next=${encodeURIComponent(back)}`}>Đăng nhập</Link> để xem lượng từng nguyên liệu và cách làm.</p>}
              {k.description && <p className="prewrap">{k.description}</p>}
              <p className="small muted">Làm theo các bước và cảnh báo ở <Link href={`/recipes/${r.slug}`}>trang công thức</Link>. OpenCosmetic không trung gian thanh toán; người mua và người bán tự thoả thuận.</p>
            </section>

            <section className="detail-section" aria-labelledby="don">
              <h2 id="don">{isSeller ? `Đơn đặt (${reqs.length})` : 'Mua bộ kit'}</h2>
              {k.status === 'open' && <ShopOffers offers={kitOffers(offers, k.id)} />}
              {!isSeller && (k.status === 'open' ? (
                <form action={`/kits/${k.id}/mua`} method="get" className="card buy-box">
                  <div>
                    <strong className="mono kit-price">{kitPrice(k)}</strong> <span className="small muted">/ bộ · phí gửi {shipText(k.ship_fee_vnd)}</span>
                    <div className="small muted">{k.pay_methods.map((m) => PAY_SHORT[m]).join(' hoặc ')} · gửi trong khoảng {k.prep_days} ngày</div>
                  </div>
                  <label className="field inline-field"><span className="sr-only">Số bộ</span><input name="sl" type="number" min={1} max={20} defaultValue={1} className="input-xs" /></label>
                  <button className="btn pill" type="submit"><Icon name="shopping_cart" /> Mua ngay</button>
                </form>
              ) : <p className="muted">Bộ kit này đang không nhận đặt.</p>)}
              {!user && !isSeller && <p className="small muted">Cần <Link href={`/login?next=${encodeURIComponent(`/kits/${k.id}/mua`)}`}>đăng nhập</Link> để đặt mua.</p>}
              {(isSeller ? reqs : mine).length > 0 && (
                <>
                  {!isSeller && <h3 className="h3-size mt-m">Đơn của bạn</h3>}
                  <ul className="forum-list">
                    {(isSeller ? reqs : mine).map((x) => (
                      <KitOrderCard key={x.id} o={x} role={isSeller ? 'seller' : 'buyer'} kit={k} provName={provName} back={`${back}#don-${x.id}`}
                        trust={trust.get(isSeller ? x.user_id : k.seller_id)} feedback={given.get(isSeller ? x.user_id : k.seller_id) ?? null} />
                    ))}
                  </ul>
                </>
              )}
              {isSeller && reqs.length === 0 && <p className="muted">Chưa có đơn. Bạn sẽ nhận thông báo khi có.</p>}
              {user && <p className="small"><Link href={isSeller ? '/my/orders?ban=1' : '/my/orders'}>Mọi đơn {isSeller ? 'bán' : 'mua'} bộ kit của tôi</Link></p>}
            </section>
          </>
        )}
      </article>

      <aside className="side-panel">
        {affiliate && (
          <div className="card panel">
            <h2 className="aside-title"><Icon name="share" /> Liên kết tiếp thị của bạn</h2>
            <ShareButtons url={`${SITE_URL}/tl/${affiliate.code}?k=${k.id}`} title={k.title} text={`Bộ kit “${k.title}”`} label="Chia sẻ bộ kit này" />
            <p className="small m-0 mt-s">Hoa hồng <strong>{affiliate.commission_pct}%</strong> tiền hàng.</p>
            <p className="small muted m-0">Nói rõ bạn được hưởng hoa hồng khi chia sẻ. <Link href="/my/tiep-thi">Xem số liệu</Link></p>
          </div>
        )}
        {isSeller && k.status !== 'hidden' && (
          <div className="card panel">
            <h2 className="aside-title"><Icon name="edit" /> Quản lý bộ kit</h2>
            {!editing && <p className="m-0"><Link className="btn secondary pill small-btn" href={`${back}?sua=1`}><Icon name="edit" /> Sửa thông tin</Link></p>}
            <form action={setKitStatus} className="row-actions mt-s">
              <input type="hidden" name="id" value={k.id} />
              {k.status !== 'open' && <button className="btn pill small-btn" type="submit" name="status" value="open">Mở bán lại</button>}
              {k.status === 'open' && <button className="btn secondary pill small-btn" type="submit" name="status" value="sold_out">Tạm hết hàng</button>}
              {k.status !== 'paused' && <button className="btn secondary pill small-btn" type="submit" name="status" value="paused">Tạm dừng</button>}
            </form>
            <form action={deleteKit} className="mt-s">
              <input type="hidden" name="id" value={k.id} />
              <button className="btn secondary pill small-btn" type="submit"><Icon name="delete" /> Xoá bộ kit</button>
            </form>
          </div>
        )}
        {isStaff && (
          <div className="card panel">
            <h2 className="aside-title"><Icon name="gavel" /> Kiểm duyệt</h2>
            <form action={hideKit} className="stack">
              <input type="hidden" name="id" value={k.id} />
              {k.status === 'hidden' ? (
                <button className="btn secondary pill block" type="submit" name="show" value="1">Bỏ ẩn</button>
              ) : (
                <>
                  <label className="field"><span>Lý do ẩn</span><input name="reason" maxLength={300} required /></label>
                  <button className="btn secondary pill block" type="submit">Ẩn bộ kit</button>
                </>
              )}
            </form>
          </div>
        )}
        <div className="card panel tonal small">
          <h2 className="aside-title"><Icon name="warning" /> Trước khi đặt</h2>
          <ul className="tight-list m-0">
            <li>Hỏi hãng, số lô và hạn dùng của chất bảo quản, hoạt chất.</li>
            <li>Kiểm tra mỗi gói có nhãn tên và khối lượng; cân lại trước khi làm.</li>
            <li>Chọn COD nếu người bán chưa có đánh giá; không chuyển tiền trước cho người lạ.</li>
          </ul>
        </div>
        <p className="small muted"><Link href={`/recipes/${r.slug}#bo-kit`}>Bộ kit khác cho công thức này</Link></p>
      </aside>
    </div>
  )
}
