import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import Flash from '@/components/Flash'
import Icon from '@/components/Icon'
import LedgerDownload from '@/components/LedgerDownload'
import { formatVnd, isFuture } from '@/lib/labels'
import { discountText, vnDate } from '@/lib/promotions'
import { AUTO_CONFIRM_DAYS } from '@/lib/commissions'
import { CHANNEL, SHOP_COMMISSION_SELECT, offerTerms, shopCommissionState, type ShopCommission } from '@/lib/shops'
import { getViewer } from '@/lib/supabase/server'
import { createPromo, editPromo, payCommissions, saveProgram, setAffiliateRate, setAffiliateStatus, setKitRate, togglePromo, voidCommission } from './actions'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Cửa hàng của tôi', robots: { index: false } }

type Promo = {
  id: number; channel: 'kits' | 'store'; supplier_id: number | null; title_vi: string; code: string | null; percent: number | null; amount_vnd: number | null
  max_discount_vnd: number | null; min_order_vnd: number; starts_at: string; ends_at: string | null; max_uses: number | null; per_member: number | null; kit_id: number | null; listed: boolean; active: boolean; hidden_reason: string | null
}
type Affiliate = { id: number; member_id: string; payout_info: string; status: string; clicks: number; commission_pct: number | null; created_at: string; member: { display_name: string } | null }
type Order = { promo_id: number | null; affiliate_id: number | null; quantity: number; unit_price_vnd: number | null; discount_vnd: number; status: string }

/** Ngày theo giờ Việt Nam, dạng YYYY-MM-DD cho ô chọn ngày */
const vnDay = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' })
const promoState = (p: Promo) =>
  p.hidden_reason ? { text: 'Bị ẩn', chip: ' danger' } : !p.active ? { text: 'Đã tắt', chip: '' } : p.ends_at && !isFuture(p.ends_at) ? { text: 'Hết hạn', chip: '' }
    : isFuture(p.starts_at) ? { text: `Từ ${vnDate(p.starts_at)}`, chip: '' } : { text: 'Đang chạy', chip: ' mint' }

