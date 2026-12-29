import type { Metadata } from 'next'
import Link from '@/components/Link'
import { notFound } from 'next/navigation'
import Icon from '@/components/Icon'
import Flash from '@/components/Flash'
import UserLink from '@/components/UserLink'
import { getViewer } from '@/lib/supabase/server'
import { fmtTime } from '@/lib/forum'
import { per100g } from '@/lib/suppliers'
import { HANDOVER, OFFER_KIND, OFFER_KIND_HINT, OFFER_SELECT, OFFER_STATUS, REQUEST_STATUS, fmtAmount, offerPrice, type Offer, type OfferRequest } from '@/lib/sharing'
import TrustBadge from '@/components/TrustBadge'
import FeedbackForm from '@/components/FeedbackForm'
import { loadTrust, myFeedback } from '@/lib/trust'
import { answerRequest, deleteOffer, hideOffer, requestOffer, setOfferStatus, withdrawRequest } from '../actions'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Tin chia lẻ nguyên liệu', robots: { index: false } }

const fmtDay = (d: string) => new Date(d + 'T00:00:00Z').toLocaleDateString('vi-VN', { timeZone: 'UTC' })

export default async function OfferPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: raw } = await params
  const id = Number(raw)
  if (!Number.isInteger(id) || id <= 0) notFound()
  const { supabase, user, isStaff } = await getViewer()
  const { data } = await supabase.from('ingredient_offers').select(OFFER_SELECT).eq('id', id).maybeSingle()
  const o = data as unknown as Offer | null
  if (!o) notFound()
  const isOwner = user?.id === o.user_id
  const [{ data: prov }, { data: reqData }, { data: others }] = await Promise.all([
    supabase.from('vn_provinces').select('name_vi').eq('code', o.province).maybeSingle(),
    user ? supabase.from('offer_requests').select('id, offer_id, user_id, message, contact, status, owner_reply, created_at, requester:profiles(display_name)').eq('offer_id', id).order('created_at') : Promise.resolve({ data: [] }),
    supabase.from('ingredient_offers').select('id, kind, amount_g, price_vnd, province, area').eq('ingredient_id', o.ingredient_id).eq('status', 'open').neq('id', id).limit(5),
  ])
  const reqs = (reqData ?? []) as unknown as OfferRequest[]
  const mine = reqs.find((r) => r.user_id === user?.id) ?? null
  const expired = o.expires_on ? new Date(o.expires_on + 'T23:59:59+07:00') < new Date() : false
  const back = `/sharing/${id}`
  const [trust, given] = await Promise.all([loadTrust(supabase, [o.user_id, ...reqs.map((r) => r.user_id)]), myFeedback(supabase, user?.id, 'offer', id)])

  return (
    <div className="layout-side">
      <article>
        <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/sharing">Chia lẻ nguyên liệu</Link><span aria-hidden="true">/</span><span>{o.ingredient?.name_vi}</span></nav>
        <Flash />
        <header className="page-head">
          <div className="chips">
            <span className={`chip kind-${o.kind}`}>{OFFER_KIND[o.kind]}</span>
            <span className={`chip${o.status === 'open' ? ' mint' : o.status === 'hidden' ? ' danger' : ''}`}>{OFFER_STATUS[o.status]}</span>
            {expired && <span className="chip danger">Đã quá hạn dùng</span>}
          </div>
          <h1>{OFFER_KIND[o.kind]} {o.ingredient?.name_vi}</h1>
          <p className="lead">{OFFER_KIND_HINT[o.kind]}. Đăng bởi <UserLink id={o.user_id} name={o.author?.display_name} /><TrustBadge t={trust.get(o.user_id)} /> · {fmtTime(o.created_at)}</p>
        </header>
        {o.status === 'hidden' && o.hidden_reason && <p className="notice">Tin bị ẩn: {o.hidden_reason}</p>}

        <dl className="hero-stats">
          <div><dt>Lượng</dt><dd className="mono-num">{fmtAmount(o.amount_g)}</dd></div>
          <div><dt>{o.kind === 'share' ? 'Giá' : 'Hình thức'}</dt><dd className="mono-num">{offerPrice(o)}</dd></div>
          <div><dt>Ở</dt><dd className="small-dd">{prov?.name_vi ?? o.province}{o.area && <small> · {o.area}</small>}</dd></div>
          <div><dt>Hạn dùng</dt><dd className="small-dd">{o.expires_on ? fmtDay(o.expires_on) : '–'}</dd></div>
        </dl>

        <section className="detail-section">
          <h2>Chi tiết</h2>
          <dl className="kv">
            <dt>Nguyên liệu</dt><dd><Link href={`/ingredients/${o.ingredient_id}`}>{o.ingredient?.name_vi}</Link> <span className="muted small mono">{o.ingredient?.inci_name}</span></dd>
            <dt>Giao nhận</dt><dd>{HANDOVER[o.handover]}</dd>
            {o.kind === 'share' && o.price_vnd != null && <><dt>Quy ra</dt><dd>{per100g(o.price_vnd / Number(o.amount_g))} / 100 g · <Link href={`/ingredients/${o.ingredient_id}#noi-mua`}>so với giá cửa hàng</Link></dd></>}
          </dl>
          {o.note && <p className="prewrap">{o.note}</p>}
        </section>

        <section className="detail-section" aria-labelledby="yeu-cau">
          <h2 id="yeu-cau">{isOwner ? `Yêu cầu nhận (${reqs.length})` : 'Gửi yêu cầu nhận'}</h2>
          {!user && <p><Link href={`/login?next=${encodeURIComponent(back)}`}>Đăng nhập</Link> để gửi yêu cầu nhận.</p>}

          {user && !isOwner && !mine && o.status === 'open' && (
            <form action={requestOffer} className="card stack">
              <input type="hidden" name="offer_id" value={o.id} />
              <label className="field"><span>Lời nhắn</span><textarea name="message" required rows={3} maxLength={500} placeholder="Bạn cần bao nhiêu, nhận ở đâu, khi nào…" /></label>
              <label className="field"><span>Cách liên hệ <span className="muted">(chỉ người đăng thấy)</span></span><input name="contact" maxLength={120} placeholder="Zalo, Messenger hoặc số điện thoại" /></label>
              <button className="btn pill" type="submit">Gửi yêu cầu</button>
            </form>
          )}
          {user && !isOwner && !mine && o.status !== 'open' && <p className="muted">Tin này không còn nhận yêu cầu.</p>}
          {mine && (
            <div className="card">
              <p className="m-0"><strong>Yêu cầu của bạn: {REQUEST_STATUS[mine.status]}</strong> <span className="muted small">· {fmtTime(mine.created_at)}</span></p>
              <p className="prewrap small">{mine.message}</p>
              {mine.owner_reply && <p className="status-card on small m-0"><Icon name="chat_bubble_outline" /> <span><strong>Người đăng trả lời:</strong> {mine.owner_reply}</span></p>}
              {mine.status === 'accepted' && (
                <FeedbackForm kind="offer" refId={o.id} toUser={o.user_id} toName={o.author?.display_name ?? 'người đăng'} back={back} existing={given.get(o.user_id)} />
              )}
              {mine.status === 'pending' && (
                <form action={withdrawRequest} className="mt-s">
                  <input type="hidden" name="offer_id" value={o.id} />
                  <button className="btn secondary pill small-btn" type="submit">Rút yêu cầu</button>
                </form>
              )}
            </div>
          )}

          {isOwner && (reqs.length === 0 ? (
            <p className="muted">Chưa có ai gửi yêu cầu. Bạn sẽ nhận thông báo khi có.</p>
          ) : (
            <ul className="forum-list">
              {reqs.map((r) => (
                <li key={r.id} className="card">
                  <div className="post-head">
                    <div className="post-who"><UserLink id={r.user_id} name={r.requester?.display_name} /><TrustBadge t={trust.get(r.user_id)} /> <span className="muted small">· {fmtTime(r.created_at)}</span></div>
                    <span className={`chip${r.status === 'accepted' ? ' mint' : ''}`}>{REQUEST_STATUS[r.status]}</span>
                  </div>
                  <p className="prewrap">{r.message}</p>
                  {r.contact && <p className="small m-0"><strong>Liên hệ:</strong> {r.contact}</p>}
                  {r.status === 'accepted' && (
                    <FeedbackForm kind="offer" refId={o.id} toUser={r.user_id} toName={r.requester?.display_name ?? 'người nhận'} back={back} existing={given.get(r.user_id)} />
                  )}
                  {r.status !== 'withdrawn' && (
                    <form action={answerRequest} className="stack mt-s">
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="offer_id" value={o.id} />
                      <label className="field"><span className="sr-only">Trả lời</span><input name="owner_reply" maxLength={500} defaultValue={r.owner_reply ?? ''} placeholder="Hẹn giờ, địa điểm, cách liên hệ của bạn…" /></label>
                      <div className="row-actions">
                        <button className="btn pill small-btn" type="submit" name="status" value="accepted">Đồng ý</button>
                        <button className="btn secondary pill small-btn" type="submit" name="status" value="declined">Từ chối</button>
                      </div>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          ))}
        </section>
      </article>

      <aside className="side-panel">
        {isOwner && o.status !== 'hidden' && (
          <div className="card panel">
            <h2 className="aside-title"><Icon name="edit" /> Quản lý tin</h2>
            <form action={setOfferStatus} className="row-actions">
              <input type="hidden" name="id" value={o.id} />
              {o.status !== 'open' && <button className="btn pill small-btn" type="submit" name="status" value="open">Nhận yêu cầu lại</button>}
              {o.status === 'open' && <button className="btn secondary pill small-btn" type="submit" name="status" value="reserved">Đã hẹn được người</button>}
              {o.status !== 'closed' && <button className="btn secondary pill small-btn" type="submit" name="status" value="closed">Đã xong, đóng tin</button>}
            </form>
            <form action={deleteOffer} className="mt-s">
              <input type="hidden" name="id" value={o.id} />
              <button className="btn secondary pill small-btn" type="submit"><Icon name="delete" /> Xoá tin</button>
            </form>
          </div>
        )}
        {isStaff && (
          <div className="card panel">
            <h2 className="aside-title"><Icon name="gavel" /> Kiểm duyệt</h2>
            <form action={hideOffer} className="stack">
              <input type="hidden" name="id" value={o.id} />
              {o.status === 'hidden' ? (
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
        <div className="card panel tonal small">
          <h2 className="aside-title"><Icon name="warning" /> Trước khi nhận</h2>
          <ul className="tight-list m-0">
            <li>Kiểm tra nhãn tên, hạn dùng và độ kín của chai.</li>
            <li>Hỏi số lô hoặc ảnh nhãn gốc nếu là hoạt chất.</li>
            <li>Gặp ở nơi công cộng; không chuyển tiền trước cho người lạ.</li>
          </ul>
        </div>
        {(others ?? []).length > 0 && (
          <div className="card panel">
            <h2 className="aside-title">Tin khác cùng nguyên liệu</h2>
            <ul className="tool-list">
              {(others as { id: number; kind: string; amount_g: number; price_vnd: number | null }[]).map((x) => (
                <li key={x.id}><Link href={`/sharing/${x.id}`}><strong>{OFFER_KIND[x.kind]} {fmtAmount(x.amount_g)}</strong><span className="small muted">{offerPrice(x)}</span></Link></li>
              ))}
            </ul>
          </div>
        )}
      </aside>
    </div>
  )
}
