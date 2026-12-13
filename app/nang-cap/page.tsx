import Link from 'next/link'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import Icon, { type IconName } from '@/components/Icon'
import { CATEGORY, DIFFICULTY, PREMIUM_LICENSE_NAME, SKIN, formatVnd, label } from '@/lib/labels'
import { PAYMENT, paymentConfigured, vietQrUrl } from '@/lib/payment'
import { cancelPremiumOrder, subscribePremium } from './actions'
import PlanTable from '@/components/PlanTable'
import { PLAN_HIGHLIGHTS } from '@/lib/features'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Nâng cấp gói: Miễn phí và Pro',
  description: 'So sánh gói Miễn phí và gói Pro của OpenCosmetic: công thức do ban biên tập soạn, công cụ tối ưu, học từ phản hồi da, pháp lý.',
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

export default async function UpgradePage() {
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

  const bestPlan = planList.reduce<Plan | null>((b, p) => (!b || p.price_vnd / p.months < b.price_vnd / b.months ? p : b), null)
  const STD_ICONS: IconName[] = ['science', 'verified', 'biotech', 'warning', 'inventory_2', 'spa']

  return (
    <>
      <Flash />
      <header className="page-head premium-head">
        <span className="chip ai doc-eyebrow"><Icon name="auto_awesome" /> Nâng cấp gói</span>
        <h1>Miễn phí hay Pro?</h1>
        <p className="lead">
          Gói Miễn phí đủ để học, tự phối và làm mỹ phẩm an toàn. Gói Pro thêm công thức do ban biên tập soạn và các công cụ nâng cao
          cho người làm thường xuyên.
        </p>
      </header>

      {user && (isStaff || until) && (
        <div className={`status-card${active || isStaff ? ' on' : ''}`}>
          <Icon name={active || isStaff ? 'verified' : 'payments'} />
          <div>
            {isStaff
              ? 'Bạn thuộc ban quản trị nên xem được đầy đủ mọi công thức Pro.'
              : active
                ? <>Gói Pro của bạn còn hạn đến <strong>{until!.toLocaleDateString('vi-VN')}</strong>. Gia hạn bất cứ lúc nào, thời gian được cộng dồn.</>
                : until
                  ? <>Gói Pro của bạn đã hết hạn ngày {until.toLocaleDateString('vi-VN')}.</>
                  : 'Bạn chưa có gói Pro.'}
          </div>
        </div>
      )}

      <section id="cac-goi" className="plan-duo" aria-label="Hai gói">
        <div className="card plan-card">
          <div className="plan-card-head">
            <h2>Miễn phí</h2>
            <div className="plan-price">0 đ <span className="small muted">mãi mãi</span></div>
            <p className="small muted mt-0">Cho mọi người. Đăng nhập để lưu công thức, hồ sơ da và xưởng của bạn.</p>
          </div>
          <ul className="plan-feats">
            {PLAN_HIGHLIGHTS.free.map((h) => <li key={h.title}><Icon name="check_circle" /><span><strong>{h.title}</strong>: {h.text}</span></li>)}
          </ul>
          <div className="plan-cta">
            {!user
              ? <Link className="btn pill secondary" href="/login?next=/nang-cap">Tạo tài khoản miễn phí</Link>
              : isPremium
                ? <span className="chip">Luôn có sẵn trong gói Pro</span>
                : <span className="chip mint"><Icon name="check_circle" /> Gói hiện tại của bạn</span>}
          </div>
        </div>
        <div className="card plan-card pro">
          <span className="price-flag">Đầy đủ nhất</span>
          <div className="plan-card-head">
            <h2>Pro <span aria-hidden="true">✦</span></h2>
            <div className="plan-price">
              {bestPlan ? <>từ {formatVnd(Math.round(bestPlan.price_vnd / bestPlan.months))} <span className="small muted">/ tháng</span></> : <span className="small muted">Chưa mở bán</span>}
            </div>
            <p className="small muted mt-0">Mọi thứ trong gói Miễn phí, thêm:</p>
          </div>
          <ul className="plan-feats">
            {PLAN_HIGHLIGHTS.pro.map((h) => <li key={h.title}><Icon name="auto_awesome" /><span><strong>{h.title}</strong>: {h.text}</span></li>)}
          </ul>
          <div className="plan-cta">
            {active
              ? <span className="chip mint"><Icon name="verified" /> Gói hiện tại, còn hạn đến {until!.toLocaleDateString('vi-VN')}</span>
              : isStaff
                ? <span className="chip mint"><Icon name="verified" /> Ban quản trị dùng đầy đủ</span>
                : <a className="btn pill" href="#goi">Nâng cấp Pro</a>}
          </div>
        </div>
      </section>

      <section id="goi" className="premium-section">
        <div className="section-head"><h2>{active ? 'Gia hạn gói Pro' : 'Chọn thời hạn gói Pro'}</h2></div>
        <div>
          <div className="price-grid">
            {planList.map((p) => (
              <div key={p.id} className={`price-card${bestPlan?.id === p.id && planList.length > 1 ? ' best' : ''}`}>
                {bestPlan?.id === p.id && planList.length > 1 && <span className="price-flag">Tiết kiệm nhất</span>}
                <strong className="price-name">{p.name_vi}</strong>
                <div className="price-value">{formatVnd(p.price_vnd)}</div>
                <p className="muted small">{p.months > 1 ? `≈ ${formatVnd(Math.round(p.price_vnd / p.months))} / tháng` : 'Gia hạn theo tháng'}</p>
                {user ? (
                  <form action={subscribePremium}>
                    <input type="hidden" name="plan_id" value={p.id} />
                    <button className={`btn pill${bestPlan?.id === p.id ? '' : ' secondary'}`} type="submit">{active ? 'Gia hạn' : 'Nâng cấp'}</button>
                  </form>
                ) : (
                  <Link className="btn pill secondary" href="/login?next=/nang-cap">Đăng nhập để nâng cấp</Link>
                )}
              </div>
            ))}
          </div>
        </div>
        <p className="small muted">
          Thanh toán bằng chuyển khoản ngân hàng; ban quản trị xác nhận khi nhận được tiền (thường trong một ngày làm việc).
          Công thức Pro dùng theo điều khoản “{PREMIUM_LICENSE_NAME}”: tự làm cho bản thân, không chia sẻ lại công thức.
        </p>
      </section>

      <section id="so-sanh" className="premium-section">
        <div className="section-head"><h2>So sánh chi tiết</h2></div>
        <p className="small muted">Phần lõi (thư viện công thức mở, phòng pha chế, gợi ý theo làn da, mua và chia sẻ nguyên liệu, xưởng của tôi) miễn phí cho mọi người. Gói Pro thêm nội dung do ban biên tập soạn và công cụ pháp lý.</p>
        <PlanTable />
      </section>

      {user && orderList.length > 0 && (
        <section id="don" className="premium-section">
          <div className="section-head"><h2>Đơn đăng ký của bạn</h2><span className="count-pill">{orderList.length}</span></div>
          {pending.map((o) => (
            <div key={o.id} className="card pay-card">
              {paymentConfigured() && (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="pay-qr" src={vietQrUrl(o.price_vnd, o.payment_code)} alt={`Mã QR chuyển khoản ${formatVnd(o.price_vnd)}`} width={220} height={220} />
              )}
              <div className="pay-main">
                <span className="chip">Chờ thanh toán</span>
                <h3>{planName.get(o.plan_id) ?? o.plan_id}: chuyển {formatVnd(o.price_vnd)}</h3>
                {paymentConfigured() ? (
                  <dl className="kv pay-kv">
                    <dt>Số tài khoản</dt><dd><strong>{PAYMENT.accountNo}</strong>{PAYMENT.accountName && <> ({PAYMENT.accountName})</>}</dd>
                    <dt>Số tiền</dt><dd><strong>{formatVnd(o.price_vnd)}</strong></dd>
                    <dt>Nội dung</dt><dd><code>{o.payment_code}</code></dd>
                  </dl>
                ) : (
                  <p className="small">Ban quản trị sẽ gửi thông tin chuyển khoản. Khi chuyển, ghi nội dung <code>{o.payment_code}</code>.</p>
                )}
                <p className="small muted">Quét mã bằng ứng dụng ngân hàng, hoặc chuyển tay với đúng số tiền và nội dung trên.</p>
                <form action={cancelPremiumOrder}>
                  <input type="hidden" name="id" value={o.id} />
                  <button className="btn secondary pill small-btn danger-btn" type="submit">Huỷ đơn này</button>
                </form>
              </div>
            </div>
          ))}
          <div className="table-wrap data-table">
            <table>
              <thead><tr><th>Ngày</th><th>Gói</th><th className="num">Số tiền</th><th>Nội dung CK</th><th>Trạng thái</th></tr></thead>
              <tbody>
                {orderList.map((o) => (
                  <tr key={o.id}>
                    <td className="mono small">{new Date(o.created_at).toLocaleDateString('vi-VN')}</td>
                    <td>{planName.get(o.plan_id) ?? `${o.months} tháng`}</td>
                    <td className="num">{formatVnd(o.price_vnd)}</td>
                    <td><code>{o.payment_code}</code></td>
                    <td><span className={`chip${o.status === 'paid' ? ' mint' : ''}`}>{ORDER_STATUS[o.status] ?? o.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="premium-section">
        <div className="section-head"><h2>Công thức Pro</h2><span className="count-pill">{list.length}</span></div>
        {list.length === 0 ? (
          <div className="empty-state"><Icon name="auto_awesome" /><p>Ban biên tập đang hoàn thiện những công thức Pro đầu tiên.</p></div>
        ) : (
          <div className="card-grid">
            {list.map((r) => (
              <Link key={r.id} href={`/recipes/${r.slug}`} className="card recipe-card premium-tile">
                <span className="chip ai">Pro</span>
                <h3>{r.title_vi}</h3>
                <div className="chips">
                  <span className="chip">{label(CATEGORY, r.category)}</span>
                  <span className="chip">{label(DIFFICULTY, r.difficulty)}</span>
                  {r.skin_types.slice(0, 3).map((s) => <span key={s} className="chip">{label(SKIN, s)}</span>)}
                </div>
                {(r.benefits_vi || r.description_vi) && <p className="small">{(r.benefits_vi || r.description_vi)!.slice(0, 160)}{(r.benefits_vi || r.description_vi)!.length > 160 ? '…' : ''}</p>}
                {r.target_users_vi && <p className="muted small m-0">Dành cho: {r.target_users_vi.slice(0, 100)}{r.target_users_vi.length > 100 ? '…' : ''}</p>}
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="premium-section">
        <div className="section-head"><h2>Tiêu chuẩn của công thức Pro</h2></div>
        <div className="std-grid">
          {STANDARDS.map((g, i) => (
            <div key={g.group} className="card panel">
              <h3 className="aside-title"><Icon name={STD_ICONS[i % STD_ICONS.length]} /> {g.group}</h3>
              <ul className="small rules-list">{g.items.map((it) => <li key={it}>{it}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      {!isPremium && (
        <div className="card tonal cta-strip">
          <Icon name="face" />
          <p>Muốn công thức thiết kế riêng theo hồ sơ da của bạn?</p>
          <Link className="btn pill" href="/exclusive">Xem công thức độc quyền</Link>
        </div>
      )}
    </>
  )
}
