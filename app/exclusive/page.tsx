import Link from 'next/link'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import { CATEGORY, CONCERN, PREFERENCE, REQUEST_STATUS, REQUEST_TYPE, SENSITIVITY, SKIN_TYPE, formatVnd, label } from '@/lib/labels'
import { createRequest } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Công thức độc quyền' }

const TIERS = [
  {
    key: 'recipe',
    title: 'Công thức',
    who: 'Cho người muốn tìm hiểu, nghiên cứu công thức',
    gets: [
      'Công thức riêng theo hồ sơ da: tỷ lệ %, quy đổi gam, quy trình từng bước, nhãn INCI',
      'Ghi chú thiết kế: vì sao chọn từng thành phần, vai trò, cách điều chỉnh',
      'Cảnh báo an toàn đã kiểm duyệt',
    ],
    delivery: 'Nhận trực tuyến trên trang, tải JSON hoặc bản in',
  },
  {
    key: 'kit',
    title: 'Công thức + nguyên liệu',
    who: 'Cho người muốn có công thức và tự tay làm',
    gets: [
      'Mọi thứ của gói Công thức',
      'Bộ nguyên liệu cân sẵn đúng một mẻ, dán nhãn theo pha',
      'Tuỳ chọn kèm dụng cụ: cân, cốc chịu nhiệt, nhiệt kế, hũ đựng',
    ],
    delivery: 'Công thức trên trang + giao bộ nguyên liệu tận nhà',
  },
  {
    key: 'product',
    title: 'Sản phẩm',
    who: 'Cho người muốn có sản phẩm dành riêng cho cá nhân',
    gets: [
      'Sản phẩm làm sẵn theo công thức riêng, đóng hũ',
      'Nhãn ghi thành phần, ngày làm và hạn dùng',
      'Xem được bảng thành phần trên trang',
    ],
    delivery: 'Giao sản phẩm tận nhà',
  },
] as const

