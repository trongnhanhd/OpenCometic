import Link from 'next/link'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import { CATEGORY, DIFFICULTY, PREMIUM_LICENSE_NAME, SKIN, formatVnd, label } from '@/lib/labels'
import { PAYMENT, paymentConfigured, vietQrUrl } from '@/lib/payment'
import { cancelPremiumOrder, subscribePremium } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Công thức premium',
  description: 'Công thức do ban biên tập soạn theo bộ tiêu chuẩn chi tiết về công thức, quy trình, công dụng và đối tượng sử dụng.',
}

type Plan = { id: string; name_vi: string; months: number; price_vnd: number }
type Order = { id: string; plan_id: string; months: number; price_vnd: number; payment_code: string; status: string; created_at: string; paid_at: string | null }
type Row = {
  id: string; slug: string; title_vi: string; description_vi: string | null; category: string; difficulty: string
  skin_types: string[]; benefits_vi: string | null; target_users_vi: string | null
}

const ORDER_STATUS: Record<string, string> = { pending: 'Chờ thanh toán', paid: 'Đã kích hoạt', cancelled: 'Đã huỷ' }

const STANDARDS = [
  { group: 'Công thức', items: ['Tỷ lệ từng thành phần theo pha, ghi rõ vai trò của mỗi thành phần', 'Nhiệt độ thực hiện từng pha', 'Hạn dùng ước tính và hướng dẫn bảo quản cụ thể', 'Qua kiểm tra tự động: tổng 100%, chất bảo quản, pH, giới hạn EU/ASEAN'] },
  { group: 'Quy trình', items: ['Ít nhất 5 bước, mỗi bước mô tả chi tiết', 'Danh sách dụng cụ đầy đủ', 'Công cụ tính khối lượng theo mẻ, bản in và file tải về'] },
  { group: 'Công dụng', items: ['Mô tả công dụng và hiệu quả mong đợi', 'Cách dùng: liều lượng, tần suất, thời điểm'] },
  { group: 'Đối tượng sử dụng', items: ['Đối tượng phù hợp và loại da / tóc', 'Ai không nên dùng, cách thử phản ứng trước khi dùng'] },
]

const BENEFITS = [
  'Xem đầy đủ mọi công thức premium: tỷ lệ, quy trình, dụng cụ, bản in, file tải về',
  'Đặt công thức độc quyền thiết kế riêng theo hồ sơ da (gói công thức, công thức + nguyên liệu, sản phẩm)',
  'Tra cứu pháp lý của công thức tại Mỹ, EU, ASEAN, Trung Quốc, Hàn Quốc và Việt Nam',
]

