import { redirect } from 'next/navigation'
import Flash from '@/components/Flash'
import { formatVnd, isFuture } from '@/lib/labels'
import { PAYOUT_STATUS, SETTINGS_SELECT, commissionState, discountText, vnDate, type PromoSettings } from '@/lib/promotions'
import { getViewer } from '@/lib/supabase/server'
import { createCode, processPayout, saveSettings, updateCode, voidCommission } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Khuyến mãi' }

type Code = {
  id: number; code: string; title_vi: string; percent: number | null; amount_vnd: number | null; max_discount_vnd: number | null; plan_ids: string[] | null
  audience: string; starts_at: string; ends_at: string | null; max_uses: number | null; per_member: number; featured: boolean; active: boolean
}
type Stat = { id: number; paid: number; pending: number; revenue_vnd: number; discount_vnd: number }
type Commission = {
  id: number; referrer: string | null; referee: string | null; order_code: string; base_vnd: number; pct: number; amount_vnd: number; status: string
  available_at: string; in_payout: boolean; void_reason: string | null; created_at: string
}
type Payout = {
  id: number; amount_vnd: number; bank_name: string | null; account_no: string | null; account_name: string | null; status: string; note: string | null
  created_at: string; processed_at: string | null; member: { display_name: string } | null
}
const AUDIENCE: Record<string, string> = { all: 'Mọi người', new: 'Mua lần đầu', expert: 'Chuyên gia' }

const codeState = (c: Code) =>
  !c.active ? { text: 'Đã tắt', chip: '' } : c.ends_at && !isFuture(c.ends_at) ? { text: 'Hết hạn', chip: '' } : isFuture(c.starts_at) ? { text: `Từ ${vnDate(c.starts_at)}`, chip: '' } : { text: 'Đang chạy', chip: ' mint' }

function Toggle({ id, field, on, text }: { id: number; field: 'active' | 'featured'; on: boolean; text: string }) {
  return (
    <form action={updateCode}>
      <input type="hidden" name="id" value={id} /><input type="hidden" name="field" value={field} /><input type="hidden" name="on" value={on ? '1' : '0'} />
      <button className="btn secondary pill small-btn" type="submit">{text}</button>
    </form>
  )
}

