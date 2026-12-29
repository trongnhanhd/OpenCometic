import type { Metadata } from 'next'
import Link from '@/components/Link'
import { notFound } from 'next/navigation'
import Icon from '@/components/Icon'
import Flash from '@/components/Flash'
import UserLink from '@/components/UserLink'
import { getViewer } from '@/lib/supabase/server'
import { fmtTime } from '@/lib/forum'
import { OFFER_KIND, fmtAmount, offerPrice } from '@/lib/sharing'
import { REPLY_STATUS, WANTED_SELECT, WANTED_STATUS, vnToday, wantedPrice, type Wanted, type WantedReply } from '@/lib/wanted'
import TrustBadge from '@/components/TrustBadge'
import FeedbackForm from '@/components/FeedbackForm'
import { loadTrust, myFeedback } from '@/lib/trust'
import { chooseReply, deleteWanted, hideWanted, replyWanted, setWantedStatus, withdrawReply } from '../../wanted-actions'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Tin cần nguyên liệu', robots: { index: false } }

const fmtDay = (d: string) => new Date(d + 'T00:00:00Z').toLocaleDateString('vi-VN', { timeZone: 'UTC' })

export default async function WantedDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id: raw } = await params
  const id = Number(raw)
  if (!Number.isInteger(id) || id <= 0) notFound()
  const { supabase, user, isStaff } = await getViewer()
  const { data } = await supabase.from('ingredient_wanted').select(WANTED_SELECT).eq('id', id).maybeSingle()
  const w = data as unknown as Wanted | null
  if (!w) notFound()
  const isOwner = user?.id === w.user_id
  const [{ data: prov }, { data: repData }, { data: myOffers }, { data: pantryRow }, { data: offerData }] = await Promise.all([
    supabase.from('vn_provinces').select('name_vi').eq('code', w.province).maybeSingle(),
    user ? supabase.from('wanted_replies').select('id, wanted_id, user_id, message, contact, offer_id, status, created_at, replier:profiles(display_name)').eq('wanted_id', id).order('created_at') : Promise.resolve({ data: [] }),
    user && !isOwner ? supabase.from('ingredient_offers').select('id, kind, amount_g, price_vnd').eq('user_id', user.id).eq('ingredient_id', w.ingredient_id).in('status', ['open', 'reserved']) : Promise.resolve({ data: [] }),
    user && !isOwner ? supabase.from('my_pantry').select('amount_g, expires_on').eq('ingredient_id', w.ingredient_id).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from('ingredient_offers').select('id, kind, amount_g, price_vnd, area').eq('ingredient_id', w.ingredient_id).eq('province', w.province).eq('status', 'open').neq('user_id', w.user_id).limit(5),
  ])
  const reps = (repData ?? []) as unknown as WantedReply[]
  const mine = reps.find((r) => r.user_id === user?.id) ?? null
  const offers = (myOffers ?? []) as { id: number; kind: string; amount_g: number; price_vnd: number | null }[]
  const nearbyOffers = (offerData ?? []) as { id: number; kind: string; amount_g: number; price_vnd: number | null; area: string | null }[]
  const pantry = pantryRow as { amount_g: number | null; expires_on: string | null } | null
  const expired = w.expires_on < vnToday()
  const canReply = w.status === 'open' && !expired
  const back = `/sharing/wanted/${id}`
  const [trust, given] = await Promise.all([loadTrust(supabase, [w.user_id, ...reps.map((r) => r.user_id)]), myFeedback(supabase, user?.id, 'wanted', id)])

  return (
    <div className="layout-side">
      <article>
        <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/sharing">Chia lẻ</Link><span aria-hidden="true">/</span><Link href="/sharing/wanted">Tin cần</Link><span aria-hidden="true">/</span><span>{w.ingredient?.name_vi}</span></nav>
        <Flash />
        <header className="page-head">
          <div className="chips">
            <span className="chip kind-wanted">Cần</span>
            <span className={`chip${w.status === 'open' && !expired ? ' mint' : w.status === 'hidden' ? ' danger' : ''}`}>{w.status === 'open' && expired ? 'Hết hạn' : WANTED_STATUS[w.status]}</span>
          </div>
          <h1>Cần {fmtAmount(w.amount_g)} {w.ingredient?.name_vi}</h1>
          <p className="lead">Đăng bởi <UserLink id={w.user_id} name={w.author?.display_name} /><TrustBadge t={trust.get(w.user_id)} /> · {fmtTime(w.created_at)}</p>
        </header>
        {w.status === 'hidden' && w.hidden_reason && <p className="notice">Tin bị ẩn: {w.hidden_reason}</p>}

        <dl className="hero-stats">
          <div><dt>Cần</dt><dd className="mono-num">{fmtAmount(w.amount_g)}</dd></div>
          <div><dt>Giá</dt><dd className="small-dd">{wantedPrice(w)}</dd></div>
          <div><dt>Ở</dt><dd className="small-dd">{prov?.name_vi ?? w.province}{w.area && <small> · {w.area}</small>}</dd></div>
          <div><dt>Hết hạn tin</dt><dd className="small-dd">{fmtDay(w.expires_on)}</dd></div>
        </dl>

        <section className="detail-section">
          <h2>Chi tiết</h2>
          <dl className="kv">
            <dt>Nguyên liệu</dt><dd><Link href={`/ingredients/${w.ingredient_id}`}>{w.ingredient?.name_vi}</Link> <span className="muted small mono">{w.ingredient?.inci_name}</span></dd>
            <dt>Đã báo</dt><dd>{w.alerted > 0 ? `${w.alerted} thành viên cùng tỉnh có nguyên liệu này trong tủ` : 'Chưa ai cùng tỉnh ghi có nguyên liệu này trong tủ'}</dd>
          </dl>
          {w.note && <p className="prewrap">{w.note}</p>}
        </section>

        <section className="detail-section" aria-labelledby="tra-loi">
          <h2 id="tra-loi">{isOwner ? `Trả lời (${reps.length})` : 'Bạn có nguyên liệu này?'}</h2>
          {!user && <p><Link href={`/login?next=${encodeURIComponent(back)}`}>Đăng nhập</Link> để trả lời.</p>}

          {user && !isOwner && !mine && (canReply ? (
            <form action={replyWanted} className="card stack">
              <input type="hidden" name="wanted_id" value={w.id} />
              {pantry && (
                <p className="status-card on small m-0">
                  <Icon name="inventory_2" />
                  <span>Tủ của bạn có {w.ingredient?.name_vi}{pantry.amount_g != null ? `, còn khoảng ${fmtAmount(pantry.amount_g)}` : ''}{pantry.expires_on ? `, hạn ${fmtDay(pantry.expires_on)}` : ''}.</span>
                </p>
              )}
              <label className="field"><span>Lời nhắn</span><textarea name="message" required rows={3} maxLength={500} placeholder="Bạn có bao nhiêu, chia hay tặng, giá, gặp ở đâu…" /></label>
              <label className="field"><span>Cách liên hệ <span className="muted">(chỉ người cần thấy)</span></span><input name="contact" maxLength={120} placeholder="Zalo, Messenger hoặc số điện thoại" /></label>
              {offers.length > 0 && (
                <label className="field">
                  <span>Gắn tin chia lẻ của bạn</span>
                  <select name="offer_id" defaultValue="">
                    <option value="">Không gắn</option>
                    {offers.map((o) => <option key={o.id} value={o.id}>{OFFER_KIND[o.kind]} {fmtAmount(o.amount_g)} · {offerPrice(o)}</option>)}
                  </select>
                </label>
              )}
              <button className="btn pill" type="submit">Gửi trả lời</button>
            </form>
          ) : (
            <p className="muted">Tin này không còn nhận trả lời.</p>
          ))}
          {mine && (
            <div className="card">
              <p className="m-0"><strong>Bạn đã trả lời: {REPLY_STATUS[mine.status]}</strong> <span className="muted small">· {fmtTime(mine.created_at)}</span></p>
              <p className="prewrap small">{mine.message}</p>
              {mine.status === 'chosen' && <p className="status-card on small m-0"><Icon name="verified" /> <span>Người cần đã chọn bạn và nhận được cách liên hệ của bạn.</span></p>}
              {mine.status === 'chosen' && <FeedbackForm kind="wanted" refId={w.id} toUser={w.user_id} toName={w.author?.display_name ?? 'người cần'} back={back} existing={given.get(w.user_id)} />}
              {mine.status === 'pending' && (
                <form action={withdrawReply} className="mt-s">
                  <input type="hidden" name="wanted_id" value={w.id} />
                  <button className="btn secondary pill small-btn" type="submit">Rút trả lời</button>
                </form>
              )}
            </div>
          )}

          {isOwner && (reps.length === 0 ? (
            <p className="muted">Chưa có ai trả lời. Bạn sẽ nhận thông báo khi có.</p>
          ) : (
            <ul className="forum-list">
              {reps.map((r) => (
                <li key={r.id} className="card">
                  <div className="post-head">
                    <div className="post-who"><UserLink id={r.user_id} name={r.replier?.display_name} /><TrustBadge t={trust.get(r.user_id)} /> <span className="muted small">· {fmtTime(r.created_at)}</span></div>
                    <span className={`chip${r.status === 'chosen' ? ' mint' : ''}`}>{REPLY_STATUS[r.status]}</span>
                  </div>
                  <p className="prewrap">{r.message}</p>
                  {r.contact && <p className="small m-0"><strong>Liên hệ:</strong> {r.contact}</p>}
                  {r.offer_id && <p className="small m-0"><Link href={`/sharing/${r.offer_id}`}>Xem tin chia lẻ kèm theo</Link></p>}
                  {r.status === 'chosen' && (
                    <FeedbackForm kind="wanted" refId={w.id} toUser={r.user_id} toName={r.replier?.display_name ?? 'người chia'} back={back} existing={given.get(r.user_id)} />
                  )}
                  {r.status !== 'chosen' && (
                    <form action={chooseReply} className="row-actions mt-s">
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="wanted_id" value={w.id} />
                      <button className="btn pill small-btn" type="submit" name="status" value="chosen">Chọn người này</button>
                      {r.status === 'pending' && <button className="btn secondary pill small-btn" type="submit" name="status" value="declined">Không chọn</button>}
                    </form>
                  )}
                </li>
              ))}
            </ul>
          ))}
        </section>
      </article>

      <aside className="side-panel">
        {isOwner && w.status !== 'hidden' && (
          <div className="card panel">
            <h2 className="aside-title"><Icon name="edit" /> Quản lý tin</h2>
            <form action={setWantedStatus} className="row-actions">
              <input type="hidden" name="id" value={w.id} />
              {w.status !== 'open' && !expired && <button className="btn pill small-btn" type="submit" name="status" value="open">Tìm tiếp</button>}
              {w.status === 'open' && <button className="btn secondary pill small-btn" type="submit" name="status" value="found">Đã có, đóng tin</button>}
              {w.status !== 'closed' && <button className="btn secondary pill small-btn" type="submit" name="status" value="closed">Không cần nữa</button>}
            </form>
            <form action={deleteWanted} className="mt-s">
              <input type="hidden" name="id" value={w.id} />
              <button className="btn secondary pill small-btn" type="submit"><Icon name="delete" /> Xoá tin</button>
            </form>
          </div>
        )}
        {isStaff && (
          <div className="card panel">
            <h2 className="aside-title"><Icon name="gavel" /> Kiểm duyệt</h2>
            <form action={hideWanted} className="stack">
              <input type="hidden" name="id" value={w.id} />
              {w.status === 'hidden' ? (
                <button className="btn secondary pill block" type="submit" name="show" value="1">Hiện lại tin</button>
              ) : (
                <>
                  <label className="field"><span>Lý do ẩn</span><input name="reason" maxLength={300} required /></label>
                  <button className="btn secondary pill block" type="submit">Ẩn tin</button>
                </>
              )}
            </form>
          </div>
        )}
        {nearbyOffers.length > 0 && (
          <div className="card panel">
            <h2 className="aside-title">Đang có người chia ở {prov?.name_vi}</h2>
            <ul className="tool-list">
              {nearbyOffers.map((x) => (
                <li key={x.id}><Link href={`/sharing/${x.id}`}><strong>{OFFER_KIND[x.kind]} {fmtAmount(x.amount_g)}</strong><span className="small muted">{offerPrice(x)}{x.area ? ` · ${x.area}` : ''}</span></Link></li>
              ))}
            </ul>
          </div>
        )}
        <div className="card panel tonal small">
          <h2 className="aside-title"><Icon name="warning" /> Lưu ý</h2>
          <ul className="tight-list m-0">
            <li>Chỉ nhận nguyên liệu có nhãn tên INCI, hạn dùng và còn kín.</li>
            <li>Gặp ở nơi công cộng; không chuyển tiền trước cho người lạ.</li>
          </ul>
        </div>
      </aside>
    </div>
  )
}
