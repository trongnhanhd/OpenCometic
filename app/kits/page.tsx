import type { Metadata } from 'next'
import Link from 'next/link'
import Icon from '@/components/Icon'
import Flash from '@/components/Flash'
import TrustBadge from '@/components/TrustBadge'
import { getViewer } from '@/lib/supabase/server'
import { fmtTime } from '@/lib/forum'
import { REGION, loadProvinces, myArea } from '@/lib/sharing'
import { loadTrust } from '@/lib/trust'
import { discountText } from '@/lib/promotions'
import { loadOffers, type Offer } from '@/lib/shops'
import { KIT_SELECT, fmtBatch, kitIncludes, kitPrice, type Kit } from '@/lib/kits'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Bộ kit nguyên liệu',
  description: 'Bộ nguyên liệu cân sẵn theo công thức mở trên OpenCosmetic, do thành viên Pro đăng bán: mua về tự làm mỹ phẩm.',
  alternates: { canonical: '/kits' },
}

type SP = { tinh?: string; ch?: string }

export default async function KitsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const { supabase, user, isPremium } = await getViewer()
  const [provinces, area] = await Promise.all([loadProvinces(supabase), myArea(supabase, user?.id)])
  const provName = new Map(provinces.map((p) => [p.code, p.name_vi]))
  const tinh = sp.tinh && provName.has(sp.tinh) ? sp.tinh : ''

  let q = supabase.from('recipe_kits').select(KIT_SELECT).eq('status', 'open').order('created_at', { ascending: false }).limit(200)
  if (tinh) q = q.or(`province.eq.${tinh},ships_nationwide.eq.true`)
  // Chỉ một cửa hàng: khách tới từ liên kết tiếp thị
  const seller = sp.ch && /^[0-9a-f-]{36}$/.test(sp.ch) ? sp.ch : ''
  if (seller) q = q.eq('seller_id', seller)
  const [{ data }, offers] = await Promise.all([q, loadOffers(supabase, seller || null)])
  const offerOf = new Map<string | number, Offer>()
  for (const o of offers) {
    const key = o.kit_id ?? o.owner_id
    if (o.channel === 'kits' && !offerOf.has(key)) offerOf.set(key, o)
  }
  const offerFor = (k: Kit) => offerOf.get(k.id) ?? offerOf.get(k.seller_id)
  const kits = (data ?? []) as unknown as Kit[]
  const trust = await loadTrust(supabase, kits.map((k) => k.seller_id))

  const { count: mine } = user ? await supabase.from('recipe_kits').select('id', { count: 'exact', head: true }).eq('seller_id', user.id) : { count: 0 }

  return (
    <div className="layout-side">
      <div>
        <header className="page-head">
          <h1>Bộ kit nguyên liệu</h1>
          <p className="lead">
            Bộ nguyên liệu cân sẵn đúng tỷ lệ công thức, do thành viên Pro đăng bán. Không phải mua cả chai lớn cho một mẻ nhỏ:
            đặt bộ kit, về làm theo từng bước trên trang công thức.
          </p>
        </header>
        <Flash />

        <form method="get" action="/kits" className="filter-panel">
          {seller && <input type="hidden" name="ch" value={seller} />}
          <div className="filter-selects">
            <select name="tinh" defaultValue={tinh} aria-label="Nhận hàng ở">
              <option value="">Mọi tỉnh thành</option>
              {Object.keys(REGION).map((r) => (
                <optgroup key={r} label={REGION[r]}>
                  {provinces.filter((p) => p.region === r).map((p) => <option key={p.code} value={p.code}>{p.name_vi}{p.code === area ? ' (khu vực của tôi)' : ''}</option>)}
                </optgroup>
              ))}
            </select>
            <button className="btn" type="submit">Lọc</button>
          </div>
          <p className="small muted m-0 mt-s">{kits.length} bộ kit đang bán{tinh ? ` gửi được tới ${provName.get(tinh)}` : ''}{seller && <> của một cửa hàng. <Link href="/kits">Xem mọi bộ kit</Link></>}</p>
        </form>

        {kits.length === 0 ? (
          <div className="empty-state">
            <Icon name="inventory_2" />
            <p>Chưa có bộ kit nào{tinh ? ` gửi tới ${provName.get(tinh)}` : ''}.</p>
            <p className="small">Thành viên Pro đăng bộ kit từ trang của từng công thức, mục “Bộ kit”.</p>
          </div>
        ) : (
          <ul className="offer-grid">
            {kits.map((k) => (
              <li key={k.id} className="card offer-card">
                <div className="offer-top">
                  <Icon name="inventory_2" className="tile-icon" />
                  {k.recipe?.visibility === 'premium' && <span className="badge premium">Pro</span>}
                  <span className="small muted">{provName.get(k.province)}{k.ships_nationwide ? ' · gửi toàn quốc' : ''}</span>
                </div>
                <h3 className="m-0"><Link className="title" href={`/kits/${k.id}`}>{k.title}</Link></h3>
                <div className="small">Cho công thức <Link href={`/recipes/${k.recipe?.slug}`}>{k.recipe?.title_vi}</Link></div>
                <div className="offer-facts">
                  <span className="mono">{fmtBatch(k.batch_g)}</span>
                  <strong className="mono">{kitPrice(k)}</strong>
                </div>
                <div className="small muted">{kitIncludes(k)}</div>
                {offerFor(k) && <div><span className="chip mint small-chip"><Icon name="sell" /> {discountText(offerFor(k)!)}</span></div>}
                <div className="offer-foot small">
                  <span className="muted">{k.seller?.display_name ?? 'Thành viên'}<TrustBadge t={trust.get(k.seller_id)} /> · {fmtTime(k.created_at)}</span>
                </div>
                {k.seller_id !== user?.id && <Link className="btn pill small-btn" href={`/kits/${k.id}/mua`}><Icon name="shopping_cart" /> Mua nhanh</Link>}
              </li>
            ))}
          </ul>
        )}
      </div>

      <aside className="side-panel">
        <div className="card panel">
          <h2 className="aside-title"><Icon name="add_circle" /> Đăng bán bộ kit</h2>
          <p className="small m-0">
            Mở trang công thức bạn muốn làm kit, kéo tới mục <strong>Bộ kit</strong> và chọn “Đăng bán bộ kit”.
            {isPremium ? ' Bạn đang có gói Pro nên đăng được ngay.' : ' Chỉ thành viên gói Pro đăng bán được.'}
          </p>
          {!!mine && <p className="small m-0 mt-s"><Link href="/cua-toi/don-hang?ban=1#bo-kit">Quản lý {mine} bộ kit của bạn</Link></p>}
          {!isPremium && <p className="m-0 mt-s"><Link className="btn pill small-btn" href="/nang-cap#goi" data-pro="kit" aria-haspopup="dialog">Nâng cấp Pro</Link></p>}
        </div>
        <div className="card panel tonal small">
          <h2 className="aside-title"><Icon name="warning" /> Lưu ý</h2>
          <ul className="tight-list m-0">
            <li>OpenCosmetic không trung gian thanh toán; người mua và người bán tự thoả thuận.</li>
            <li>Xem đánh giá của người bán trước khi chuyển tiền.</li>
            <li>Luôn làm theo cảnh báo và quy trình trên trang công thức.</li>
          </ul>
        </div>
      </aside>
    </div>
  )
}