export default async function PremiumPage() {
  const { supabase, user, isStaff, isPremium, premiumUntil } = await getViewer()
  const [{ data: recipes }, { data: plans }, { data: orders }] = await Promise.all([
    supabase
      .from('recipes')
      .select('id, slug, title_vi, description_vi, category, difficulty, skin_types, benefits_vi, target_users_vi')
      .eq('visibility', 'premium')
      .eq('status', 'published')
      .order('updated_at', { ascending: false }),
    supabase.from('premium_plans').select('id, name_vi, months, price_vnd').eq('active', true).order('position'),
    user
      ? supabase.from('premium_orders').select('id, plan_id, months, price_vnd, payment_code, status, created_at, paid_at')
          .eq('member_id', user.id).order('created_at', { ascending: false }).limit(10)
      : Promise.resolve({ data: [] }),
  ])
  const list = (recipes ?? []) as Row[]
  const planList = (plans ?? []) as Plan[]
  const orderList = (orders ?? []) as Order[]
  const planName = new Map(planList.map((p) => [p.id, p.name_vi]))
  const pending = orderList.filter((o) => o.status === 'pending')
  const until = premiumUntil ? new Date(premiumUntil) : null
  const active = isPremium && !isStaff

  return (
    <>
      <Flash />
      <h1>Công thức premium</h1>
      <p>
        Công thức mở do cộng đồng đóng góp và chia sẻ tự do theo CC BY-SA 4.0. Công thức premium do ban biên tập soạn, phải đạt bộ
        tiêu chuẩn chi tiết dưới đây trước khi xuất bản, và dành cho thành viên đăng ký gói premium.
      </p>

      {user && (
        <div className={`notice${active ? ' ok-box' : ''}`} style={{ marginBottom: '1rem' }}>
          {isStaff
            ? 'Bạn thuộc ban quản trị nên xem được đầy đủ mọi công thức premium.'
            : active
              ? <>Gói premium của bạn còn hạn đến <strong>{until!.toLocaleDateString('vi-VN')}</strong>. Gia hạn bất cứ lúc nào, thời gian được cộng dồn.</>
              : until
                ? <>Gói premium của bạn đã hết hạn ngày {until.toLocaleDateString('vi-VN')}.</>
                : 'Bạn chưa có gói premium.'}
        </div>
      )}

      <h2>Tiêu chuẩn của công thức premium</h2>
      <div className="tiers">
        {STANDARDS.map((g) => (
          <div key={g.group} className="card">
            <strong>{g.group}</strong>
            <ul className="small" style={{ marginBottom: 0 }}>{g.items.map((i) => <li key={i}>{i}</li>)}</ul>
          </div>
        ))}
      </div>

      <h2>Công thức premium ({list.length})</h2>
      {list.length === 0 ? (
        <p className="muted">Ban biên tập đang hoàn thiện những công thức premium đầu tiên.</p>
      ) : (
        <div className="grid">
          {list.map((r) => (
            <Link key={r.id} href={`/recipes/${r.slug}`} className="card recipe-card">
              <span className="badge premium">Premium</span>
              <h3 style={{ margin: '0.3rem 0' }}>{r.title_vi}</h3>
              <div className="chips">
                <span className="chip">{label(CATEGORY, r.category)}</span>
                <span className="chip">{label(DIFFICULTY, r.difficulty)}</span>
                {r.skin_types.slice(0, 3).map((s) => <span key={s} className="chip">{label(SKIN, s)}</span>)}
              </div>
              {(r.benefits_vi || r.description_vi) && <p className="small">{(r.benefits_vi || r.description_vi)!.slice(0, 160)}{(r.benefits_vi || r.description_vi)!.length > 160 ? '…' : ''}</p>}
              {r.target_users_vi && <p className="muted small" style={{ margin: 0 }}>Dành cho: {r.target_users_vi.slice(0, 100)}{r.target_users_vi.length > 100 ? '…' : ''}</p>}
            </Link>
          ))}
        </div>
      )}

      <h2 id="goi">Gói thành viên premium</h2>
      <ul>{BENEFITS.map((b) => <li key={b}>{b}</li>)}</ul>
      <p className="small muted">
        Thanh toán bằng chuyển khoản ngân hàng; ban quản trị xác nhận khi nhận được tiền (thường trong một ngày làm việc).
        Công thức premium dùng theo điều khoản “{PREMIUM_LICENSE_NAME}”: tự làm cho bản thân, không chia sẻ lại công thức.
      </p>
      <div className="tiers">
        {planList.map((p) => (
          <div key={p.id} className="card tier">
            <strong>{p.name_vi}</strong>
            <div className="price">{formatVnd(p.price_vnd)}</div>
            <p className="muted small">{p.months > 1 ? `≈ ${formatVnd(Math.round(p.price_vnd / p.months))} / tháng` : 'Gia hạn theo tháng'}</p>
            {user ? (
              <form action={subscribePremium}>
                <input type="hidden" name="plan_id" value={p.id} />
                <button className="btn" type="submit">{active ? 'Gia hạn' : 'Đăng ký'}</button>
              </form>
            ) : (
              <Link className="btn" href="/login?next=/premium">Đăng nhập để đăng ký</Link>
            )}
          </div>
        ))}
      </div>

      {user && orderList.length > 0 && (
        <section id="don">
          <h2>Đơn đăng ký của bạn</h2>
          {pending.map((o) => (
            <div key={o.id} className="card" style={{ marginBottom: '1rem' }}>
              <strong>{planName.get(o.plan_id) ?? o.plan_id}: chuyển {formatVnd(o.price_vnd)}</strong>
              {paymentConfigured() ? (
                <>
                  <div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={vietQrUrl(o.price_vnd, o.payment_code)} alt={`Mã QR chuyển khoản ${formatVnd(o.price_vnd)}`} width={260} height={260} style={{ maxWidth: '100%', height: 'auto' }} />
                  </div>
                  <p className="small">
                    Quét mã bằng ứng dụng ngân hàng. Nếu chuyển tay: số tài khoản <strong>{PAYMENT.accountNo}</strong>
                    {PAYMENT.accountName && <> ({PAYMENT.accountName})</>}, số tiền <strong>{formatVnd(o.price_vnd)}</strong>,
                    nội dung <strong>{o.payment_code}</strong>.
                  </p>
                </>
              ) : (
                <p className="small">Ban quản trị sẽ gửi thông tin chuyển khoản. Khi chuyển, ghi nội dung <strong>{o.payment_code}</strong>.</p>
              )}
              <form action={cancelPremiumOrder}>
                <input type="hidden" name="id" value={o.id} />
                <button className="btn secondary small" type="submit">Huỷ đơn này</button>
              </form>
            </div>
          ))}
          <table className="small">
            <thead><tr><th>Ngày</th><th>Gói</th><th className="num">Số tiền</th><th>Nội dung CK</th><th>Trạng thái</th></tr></thead>
            <tbody>
              {orderList.map((o) => (
                <tr key={o.id}>
                  <td>{new Date(o.created_at).toLocaleDateString('vi-VN')}</td>
                  <td>{planName.get(o.plan_id) ?? `${o.months} tháng`}</td>
                  <td className="num">{formatVnd(o.price_vnd)}</td>
                  <td>{o.payment_code}</td>
                  <td>{ORDER_STATUS[o.status] ?? o.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      {!isPremium && (
        <p className="muted small" style={{ marginTop: '1.5rem' }}>
          Muốn công thức thiết kế riêng theo hồ sơ da của bạn? Xem <Link href="/exclusive">Công thức độc quyền</Link>.
        </p>
      )}
    </>
  )
}
