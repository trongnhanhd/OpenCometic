import JsonLd from '@/components/JsonLd'
import { breadcrumbLd, clip, forumLd } from '@/lib/seo'
import type { Metadata } from 'next'
import Link from '@/components/Link'
import UserLink from '@/components/UserLink'
import TimeAgo from '@/components/TimeAgo'
import { notFound, redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import RulesGate from '@/components/RulesGate'
import { RULES_POST_ID, rulesHref } from '@/lib/rules'
import { safeNextPath } from '@/lib/safe-redirect'
import Icon from '@/components/Icon'
import LinkedText from '@/components/LinkedText'
import ShareButtons from '@/components/ShareButtons'
import ReportButton from '@/components/ReportButton'
import { SITE_URL } from '@/lib/supabase/env'
import { FORUM_POST_SELECT, FORUM_STATUS, SUBJECT_KIND, forumLabel, initials, starText, type ForumPost } from '@/lib/forum'
import { addReply, deletePost, deleteReply, moderatePost, moderateReply, setPostFlags } from '../actions'

export const dynamic = 'force-dynamic'

type Params = { id: string }

async function load(id: string) {
  if (!/^\d+$/.test(id)) return null
  const { supabase, user, isStaff, agreed } = await getViewer()
  const { data } = await supabase.from('forum_posts').select(FORUM_POST_SELECT).eq('id', Number(id)).maybeSingle()
  return { supabase, user, isStaff, agreed, post: data as unknown as ForumPost | null }
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const r = await load((await params).id)
  if (!r?.post) return { title: 'Không tìm thấy' }
  const description = clip(r.post.seo_description ?? r.post.body)
  const visible = r.post.status === 'visible'
  return {
    title: r.post.title,
    description,
    alternates: { canonical: `/community/${r.post.id}` },
    robots: visible ? undefined : { index: false, follow: false },
    openGraph: visible ? { type: 'article', title: r.post.title, description, url: `/community/${r.post.id}`, images: ['/opengraph-image'] } : undefined,
  }
}

type Reply = { id: number; author_id: string; body: string; status: string; created_at: string; author: { display_name: string; role: string } | null }

/** Dữ liệu cho Google: bài thảo luận kèm các trả lời đang hiện, bài đánh giá có chấm sao, hoặc bài viết của ban quản trị */
const jsonLd = (p: ForumPost, replies: Reply[]) => forumLd({
  id: p.id, title: p.title, body: p.body, description: clip(p.seo_description ?? p.body, 300), category: p.category, categoryLabel: forumLabel(p.category),
  created: p.created_at, updated: p.updated_at, author: { id: p.author_id, name: p.author?.display_name, role: p.author?.role },
  review: p.category === 'review' && p.rating && p.subject_name ? { of: p.subject_kind === 'shop' ? 'Organization' : 'Product', name: p.subject_name, rating: p.rating } : undefined,
}, replies.filter((r) => r.status === 'visible').map((r) => ({ id: r.id, body: r.body, created: r.created_at, author: { id: r.author_id, name: r.author?.display_name, role: r.author?.role } })))

/** Bài quy tắc nhận một lời đồng ý từ mỗi thành viên: chỉ hiện các trả lời mới nhất */
const RULES_REPLIES = 20

export default async function PostPage({ params, searchParams }: { params: Promise<Params>; searchParams: Promise<{ next?: string }> }) {
  const r = await load((await params).id)
  if (!r?.post) notFound()
  const { supabase, user, isStaff, agreed, post: p } = r
  const rules = p.id === RULES_POST_ID
  const next = rules ? (await searchParams).next : undefined
  // Đã đồng ý từ trước, vừa đăng nhập lại qua lời mời ở trang công thức: về thẳng nơi đang xem dở
  if (next && agreed) redirect(safeNextPath(next, SITE_URL))
  const { data: replyData } = await supabase
    .from('forum_replies')
    .select('id, author_id, body, status, created_at, author:profiles(display_name, role)')
    .eq('post_id', p.id)
    .order('created_at', { ascending: !rules })
    .limit(rules ? RULES_REPLIES : 1000)
  const replies = (replyData ?? []) as unknown as Reply[]
  const isAuthor = user?.id === p.author_id

  const edited = new Date(p.updated_at).getTime() - new Date(p.created_at).getTime() > 60000
  const canReply = !p.locked && (p.status === 'visible' || isStaff)

  // Chưa đồng ý quy tắc: ô "Đồng ý" nằm ngay dưới bài, trước lời của các thành viên khác
  const replyBox = p.locked ? (
    <p className="muted">Bài đã khoá, không nhận thêm trả lời.</p>
  ) : p.status !== 'visible' && !isStaff ? (
    <p className="muted">Có thể trả lời sau khi bài được duyệt.</p>
  ) : user && !agreed && rules ? (
    <form action={addReply} className="card tonal reply-form agree-form" id="dong-y">
      <input type="hidden" name="post_id" value={p.id} />
      <input type="hidden" name="agree" value="1" />
      {next && <input type="hidden" name="next" value={next} />}
      <label className="field">
        <span>Bạn đã đọc và đồng ý với quy tắc trên?</span>
        <input name="body" required maxLength={200} autoComplete="off" placeholder="Gõ: Đồng ý" />
      </label>
      <button className="btn pill" type="submit"><Icon name="check_circle" /> Gửi</button>
    </form>
  ) : user && !agreed ? (
    <RulesGate next={`/community/${p.id}#tra-loi`} to="trả lời bài viết" />
  ) : user ? (
    <form action={addReply} className="card tonal reply-form">
      <input type="hidden" name="post_id" value={p.id} />
      <label className="field">
        <span>Viết trả lời</span>
        <textarea name="body" required maxLength={8000} rows={5} placeholder="Chia sẻ kinh nghiệm, nguồn tham khảo hoặc câu hỏi thêm…" />
      </label>
      <div className="reply-form-foot">
        <span className="small muted">Giữ lịch sự, ghi nguồn khi nói về tác dụng hay liều dùng.</span>
        <button className="btn pill" type="submit"><Icon name="chat_bubble_outline" /> Gửi trả lời</button>
      </div>
    </form>
  ) : (
    <div className="card tonal reply-form">
      <p className="m-0"><Link href={`/login?next=${encodeURIComponent(rules ? rulesHref(next) : `/community/${p.id}`)}`}>Đăng nhập</Link> để {rules ? 'bình luận “Đồng ý”' : 'tham gia thảo luận'}.</p>
    </div>
  )

  return (
    <div className="layout-side">
      <article className="post-article">
        <nav className="crumbs small" aria-label="Đường dẫn">
          <Link href="/community">Cộng đồng</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/community?c=${p.category}`}>{forumLabel(p.category)}</Link>
        </nav>
        <Flash />
        {rules && !agreed && <p className="notice">Đọc hết quy tắc rồi bình luận “Đồng ý” ở cuối bài để đăng bài, bình luận, đánh giá và xem đủ công thức mở.</p>}
        {p.status !== 'visible' && (
          <p className="notice">
            <strong>{FORUM_STATUS[p.status]}.</strong>{' '}
            {p.status === 'pending' ? 'Bài hiện công khai sau khi điều hành viên đối chiếu nguồn.' : 'Bài đã bị ẩn khỏi cộng đồng.'} Chỉ tác giả và điều hành viên thấy trang này.
          </p>
        )}

        <header className="post-hero">
          <div className="chips">
            <Link className="chip mint" href={`/community?c=${p.category}`}>{forumLabel(p.category)}</Link>
            {p.pinned && <span className="chip"><Icon name="bookmarks" /> Ghim</span>}
            {p.locked && <span className="chip">Đã khoá</span>}
            {p.status !== 'visible' && <span className="chip danger">{FORUM_STATUS[p.status]}</span>}
          </div>
          {p.category === 'review' && p.rating && (
            <div className="review-line">
              <span className="stars" role="img" aria-label={starText(p.rating)}>
                {[1, 2, 3, 4, 5].map((n) => <Icon key={n} name="star" className={n <= (p.rating ?? 0) ? 'on' : 'off'} />)}
                <span className="mono small">{p.rating}/5</span>
              </span>
              <span className="chip tiny">{SUBJECT_KIND[p.subject_kind ?? '']?.label ?? 'Đánh giá'}</span>
              <strong>{p.subject_name}</strong>
            </div>
          )}
          <h1>{p.title}</h1>
          <div className="post-head">
            <span className="avatar big" aria-hidden="true">{initials(p.author?.display_name)}</span>
            <div className="post-who">
              <UserLink id={p.author_id} name={p.author?.display_name} />
              <div className="small muted"><TimeAgo at={p.created_at} />{edited && <> · đã sửa</>}</div>
            </div>
          </div>
        </header>

        {p.status === 'visible' && (
          <>
            <JsonLd data={jsonLd(p, replies)} />
            <JsonLd data={breadcrumbLd([['Cộng đồng', '/community'], [p.title, `/community/${p.id}`]])} />
          </>
        )}
        <div className="card post-body"><LinkedText text={p.body} /></div>

        <div className="post-actions">
          {p.status === 'visible' && <ShareButtons url={`${SITE_URL}/community/${p.id}`} title={p.title} />}
          {user && !isAuthor && p.status === 'visible' && <ReportButton type="forum_post" id={p.id} back={`/community/${p.id}`} label="Báo cáo bài viết" />}
        </div>

        <section className="replies" aria-labelledby="tra-loi">
          <div className="section-head">
            <h2 id="tra-loi"><Icon name="forum" /> {rules ? 'Lời đồng ý của thành viên' : `${p.reply_count} trả lời`}</h2>
            {rules && p.reply_count > RULES_REPLIES && <span className="small muted">{RULES_REPLIES} trả lời mới nhất trong {p.reply_count.toLocaleString('vi-VN')}</span>}
          </div>
          {rules && !agreed && replyBox}
          {replies.length === 0 && !rules && (
            <div className="empty-state">
              <Icon name="chat_bubble_outline" />
              <p>Chưa có trả lời nào. {canReply ? 'Hãy là người đầu tiên góp ý.' : ''}</p>
            </div>
          )}
          <ol className="reply-list">
            {replies.map((x) => (
              <li key={x.id} id={`tra-loi-${x.id}`} className={`reply-card${x.status === 'hidden' ? ' hidden-item' : ''}${x.author_id === p.author_id ? ' by-author' : ''}`}>
                <span className="avatar" aria-hidden="true">{initials(x.author?.display_name)}</span>
                <div className="reply-main">
                  <div className="reply-meta small">
                    <UserLink id={x.author_id} name={x.author?.display_name} />
                    {x.author_id === p.author_id && <span className="chip mint">Tác giả</span>}
                    <span className="muted"><TimeAgo at={x.created_at} /></span>
                    {x.status === 'hidden' && <span className="chip danger">Đã ẩn</span>}
                  </div>
                  <div className="reply-body"><LinkedText text={x.body} /></div>
                  {((user && user.id !== x.author_id && x.status === 'visible') || user?.id === x.author_id || isStaff) && (
                    <div className="reply-tools small">
                      {user && user.id !== x.author_id && x.status === 'visible' && (
                        <ReportButton type="forum_reply" id={x.id} back={`/community/${p.id}#tra-loi`} />
                      )}
                      {(user?.id === x.author_id || isStaff) && (
                        <form action={deleteReply}><input type="hidden" name="post_id" value={p.id} /><input type="hidden" name="id" value={x.id} /><button className="linkish" type="submit">Xoá</button></form>
                      )}
                      {isStaff && (
                        <form action={moderateReply}>
                          <input type="hidden" name="post_id" value={p.id} /><input type="hidden" name="id" value={x.id} />
                          <input type="hidden" name="status" value={x.status === 'hidden' ? 'visible' : 'hidden'} />
                          <button className="linkish" type="submit">{x.status === 'hidden' ? 'Hiện lại' : 'Ẩn'}</button>
                        </form>
                      )}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ol>

          {!(rules && !agreed) && replyBox}
        </section>
      </article>

      <aside className="side-panel">
        {(p.recipe || p.ingredient || p.source_url) && (
          <div className="card panel">
            <h3 className="aside-title"><Icon name="science" /> Liên quan</h3>
            <ul className="tool-list">
              {p.recipe && (
                <li><Link href={`/recipes/${p.recipe.slug}`}><strong>{p.recipe.title_vi}</strong><span className="small muted">Công thức</span></Link></li>
              )}
              {p.ingredient && (
                <li><Link href={`/community?ingredient=${encodeURIComponent(p.ingredient_id!)}`}><strong>{p.ingredient.name_vi}</strong><span className="small muted">{p.ingredient.inci_name}</span></Link></li>
              )}
              {p.source_url && (
                <li><a href={p.source_url} target="_blank" rel="nofollow ugc noopener noreferrer"><strong>{new URL(p.source_url).hostname}</strong><span className="small muted">Nguồn tham khảo</span></a></li>
              )}
            </ul>
          </div>
        )}

        {(isAuthor || isStaff) && (
          <div className="card panel">
            <h3 className="aside-title"><Icon name={isStaff ? 'gavel' : 'edit'} /> {isStaff ? 'Quản lý bài' : 'Bài của bạn'}</h3>
            <div className="manage-grid">
              {isAuthor && <Link className="btn secondary pill" href={`/community/${p.id}/edit`}><Icon name="edit" /> Sửa bài</Link>}
              {isStaff && p.status !== 'visible' && (
                <form action={moderatePost}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value="visible" /><button className="btn pill" type="submit"><Icon name="verified" /> Duyệt / hiện bài</button></form>
              )}
              {isStaff && p.status !== 'hidden' && !rules && (
                <form action={moderatePost}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value="hidden" /><button className="btn secondary pill" type="submit">Ẩn bài</button></form>
              )}
              {isStaff && (
                <>
                  <form action={setPostFlags}>
                    <input type="hidden" name="id" value={p.id} /><input type="hidden" name="pinned" value={String(!p.pinned)} /><input type="hidden" name="locked" value={String(p.locked)} />
                    <button className="btn secondary pill" type="submit">{p.pinned ? 'Bỏ ghim' : 'Ghim bài'}</button>
                  </form>
                  {!rules && <form action={setPostFlags}>
                    <input type="hidden" name="id" value={p.id} /><input type="hidden" name="pinned" value={String(p.pinned)} /><input type="hidden" name="locked" value={String(!p.locked)} />
                    <button className="btn secondary pill" type="submit">{p.locked ? 'Mở khoá' : 'Khoá trả lời'}</button>
                  </form>}
                </>
              )}
              {/* Ẩn, khoá hay xoá bài quy tắc thì không ai đồng ý được nữa */}
              {!rules && <form action={deletePost}><input type="hidden" name="id" value={p.id} /><button className="btn secondary pill danger-btn" type="submit"><Icon name="delete" /> Xoá bài</button></form>}
            </div>
          </div>
        )}

        {!rules && (
          <div className="card panel tonal">
            <h3 className="aside-title"><Icon name="groups" /> Quy tắc cộng đồng</h3>
            <ul className="small rules-list">
              <li>Ghi nguồn khi nói về tác dụng, liều dùng hay an toàn.</li>
              <li>Không chẩn đoán hay thay lời khuyên của bác sĩ.</li>
              <li>Báo cáo nội dung sai hoặc quảng cáo trá hình.</li>
            </ul>
            <Link className="small" href={`/community/new?c=${p.category}`}>Đăng bài mới trong {forumLabel(p.category)}</Link>
          </div>
        )}
      </aside>
    </div>
  )
}
