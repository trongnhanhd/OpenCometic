import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import Icon from '@/components/Icon'
import RequestProfile, { type CustomRequest } from '@/components/RequestProfile'
import { REQUEST_STATUS, REQUEST_TYPE, SHIPS, formatVnd, label } from '@/lib/labels'
import { PAYMENT, autoConfirm, paymentConfigured, transferMemo, vietQrUrl } from '@/lib/payment'
import PaymentWatcher from '@/components/PaymentWatcher'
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

  const flow = ['submitted', 'quoted', 'paid', 'in_progress', SHIPS(q.request_type) ? 'shipped' : null, 'delivered'].filter(Boolean) as string[]
  const FLOW_LABEL: Record<string, string> = { submitted: 'Gửi yêu cầu', quoted: 'Báo giá', paid: 'Thanh toán', in_progress: 'Thiết kế', shipped: 'Gửi hàng', delivered: 'Hoàn tất' }
  const at = q.status === 'delivered' ? flow.length : flow.indexOf(q.status)
  const statusChip = q.status === 'cancelled' ? 'danger' : q.status === 'quoted' ? 'ai' : 'mint'
  const canEditShip = SHIPS(q.request_type) && !['shipped', 'delivered', 'cancelled'].includes(q.status) && q.member_id === user.id
  const canCancel = (q.status === 'submitted' || q.status === 'quoted') && q.member_id === user.id

  return (
    <article>
      <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/exclusive">Công thức độc quyền</Link><span aria-hidden="true">/</span><span>Yêu cầu {q.payment_code}</span>{isStaff && <><span aria-hidden="true">·</span><Link href="/admin/requests">Quản lý yêu cầu</Link></>}</nav>
      <header className="page-head">
        <div className="chips"><span className="chip">{label(REQUEST_TYPE, q.request_type)}</span><span className={`chip ${statusChip}`}>{label(REQUEST_STATUS, q.status)}</span></div>
        <h1>{q.product_form}</h1>
        <p className="lead">Mã yêu cầu <code>{q.payment_code}</code> · gửi {new Date(q.created_at).toLocaleString('vi-VN')}</p>
      </header>
      <Flash />

      {q.status !== 'cancelled' && (
        <ol className="req-flow" aria-label="Tiến trình yêu cầu">
          {flow.map((f, i) => (
            <li key={f} className={i < at ? 'done' : i === at ? 'now' : ''} aria-current={i === at ? 'step' : undefined}>
              <span className="req-dot">{i < at ? <Icon name="verified" /> : i + 1}</span>
              <span className="req-label">{FLOW_LABEL[f]}</span>
            </li>
          ))}
        </ol>
      )}

      <div className="layout-side">
        <div className="req-main">
          {autoConfirm() && (
            <PaymentWatcher
              table="custom_requests"
              orders={[{ id: q.id, state: q.status === 'quoted' ? 'pending' : q.status === 'paid' ? 'paid' : 'other' }]}
              done="Đã nhận tiền cho yêu cầu này."
            />
          )}
          {q.status === 'submitted' && <div className="status-card"><Icon name="history" /><div><strong>Đang chờ báo giá</strong><p className="small muted">Ban quản trị đang xem hồ sơ da của bạn và sẽ báo giá sớm.</p></div></div>}

          {q.status === 'quoted' && q.price_vnd != null && (
            <div className="card pay-card">
              {paymentConfigured() && (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="pay-qr" src={vietQrUrl(q.price_vnd, q.payment_code)} alt={`Mã QR chuyển khoản ${formatVnd(q.price_vnd)}`} width={220} height={220} />
              )}
              <div className="pay-main">
                <span className="chip ai">Chờ thanh toán</span>
                <h2 className="pay-title">Thanh toán {formatVnd(q.price_vnd)}</h2>
                {q.staff_note && <p className="staff-note">{q.staff_note}</p>}
                {paymentConfigured() ? (
                  <dl className="kv pay-kv">
                    <dt>Số tài khoản</dt><dd><strong>{PAYMENT.accountNo}</strong>{PAYMENT.accountName && <> ({PAYMENT.accountName})</>}</dd>
                    <dt>Số tiền</dt><dd><strong>{formatVnd(q.price_vnd)}</strong></dd>
                    <dt>Nội dung</dt><dd><code>{transferMemo(q.payment_code)}</code></dd>
                  </dl>
                ) : (
                  <p className="small">Ban quản trị sẽ gửi thông tin chuyển khoản. Khi chuyển, ghi nội dung <code>{q.payment_code}</code>.</p>
                )}
                {autoConfirm() ? (
                  <p className="small muted">Thanh toán được xác nhận tự động trong khoảng một phút sau khi tiền về; trang này tự cập nhật.</p>
                ) : (
                  <p className="small muted">Sau khi nhận được tiền, ban quản trị xác nhận và bắt đầu thiết kế. Việc này có thể mất đến một ngày làm việc.</p>
                )}
              </div>
            </div>
          )}

          {(q.status === 'paid' || q.status === 'in_progress') && (
            <div className="status-card on"><Icon name="science" /><div><strong>Đã nhận thanh toán{q.paid_at && <> ngày {new Date(q.paid_at).toLocaleDateString('vi-VN')}</>}</strong>
              <p className="small">Người thiết kế đang soạn công thức; công thức sẽ được kiểm duyệt an toàn trước khi {q.request_type === 'product' ? 'làm và gửi sản phẩm' : q.request_type === 'kit' ? 'chuẩn bị bộ nguyên liệu và gửi hàng' : 'giao'}.</p></div></div>
          )}

          {q.status === 'shipped' && (
            <div className="card req-card">
              <h2><Icon name="inventory_2" /> {q.request_type === 'kit' ? 'Bộ nguyên liệu đã được gửi' : 'Sản phẩm đã được gửi'}</h2>
              <p>Gửi ngày {q.shipped_at && new Date(q.shipped_at).toLocaleDateString('vi-VN')}{q.tracking_code && <>, mã vận đơn <code>{q.tracking_code}</code></>}.</p>
              {q.request_type === 'kit' && q.recipe && <p><Link className="btn pill" href={`/recipes/${q.recipe.slug}`}>Mở công thức: {q.recipe.title_vi}</Link></p>}
              <p className="muted small">
                {q.request_type === 'kit'
                  ? 'Khi nhận hàng, đối chiếu từng gói nguyên liệu với công thức, sát khuẩn dụng cụ trước khi làm, và thử sản phẩm trên một vùng da nhỏ 24–48 giờ.'
                  : 'Khi nhận hàng, hãy kiểm tra hạn dùng ghi trên nhãn và thử trên một vùng da nhỏ 24–48 giờ trước khi dùng.'}
              </p>
            </div>
          )}

          {q.status === 'delivered' && SHIPS(q.request_type) && (
            <div className="status-card on"><Icon name="verified" /><div><strong>Đã giao {q.request_type === 'kit' ? 'bộ nguyên liệu' : 'sản phẩm'}</strong>
              <p className="small">{q.tracking_code && <>Mã vận đơn {q.tracking_code}. </>}{q.recipe && <>{q.request_type === 'kit' ? 'Công thức' : 'Thành phần'}: <Link href={`/recipes/${q.recipe.slug}`}>{q.recipe.title_vi}</Link>.</>}</p></div></div>
          )}

          {q.status === 'delivered' && q.request_type === 'recipe' && q.recipe && (
            <div className="card req-card">
              <h2><Icon name="science" /> Công thức của bạn</h2>
              <p><Link className="btn pill" href={`/recipes/${q.recipe.slug}`}>{q.recipe.title_vi}</Link></p>
              <p className="muted small">Chỉ bạn xem được công thức này. Hãy thử trên một vùng da nhỏ 24–48 giờ trước khi dùng.</p>
            </div>
          )}

          {q.status === 'cancelled' && <div className="status-card"><Icon name="remove_circle" /><div><strong>Yêu cầu đã huỷ</strong>{q.staff_note && <p className="small muted">Ghi chú: {q.staff_note}</p>}</div></div>}

          {q.design_notes && ['shipped', 'delivered'].includes(q.status) && q.request_type !== 'product' && (
            <div className="card req-card">
              <h2><Icon name="edit" /> Ghi chú thiết kế</h2>
              <p className="staff-note">{q.design_notes}</p>
            </div>
          )}

          <div className="section-head"><h2>Hồ sơ da</h2></div>
          <RequestProfile q={q} />
        </div>

        <aside>
          <div className="card side-panel">
            <h3 className="aside-title"><Icon name="payments" /> Thông tin yêu cầu</h3>
            <dl className="kv">
              <dt>Mã</dt><dd><code>{q.payment_code}</code></dd>
              <dt>Gói</dt><dd>{label(REQUEST_TYPE, q.request_type)}</dd>
              <dt>Giá</dt><dd className="mono-num">{q.price_vnd != null ? formatVnd(q.price_vnd) : 'Chờ báo giá'}</dd>
              <dt>Ngày gửi</dt><dd>{new Date(q.created_at).toLocaleDateString('vi-VN')}</dd>
              {q.paid_at && <><dt>Thanh toán</dt><dd>{new Date(q.paid_at).toLocaleDateString('vi-VN')}</dd></>}
              {q.tracking_code && <><dt>Vận đơn</dt><dd><code>{q.tracking_code}</code></dd></>}
            </dl>
          </div>

          {canEditShip && (
            <details className="card side-panel skin-edit" open={!q.ship_address}>
              <summary>Sửa thông tin giao hàng</summary>
              <form action={updateShipping} className="ship-form">
                <input type="hidden" name="id" value={q.id} />
                <label className="field"><span>Tên người nhận</span><input name="ship_name" required maxLength={120} defaultValue={q.ship_name ?? ''} /></label>
                <label className="field"><span>Số điện thoại</span><input name="ship_phone" type="tel" required maxLength={20} defaultValue={q.ship_phone ?? ''} /></label>
                <label className="field"><span>Địa chỉ</span><textarea name="ship_address" required minLength={10} maxLength={500} rows={2} defaultValue={q.ship_address ?? ''} /></label>
                <div className="form-foot"><button className="btn pill small-btn" type="submit">Lưu</button></div>
              </form>
            </details>
          )}

          {canCancel && (
            <form action={cancelRequest} className="card side-panel">
              <input type="hidden" name="id" value={q.id} />
              <p className="small muted">Bạn có thể huỷ khi yêu cầu chưa được thanh toán.</p>
              <button className="btn secondary pill small-btn danger-btn" type="submit">Huỷ yêu cầu</button>
            </form>
          )}
        </aside>
      </div>
    </article>
  )
}
