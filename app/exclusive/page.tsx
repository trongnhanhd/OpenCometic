import Link from 'next/link'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import Icon, { type IconName } from '@/components/Icon'
import SkinProfileFields, { SKIN_PROFILE_COLUMNS, type SkinProfile } from '@/components/SkinProfileFields'
import { CATEGORY, PREFERENCE, REQUEST_STATUS, REQUEST_TYPE, formatVnd, label } from '@/lib/labels'
import { createRequest } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Công thức độc quyền' }

const TIERS = [
  {
    key: 'recipe',
    icon: 'science' as IconName,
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
    icon: 'inventory_2' as IconName,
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
    icon: 'spa' as IconName,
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

const REQ_CHIP: Record<string, string> = { quoted: 'ai', paid: 'mint', in_progress: 'mint', shipped: 'mint', delivered: 'mint', cancelled: 'danger' }

export default async function Exclusive({ searchParams }: { searchParams: Promise<{ hs?: string }> }) {
  const { hs } = await searchParams
  const { supabase, user, isPremium } = await getViewer()
  const { data: skinRows } = user && isPremium
    ? await supabase.from('skin_profiles').select(SKIN_PROFILE_COLUMNS).order('is_default', { ascending: false }).order('created_at')
    : { data: null }
  const skins = (skinRows ?? []) as SkinProfile[]
  const skin = skins.find((p) => p.id === hs) ?? skins.find((p) => p.is_default) ?? null
  const { data: mine } = user
    ? await supabase
        .from('custom_requests')
        .select('id, status, request_type, product_form, price_vnd, created_at, recipe:recipes!custom_requests_recipe_id_fkey(slug, title_vi)')
        .eq('member_id', user.id)
        .order('created_at', { ascending: false })
    : { data: null }

  const myRequests = (mine ?? []) as unknown as { id: string; status: string; request_type: string; product_form: string; price_vnd: number | null; created_at: string; recipe: { slug: string; title_vi: string } | null }[]

  return (
    <div className="exclusive-page">
      <header className="page-head premium-head">
        <span className="chip ai doc-eyebrow"><Icon name="auto_awesome" /> Dành cho premium</span>
        <h1>Công thức độc quyền</h1>
        <p className="lead">
          Thiết kế riêng theo hồ sơ da của bạn, có tính phí. Gói nào cũng dùng chung một công thức riêng,
          được kiểm tra tự động và kiểm duyệt cảnh báo an toàn như mọi công thức cộng đồng.
        </p>
        <div className="chips"><a className="chip big active" href="#dat-cong-thuc"><Icon name="add_circle" /> Đặt công thức</a><Link className="chip big" href="/premium#goi"><Icon name="payments" /> Gói premium</Link></div>
      </header>

      <div className="tiers">
        {TIERS.map((t, i) => (
          <div key={t.key} className="card tier">
            <div className="tier-top"><span className="tier-icon"><Icon name={t.icon} /></span><span className="chip">Gói {i + 1}</span></div>
            <h2>{t.title}</h2>
            <p className="tier-who">{t.who}</p>
            <ul className="tier-gets">{t.gets.map((g) => <li key={g}><Icon name="verified" /> <span>{g}</span></li>)}</ul>
            <p className="tier-delivery small"><Icon name="storefront" /> {t.delivery}</p>
          </div>
        ))}
      </div>

      <div className="exclusive-how">
        <section>
          <div className="section-head"><h2>Cách hoạt động</h2></div>
          <ol className="steps-flow">
            <li>Đăng ký <Link href="/premium#goi">gói premium</Link> (nếu chưa có), chọn gói, gửi hồ sơ da (và địa chỉ nhận hàng với gói 2, 3).</li>
            <li>Ban quản trị xem hồ sơ và báo giá.</li>
            <li>Bạn chuyển khoản theo mã QR, nội dung là mã yêu cầu. Ban quản trị xác nhận khi nhận được tiền.</li>
            <li>Người thiết kế soạn công thức, công thức được kiểm duyệt an toàn.</li>
            <li>Gói 1: nhận công thức trên trang. Gói 2: nhận công thức và bộ nguyên liệu. Gói 3: nhận sản phẩm. Hàng gửi đi có mã vận đơn.</li>
          </ol>
        </section>
        <aside className="card tonal safety-note small">
          <h3 className="aside-title"><Icon name="warning" /> Lưu ý an toàn</h3>
          <p>Đây là mỹ phẩm tự làm, không phải tư vấn y khoa hay điều trị bệnh da. Nếu bạn có mụn viêm nặng, chàm,
          vảy nến hay da đang tổn thương, hãy gặp bác sĩ da liễu trước.</p>
          <p>Luôn thử trên một vùng da nhỏ 24–48 giờ trước khi dùng. Công thức độc quyền chỉ dùng cho bản thân, không chia sẻ lại hay bán.</p>
        </aside>
      </div>

      <Flash />

      {user && myRequests.length > 0 && (
        <section className="exclusive-mine">
          <div className="section-head"><h2>Yêu cầu của tôi</h2><span className="count-pill">{myRequests.length} yêu cầu</span></div>
          <div className="table-wrap data-table"><table>
            <thead><tr><th>Sản phẩm</th><th>Gói</th><th>Trạng thái</th><th className="num">Giá</th><th>Công thức</th><th>Ngày gửi</th></tr></thead>
            <tbody>
              {myRequests.map((q) => (
                <tr key={q.id}>
                  <td><Link href={`/exclusive/${q.id}`}><strong>{q.product_form}</strong></Link></td>
                  <td>{label(REQUEST_TYPE, q.request_type)}</td>
                  <td><span className={`chip ${REQ_CHIP[q.status] ?? ''}`}>{label(REQUEST_STATUS, q.status)}</span></td>
                  <td className="num mono-num">{formatVnd(q.price_vnd)}</td>
                  <td>{['shipped', 'delivered'].includes(q.status) && q.recipe ? <Link href={`/recipes/${q.recipe.slug}`}>{q.recipe.title_vi}</Link> : <span className="muted">–</span>}</td>
                  <td className="muted">{new Date(q.created_at).toLocaleDateString('vi-VN')}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </section>
      )}

      <div className="section-head" id="dat-cong-thuc"><h2>Đặt công thức độc quyền</h2></div>
      {!user ? (
        <p className="empty-state">Đăng nhập để đặt công thức riêng. <Link className="btn pill" href="/login?next=/exclusive">Đăng nhập</Link></p>
      ) : !isPremium ? (
        <div className="card paywall">
          <strong>Công thức độc quyền dành cho thành viên premium.</strong>
          <p className="small">
            Đăng ký gói premium để đặt công thức thiết kế riêng, đồng thời xem đầy đủ công thức premium và tra cứu pháp lý của công thức
            tại Mỹ, EU, ASEAN, Trung Quốc, Hàn Quốc và Việt Nam. Các yêu cầu bạn đã gửi trước đây vẫn được xử lý bình thường.
          </p>
          <Link className="btn pill" href="/premium#goi">Đăng ký premium</Link>
        </div>
      ) : (
        <form key={skin?.id ?? 'trong'} action={createRequest} className="card post-form exclusive-form">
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
            <label className="field"><span>Nhóm</span>
              <select name="category" required defaultValue="face_care">
                {Object.entries(CATEGORY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label className="field"><span>Loại sản phẩm</span>
              <input name="product_form" required minLength={2} maxLength={120} placeholder="Ví dụ: kem dưỡng ban đêm, serum, bơ dưỡng thể, dầu gội" />
            </label>
            <div className="only-kit">
              <div className="form-row">
                <label className="field"><span>Khối lượng một mẻ</span><input name="size_kit" maxLength={40} placeholder="Ví dụ: 100 g" /></label>
                <label className="field"><span>Số bộ</span><input name="qty_kit" type="number" min={1} max={20} defaultValue={1} /></label>
              </div>
              <label className="check-chip"><input type="checkbox" name="include_equipment" /><span>Kèm bộ dụng cụ (cân, cốc chịu nhiệt, nhiệt kế, hũ đựng)</span></label>
            </div>
            <div className="only-product">
              <div className="form-row">
                <label className="field"><span>Dung tích / khối lượng mỗi hũ</span><input name="size_product" maxLength={40} placeholder="Ví dụ: 30 ml, 50 g" /></label>
                <label className="field"><span>Số hũ</span><input name="qty_product" type="number" min={1} max={20} defaultValue={1} /></label>
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend>3. Hồ sơ da</legend>
            {skins.length > 0 ? (
              <nav className="chips skin-pick" aria-label="Chọn hồ sơ da">
                <span className="muted small">Điền từ hồ sơ:</span>
                {skins.map((p) => p.id === skin?.id ? (
                  <span key={p.id} className="chip active" aria-current="true"><Icon name="face" /> {p.name}</span>
                ) : (
                  <Link key={p.id} className="chip" href={`/exclusive?hs=${p.id}#dat-cong-thuc`}><Icon name="face" /> {p.name}</Link>
                ))}
                <Link className="small" href="/my/skin">Quản lý hồ sơ da</Link>
              </nav>
            ) : (
              <p className="small muted plain-tip">Mẹo: lưu <Link href="/my/skin">hồ sơ da</Link> để lần sau không phải điền lại.</p>
            )}
            <SkinProfileFields p={skin} />
          </fieldset>

          <fieldset>
            <legend>4. Ưu tiên và mong muốn</legend>
            <div className="check-chips">
              {Object.entries(PREFERENCE).map(([k, v]) => (
                <label key={k} className="check-chip"><input type="checkbox" name="preferences" value={k} defaultChecked={skin?.preferences.includes(k)} /><span>{v}</span></label>
              ))}
            </div>
            <label className="field"><span>Bạn mong muốn sản phẩm giúp gì?</span>
              <textarea name="goals" required minLength={5} maxLength={2000} rows={4} />
            </label>
          </fieldset>

          <fieldset className="only-ship">
            <legend>5. Giao hàng</legend>
            <div className="form-row">
              <label className="field"><span>Tên người nhận</span><input name="ship_name" maxLength={120} autoComplete="name" /></label>
              <label className="field"><span>Số điện thoại</span><input name="ship_phone" type="tel" maxLength={20} autoComplete="tel" /></label>
            </div>
            <label className="field"><span>Địa chỉ giao hàng</span>
              <textarea name="ship_address" maxLength={500} rows={2} autoComplete="street-address" placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành" />
            </label>
          </fieldset>

          <label className="small consent-line">
            <input type="checkbox" name="consent" required /> Tôi đồng ý để OpenCosmetic lưu hồ sơ da (và thông tin giao hàng nếu có). Chỉ tôi và
            ban quản trị xem được; tôi có thể yêu cầu xoá bất cứ lúc nào (xem <Link href="/privacy">chính sách quyền riêng tư</Link>).
          </label>
          <div className="form-foot"><button className="btn pill" type="submit">Gửi yêu cầu</button></div>
        </form>
      )}
    </div>
  )
}
