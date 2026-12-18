import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Icon from '@/components/Icon'
import Flash from '@/components/Flash'
import UserLink from '@/components/UserLink'
import TrustBadge from '@/components/TrustBadge'
import FeedbackForm from '@/components/FeedbackForm'
import KitForm from '@/components/KitForm'
import { getViewer } from '@/lib/supabase/server'
import { loadRecipe } from '@/lib/recipes'
import { fmtTime } from '@/lib/forum'
import { loadProvinces } from '@/lib/sharing'
import { loadTrust, myFeedback } from '@/lib/trust'
import { KIT_REQUEST_SELECT, KIT_REQUEST_STATUS, KIT_SELECT, KIT_STATUS, fmtBatch, kitIncludes, kitPrice, type Kit, type KitRequest } from '@/lib/kits'
import { answerKitRequest, deleteKit, hideKit, requestKit, setKitStatus, updateKit, withdrawKitRequest } from '../actions'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Bộ kit nguyên liệu', robots: { index: false } }

const fmtG = (g: number) => (g >= 10 ? g.toFixed(1) : g >= 1 ? g.toFixed(2) : g.toFixed(3)).replace('.', ',')

export default async function KitPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ sua?: string }> }) {
  const { id: raw } = await params
  const sp = await searchParams
  const id = Number(raw)
  if (!Number.isInteger(id) || id <= 0) notFound()
  const { supabase, user, isStaff, isPremium } = await getViewer()
  const { data } = await supabase.from('recipe_kits').select(KIT_SELECT).eq('id', id).maybeSingle()
  const k = data as unknown as Kit | null
  if (!k || !k.recipe) notFound()
  const isSeller = user?.id === k.seller_id
  const back = `/kits/${id}`
  const [r, provinces, { data: reqData }, { data: countData }] = await Promise.all([
    loadRecipe(supabase, k.recipe.slug),
    loadProvinces(supabase),
    user ? supabase.from('kit_requests').select(KIT_REQUEST_SELECT).eq('kit_id', id).order('created_at') : Promise.resolve({ data: [] }),
    supabase.from('kit_request_counts').select('accepted').eq('kit_id', id).maybeSingle(),
  ])
  if (!r) notFound()
  const reqs = (reqData ?? []) as unknown as KitRequest[]
  const mine = reqs.find((x) => x.user_id === user?.id) ?? null
  const [trust, given] = await Promise.all([loadTrust(supabase, [k.seller_id, ...reqs.map((x) => x.user_id)]), myFeedback(supabase, user?.id, 'kit', id)])
  const provName = new Map(provinces.map((p) => [p.code, p.name_vi]))
  const excluded = new Set(k.excluded_ids)
  const scale = Number(k.batch_g) / 100
  const items = r.phases.flatMap((p) => p.items.map((i) => ({ ...i, phase: p.code })))
  const editing = isSeller && sp.sua === '1' && k.status !== 'hidden'
  const seen = new Set<string>()
  const ingredients = items.map((i) => i.ingredient).filter((i) => (seen.has(i.id) ? false : (seen.add(i.id), true)))
  const accepted = (countData as { accepted: number } | null)?.accepted ?? 0

  return (
    <div className="layout-side">
      <article>
        <nav className="crumbs small" aria-label="Đường dẫn">
          <Link href="/kits">Bộ kit</Link><span aria-hidden="true">/</span><Link href={`/recipes/${r.slug}#bo-kit`}>{r.title_vi}</Link><span aria-hidden="true">/</span><span>{k.title}</span>
        </nav>
        <Flash />
        <header className="page-head">
          <div className="chips">
            <span className={`chip${k.status === 'open' ? ' mint' : k.status === 'hidden' ? ' danger' : ''}`}>{KIT_STATUS[k.status]}</span>
            {r.visibility === 'premium' && <span className="badge premium">Công thức Pro</span>}
          </div>
          <h1>{k.title}</h1>
          <p className="lead">
            Bộ nguyên liệu để làm <Link href={`/recipes/${r.slug}`}>{r.title_vi}</Link>. Người bán <UserLink id={k.seller_id} name={k.seller?.display_name} /><TrustBadge t={trust.get(k.seller_id)} /> · {fmtTime(k.created_at)}
          </p>
        </header>
        {k.status === 'hidden' && k.hidden_reason && <p className="notice">Bộ kit bị ẩn: {k.hidden_reason}</p>}
        {isSeller && !isPremium && k.status !== 'hidden' && (
          <p className="notice">Gói Pro của bạn đã hết hạn nên bộ kit không còn hiện với người khác. <Link href="/nang-cap#goi">Gia hạn Pro</Link> để bán tiếp.</p>
        )}

        <dl className="hero-stats">
          <div><dt>Giá một bộ</dt><dd className="mono-num">{kitPrice(k)}</dd></div>
          <div><dt>Làm được</dt><dd className="mono-num">{fmtBatch(k.batch_g)}</dd></div>
          <div><dt>Gửi từ</dt><dd className="small-dd">{provName.get(k.province) ?? k.province}{k.ships_nationwide && <small> · toàn quốc</small>}</dd></div>
          <div><dt>Đã bán</dt><dd className="mono-num">{accepted} đơn</dd></div>
        </dl>

        {editing ? (
          <section className="detail-section">
            <h2>Sửa bộ kit</h2>
            <div className="card">
              <KitForm action={updateKit} provinces={provinces} ingredients={ingredients} area={k.province} defaultBatch={Number(k.batch_g)} hidden={{ id: String(k.id) }} kit={k} submit="Lưu thay đổi" />
            </div>
            <p className="small"><Link href={back}>Huỷ</Link></p>
          </section>
        ) : (
          <>
            <section className="detail-section">
              <h2>Trong bộ kit có gì</h2>
              <p className="small">{kitIncludes(k)}.</p>
              {items.length > 0 ? (
                <div className="table-wrap data-table">
                  <table>
                    <thead><tr><th>Pha</th><th>Nguyên liệu</th><th className="num">Lượng</th><th>Trong bộ</th></tr></thead>
                    <tbody>
                      {items.map((i) => (
                        <tr key={i.id} className={excluded.has(i.ingredient.id) ? 'muted' : ''}>
                          <td>{i.phase}</td>
                          <td>{i.ingredient.name_vi} <span className="muted small mono">{i.ingredient.inci_name}</span></td>
                          <td className="num mono">{i.is_qs ? 'vừa đủ' : `${fmtG(Number(i.percentage) * scale)} g`}</td>
                          <td>{excluded.has(i.ingredient.id) ? 'Tự chuẩn bị' : '✓'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="small">
                  Thành phần theo nhãn: {r.inci_label.join(', ')}.{' '}
                  {r.visibility === 'premium' && <>Khối lượng từng nguyên liệu và quy trình dành cho thành viên Pro. <Link href="/nang-cap#goi">Nâng cấp Pro</Link></>}
                </p>
              )}
              {k.description && <p className="prewrap">{k.description}</p>}
              <p className="small muted">Làm theo các bước và cảnh báo ở <Link href={`/recipes/${r.slug}`}>trang công thức</Link>. OpenCosmetic không trung gian thanh toán; người mua và người bán tự thoả thuận.</p>
            </section>

            <section className="detail-section" aria-labelledby="dat">
              <h2 id="dat">{isSeller ? `Đơn đặt (${reqs.length})` : 'Đặt mua bộ kit'}</h2>
              {!user && <p><Link href={`/login?next=${encodeURIComponent(back)}`}>Đăng nhập</Link> để đặt mua.</p>}

              {user && !isSeller && !mine && k.status === 'open' && (
                <form action={requestKit} className="card stack">
                  <input type="hidden" name="kit_id" value={k.id} />
                  <label className="field"><span>Số bộ</span><input name="quantity" type="number" min={1} max={20} defaultValue={1} required /></label>
                  <label className="field"><span>Lời nhắn</span><textarea name="message" required rows={3} maxLength={500} placeholder="Địa chỉ nhận (tỉnh, quận), thời gian cần, câu hỏi về nguyên liệu…" /></label>
                  <label className="field"><span>Cách liên hệ <span className="muted">(chỉ người bán thấy)</span></span><input name="contact" maxLength={120} placeholder="Zalo, Messenger hoặc số điện thoại" /></label>
                  <button className="btn pill" type="submit">Gửi yêu cầu đặt</button>
                </form>
              )}
              {user && !isSeller && !mine && k.status !== 'open' && <p className="muted">Bộ kit này đang không nhận đặt.</p>}
              {mine && (
                <div className="card">
                  <p className="m-0"><strong>Đơn của bạn ({mine.quantity} bộ): {KIT_REQUEST_STATUS[mine.status]}</strong> <span className="muted small">· {fmtTime(mine.created_at)}</span></p>
                  <p className="prewrap small">{mine.message}</p>
                  {mine.seller_reply && <p className="status-card on small m-0"><Icon name="chat_bubble_outline" /> <span><strong>Người bán trả lời:</strong> {mine.seller_reply}</span></p>}
                  {mine.status === 'accepted' && (
                    <FeedbackForm kind="kit" refId={k.id} toUser={k.seller_id} toName={k.seller?.display_name ?? 'người bán'} back={back} existing={given.get(k.seller_id)} />
                  )}
                  {mine.status === 'pending' && (
                    <form action={withdrawKitRequest} className="mt-s">
                      <input type="hidden" name="kit_id" value={k.id} />
                      <button className="btn secondary pill small-btn" type="submit">Rút yêu cầu</button>
                    </form>
                  )}
                </div>
              )}

              {isSeller && (reqs.length === 0 ? (
                <p className="muted">Chưa có đơn đặt. Bạn sẽ nhận thông báo khi có.</p>
              ) : (
                <ul className="forum-list">
                  {reqs.map((x) => (
                    <li key={x.id} className="card">
                      <div className="post-head">
                        <div className="post-who"><UserLink id={x.user_id} name={x.buyer?.display_name} /><TrustBadge t={trust.get(x.user_id)} /> <span className="muted small">· {x.quantity} bộ · {fmtTime(x.created_at)}</span></div>
                        <span className={`chip${x.status === 'accepted' ? ' mint' : ''}`}>{KIT_REQUEST_STATUS[x.status]}</span>
                      </div>
                      <p className="prewrap">{x.message}</p>
                      {x.contact && <p className="small m-0"><strong>Liên hệ:</strong> {x.contact}</p>}
                      {x.status === 'accepted' && (
                        <FeedbackForm kind="kit" refId={k.id} toUser={x.user_id} toName={x.buyer?.display_name ?? 'người mua'} back={back} existing={given.get(x.user_id)} />
                      )}
                      {x.status !== 'withdrawn' && (
                        <form action={answerKitRequest} className="stack mt-s">
                          <input type="hidden" name="id" value={x.id} />
                          <input type="hidden" name="kit_id" value={k.id} />
                          <label className="field"><span className="sr-only">Trả lời</span><input name="seller_reply" maxLength={500} defaultValue={x.seller_reply ?? ''} placeholder="Tổng tiền gồm phí gửi, cách thanh toán, ngày gửi…" /></label>
                          <div className="row-actions">
                            <button className="btn pill small-btn" type="submit" name="status" value="accepted">Nhận đơn</button>
                            <button className="btn secondary pill small-btn" type="submit" name="status" value="declined">Từ chối</button>
                          </div>
                        </form>
                      )}
                    </li>
                  ))}
                </ul>
              ))}
            </section>
          </>
        )}
      </article>

      <aside className="side-panel">
        {isSeller && k.status !== 'hidden' && (
          <div className="card panel">
            <h2 className="aside-title"><Icon name="edit" /> Quản lý bộ kit</h2>
            {!editing && <p className="m-0"><Link className="btn secondary pill small-btn" href={`${back}?sua=1`}><Icon name="edit" /> Sửa thông tin</Link></p>}
            <form action={setKitStatus} className="row-actions mt-s">
              <input type="hidden" name="id" value={k.id} />
              {k.status !== 'open' && <button className="btn pill small-btn" type="submit" name="status" value="open">Mở bán lại</button>}
              {k.status === 'open' && <button className="btn secondary pill small-btn" type="submit" name="status" value="sold_out">Tạm hết hàng</button>}
              {k.status !== 'paused' && <button className="btn secondary pill small-btn" type="submit" name="status" value="paused">Tạm dừng</button>}
            </form>
            <form action={deleteKit} className="mt-s">
              <input type="hidden" name="id" value={k.id} />
              <button className="btn secondary pill small-btn" type="submit"><Icon name="delete" /> Xoá bộ kit</button>
            </form>
          </div>
        )}
        {isStaff && (
          <div className="card panel">
            <h2 className="aside-title"><Icon name="gavel" /> Kiểm duyệt</h2>
            <form action={hideKit} className="stack">
              <input type="hidden" name="id" value={k.id} />
              {k.status === 'hidden' ? (
                <button className="btn secondary pill block" type="submit" name="show" value="1">Bỏ ẩn</button>
              ) : (
                <>
                  <label className="field"><span>Lý do ẩn</span><input name="reason" maxLength={300} required /></label>
                  <button className="btn secondary pill block" type="submit">Ẩn bộ kit</button>
                </>
              )}
            </form>
          </div>
        )}
        <div className="card panel tonal small">
          <h2 className="aside-title"><Icon name="warning" /> Trước khi đặt</h2>
          <ul className="tight-list m-0">
            <li>Hỏi hãng, số lô và hạn dùng của chất bảo quản, hoạt chất.</li>
            <li>Kiểm tra mỗi gói có nhãn tên và khối lượng; cân lại trước khi làm.</li>
            <li>Thoả thuận rõ tổng tiền và phí gửi; không chuyển tiền trước cho người lạ chưa có đánh giá.</li>
          </ul>
        </div>
        <p className="small muted"><Link href={`/recipes/${r.slug}#bo-kit`}>Bộ kit khác cho công thức này</Link></p>
      </aside>
    </div>
  )
}