export default async function AdminPromotions() {
  const { supabase, user, isAdmin } = await getViewer()
  if (!user) redirect('/login?next=/admin/promotions')
  if (!isAdmin) return <p className="error">Trang này chỉ dành cho quản trị viên.</p>
  const [{ data: setRow }, { data: codeRows }, { data: statRows }, { data: plans }, { data: comRows }, { data: payRows }] = await Promise.all([
    supabase.from('promo_settings').select(SETTINGS_SELECT).maybeSingle(),
    supabase.from('promo_codes').select('*').order('created_at', { ascending: false }).limit(100),
    supabase.rpc('promo_code_stats'),
    supabase.from('premium_plans').select('id, name_vi').order('position'),
    supabase.rpc('admin_commissions'),
    supabase.from('referral_payouts').select('*, member:profiles!referral_payouts_member_id_fkey(display_name)').order('created_at', { ascending: false }).limit(50),
  ])
  const s = setRow as PromoSettings | null
  if (!s) return <p className="error">Chưa đọc được thiết lập khuyến mãi. Cơ sở dữ liệu có thể chưa cập nhật.</p>
  const codes = (codeRows ?? []) as Code[]
  const stats = new Map(((statRows ?? []) as Stat[]).map((x) => [x.id, x]))
  const planName = new Map(((plans ?? []) as { id: string; name_vi: string }[]).map((p) => [p.id, p.name_vi]))
  const commissions = (comRows ?? []) as Commission[]
  const payouts = (payRows ?? []) as unknown as Payout[]
  const waiting = payouts.filter((p) => p.status === 'requested')
  const settled = payouts.filter((p) => p.status !== 'requested')
  const pct = (name: string, label: string, v: number) => (
    <label className="field"><span>{label} (%)</span><input name={name} type="number" min={0} max={50} defaultValue={v} required /></label>
  )

  return (
    <>
      <header className="page-head">
        <h1>Khuyến mãi</h1>
        <p className="lead">Mã giảm giá gói Pro, mã giới thiệu, hoa hồng và rút tiền.</p>
      </header>
      <Flash />

      {waiting.length > 0 && (
        <section id="rut-tien" className="mb-l">
          <div className="section-head"><h2>Chờ chuyển hoa hồng</h2><span className="count-pill">{waiting.length}</span></div>
          <div className="stack">
            {waiting.map((p) => (
              <div key={p.id} className="card payout-card">
                <dl className="kv">
                  <dt>Người nhận</dt><dd>{p.member?.display_name ?? 'Tài khoản đã xoá'}</dd>
                  <dt>Số tiền</dt><dd><strong>{formatVnd(p.amount_vnd)}</strong></dd>
                  <dt>Tài khoản</dt><dd>{p.bank_name} <strong>{p.account_no}</strong>, {p.account_name}</dd>
                  <dt>Gửi ngày</dt><dd>{vnDate(p.created_at)}</dd>
                </dl>
                <form action={processPayout} className="promo-form">
                  <input type="hidden" name="id" value={p.id} />
                  <label className="field"><span>Mã giao dịch hoặc lý do từ chối</span><input name="note" maxLength={300} /></label>
                  <button className="btn pill" type="submit" name="action" value="paid">Đã chuyển</button>
                  <button className="btn secondary pill" type="submit" name="action" value="rejected">Từ chối</button>
                </form>
              </div>
            ))}
          </div>
          <p className="small muted">Bấm “Đã chuyển” sau khi bạn đã chuyển khoản. Theo Nghị định 253/2026, tổ chức chi từ 5 triệu đồng một lần cho cá nhân thường phải khấu trừ 10% thuế; hãy hỏi kế toán trước khi chi.</p>
        </section>
      )}

      <section id="ma" className="mb-l">
        <h2>Mã giảm giá</h2>
        {codes.length === 0 ? <p className="muted">Chưa có mã nào. Tạo mã đầu tiên ở bên dưới.</p> : (
          <div className="table-wrap data-table"><table>
            <thead><tr><th>Mã</th><th>Ưu đãi</th><th>Thời hạn</th><th className="num">Lượt đã trả</th><th className="num">Doanh thu</th><th>Trạng thái</th><th><span className="sr-only">Thao tác</span></th></tr></thead>
            <tbody>
              {codes.map((c) => {
                const st = codeState(c)
                const x = stats.get(c.id)
                return (
                  <tr key={c.id}>
                    <td><strong>{c.code}</strong><div className="row-sub">{c.title_vi}</div></td>
                    <td>{discountText(c)}<div className="row-sub">{AUDIENCE[c.audience]}, {c.plan_ids ? c.plan_ids.map((p) => planName.get(p) ?? p).join(', ') : 'mọi gói'}</div></td>
                    <td className="small">{vnDate(c.starts_at)} đến {c.ends_at ? vnDate(c.ends_at) : 'khi tắt'}</td>
                    <td className="num">{x?.paid ?? 0}{c.max_uses ? ` / ${c.max_uses}` : ''}{!!x?.pending && <div className="row-sub">{x.pending} đơn chờ</div>}</td>
                    <td className="num">{formatVnd(x?.revenue_vnd ?? 0)}{!!x?.discount_vnd && <div className="row-sub">đã giảm {formatVnd(x.discount_vnd)}</div>}</td>
                    <td><span className={`chip${st.chip}`}>{st.text}</span>{c.active && c.featured && <div className="row-sub">Đang quảng bá</div>}</td>
                    <td><div className="promo-acts">
                      <Toggle id={c.id} field="active" on={!c.active} text={c.active ? 'Tắt' : 'Bật'} />
                      {c.active && c.audience !== 'expert' && <Toggle id={c.id} field="featured" on={!c.featured} text={c.featured ? 'Thôi quảng bá' : 'Quảng bá'} />}
                    </div></td>
                  </tr>
                )
              })}
            </tbody>
          </table></div>
        )}
      </section>

      <div className="ref-grid">
        <form id="tao-ma" action={createCode} className="card panel stack">
          <h2>Tạo mã</h2>
          <div className="field-grid">
            <label className="field"><span>Mã</span><input name="code" required minLength={4} maxLength={24} placeholder="TET2027" autoComplete="off" /></label>
            <label className="field"><span>Tên chương trình</span><input name="title_vi" required minLength={3} maxLength={120} placeholder="Mừng Tết" /></label>
            <label className="field"><span>Giảm theo</span><select name="kind" defaultValue="percent"><option value="percent">Phần trăm</option><option value="amount">Số tiền (đ)</option></select></label>
            <label className="field"><span>Mức giảm</span><input name="value" required inputMode="numeric" placeholder="20" /></label>
            <label className="field"><span>Giảm tối đa (đ)</span><input name="max_discount_vnd" inputMode="numeric" placeholder="Không giới hạn" /></label>
            <label className="field"><span>Gói áp dụng</span><select name="plan_id" defaultValue=""><option value="">Mọi gói</option>{[...planName].map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select></label>
            <label className="field"><span>Dành cho</span><select name="audience" defaultValue="all">{Object.entries(AUDIENCE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <label className="field"><span>Từ ngày</span><input name="starts_on" type="date" /></label>
            <label className="field"><span>Đến hết ngày</span><input name="ends_on" type="date" /></label>
            <label className="field"><span>Tổng số lượt</span><input name="max_uses" type="number" min={1} placeholder="Không giới hạn" /></label>
            <label className="field"><span>Lượt mỗi người</span><input name="per_member" type="number" min={1} max={100} defaultValue={1} required /></label>
          </div>
          <label className="check-line"><input type="checkbox" name="featured" /> Quảng bá trên trang chủ và trang Nâng cấp</label>
          <p className="small muted m-0">Mức giảm không vượt nửa giá gói. Mỗi đơn dùng một ưu đãi.</p>
          <button className="btn pill" type="submit">Tạo mã</button>
        </form>

        <form id="gioi-thieu" action={saveSettings} className="card panel stack">
          <h2>Giới thiệu và chuyên gia</h2>
          <label className="check-line"><input type="checkbox" name="referral_enabled" defaultChecked={s.referral_enabled} /> <strong>Mở chương trình giới thiệu</strong></label>
          <div className="field-grid">
            {pct('referee_discount_pct', 'Người mới được giảm', s.referee_discount_pct)}
            {pct('member_commission_pct', 'Hoa hồng thành viên', s.member_commission_pct)}
            {pct('expert_commission_pct', 'Hoa hồng chuyên gia', s.expert_commission_pct)}
            {pct('staff_commission_pct', 'Hoa hồng ban quản trị', s.staff_commission_pct)}
            {pct('expert_discount_pct', 'Chuyên gia mua Pro được giảm', s.expert_discount_pct)}
            <label className="field"><span>Chờ trước khi rút (ngày)</span><input name="hold_days" type="number" min={0} max={90} defaultValue={s.hold_days} required /></label>
            <label className="field"><span>Rút tối thiểu (đ)</span><input name="min_payout_vnd" type="number" min={1000} step={1000} defaultValue={s.min_payout_vnd} required /></label>
          </div>
          <p className="small muted m-0">Người thuộc nhiều nhóm hưởng mức hoa hồng cao nhất. Ban quản trị đã dùng Pro miễn phí nên không cần chiết khấu. Danh hiệu chuyên gia cấp ở trang Tổng quan.</p>
          <button className="btn pill" type="submit">Lưu</button>
        </form>
      </div>

      <section id="hoa-hong" className="mb-l">
        <h2>Hoa hồng gần đây</h2>
        {commissions.length === 0 ? <p className="muted">Chưa có đơn nào dùng mã giới thiệu.</p> : (
          <div className="table-wrap data-table"><table>
            <thead><tr><th>Ngày</th><th>Người giới thiệu</th><th>Người mua</th><th className="num">Hoa hồng</th><th>Trạng thái</th><th><span className="sr-only">Thao tác</span></th></tr></thead>
            <tbody>
              {commissions.map((c) => {
                const st = commissionState(c)
                return (
                  <tr key={c.id}>
                    <td>{vnDate(c.created_at)}</td><td>{c.referrer ?? 'Đã xoá'}</td><td>{c.referee ?? 'Đã xoá'}<div className="row-sub">{c.order_code}</div></td>
                    <td className="num">{formatVnd(c.amount_vnd)}<div className="row-sub">{c.pct}% của {formatVnd(c.base_vnd)}</div></td>
                    <td><span className={`chip${st.chip}`}>{st.text}</span>{c.void_reason && <div className="row-sub">{c.void_reason}</div>}</td>
                    <td>{c.status === 'pending' && !c.in_payout && (
                      <details><summary className="small">Huỷ</summary>
                        <form action={voidCommission} className="stack">
                          <input type="hidden" name="id" value={c.id} />
                          <input name="reason" required maxLength={300} placeholder="Lý do, ví dụ hoàn tiền" aria-label="Lý do huỷ" />
                          <button className="btn secondary pill small-btn danger-btn" type="submit">Huỷ khoản này</button>
                        </form>
                      </details>
                    )}</td>
                  </tr>
                )
              })}
            </tbody>
          </table></div>
        )}
      </section>

      {settled.length > 0 && (
        <section>
          <h2>Đã xử lý rút tiền</h2>
          <div className="table-wrap data-table"><table>
            <thead><tr><th>Ngày</th><th>Người nhận</th><th className="num">Số tiền</th><th>Kết quả</th></tr></thead>
            <tbody>{settled.map((p) => (
              <tr key={p.id}><td>{vnDate(p.processed_at ?? p.created_at)}</td><td>{p.member?.display_name ?? 'Tài khoản đã xoá'}</td><td className="num">{formatVnd(p.amount_vnd)}</td>
                <td><span className={`chip${p.status === 'paid' ? ' mint' : ' danger'}`}>{PAYOUT_STATUS[p.status]}</span>{p.note && <div className="row-sub">{p.note}</div>}</td></tr>
            ))}</tbody>
          </table></div>
        </section>
      )}
    </>
  )
}
