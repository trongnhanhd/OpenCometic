import type { Metadata } from 'next'
import Link from '@/components/Link'
import { notFound } from 'next/navigation'
import Icon from '@/components/Icon'
import Flash from '@/components/Flash'
import UserLink from '@/components/UserLink'
import { getViewer } from '@/lib/supabase/server'
import { fmtTime } from '@/lib/forum'
import { formatVnd } from '@/lib/labels'
import { per100g, type PriceStat, PRICE_STAT_SELECT } from '@/lib/suppliers'
import { fmtAmount } from '@/lib/sharing'
import {
  GB_SELECT, GB_STATUS, GB_STATUS_TONE, gbDay, gbLeft, gbPastDeadline, gbPerG, gbShareVnd, gbTotalVnd,
  type GroupBuy, type GroupBuyJoin, type GroupBuyTotal,
} from '@/lib/groupbuys'
import TrustBadge from '@/components/TrustBadge'
import FeedbackForm from '@/components/FeedbackForm'
import { loadTrust, myFeedback } from '@/lib/trust'
import {
  deleteGroupBuy, hideGroupBuy, joinGroupBuy, leaveGroupBuy, markPaid, setGroupBuyStatus, updateGroupBuyNote,
} from '../actions'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Mua chung nguyên liệu', robots: { index: false } }

