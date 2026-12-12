import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import RequestProfile, { type CustomRequest } from '@/components/RequestProfile'
import { RECIPE_STATUS, REQUEST_STATUS, REQUEST_TYPE, SHIPS, formatVnd, label } from '@/lib/labels'
import { paymentConfigured } from '@/lib/payment'
import { attachRecipe, updateRequest } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Yêu cầu công thức độc quyền' }

const OPEN = ['submitted', 'quoted', 'paid', 'in_progress', 'shipped']

type Row = CustomRequest & {
  member: { display_name: string } | null
  recipe: { id: string; slug: string; title_vi: string; status: string } | null
}

function Action({ id, action, label: text, secondary }: { id: string; action: string; label: string; secondary?: boolean }) {
  return (
    <form action={updateRequest}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="action" value={action} />
      <button className={`btn small${secondary ? ' secondary' : ''}`} type="submit">{text}</button>
    </form>
  )
}

export default async function AdminRequests({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const sp = await searchParams
  const { supabase, user, isStaff } = await getViewer()
  if (!user) redirect('/login?next=/admin/requests')
  if (!isStaff) return <p className="error">Trang này chỉ dành cho điều hành viên và quản trị viên.</p>

  const filter = sp.status ?? 'open'
  let query = supabase
    .from('custom_requests')
    .select('*, member:profiles!custom_requests_member_id_fkey(display_name), recipe:recipes!custom_requests_recipe_id_fkey(id, slug, title_vi, status)')
    .order('created_at', { ascending: true })
  if (filter === 'open') query = query.in('status', OPEN)
  else if (filter !== 'all') query = query.eq('status', filter)

  const [{ data, error }, { data: drafts }] = await Promise.all([
    query,
    // Công thức có thể gắn: bản chưa xuất bản của chính người thiết kế, chưa thuộc yêu cầu nào
    supabase
      .from('recipes')
      .select('id, title_vi, status')
      .eq('author_id', user.id)
      .is('request_id', null)
      .in('status', ['draft', 'pending_review', 'rejected'])
      .order('updated_at', { ascending: false }),
  ])
  const rows = (data ?? []) as unknown as Row[]

  return (
    <>
      <header className="page-head">
        <h1>Yêu cầu công thức độc quyền</h1>
        <p className="lead">Đơn đặt công thức riêng theo hồ sơ da: báo giá, xác nhận thanh toán, thiết kế và giao công thức.</p>
      </header>
      <Flash />
      {!paymentConfigured() && (
        <p className="card small">
          Chưa cấu hình tài khoản nhận tiền nên thành viên chưa thấy mã QR. Đặt biến <code>NEXT_PUBLIC_PAYMENT_BANK_ID</code>,{' '}
          <code>NEXT_PUBLIC_PAYMENT_ACCOUNT_NO</code>, <code>NEXT_PUBLIC_PAYMENT_ACCOUNT_NAME</code> trên Vercel.
        </p>
      )}
      <p className="chips admin-filter">
        {[['open', 'Đang mở'], ...Object.entries(REQUEST_STATUS), ['all', 'Tất cả']].map(([k, v]) => (
          <Link key={k} href={`/admin/requests?status=${k}`} className={`chip big${filter === k ? ' active' : ''}`}>{v}</Link>
        ))}
      </p>
      {error && <p className="error">{error.message}</p>}
      {rows.length === 0 && <p className="muted">Không có yêu cầu nào.</p>}

      {rows.map((q) => (
        <section key={q.id} id={`y-${q.id}`} className="card" style={{ marginBottom: '1rem' }}>
          <h2 style={{ marginTop: 0 }}>
            <Link href={`/exclusive/${q.id}`}>{q.product_form}</Link>{' '}
            <span className="badge">{label(REQUEST_TYPE, q.request_type)}</span>{' '}
            <span className="badge">{label(REQUEST_STATUS, q.status)}</span>
          </h2>
          <p className="muted small">
            {q.member?.display_name ?? 'Thành viên'} · mã {q.payment_code} · gửi {new Date(q.created_at).toLocaleString('vi-VN')}
            {SHIPS(q.request_type) && <> · {q.size_label} × {q.quantity}</>}
            {q.request_type === 'kit' && <> · {q.include_equipment ? 'kèm dụng cụ' : 'không dụng cụ'}</>}
            {q.price_vnd != null && <> · giá {formatVnd(q.price_vnd)}</>}
            {q.paid_at && <> · nhận tiền {new Date(q.paid_at).toLocaleString('vi-VN')}</>}
          </p>
          {q.pregnant_or_nursing && <p className="error small">Đang mang thai hoặc cho con bú: tránh retinoid, tinh dầu mạnh, hoạt chất liều cao.</p>}
          <details>
            <summary>Hồ sơ da</summary>
            <RequestProfile q={q} />
          </details>

          <div style={{ display: 'grid', gap: '0.6rem', marginTop: '0.8rem' }}>
            {(q.status === 'submitted' || q.status === 'quoted') && (
              <form action={updateRequest} className="row">
                <input type="hidden" name="id" value={q.id} />
                <input type="hidden" name="action" value="quote" />
                <input name="price" inputMode="numeric" required placeholder="Giá (VNĐ)" defaultValue={q.price_vnd ?? ''} style={{ width: 140 }} />
                <input name="note" placeholder="Ghi chú cho thành viên (dung tích, thời gian giao…)" defaultValue={q.staff_note ?? ''} style={{ flex: 1, minWidth: 220 }} />
                <button className="btn small" type="submit">{q.status === 'quoted' ? 'Cập nhật báo giá' : 'Báo giá'}</button>
              </form>
            )}
            {q.status === 'quoted' && (
              <div className="row">
                <Action id={q.id} action="confirm_paid" label={`Đã nhận ${formatVnd(q.price_vnd)} (nội dung ${q.payment_code})`} />
                <span className="muted small">Chỉ bấm khi đã thấy tiền vào tài khoản với đúng nội dung chuyển khoản.</span>
              </div>
            )}
            {(q.status === 'paid' || q.status === 'in_progress') && (
              <>
                {q.status === 'paid' && <div className="row"><Action id={q.id} action="start" label="Bắt đầu thiết kế" /></div>}
                {q.recipe ? (
                  <p className="small" style={{ margin: 0 }}>
                    Công thức: <Link href={`/recipes/${q.recipe.slug}`}>{q.recipe.title_vi}</Link> ({label(RECIPE_STATUS, q.recipe.status)}).
                    {q.recipe.status !== 'published' && ' Gửi duyệt và nhờ một điều hành viên khác xuất bản (sau khi duyệt cảnh báo) rồi mới giao được.'}
                  </p>
                ) : (
                  <form action={attachRecipe} className="row">
                    <input type="hidden" name="id" value={q.id} />
                    <select name="recipe_id" required defaultValue="">
                      <option value="" disabled>Chọn bản nháp của bạn để gắn</option>
                      {(drafts ?? []).map((r) => <option key={r.id} value={r.id}>{r.title_vi} ({label(RECIPE_STATUS, r.status)})</option>)}
                    </select>
                    <button className="btn small" type="submit">Gắn công thức</button>
                    <Link className="small" href="/recipes/new">+ Soạn công thức mới</Link>
                  </form>
                )}
                {q.recipe?.status === 'published' && q.request_type === 'recipe' && (
                  <div className="row"><Action id={q.id} action="deliver" label="Giao công thức cho thành viên" /></div>
                )}
                {q.recipe?.status === 'published' && SHIPS(q.request_type) && (
                  <form action={updateRequest} className="row">
                    <input type="hidden" name="id" value={q.id} />
                    <input type="hidden" name="action" value="ship" />
                    <input name="note" placeholder="Mã vận đơn (GHN, GHTK, Viettel Post…)" style={{ flex: 1, minWidth: 220 }} />
                    <button className="btn small" type="submit">{q.request_type === 'kit' ? 'Đã gửi bộ nguyên liệu' : 'Đã gửi sản phẩm'}</button>
                    <span className="muted small">Giao tới {q.ship_name} · {q.ship_phone} · {q.ship_address}</span>
                  </form>
                )}
              </>
            )}
            {q.recipe && q.request_type !== 'product' && ['paid', 'in_progress', 'shipped', 'delivered'].includes(q.status) && (
              <form action={updateRequest} style={{ display: 'grid', gap: '0.4rem' }}>
                <input type="hidden" name="id" value={q.id} />
                <input type="hidden" name="action" value="design_notes" />
                <label className="small">Ghi chú thiết kế (người đặt thấy khi nhận): vì sao chọn từng thành phần, tỷ lệ, cách điều chỉnh
                  <textarea name="note" maxLength={5000} rows={3} defaultValue={q.design_notes ?? ''} style={{ width: '100%' }} />
                </label>
                <div><button className="btn secondary small" type="submit">Lưu ghi chú thiết kế</button></div>
              </form>
            )}
            {q.status === 'shipped' && (
              <div className="row">
                <span className="small">Đã gửi{q.tracking_code && <>, mã vận đơn <strong>{q.tracking_code}</strong></>}.</span>
                <Action id={q.id} action="deliver" label="Khách đã nhận hàng" />
              </div>
            )}
            {OPEN.includes(q.status) && q.status !== 'shipped' && (
              <form action={updateRequest} className="row">
                <input type="hidden" name="id" value={q.id} />
                <input type="hidden" name="action" value="cancel" />
                <input name="note" placeholder="Lý do huỷ (thành viên thấy được)" style={{ flex: 1, minWidth: 220 }} />
                <button className="btn secondary small" type="submit">Huỷ yêu cầu</button>
                {(q.status === 'paid' || q.status === 'in_progress') && <span className="muted small">Nhớ hoàn tiền thủ công cho thành viên.</span>}
              </form>
            )}
          </div>
        </section>
      ))}
    </>
  )
}
