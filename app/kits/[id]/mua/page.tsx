import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import Icon from '@/components/Icon'
import Flash from '@/components/Flash'
import TrustBadge from '@/components/TrustBadge'
import { getViewer } from '@/lib/supabase/server'
import { formatVnd } from '@/lib/labels'
import { loadProvinces, myArea } from '@/lib/sharing'
import { loadTrust } from '@/lib/trust'
import { KIT_SELECT, PAY_METHOD, fmtBatch, kitIncludes, kitPrice, shipText, type Kit } from '@/lib/kits'
import { placeOrder } from '../../actions'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Mua bộ kit', robots: { index: false } }

type Last = { recipient: string | null; phone: string | null; province: string | null; address: string | null; payment: string | null }

export default async function KitCheckoutPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ sl?: string }> }) {
  const { id: raw } = await params
  const sp = await searchParams
  const id = Number(raw)
  if (!Number.isInteger(id) || id <= 0) notFound()
  const { supabase, user } = await getViewer()
  const back = `/kits/${id}/mua`
  if (!user) redirect(`/login?next=${encodeURIComponent(back)}`)
  const { data } = await supabase.from('recipe_kits').select(KIT_SELECT).eq('id', id).maybeSingle()
  const k = data as unknown as Kit | null
  if (!k || !k.recipe) notFound()
  if (k.seller_id === user.id) redirect(`/kits/${id}`)
  const [provinces, area, { data: lastData }, trust] = await Promise.all([
    loadProvinces(supabase),
    myArea(supabase, user.id),
    // Điền sẵn thông tin giao hàng của đơn gần nhất
    supabase.from('kit_requests').select('recipient, phone, province, address, payment').eq('user_id', user.id).not('address', 'is', null).order('created_at', { ascending: false }).limit(1).maybeSingle(),
    loadTrust(supabase, [k.seller_id]),
  ])
  const last = (lastData ?? null) as Last | null
  const provName = new Map(provinces.map((p) => [p.code, p.name_vi]))
  const qty = Math.min(20, Math.max(1, Math.trunc(Number(sp.sl)) || 1))
  const shipProvinces = k.ships_nationwide ? provinces : provinces.filter((p) => p.code === k.province)
  const defProv = [last?.province, area, k.province].find((x) => x && shipProvinces.some((p) => p.code === x)) ?? ''
  const defPay = last?.payment && k.pay_methods.includes(last.payment) ? last.payment : k.pay_methods[0]
  const goods = Number(k.price_vnd) * qty
  const open = k.status === 'open'

  return (
    <div className="layout-side">
      <article>
        <nav className="crumbs small" aria-label="Đường dẫn">
          <Link href={`/recipes/${k.recipe.slug}#bo-kit`}>{k.recipe.title_vi}</Link><span aria-hidden="true">/</span><Link href={`/kits/${k.id}`}>{k.title}</Link><span aria-hidden="true">/</span><span>Mua</span>
        </nav>
        <Flash />
        <header className="page-head">
          <h1>Mua bộ kit</h1>
          <p className="lead">Nguyên liệu đã cân sẵn theo công thức “{k.recipe.title_vi}”. Nhận hàng là làm được ngay theo các bước trên trang công thức.</p>
        </header>

        {!open ? (
          <p className="notice">Bộ kit này đang {k.status === 'sold_out' ? 'tạm hết hàng' : 'không nhận đặt'}. <Link href={`/recipes/${k.recipe.slug}#bo-kit`}>Xem bộ kit khác</Link></p>
        ) : (
          <form action={placeOrder} className="card stack checkout">
            <input type="hidden" name="kit_id" value={k.id} />
            <h2 className="h3-size m-0"><Icon name="local_shipping" /> Giao tới</h2>
            <div className="form-row">
              <label className="field"><span>Người nhận</span><input name="recipient" required minLength={2} maxLength={80} autoComplete="name" defaultValue={last?.recipient ?? ''} /></label>
              <label className="field"><span>Số điện thoại</span><input name="phone" required inputMode="tel" autoComplete="tel" pattern="\+?[0-9 .\-]{8,20}" defaultValue={last?.phone ?? ''} /></label>
            </div>
            <label className="field">
              <span>Tỉnh, thành phố</span>
              <select name="province" required defaultValue={defProv}>
                <option value="" disabled>Chọn</option>
                {shipProvinces.map((p) => <option key={p.code} value={p.code}>{p.name_vi}</option>)}
              </select>
            </label>
            {!k.ships_nationwide && <p className="small muted m-0">Người bán chỉ giao trong {provName.get(k.province)}.</p>}
            <label className="field"><span>Địa chỉ</span><input name="address" required minLength={5} maxLength={300} autoComplete="street-address" defaultValue={last?.address ?? ''} placeholder="Số nhà, đường, phường / xã, quận / huyện" /></label>

            <h2 className="h3-size m-0 mt-s"><Icon name="payments" /> Thanh toán</h2>
            {k.pay_methods.map((m) => (
              <label key={m} className="check-line">
                <input type="radio" name="payment" value={m} defaultChecked={m === defPay} required />
                <span>{PAY_METHOD[m]}{m === 'transfer' && <span className="muted small"> · người bán gửi số tài khoản khi xác nhận đơn</span>}</span>
              </label>
            ))}

            <div className="form-row">
              <label className="field"><span>Số bộ</span><input name="quantity" type="number" min={1} max={20} defaultValue={qty} required /></label>
              <label className="field"><span>Ghi chú cho người bán <span className="muted">(không bắt buộc)</span></span><input name="message" maxLength={500} placeholder="Giờ nhận hàng, đổi chai lọ…" /></label>
            </div>
            <p className="small muted m-0">Chỉ người bán thấy số điện thoại và địa chỉ của bạn. Người bán xác nhận đơn rồi gửi trong khoảng {k.prep_days} ngày.</p>
            <button className="btn pill block" type="submit"><Icon name="shopping_cart" /> Đặt mua</button>
          </form>
        )}
      </article>

      <aside className="side-panel">
        <div className="card panel">
          <h2 className="aside-title"><Icon name="inventory_2" /> Đơn hàng</h2>
          <p className="m-0"><strong>{k.title}</strong></p>
          <p className="small muted m-0">{fmtBatch(k.batch_g)} thành phẩm · {kitIncludes(k)}</p>
          <dl className="kv small mt-s">
            <dt>Giá một bộ</dt><dd className="mono">{kitPrice(k)}</dd>
            <dt>{qty} bộ</dt><dd className="mono">{formatVnd(goods)}</dd>
            <dt>Phí gửi</dt><dd>{shipText(k.ship_fee_vnd)}</dd>
            <dt><strong>Tạm tính</strong></dt><dd className="mono"><strong>{formatVnd(goods + Number(k.ship_fee_vnd ?? 0))}</strong>{k.ship_fee_vnd == null && <span className="muted"> + phí gửi</span>}</dd>
          </dl>
          <p className="small muted m-0">Đổi số bộ trong biểu mẫu; tổng chính xác hiện ở đơn sau khi đặt.</p>
          <p className="small m-0 mt-s">Người bán: {k.seller?.display_name ?? 'Thành viên'}<TrustBadge t={trust.get(k.seller_id)} /> · gửi từ {provName.get(k.province)}</p>
        </div>
        <div className="card panel tonal small">
          <h2 className="aside-title"><Icon name="warning" /> Mua an toàn</h2>
          <ul className="tight-list m-0">
            <li>Chọn COD nếu người bán chưa có đánh giá.</li>
            <li>Kiểm tra nhãn từng gói khi nhận; cân lại trước khi làm.</li>
            <li>OpenCosmetic không giữ tiền; người mua và người bán tự thanh toán với nhau.</li>
          </ul>
        </div>
      </aside>
    </div>
  )
}