export default async function MyShopPage() {
  const { supabase, user, isStaff } = await getViewer()
  if (!user) redirect('/login?next=/my/cua-hang')
  const [{ data: untilRow }, { data: shopRows }, { data: kitRows }, { data: promoRows }, { data: program }, { data: affRows }, { data: comRows }, { data: dueRows }, { data: orderRows }, { count: onSale }, { data: rateRows }] = await Promise.all([
    supabase.rpc('my_business_until'),
    supabase.from('suppliers').select('id, name').eq('owner_id', user.id).order('id'),
    supabase.from('recipe_kits').select('id, title, status').eq('seller_id', user.id).order('id', { ascending: false }).limit(200),
    supabase.from('shop_promos').select('*').eq('owner_id', user.id).order('created_at', { ascending: false }).limit(100),
    supabase.from('shop_programs').select('enabled, commission_pct, hold_days, terms').eq('owner_id', user.id).maybeSingle(),
    supabase.from('shop_affiliates').select('id, member_id, payout_info, status, clicks, commission_pct, created_at, member:profiles!shop_affiliates_member_id_fkey(display_name)').eq('owner_id', user.id).order('created_at', { ascending: false }).limit(500),
    supabase.from('shop_commissions').select(SHOP_COMMISSION_SELECT).eq('owner_id', user.id).order('created_at', { ascending: false }).limit(100),
    supabase.from('shop_commissions').select('member_id, amount_vnd, denied_at, note').eq('owner_id', user.id).eq('status', 'pending').lte('available_at', new Date().toISOString()).limit(1000),
    supabase.from('kit_requests').select('promo_id, affiliate_id, quantity, unit_price_vnd, discount_vnd, status, kit:recipe_kits!inner(seller_id)').eq('kit.seller_id', user.id).not('status', 'in', '(declined,withdrawn,returned)').limit(1000),
    supabase.from('premium_plans').select('id', { count: 'exact', head: true }).eq('tier', 'business').eq('active', true),
    supabase.from('shop_kit_rates').select('kit_id, commission_pct').eq('owner_id', user.id).order('commission_pct', { ascending: false }).limit(200),
  ])
  const until = untilRow as string | null
  const on = isStaff || isFuture(until)
  const shops = (shopRows ?? []) as { id: number; name: string }[]
  const kits = (kitRows ?? []) as { id: number; title: string; status: string }[]
  const kitRates = (rateRows ?? []) as { kit_id: number; commission_pct: number }[]
  const kitTitle = new Map(kits.map((k) => [k.id, k.title]))
  const promos = (promoRows ?? []) as Promo[]
  const affiliates = (affRows ?? []) as unknown as Affiliate[]
  const commissions = (comRows ?? []) as ShopCommission[]
  const orders = (orderRows ?? []) as unknown as Order[]
  const nameOf = new Map(affiliates.map((a) => [a.member_id, a.member?.display_name ?? 'Thành viên']))
  const shopName = new Map(shops.map((s) => [s.id, s.name]))
  const uses = new Map<number, number>()
  const sales = new Map<number, number>()
  for (const o of orders) {
    if (o.promo_id) uses.set(o.promo_id, (uses.get(o.promo_id) ?? 0) + 1)
    if (o.affiliate_id) sales.set(o.affiliate_id, (sales.get(o.affiliate_id) ?? 0) + 1)
  }
  const due = new Map<string, number>()
  const denied = new Map<string, { at: string; note: string | null }>()
  for (const c of (dueRows ?? []) as { member_id: string | null; amount_vnd: number; denied_at: string | null; note: string | null }[]) {
    if (!c.member_id) continue
    due.set(c.member_id, (due.get(c.member_id) ?? 0) + c.amount_vnd)
    if (c.denied_at && c.denied_at > (denied.get(c.member_id)?.at ?? '')) denied.set(c.member_id, { at: c.denied_at, note: c.note })
  }
  const dueTotal = [...due.values()].reduce((n, x) => n + x, 0)

  if (!on && promos.length === 0 && !program) {
    return (
      <>
        <header className="page-head"><h1>Cửa hàng của tôi</h1><p className="lead">Tạo khuyến mãi và trả hoa hồng cho người giới thiệu khách, với gói Business.</p></header>
        <Flash />
        <div className="card panel">
          <p>Gói Business gồm mọi quyền lợi của Pro, thêm khuyến mãi riêng cho cửa hàng và chương trình tiếp thị liên kết.</p>
          {onSale ? <Link className="btn pill" href="/nang-cap#business">Xem gói Business</Link> : <p className="muted m-0">Gói Business chưa mở bán.</p>}
          <p className="small m-0 mt-s"><Link href="/nang-cap/cua-hang-mau">Xem một cửa hàng mẫu</Link></p>
        </div>
      </>
    )
  }

  const renew = onSale ? <Link href="/nang-cap#business">Gia hạn</Link> : 'Gói này đang tạm ngừng bán, chưa gia hạn được.'

  return (
    <>
      <header className="page-head">
        <h1>Cửa hàng của tôi</h1>
        <p className="lead">Khuyến mãi của cửa hàng và hoa hồng cho người tiếp thị.</p>
      </header>
      <Flash />
      {!on && <p className="notice">Gói Business đã hết hạn nên khuyến mãi và liên kết tiếp thị đang ngừng. Hoa hồng tới hạn vẫn cần trả. {renew}</p>}
      {on && until && !isStaff && <p className="small muted">Gói Business còn hạn đến {vnDate(until)}. {renew}</p>}

      <dl className="hero-stats mb-l">
        <div><dt>Bộ kit đang bán</dt><dd>{kits.filter((k) => k.status === 'open').length}</dd></div>
        <div><dt>Đơn có khuyến mãi</dt><dd>{orders.filter((o) => o.promo_id).length}</dd></div>
        <div><dt>Đơn từ tiếp thị</dt><dd>{orders.filter((o) => o.affiliate_id).length}</dd></div>
        <div><dt>Hoa hồng cần trả</dt><dd>{formatVnd(dueTotal)}</dd></div>
      </dl>
      <p className="small">
        <Link href="/my/cua-hang/bao-cao">Báo cáo theo kênh</Link> · <Link href="/cua-toi/don-hang?ban=1">Đơn khách đặt</Link> · <Link href="/kits#cua-toi">Bộ kit của tôi</Link>
        {shops.map((s) => <span key={s.id}> · <Link href={`/suppliers/${s.id}/quan-ly`}>{s.name}</Link></span>)}
        {' '}· <Link href="/my/trang-rieng">Trang riêng</Link>
        {shops.length === 0 && <> · <Link href="/suppliers/lien-ket">Liên kết cửa hàng</Link></>}
      </p>

      {due.size > 0 && (
        <section id="can-tra" className="mb-l">
          <div className="section-head"><h2>Hoa hồng tới hạn</h2><span className="count-pill">{due.size}</span></div>
          <div className="stack">
            {[...due].map(([member, amount]) => (
              <div key={member} className="card payout-card">
                <dl className="kv">
                  <dt>Người nhận</dt><dd>{nameOf.get(member) ?? 'Thành viên'}</dd>
                  <dt>Số tiền</dt><dd><strong>{formatVnd(amount)}</strong></dd>
                  <dt>Nhận tiền qua</dt><dd>{affiliates.find((a) => a.member_id === member)?.payout_info}</dd>
                </dl>
                {denied.has(member) && (
                  <p className="notice m-0">
                    Người này báo chưa nhận được lần chuyển trước (ngày báo {vnDate(denied.get(member)!.at)}{denied.get(member)!.note && `, mã giao dịch ${denied.get(member)!.note}`}). Hãy tra lại giao dịch đó trước khi chuyển lần nữa.
                  </p>
                )}
                <form action={payCommissions} className="promo-form">
                  <input type="hidden" name="member_id" value={member} /><input type="hidden" name="amount" value={amount} />
                  <label className="field"><span>Mã giao dịch</span><input name="note" maxLength={300} /></label>
                  <button className="btn pill" type="submit">Đã chuyển</button>
                </form>
              </div>
            ))}
          </div>
          <p className="small muted">Bạn chuyển khoản thẳng cho người tiếp thị rồi bấm “Đã chuyển”. Họ không trả lời trong {AUTO_CONFIRM_DAYS} ngày thì khoản này tự xác nhận. Cửa hàng tự kê khai thuế cho khoản chi này. Khoản quá hạn hơn 7 ngày sẽ hiện với người muốn tiếp thị cho bạn.</p>
        </section>
      )}

      <section id="khuyen-mai" className="mb-l">
        <h2>Khuyến mãi</h2>
        {promos.length === 0 ? <p className="muted">Chưa có khuyến mãi nào. Tạo khuyến mãi đầu tiên ở bên dưới.</p> : (
          <div className="table-wrap data-table"><table>
            <thead><tr><th>Chương trình</th><th>Ưu đãi</th><th>Áp dụng</th><th className="num">Lượt dùng</th><th>Trạng thái</th><th><span className="sr-only">Thao tác</span></th></tr></thead>
            <tbody>
              {promos.map((p) => {
                const st = promoState(p)
                return (
                  <tr key={p.id}>
                    <td><strong>{p.title_vi}</strong><div className="row-sub">{p.code ? `Mã ${p.code}` : 'Tự áp dụng'}{!p.listed && ', không công khai'}</div></td>
                    <td>{discountText(p)}<div className="row-sub">{offerTerms(p)}</div></td>
                    <td className="small">{p.kit_id ? <Link href={`/kits/${p.kit_id}`}>{kitTitle.get(p.kit_id) ?? 'Một bộ kit'}</Link> : p.channel === 'kits' ? 'Mọi bộ kit' : shopName.get(p.supplier_id ?? 0) ?? 'Cửa hàng đã thôi liên kết'}</td>
                    <td className="num">{p.channel === 'kits' ? <>{uses.get(p.id) ?? 0}{p.max_uses ? ` / ${p.max_uses}` : ''}</> : '–'}</td>
                    <td><span className={`chip${st.chip}`}>{st.text}</span>{p.hidden_reason && <div className="row-sub">{p.hidden_reason}</div>}</td>
                    <td>{!p.hidden_reason && (
                      <form action={togglePromo}>
                        <input type="hidden" name="id" value={p.id} /><input type="hidden" name="on" value={p.active ? '0' : '1'} />
                        <button className="btn secondary pill small-btn" type="submit">{p.active ? 'Tắt' : 'Bật'}</button>
                      </form>
                    )}{!p.hidden_reason && on && (
                      <details><summary className="small">Sửa</summary>
                        <form action={editPromo} className="stack">
                          <input type="hidden" name="id" value={p.id} />
                          <label className="field"><span>Tên</span><input name="title_vi" required minLength={3} maxLength={120} defaultValue={p.title_vi} /></label>
                          <label className="field"><span>Đến hết ngày</span><input name="ends_on" type="date" defaultValue={p.ends_at ? vnDay(p.ends_at) : ''} /></label>
                          <label className="field"><span>Đơn từ (đ)</span><input name="min_order_vnd" inputMode="numeric" defaultValue={p.min_order_vnd || ''} placeholder="0" /></label>
                          <label className="field"><span>Tổng số lượt</span><input name="max_uses" type="number" min={1} defaultValue={p.max_uses ?? ''} placeholder="Không giới hạn" /></label>
                          <label className="field"><span>Lượt mỗi người</span><input name="per_member" type="number" min={1} max={100} defaultValue={p.per_member ?? ''} placeholder="Không giới hạn" /></label>
                          <button className="btn pill small-btn" type="submit">Lưu</button>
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

      {on && (
        <div className="ref-grid">
          <form id="tao-khuyen-mai" action={createPromo} className="card panel stack">
            <h2>Tạo khuyến mãi</h2>
            <div className="field-grid">
              <label className="field"><span>Tên chương trình</span><input name="title_vi" required minLength={3} maxLength={120} placeholder="Mừng khai trương" /></label>
              <label className="field"><span>Áp dụng cho</span><select name="channel" defaultValue="kits"><option value="kits">Mọi bộ kit của tôi</option>{kits.filter((k) => k.status !== 'hidden').map((k) => <option key={k.id} value={`kit-${k.id}`}>Bộ kit: {k.title}</option>)}{shops.map((s) => <option key={s.id} value={s.id}>{CHANNEL.store}: {s.name}</option>)}</select></label>
              <label className="field"><span>Mã</span><input name="code" maxLength={24} autoComplete="off" placeholder="Để trống: tự áp dụng" /></label>
              <label className="field"><span>Giảm theo</span><select name="kind" defaultValue="percent"><option value="percent">Phần trăm</option><option value="amount">Số tiền (đ)</option></select></label>
              <label className="field"><span>Mức giảm</span><input name="value" required inputMode="numeric" placeholder="10" /></label>
              <label className="field"><span>Giảm tối đa (đ)</span><input name="max_discount_vnd" inputMode="numeric" placeholder="Không giới hạn" /></label>
              <label className="field"><span>Đơn từ (đ)</span><input name="min_order_vnd" inputMode="numeric" placeholder="0" /></label>
              <label className="field"><span>Từ ngày</span><input name="starts_on" type="date" /></label>
              <label className="field"><span>Đến hết ngày</span><input name="ends_on" type="date" /></label>
              <label className="field"><span>Tổng số lượt</span><input name="max_uses" type="number" min={1} placeholder="Không giới hạn" /></label>
              <label className="field"><span>Lượt mỗi người</span><input name="per_member" type="number" min={1} max={100} placeholder="Không giới hạn" /></label>
            </div>
            <label className="check-line"><input type="checkbox" name="listed" defaultChecked /> Hiện công khai trên trang cửa hàng và bộ kit</label>
            <p className="small muted m-0">Mức giảm không vượt nửa tiền hàng, không tính phí gửi. Mỗi đơn dùng một ưu đãi, luôn lấy mức lợi hơn cho khách. Mã dùng ở cửa hàng chỉ được giới thiệu tại đây, bạn tự trừ tiền khi bán.</p>
            <button className="btn pill" type="submit">Tạo khuyến mãi</button>
          </form>

          <form id="chuong-trinh" action={saveProgram} className="card panel stack">
            <h2>Chương trình tiếp thị</h2>
            <label className="check-line"><input type="checkbox" name="enabled" defaultChecked={program?.enabled ?? true} /> <strong>Nhận người tiếp thị</strong></label>
            <div className="field-grid">
              <label className="field"><span>Hoa hồng (%)</span><input name="commission_pct" type="number" min={1} max={50} required defaultValue={program?.commission_pct ?? 10} /></label>
              <label className="field"><span>Chờ sau khi nhận hàng (ngày)</span><input name="hold_days" type="number" min={0} max={60} required defaultValue={program?.hold_days ?? 7} /></label>
            </div>
            <label className="field"><span>Quy định cho người tiếp thị</span><textarea name="terms" rows={3} maxLength={500} defaultValue={program?.terms ?? ''} placeholder="Ví dụ: không cam kết công dụng điều trị, không giả danh cửa hàng" /></label>
            <p className="small muted m-0">Hoa hồng tính trên tiền bộ kit sau giảm giá, không gồm phí gửi. Bạn trả thẳng cho người tiếp thị; OpenCosmetic chỉ ghi sổ. Đơn ở website riêng của cửa hàng không được tính vì trang không theo dõi được.</p>
            <button className="btn pill" type="submit">Lưu</button>
          </form>
        </div>
      )}

      {program && (kits.length > 0 && on || kitRates.length > 0) && (
        <section id="muc-bo-kit" className="mb-l">
          <h2>Hoa hồng theo bộ kit</h2>
          {kitRates.length > 0 && (
            <div className="table-wrap data-table"><table>
              <thead><tr><th>Bộ kit</th><th className="num">Hoa hồng</th><th><span className="sr-only">Thao tác</span></th></tr></thead>
              <tbody>{kitRates.map((r) => (
                <tr key={r.kit_id}>
                  <td><Link href={`/kits/${r.kit_id}`}>{kitTitle.get(r.kit_id) ?? `Bộ kit #${r.kit_id}`}</Link></td>
                  <td className="num">{r.commission_pct}%</td>
                  <td><form action={setKitRate}><input type="hidden" name="kit_id" value={r.kit_id} /><button className="btn secondary pill small-btn" type="submit" name="clear" value="1">Bỏ mức riêng</button></form></td>
                </tr>
              ))}</tbody>
            </table></div>
          )}
          {on && kits.some((k) => k.status !== 'hidden') && (
            <form action={setKitRate} className="promo-form">
              <label className="field"><span>Bộ kit</span><select name="kit_id" required defaultValue=""><option value="" disabled>Chọn bộ kit</option>{kits.filter((k) => k.status !== 'hidden').map((k) => <option key={k.id} value={k.id}>{k.title}</option>)}</select></label>
              <label className="field rate-field"><span>Hoa hồng (%)</span><input name="pct" type="number" min={1} max={50} required /></label>
              <button className="btn pill" type="submit">Đặt mức</button>
            </form>
          )}
          <p className="small muted">Mức của bộ kit được dùng trước, rồi tới mức của từng người, cuối cùng là mức chung {program.commission_pct}%. Đơn đã đặt giữ mức cũ.</p>
        </section>
      )}

      <section id="tiep-thi" className="mb-l">
        <h2>Người tiếp thị</h2>
        {affiliates.length === 0 ? <p className="muted">Chưa có ai tham gia. Người muốn tiếp thị tìm thấy cửa hàng ở <Link href="/my/tiep-thi">trang Tiếp thị liên kết</Link>.</p> : (
          <div className="table-wrap data-table report-table"><table>
            <thead><tr><th>Thành viên</th><th className="num">Lượt mở</th><th className="num">Đơn</th><th>Hoa hồng (%)</th><th>Trạng thái</th><th><span className="sr-only">Thao tác</span></th></tr></thead>
            <tbody>{affiliates.map((a) => (
              <tr key={a.id}>
                <td>{a.member?.display_name ?? 'Thành viên'}<div className="row-sub">từ {vnDate(a.created_at)}</div></td>
                <td className="num" data-label="Lượt mở">{a.clicks}</td><td className="num" data-label="Đơn">{sales.get(a.id) ?? 0}</td>
                <td data-label="Hoa hồng (%)">{on ? (
                  <form action={setAffiliateRate} className="rate-form">
                    <input type="hidden" name="id" value={a.id} />
                    <input name="pct" type="number" min={1} max={50} defaultValue={a.commission_pct ?? ''} placeholder={String(program?.commission_pct ?? '')} aria-label={`Hoa hồng riêng cho ${a.member?.display_name ?? 'thành viên'}, phần trăm`} />
                    <button className="btn secondary pill small-btn" type="submit">Lưu</button>
                  </form>
                ) : `${a.commission_pct ?? program?.commission_pct ?? ''}%`}</td>
                <td data-label="Trạng thái"><span className={`chip${a.status === 'active' ? ' mint' : ''}`}>{a.status === 'active' ? 'Đang hoạt động' : 'Đã ngừng'}</span></td>
                <td>
                  <form action={setAffiliateStatus}>
                    <input type="hidden" name="id" value={a.id} />
                    <button className="btn secondary pill small-btn" type="submit" name="status" value={a.status === 'active' ? 'blocked' : 'active'}>{a.status === 'active' ? 'Ngừng' : 'Mở lại'}</button>
                  </form>
                </td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
        {affiliates.length > 0 && on && <p className="small muted">Để trống ô hoa hồng thì người đó theo mức chung. Khi bạn đổi, họ được báo.</p>}
      </section>

      {commissions.length > 0 && (
        <section id="hoa-hong">
          <h2>Hoa hồng gần đây</h2>
          <div className="table-wrap data-table"><table>
            <thead><tr><th>Ngày</th><th>Người tiếp thị</th><th className="num">Hoa hồng</th><th>Trạng thái</th><th><span className="sr-only">Thao tác</span></th></tr></thead>
            <tbody>{commissions.map((c) => {
              const st = shopCommissionState(c)
              return (
                <tr key={c.id}>
                  <td>{vnDate(c.created_at)}{c.order_id && <div className="row-sub"><Link href={`/cua-toi/don-hang?ban=1&don=${c.order_id}#don-${c.order_id}`}>Đơn #{c.order_id}</Link></div>}</td>
                  <td>{nameOf.get(c.member_id ?? '') ?? 'Tài khoản đã xoá'}</td>
                  <td className="num">{formatVnd(c.amount_vnd)}<div className="row-sub">{c.pct}% của {formatVnd(c.base_vnd)}</div></td>
                  <td><span className={`chip${st.chip}`}>{st.text}</span>{st.sub && <div className="row-sub">{st.sub}</div>}{c.note && <div className="row-sub">{c.note}</div>}</td>
                  <td>{c.status === 'pending' && (
                    <details><summary className="small">Huỷ</summary>
                      <form action={voidCommission} className="stack">
                        <input type="hidden" name="id" value={c.id} />
                        <input name="reason" required maxLength={300} placeholder="Lý do, ví dụ khách trả hàng" aria-label="Lý do huỷ" />
                        <button className="btn secondary pill small-btn danger-btn" type="submit">Huỷ khoản này</button>
                      </form>
                    </details>
                  )}</td>
                </tr>
              )
            })}</tbody>
          </table></div>
          <LedgerDownload role="cua-hang" />
          <p className="small muted">Sổ theo tháng gồm các khoản bạn chuyển trong tháng đó, kèm tổng cho từng người. Dùng để đối chiếu khi kê khai thuế, không thay cho hoá đơn.</p>
          <p className="small muted"><Icon name="lightbulb" /> Chỉ huỷ khi khách trả hàng hoặc không nhận. Người tiếp thị thấy lý do.</p>
        </section>
      )}
    </>
  )
}