export default async function GroupBuyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: raw } = await params
  const id = Number(raw)
  if (!Number.isInteger(id) || id <= 0) notFound()
  const { supabase, user, isStaff } = await getViewer()
  const { data } = await supabase.from('group_buys').select(GB_SELECT).eq('id', id).maybeSingle()
  const g = data as unknown as GroupBuy | null
  if (!g) notFound()
  const isOwner = user?.id === g.user_id
  const [{ data: prov }, { data: tot }, { data: joinData }, { data: statData }] = await Promise.all([
    supabase.from('vn_provinces').select('name_vi').eq('code', g.province).maybeSingle(),
    supabase.from('group_buy_totals').select('group_buy_id, joined_g, members').eq('group_buy_id', id).maybeSingle(),
    user ? supabase.from('group_buy_joins').select('group_buy_id, user_id, amount_g, contact, paid, created_at, member:profiles(display_name)').eq('group_buy_id', id).order('created_at') : Promise.resolve({ data: [] }),
    supabase.from('supplier_price_stats').select(PRICE_STAT_SELECT).eq('ingredient_id', g.ingredient_id),
  ])
  const t = tot as GroupBuyTotal | null
  const joins = (joinData ?? []) as unknown as GroupBuyJoin[]
  const mine = joins.find((j) => j.user_id === user?.id) ?? null
  const joinedG = Number(t?.joined_g ?? g.organizer_g)
  const left = gbLeft(g, joinedG)
  const pct = Math.min(100, Math.round((joinedG / Number(g.pack_g)) * 100))
  const perG = gbPerG(g)
  const past = gbPastDeadline(g.deadline)
  const canJoin = g.status === 'open' && !past
  // So với giá mua lẻ: trung vị các báo giá gói nhỏ hơn gói mua chung
  const stats = (statData ?? []) as PriceStat[]
  const smaller = stats.filter((s) => Number(s.last_pack_g) < Number(g.pack_g)).map((s) => Number(s.median_vnd_per_g)).sort((a, b) => a - b)
  const retailPerG = smaller.length ? smaller[Math.floor(smaller.length / 2)] : null
  const saving = retailPerG && retailPerG > perG ? Math.round((1 - perG / retailPerG) * 100) : null
  const back = `/group-buys/${id}`
  const [trust, given] = await Promise.all([loadTrust(supabase, [g.user_id, ...joins.map((j) => j.user_id)]), myFeedback(supabase, user?.id, 'group_buy', id)])
  const paidTotal = joins.filter((j) => j.paid).reduce((s, j) => s + gbShareVnd(g, Number(j.amount_g)), 0)
  const dueTotal = joins.reduce((s, j) => s + gbShareVnd(g, Number(j.amount_g)), 0)

  return (
    <div className="layout-side">
      <article>
        <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/group-buys">Mua chung</Link><span aria-hidden="true">/</span><span>{g.ingredient?.name_vi}</span></nav>
        <Flash />
        <header className="page-head">
          <div className="chips">
            <span className={`chip${GB_STATUS_TONE[g.status] ?? ''}`}>{GB_STATUS[g.status]}</span>
            {g.status === 'open' && past && <span className="chip danger">Đã quá hạn chốt</span>}
          </div>
          <h1>Mua chung {g.ingredient?.name_vi}</h1>
          <p className="lead">
            Gói {fmtAmount(g.pack_g)}{g.supplier ? <> ở <Link href={`/suppliers/${g.supplier.id}`}>{g.supplier.name}</Link></> : ''}, nhận ở {prov?.name_vi ?? g.province}{g.area ? ` (${g.area})` : ''}.
            Tổ chức bởi <UserLink id={g.user_id} name={g.organizer?.display_name} /><TrustBadge t={trust.get(g.user_id)} /> · {fmtTime(g.created_at)}
          </p>
        </header>
        {g.status === 'hidden' && g.hidden_reason && <p className="notice">Đợt bị ẩn: {g.hidden_reason}</p>}

        <div className="gb-progress card">
          <div className="gb-bar big" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Đã đăng ký">
            <span style={{ width: `${pct}%` }} />
          </div>
          <p className="m-0 small">
            Đã đăng ký <strong>{fmtAmount(joinedG)}</strong> / {fmtAmount(g.pack_g)} ({pct}%) · {t?.members ?? 0} người tham gia
            {Number(g.organizer_g) > 0 && <> · người tổ chức giữ {fmtAmount(g.organizer_g)}</>}
            {g.status === 'open' && <> · <strong>còn {fmtAmount(left)}</strong></>}
          </p>
        </div>

        <dl className="hero-stats">
          <div><dt>Giá gói</dt><dd className="mono-num">{formatVnd(g.pack_price_vnd)}</dd></div>
          <div><dt>Phí gửi</dt><dd className="mono-num">{g.shipping_vnd ? formatVnd(g.shipping_vnd) : '0 đ'}</dd></div>
          <div><dt>Mỗi 100 g (gồm phí)</dt><dd className="mono-num">{per100g(perG)}{saving ? <small className="gb-save">rẻ hơn mua lẻ {saving}%</small> : null}</dd></div>
          <div><dt>Hạn chốt</dt><dd className="small-dd">{gbDay(g.deadline)}</dd></div>
        </dl>

        <section className="detail-section">
          <h2>Chi tiết</h2>
          <dl className="kv">
            <dt>Nguyên liệu</dt><dd><Link href={`/ingredients/${g.ingredient_id}`}>{g.ingredient?.name_vi}</Link> <span className="muted small mono">{g.ingredient?.inci_name}</span></dd>
            <dt>Cửa hàng</dt><dd>{g.supplier ? <Link href={`/suppliers/${g.supplier.id}`}>{g.supplier.name}</Link> : 'Người tổ chức sẽ ghi trong ghi chú'}</dd>
            <dt>Mỗi phần</dt><dd>Tối thiểu {fmtAmount(g.min_join_g)}, ví dụ {[1, 2].map((n) => `${fmtAmount(g.min_join_g * n)} ≈ ${formatVnd(gbShareVnd(g, g.min_join_g * n))}`).join(', ')}</dd>
            {retailPerG && <><dt>Mua lẻ</dt><dd>{per100g(retailPerG)} / 100 g (trung vị báo giá gói nhỏ hơn ở các cửa hàng) · <Link href={`/ingredients/${g.ingredient_id}#noi-mua`}>xem giá</Link></dd></>}
            <dt>Tổng tiền</dt><dd>{formatVnd(gbTotalVnd(g))} chia theo gam, làm tròn lên nghìn đồng</dd>
          </dl>
          {g.note && <p className="prewrap">{g.note}</p>}
        </section>

        <section className="detail-section" aria-labelledby="tham-gia">
          <h2 id="tham-gia">{isOwner ? 'Đăng ký của thành viên' : 'Phần của bạn'}</h2>
          {!user && <p><Link href={`/login?next=${encodeURIComponent(back)}`}>Đăng nhập</Link> để đăng ký phần.</p>}

          {user && !isOwner && !mine && (canJoin ? (
            <form action={joinGroupBuy} className="card stack">
              <input type="hidden" name="id" value={g.id} />
              <div className="form-row">
                <label className="field"><span>Bạn cần (g)</span><input name="amount_g" inputMode="decimal" required placeholder={String(Math.min(Number(g.min_join_g) < 50 ? 50 : Number(g.min_join_g), left))} /></label>
                <label className="field"><span>Cách liên hệ <span className="muted">(chỉ người tổ chức thấy)</span></span><input name="contact" maxLength={120} placeholder="Zalo, Messenger…" /></label>
              </div>
              <p className="small muted m-0">Tối thiểu {fmtAmount(g.min_join_g)}, còn {fmtAmount(left)}. Mỗi 100 g khoảng {formatVnd(gbShareVnd(g, 100))}.</p>
              <button className="btn pill" type="submit">Đăng ký phần</button>
            </form>
          ) : (
            <p className="muted">Đợt này không còn nhận đăng ký.</p>
          ))}

          {mine && (
            <div className="card">
              <p className="m-0">
                <strong>Bạn đăng ký {fmtAmount(mine.amount_g)}</strong>, phần tiền khoảng <strong>{formatVnd(gbShareVnd(g, Number(mine.amount_g)))}</strong>
                {mine.paid ? <span className="chip mint small-chip"> Đã trả tiền</span> : null}
              </p>
              {['open', 'full'].includes(g.status) && (
                <>
                  <form action={joinGroupBuy} className="form-row mt-s">
                    <input type="hidden" name="id" value={g.id} />
                    <label className="field"><span>Đổi số gam</span><input name="amount_g" inputMode="decimal" defaultValue={String(Number(mine.amount_g))} /></label>
                    <label className="field"><span>Liên hệ</span><input name="contact" maxLength={120} defaultValue={mine.contact ?? ''} /></label>
                    <button className="btn secondary pill small-btn gb-save-btn" type="submit">Lưu</button>
                  </form>
                  <form action={leaveGroupBuy} className="mt-s">
                    <input type="hidden" name="id" value={g.id} />
                    <button className="btn secondary pill small-btn" type="submit">Rút khỏi đợt</button>
                  </form>
                </>
              )}
              {g.status === 'done' && <FeedbackForm kind="group_buy" refId={g.id} toUser={g.user_id} toName={g.organizer?.display_name ?? 'người tổ chức'} back={back} existing={given.get(g.user_id)} />}
              {g.status === 'ordered' && <p className="small muted m-0 mt-s">Người tổ chức đã đặt hàng. Hãy chờ hẹn nhận và chuẩn bị phần tiền.</p>}
            </div>
          )}

          {isOwner && (joins.length === 0 ? (
            <p className="muted">Chưa có ai đăng ký. Bạn sẽ nhận thông báo khi có người tham gia.</p>
          ) : (
            <div className="table-wrap data-table" id="nguoi-tham-gia">
              <table>
                <thead><tr><th>Thành viên</th><th className="num">Phần</th><th className="num">Tiền</th><th>Liên hệ</th><th>Đã trả</th></tr></thead>
                <tbody>
                  {joins.map((j) => (
                    <tr key={j.user_id}>
                      <td><UserLink id={j.user_id} name={j.member?.display_name} /><TrustBadge t={trust.get(j.user_id)} /><div className="row-sub">{fmtTime(j.created_at)}</div></td>
                      <td className="num mono-num">{fmtAmount(j.amount_g)}</td>
                      <td className="num mono-num">{formatVnd(gbShareVnd(g, Number(j.amount_g)))}</td>
                      <td className="small">{j.contact ?? <span className="muted">–</span>}</td>
                      <td>
                        <form action={markPaid}>
                          <input type="hidden" name="id" value={g.id} />
                          <input type="hidden" name="user_id" value={j.user_id} />
                          <input type="hidden" name="paid" value={j.paid ? '0' : '1'} />
                          <button className={`btn pill small-btn${j.paid ? '' : ' secondary'}`} type="submit">{j.paid ? 'Đã trả' : 'Chưa'}</button>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr><td>Tổng</td><td className="num mono-num">{fmtAmount(joinedG - Number(g.organizer_g))}</td><td className="num mono-num">{formatVnd(dueTotal)}</td><td colSpan={2} className="small muted">Đã nhận {formatVnd(paidTotal)}</td></tr>
                </tfoot>
              </table>
            </div>
          ))}
          {isOwner && g.status === 'done' && joins.length > 0 && (
            <div className="mt-m">
              <h3>Đánh giá người tham gia</h3>
              {joins.map((j) => (
                <FeedbackForm key={j.user_id} kind="group_buy" refId={g.id} toUser={j.user_id} toName={j.member?.display_name ?? 'thành viên'} back={back} existing={given.get(j.user_id)} />
              ))}
            </div>
          )}
        </section>
      </article>

      <aside className="side-panel">
        {isOwner && g.status !== 'hidden' && !(g.status === 'done' && joins.length > 0) && (
          <div className="card panel">
            <h2 className="aside-title"><Icon name="edit" /> Quản lý đợt</h2>
            <form action={setGroupBuyStatus} className="row-actions">
              <input type="hidden" name="id" value={g.id} />
              {['open', 'full'].includes(g.status) && <button className="btn pill small-btn" type="submit" name="status" value="ordered">Đã đặt hàng</button>}
              {g.status === 'ordered' && <button className="btn pill small-btn" type="submit" name="status" value="done">Đã chia xong</button>}
              {g.status === 'cancelled' && !past && <button className="btn pill small-btn" type="submit" name="status" value="open">Mở lại</button>}
              {['open', 'full', 'ordered'].includes(g.status) && <button className="btn secondary pill small-btn" type="submit" name="status" value="cancelled">Huỷ đợt</button>}
            </form>
            {g.status === 'open' && <p className="small muted m-0 mt-s">Chưa đủ gói vẫn đặt được nếu bạn chịu phần còn lại.</p>}
            {['open', 'full'].includes(g.status) && (
              <form action={updateGroupBuyNote} className="stack mt-s">
                <input type="hidden" name="id" value={g.id} />
                <label className="field"><span>Hạn chốt</span><input type="date" name="deadline" defaultValue={g.deadline} /></label>
                <label className="field"><span>Khu vực</span><input name="area" maxLength={80} defaultValue={g.area ?? ''} /></label>
                <label className="field"><span>Ghi chú</span><textarea name="note" rows={3} maxLength={800} defaultValue={g.note ?? ''} /></label>
                <button className="btn secondary pill small-btn gb-save-btn" type="submit">Lưu</button>
              </form>
            )}
            {joins.length === 0 && (
              <form action={deleteGroupBuy} className="mt-s">
                <input type="hidden" name="id" value={g.id} />
                <button className="btn secondary pill small-btn" type="submit"><Icon name="delete" /> Xoá đợt</button>
              </form>
            )}
          </div>
        )}
        {isStaff && (
          <div className="card panel">
            <h2 className="aside-title"><Icon name="gavel" /> Kiểm duyệt</h2>
            <form action={hideGroupBuy} className="stack">
              <input type="hidden" name="id" value={g.id} />
              {g.status === 'hidden' ? (
                <button className="btn secondary pill block" type="submit" name="show" value="1">Hiện lại</button>
              ) : (
                <>
                  <label className="field"><span>Lý do ẩn</span><input name="reason" maxLength={300} required /></label>
                  <button className="btn secondary pill block" type="submit">Ẩn đợt</button>
                </>
              )}
            </form>
          </div>
        )}
        <div className="card panel tonal small">
          <h2 className="aside-title"><Icon name="payments" /> Cách chia tiền</h2>
          <ul className="tight-list m-0">
            <li>Tiền mỗi người = (giá gói + phí gửi) × số gam ÷ khối lượng gói, làm tròn lên nghìn đồng.</li>
            <li>Chỉ chuyển tiền khi người tổ chức báo đã đặt hàng; tốt nhất trả khi nhận.</li>
            <li>Khi nhận, kiểm tra nhãn tên INCI, số lô và hạn dùng trên chai chiết.</li>
          </ul>
        </div>
      </aside>
    </div>
  )
}
