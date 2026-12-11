import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import RequestProfile, { type CustomRequest } from '@/components/RequestProfile'
import { REQUEST_STATUS, REQUEST_TYPE, SHIPS, formatVnd, label } from '@/lib/labels'
import { PAYMENT, paymentConfigured, vietQrUrl } from '@/lib/payment'
import { cancelRequest, updateShipping } from '../actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Yêu cầu công thức độc quyền' }

export default async function RequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { supabase, user, isStaff } = await getViewer()
  if (!user) redirect(`/login?next=/exclusive/${id}`)
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound()
  const { data } = await supabase
    .from('custom_requests')
    .select('*, recipe:recipes!custom_requests_recipe_id_fkey(slug, title_vi, status)')
    .eq('id', id)
    .maybeSingle()
  if (!data) notFound()
  const q = data as CustomRequest & { recipe: { slug: string; title_vi: string; status: string } | null }

  return (
    <div style={{ maxWidth: 760 }}>
      <p className="small"><Link href="/exclusive">← Công thức độc quyền</Link>{isStaff && <> · <Link href="/admin/requests">Quản lý yêu cầu</Link></>}</p>
      <h1>{q.product_form}</h1>
      <p><span className="badge">{label(REQUEST_TYPE, q.request_type)}</span> <span className="badge">{label(REQUEST_STATUS, q.status)}</span> <span className="muted small">Mã yêu cầu {q.payment_code} · gửi {new Date(q.created_at).toLocaleString('vi-VN')}</span></p>
      <Flash />

      {q.status === 'submitted' && <p>Ban quản trị đang xem hồ sơ da của bạn và sẽ báo giá sớm.</p>}

      {q.status === 'quoted' && q.price_vnd != null && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Thanh toán {formatVnd(q.price_vnd)}</h2>
          {q.staff_note && <p style={{ whiteSpace: 'pre-wrap' }}>{q.staff_note}</p>}
          {paymentConfigured() ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={vietQrUrl(q.price_vnd, q.payment_code)} alt={`Mã QR chuyển khoản ${formatVnd(q.price_vnd)}`} width={280} height={280} style={{ maxWidth: '100%', height: 'auto' }} />
              <p className="small">
                Quét mã bằng ứng dụng ngân hàng. Nếu chuyển tay: số tài khoản <strong>{PAYMENT.accountNo}</strong>
                {PAYMENT.accountName && <> ({PAYMENT.accountName})</>}, số tiền <strong>{formatVnd(q.price_vnd)}</strong>,
                nội dung <strong>{q.payment_code}</strong>.
              </p>
            </>
          ) : (
            <p className="small">Ban quản trị sẽ gửi thông tin chuyển khoản. Khi chuyển, ghi nội dung <strong>{q.payment_code}</strong>.</p>
          )}
          <p className="muted small" style={{ marginBottom: 0 }}>Sau khi nhận được tiền, ban quản trị xác nhận và bắt đầu thiết kế. Việc này có thể mất đến một ngày làm việc.</p>
        </div>
      )}

      {(q.status === 'paid' || q.status === 'in_progress') && (
        <p>Đã nhận thanh toán{q.paid_at && <> ngày {new Date(q.paid_at).toLocaleDateString('vi-VN')}</>}. Người thiết kế đang soạn công thức; công thức sẽ được kiểm duyệt an toàn trước khi {q.request_type === 'product' ? 'làm và gửi sản phẩm' : q.request_type === 'kit' ? 'chuẩn bị bộ nguyên liệu và gửi hàng' : 'giao'}.</p>
      )}

      {q.status === 'shipped' && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>{q.request_type === 'kit' ? 'Bộ nguyên liệu đã được gửi' : 'Sản phẩm đã được gửi'}</h2>
          <p>Gửi ngày {q.shipped_at && new Date(q.shipped_at).toLocaleDateString('vi-VN')}{q.tracking_code && <>, mã vận đơn <strong>{q.tracking_code}</strong></>}.</p>
          {q.request_type === 'kit' && q.recipe && <p><Link className="btn" href={`/recipes/${q.recipe.slug}`}>Mở công thức: {q.recipe.title_vi}</Link></p>}
          <p className="muted small" style={{ marginBottom: 0 }}>
            {q.request_type === 'kit'
              ? 'Khi nhận hàng, đối chiếu từng gói nguyên liệu với công thức, sát khuẩn dụng cụ trước khi làm, và thử sản phẩm trên một vùng da nhỏ 24–48 giờ.'
              : 'Khi nhận hàng, hãy kiểm tra hạn dùng ghi trên nhãn và thử trên một vùng da nhỏ 24–48 giờ trước khi dùng.'}
          </p>
        </div>
      )}

      {q.status === 'delivered' && SHIPS(q.request_type) && (
        <p>Đã giao {q.request_type === 'kit' ? 'bộ nguyên liệu' : 'sản phẩm'}{q.tracking_code && <> (mã vận đơn {q.tracking_code})</>}.
          {q.recipe && <> {q.request_type === 'kit' ? 'Công thức' : 'Thành phần'}: <Link href={`/recipes/${q.recipe.slug}`}>{q.recipe.title_vi}</Link>.</>}</p>
      )}

      {q.status === 'delivered' && q.request_type === 'recipe' && q.recipe && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Công thức của bạn</h2>
          <p><Link className="btn" href={`/recipes/${q.recipe.slug}`}>{q.recipe.title_vi}</Link></p>
          <p className="muted small" style={{ marginBottom: 0 }}>Chỉ bạn xem được công thức này. Hãy thử trên một vùng da nhỏ 24–48 giờ trước khi dùng.</p>
        </div>
      )}

      {q.status === 'cancelled' && <p className="muted">Yêu cầu đã huỷ.{q.staff_note && <> Ghi chú: {q.staff_note}</>}</p>}

      {q.design_notes && ['shipped', 'delivered'].includes(q.status) && q.request_type !== 'product' && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Ghi chú thiết kế</h2>
          <p style={{ whiteSpace: 'pre-wrap', marginBottom: 0 }}>{q.design_notes}</p>
        </div>
      )}

      <h2>Hồ sơ da</h2>
      <RequestProfile q={q} />

      {SHIPS(q.request_type) && !['shipped', 'delivered', 'cancelled'].includes(q.status) && q.member_id === user.id && (
        <details style={{ margin: '1rem 0' }}>
          <summary>Sửa thông tin giao hàng</summary>
          <form action={updateShipping} className="card" style={{ display: 'grid', gap: '0.5rem' }}>
            <input type="hidden" name="id" value={q.id} />
            <label>Tên người nhận<br /><input name="ship_name" required maxLength={120} defaultValue={q.ship_name ?? ''} style={{ width: '100%' }} /></label>
            <label>Số điện thoại<br /><input name="ship_phone" type="tel" required maxLength={20} defaultValue={q.ship_phone ?? ''} /></label>
            <label>Địa chỉ<br /><textarea name="ship_address" required minLength={10} maxLength={500} rows={2} defaultValue={q.ship_address ?? ''} style={{ width: '100%' }} /></label>
            <div><button className="btn small" type="submit">Lưu</button></div>
          </form>
        </details>
      )}

      {(q.status === 'submitted' || q.status === 'quoted') && q.member_id === user.id && (
        <form action={cancelRequest}>
          <input type="hidden" name="id" value={q.id} />
          <button className="btn secondary small" type="submit">Huỷ yêu cầu</button>
        </form>
      )}
    </div>
  )
}