export default async function Exclusive() {
  const { supabase, user, isPremium } = await getViewer()
  const { data: mine } = user
    ? await supabase
        .from('custom_requests')
        .select('id, status, request_type, product_form, price_vnd, created_at, recipe:recipes!custom_requests_recipe_id_fkey(slug, title_vi)')
        .eq('member_id', user.id)
        .order('created_at', { ascending: false })
    : { data: null }

  return (
    <div style={{ maxWidth: 960 }}>
      <h1>Công thức độc quyền</h1>
      <p>
        Thiết kế riêng theo hồ sơ da của bạn, có tính phí, <strong>dành cho thành viên premium</strong>. Chọn gói phù hợp với mục đích. Gói nào cũng dùng chung một công thức riêng,
        được kiểm tra tự động và kiểm duyệt cảnh báo an toàn như mọi công thức cộng đồng.
      </p>

      <div className="tiers">
        {TIERS.map((t, i) => (
          <div key={t.key} className="card tier">
            <div className="muted small">Gói {i + 1}</div>
            <h2>{t.title}</h2>
            <p className="small"><strong>{t.who}</strong></p>
            <ul className="small">{t.gets.map((g) => <li key={g}>{g}</li>)}</ul>
            <p className="small muted" style={{ marginBottom: 0 }}>{t.delivery}</p>
          </div>
        ))}
      </div>

      <h2>Cách hoạt động</h2>
      <ol className="steps-flow">
        <li>Đăng ký <Link href="/premium#goi">gói premium</Link> (nếu chưa có), chọn gói, gửi hồ sơ da (và địa chỉ nhận hàng với gói 2, 3).</li>
        <li>Ban quản trị xem hồ sơ và báo giá.</li>
        <li>Bạn chuyển khoản theo mã QR, nội dung là mã yêu cầu. Ban quản trị xác nhận khi nhận được tiền.</li>
        <li>Người thiết kế soạn công thức, công thức được kiểm duyệt an toàn.</li>
        <li>Gói 1: nhận công thức trên trang. Gói 2: nhận công thức và bộ nguyên liệu. Gói 3: nhận sản phẩm. Hàng gửi đi có mã vận đơn.</li>
      </ol>
      <div className="card small">
        <strong>Lưu ý an toàn:</strong> đây là mỹ phẩm tự làm, không phải tư vấn y khoa hay điều trị bệnh da. Nếu bạn có mụn viêm nặng, chàm,
        vảy nến hay da đang tổn thương, hãy gặp bác sĩ da liễu trước. Luôn thử trên một vùng da nhỏ 24–48 giờ trước khi dùng.
        Công thức độc quyền chỉ dùng cho bản thân, không chia sẻ lại hay bán.
      </div>

      <Flash />

      {user && (mine ?? []).length > 0 && (
        <>
          <h2>Yêu cầu của tôi</h2>
          <table>
            <thead><tr><th>Gói</th><th>Sản phẩm</th><th>Trạng thái</th><th>Giá</th><th>Công thức</th><th>Ngày gửi</th></tr></thead>
            <tbody>
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {(mine as any[]).map((q) => (
                <tr key={q.id}>
                  <td>{label(REQUEST_TYPE, q.request_type)}</td>
                  <td><Link href={`/exclusive/${q.id}`}>{q.product_form}</Link></td>
                  <td>{label(REQUEST_STATUS, q.status)}</td>
                  <td>{formatVnd(q.price_vnd)}</td>
                  <td>{['shipped', 'delivered'].includes(q.status) && q.recipe ? <Link href={`/recipes/${q.recipe.slug}`}>{q.recipe.title_vi}</Link> : ''}</td>
                  <td>{new Date(q.created_at).toLocaleDateString('vi-VN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <h2 id="dat-cong-thuc">Đặt công thức độc quyền</h2>
      {!user ? (
        <p><Link className="btn" href="/login?next=/exclusive">Đăng nhập để đặt</Link></p>
      ) : !isPremium ? (
        <div className="card paywall">
          <strong>Công thức độc quyền dành cho thành viên premium.</strong>
          <p className="small">
            Đăng ký gói premium để đặt công thức thiết kế riêng, đồng thời xem đầy đủ công thức premium và tra cứu pháp lý của công thức
            tại Mỹ, EU, ASEAN, Trung Quốc, Hàn Quốc và Việt Nam. Các yêu cầu bạn đã gửi trước đây vẫn được xử lý bình thường.
          </p>
          <Link className="btn" href="/premium#goi">Đăng ký premium</Link>
        </div>
      ) : (
        <form action={createRequest} className="card exclusive-form" style={{ display: 'grid', gap: '0.9rem' }}>
          <fieldset>
            <legend>1. Chọn gói</legend>
            <div className="tier-pick">
              {TIERS.map((t, i) => (
                <label key={t.key}>
                  <input type="radio" name="request_type" value={t.key} defaultChecked={i === 0} />
                  <span><strong>{t.title}</strong><br /><span className="small muted">{t.who}</span></span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend>2. Sản phẩm bạn muốn</legend>
            <label>Nhóm<br />
              <select name="category" required defaultValue="face_care">
                {Object.entries(CATEGORY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label>Loại sản phẩm<br />
              <input name="product_form" required minLength={2} maxLength={120} placeholder="Ví dụ: kem dưỡng ban đêm, serum, bơ dưỡng thể, dầu gội" style={{ width: '100%' }} />
            </label>
            <div className="only-kit">
              <label>Khối lượng một mẻ<br /><input name="size_kit" maxLength={40} placeholder="Ví dụ: 100 g" /></label>{' '}
              <label>Số bộ<br /><input name="qty_kit" type="number" min={1} max={20} defaultValue={1} style={{ width: 90 }} /></label>
              <label style={{ display: 'block', marginTop: '0.5rem' }}><input type="checkbox" name="include_equipment" /> Kèm bộ dụng cụ (cân, cốc chịu nhiệt, nhiệt kế, hũ đựng)</label>
            </div>
            <div className="only-product">
              <label>Dung tích / khối lượng mỗi hũ<br /><input name="size_product" maxLength={40} placeholder="Ví dụ: 30 ml, 50 g" /></label>{' '}
              <label>Số hũ<br /><input name="qty_product" type="number" min={1} max={20} defaultValue={1} style={{ width: 90 }} /></label>
            </div>
          </fieldset>

          <fieldset>
            <legend>3. Hồ sơ da</legend>
            <label>Loại da<br />
              <select name="skin_type" required defaultValue="">
                <option value="" disabled>Chọn loại da</option>
                {Object.entries(SKIN_TYPE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label>Mức độ nhạy cảm<br />
              <select name="sensitivity" defaultValue="low">
                {Object.entries(SENSITIVITY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <div>
              <p style={{ margin: '0 0 0.3rem' }}>Vấn đề da đang gặp</p>
              <div className="checks">
                {Object.entries(CONCERN).map(([k, v]) => (
                  <label key={k}><input type="checkbox" name="concerns" value={k} /> {v}</label>
                ))}
              </div>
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
            <legend>4. Ưu tiên và mong muốn</legend>
            <div className="checks">
              {Object.entries(PREFERENCE).map(([k, v]) => (
                <label key={k}><input type="checkbox" name="preferences" value={k} /> {v}</label>
              ))}
            </div>
            <label>Bạn mong muốn sản phẩm giúp gì?<br />
              <textarea name="goals" required minLength={5} maxLength={2000} rows={4} style={{ width: '100%' }} />
            </label>
          </fieldset>

          <fieldset className="only-ship">
            <legend>5. Giao hàng</legend>
            <label>Tên người nhận<br /><input name="ship_name" maxLength={120} autoComplete="name" style={{ width: '100%' }} /></label>
            <label>Số điện thoại<br /><input name="ship_phone" type="tel" maxLength={20} autoComplete="tel" /></label>
            <label>Địa chỉ giao hàng<br />
              <textarea name="ship_address" maxLength={500} rows={2} autoComplete="street-address" placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành" style={{ width: '100%' }} />
            </label>
          </fieldset>

          <label className="small">
            <input type="checkbox" name="consent" required /> Tôi đồng ý để OpenCosmetic lưu hồ sơ da (và thông tin giao hàng nếu có). Chỉ tôi và
            ban quản trị xem được; tôi có thể yêu cầu xoá bất cứ lúc nào (xem <Link href="/privacy">chính sách quyền riêng tư</Link>).
          </label>
          <div><button className="btn" type="submit">Gửi yêu cầu</button></div>
        </form>
      )}
    </div>
  )
}
