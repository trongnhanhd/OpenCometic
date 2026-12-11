import Link from 'next/link'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import { CATEGORY, CONCERN, PREFERENCE, REQUEST_STATUS, REQUEST_TYPE, SENSITIVITY, SKIN_TYPE, formatVnd, label } from '@/lib/labels'
import { createRequest } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Công thức độc quyền' }

export default async function Exclusive() {
  const { supabase, user } = await getViewer()
  const { data: mine } = user
    ? await supabase
        .from('custom_requests')
        .select('id, status, request_type, product_form, price_vnd, created_at, recipe:recipes!custom_requests_recipe_id_fkey(slug, title_vi)')
        .eq('member_id', user.id)
        .order('created_at', { ascending: false })
    : { data: null }

  return (
    <div style={{ maxWidth: 820 }}>
      <h1>Công thức độc quyền</h1>
      <p>
        Hai lựa chọn: <strong>yêu cầu công thức</strong> (nhận công thức riêng để tự làm) hoặc <strong>yêu cầu sản phẩm</strong> (OpenCosmetic
        làm sẵn sản phẩm theo công thức riêng và gửi hàng cho bạn). Công thức thiết kế riêng theo hồ sơ da của bạn. Bạn mô tả làn da, vấn đề đang gặp và mong muốn; người thiết kế của OpenCosmetic
        soạn một công thức chỉ dành cho bạn, có tính phí. Công thức vẫn đi qua đủ kiểm tra tự động và kiểm duyệt cảnh báo an toàn như
        mọi công thức cộng đồng.
      </p>
      <ol className="steps-flow">
        <li>Gửi hồ sơ da và sản phẩm bạn muốn.</li>
        <li>Ban quản trị xem hồ sơ và báo giá.</li>
        <li>Bạn chuyển khoản theo mã QR, ghi đúng nội dung là mã yêu cầu. Ban quản trị xác nhận khi nhận được tiền.</li>
        <li>Người thiết kế soạn công thức, công thức được kiểm duyệt an toàn. Yêu cầu công thức: công thức được giao cho bạn. Yêu cầu sản phẩm: sản phẩm được làm và gửi hàng kèm mã vận đơn.</li>
        <li>Chỉ bạn xem và tải được công thức. Công thức độc quyền chỉ dùng cho bản thân, không chia sẻ lại hay bán.</li>
      </ol>
      <div className="card small">
        <strong>Lưu ý an toàn:</strong> đây là công thức mỹ phẩm tự làm, không phải tư vấn y khoa hay điều trị bệnh da.
        Nếu bạn có mụn viêm nặng, chàm, vảy nến hay da đang tổn thương, hãy gặp bác sĩ da liễu trước. Luôn thử trên một vùng da nhỏ 24–48 giờ
        trước khi dùng.
      </div>

      <Flash />

      {user && (mine ?? []).length > 0 && (
        <>
          <h2>Yêu cầu của tôi</h2>
          <table>
            <thead><tr><th>Loại</th><th>Sản phẩm</th><th>Trạng thái</th><th>Giá</th><th>Công thức</th><th>Ngày gửi</th></tr></thead>
            <tbody>
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {(mine as any[]).map((q) => (
                <tr key={q.id}>
                  <td>{label(REQUEST_TYPE, q.request_type)}</td>
                  <td><Link href={`/exclusive/${q.id}`}>{q.product_form}</Link></td>
                  <td>{label(REQUEST_STATUS, q.status)}</td>
                  <td>{formatVnd(q.price_vnd)}</td>
                  <td>{q.status === 'delivered' && q.recipe ? <Link href={`/recipes/${q.recipe.slug}`}>{q.recipe.title_vi}</Link> : ''}</td>
                  <td>{new Date(q.created_at).toLocaleDateString('vi-VN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <h2 id="dat-cong-thuc">Đặt công thức</h2>
      {!user ? (
        <p><Link className="btn" href="/login?next=/exclusive">Đăng nhập để đặt công thức</Link></p>
      ) : (
        <form action={createRequest} className="card" style={{ display: 'grid', gap: '0.9rem' }}>
          <fieldset>
            <legend>Bạn muốn nhận gì?</legend>
            <label><input type="radio" name="request_type" value="recipe" defaultChecked /> <strong>Yêu cầu công thức</strong>: nhận công thức riêng để tự làm</label>
            <label><input type="radio" name="request_type" value="product" /> <strong>Yêu cầu sản phẩm</strong>: làm sẵn và gửi hàng cho tôi (điền thêm mục giao hàng bên dưới)</label>
          </fieldset>
          <fieldset>
            <legend>Sản phẩm bạn muốn</legend>
            <label>Nhóm<br />
              <select name="category" required defaultValue="face_care">
                {Object.entries(CATEGORY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>{' '}
            <label>Loại sản phẩm<br />
              <input name="product_form" required minLength={2} maxLength={120} placeholder="Ví dụ: kem dưỡng ban đêm, serum, dầu gội" style={{ width: '100%' }} />
            </label>
          </fieldset>
          <fieldset>
            <legend>Hồ sơ da</legend>
            <label>Loại da<br />
              <select name="skin_type" required defaultValue="">
                <option value="" disabled>Chọn loại da</option>
                {Object.entries(SKIN_TYPE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>{' '}
            <label>Mức độ nhạy cảm<br />
              <select name="sensitivity" defaultValue="low">
                {Object.entries(SENSITIVITY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <p style={{ marginBottom: '0.3rem' }}>Vấn đề da đang gặp</p>
            <div className="checks">
              {Object.entries(CONCERN).map(([k, v]) => (
                <label key={k}><input type="checkbox" name="concerns" value={k} /> {v}</label>
              ))}
            </div>
            <label>Dị ứng hoặc chất từng gây kích ứng<br />
              <textarea name="allergies" maxLength={1000} rows={2} placeholder="Ví dụ: tinh dầu cam, dầu hạnh nhân" style={{ width: '100%' }} />
            </label>
            <label>Sản phẩm đang dùng<br />
              <textarea name="current_products" maxLength={1000} rows={2} placeholder="Ví dụ: sữa rửa mặt dịu nhẹ, kem chống nắng; có dùng retinol, AHA/BHA không" style={{ width: '100%' }} />
            </label>
            <label>Khí hậu, môi trường sống<br />
              <input name="climate" maxLength={200} placeholder="Ví dụ: TP.HCM nóng ẩm, làm việc phòng máy lạnh" style={{ width: '100%' }} />
            </label>
            <label><input type="checkbox" name="pregnant_or_nursing" /> Đang mang thai hoặc cho con bú</label>
          </fieldset>
          <fieldset>
            <legend>Ưu tiên và mong muốn</legend>
            <div className="checks">
              {Object.entries(PREFERENCE).map(([k, v]) => (
                <label key={k}><input type="checkbox" name="preferences" value={k} /> {v}</label>
              ))}
            </div>
            <label>Bạn mong muốn sản phẩm giúp gì?<br />
              <textarea name="goals" required minLength={5} maxLength={2000} rows={4} style={{ width: '100%' }} />
            </label>
          </fieldset>
          <fieldset>
            <legend>Giao hàng (chỉ cho yêu cầu sản phẩm)</legend>
            <label>Dung tích / khối lượng mỗi hũ<br />
              <input name="size_label" maxLength={40} placeholder="Ví dụ: 30 ml, 50 g" />
            </label>
            <label>Số lượng<br />
              <input name="quantity" type="number" min={1} max={20} defaultValue={1} style={{ width: 90 }} />
            </label>
            <label>Tên người nhận<br /><input name="ship_name" maxLength={120} autoComplete="name" style={{ width: '100%' }} /></label>
            <label>Số điện thoại<br /><input name="ship_phone" type="tel" maxLength={20} autoComplete="tel" /></label>
            <label>Địa chỉ giao hàng<br />
              <textarea name="ship_address" maxLength={500} rows={2} autoComplete="street-address" placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành" style={{ width: '100%' }} />
            </label>
          </fieldset>
          <label className="small">
            <input type="checkbox" name="consent" required /> Tôi đồng ý để OpenCosmetic lưu hồ sơ da (và thông tin giao hàng nếu có). Chỉ tôi và ban quản trị xem được;
            tôi có thể yêu cầu xoá bất cứ lúc nào (xem <Link href="/privacy">chính sách quyền riêng tư</Link>).
          </label>
          <div><button className="btn" type="submit">Gửi yêu cầu</button></div>
        </form>
      )}
    </div>
  )
}
