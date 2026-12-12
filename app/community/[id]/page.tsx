import type { Metadata } from 'next'
import Link from 'next/link'
import UserLink from '@/components/UserLink'
import { notFound } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import LinkedText from '@/components/LinkedText'
import ShareButtons from '@/components/ShareButtons'
import ReportButton from '@/components/ReportButton'
import { SITE_URL } from '@/lib/supabase/env'
import { FORUM_POST_SELECT, FORUM_STATUS, fmtTime, forumLabel, type ForumPost } from '@/lib/forum'
import { addReply, deletePost, deleteReply, moderatePost, moderateReply, setPostFlags } from '../actions'

export const dynamic = 'force-dynamic'

type Params = { id: string }

async function load(id: string) {
  if (!/^\d+$/.test(id)) return null
  const { supabase, user, isStaff } = await getViewer()
  const { data } = await supabase.from('forum_posts').select(FORUM_POST_SELECT).eq('id', Number(id)).maybeSingle()
  return { supabase, user, isStaff, post: data as unknown as ForumPost | null }
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const r = await load((await params).id)
  if (!r?.post) return { title: 'Không tìm thấy' }
  const description = r.post.body.slice(0, 180)
  const visible = r.post.status === 'visible'
  return {
    title: r.post.title,
    description,
    robots: visible ? undefined : { index: false, follow: false },
    openGraph: visible ? { type: 'article', title: r.post.title, description, url: `/community/${r.post.id}` } : undefined,
  }
}

export default async function PostPage({ params }: { params: Promise<Params> }) {
  const r = await load((await params).id)
  if (!r?.post) notFound()
  const { supabase, user, isStaff, post: p } = r
  type Reply = { id: number; author_id: string; body: string; status: string; created_at: string; author: { display_name: string } | null }
  const { data: replyData } = await supabase
    .from('forum_replies')
    .select('id, author_id, body, status, created_at, author:profiles(display_name)')
    .eq('post_id', p.id)
    .order('created_at')
  const replies = (replyData ?? []) as unknown as Reply[]
  const isAuthor = user?.id === p.author_id

  return (
    <article>
      <p><Link href="/community">← Cộng đồng</Link> · <Link href={`/community?c=${p.category}`}>{forumLabel(p.category)}</Link></p>
      <Flash />
      {p.status !== 'visible' && (
        <p className="notice">
          <strong>{FORUM_STATUS[p.status]}.</strong>{' '}
          {p.status === 'pending' ? 'Bài hiện công khai sau khi điều hành viên đối chiếu nguồn.' : 'Bài đã bị ẩn khỏi cộng đồng.'} Chỉ tác giả và điều hành viên thấy trang này.
        </p>
      )}
      <h1 style={{ marginBottom: '0.3rem' }}>{p.title}</h1>
      <p className="small muted" style={{ marginTop: 0 }}>
        <UserLink id={p.author_id} name={p.author?.display_name} /> · {fmtTime(p.created_at)}
        {p.updated_at !== p.created_at && new Date(p.updated_at).getTime() - new Date(p.created_at).getTime() > 60000 && <> · đã sửa</>}
        {p.pinned && <> · <span className="chip">Ghim</span></>}
        {p.locked && <> · <span className="chip">Đã khoá</span></>}
      </p>
      {(p.recipe || p.ingredient || p.source_url) && (
        <p className="small">
          {p.recipe && <>Công thức: <Link href={`/recipes/${p.recipe.slug}`}>{p.recipe.title_vi}</Link>. </>}
          {p.ingredient && <>Nguyên liệu: <Link href={`/community?ingredient=${encodeURIComponent(p.ingredient_id!)}`}>{p.ingredient.name_vi}</Link> ({p.ingredient.inci_name}). </>}
          {p.source_url && <>Nguồn: <a href={p.source_url} target="_blank" rel="nofollow ugc noopener noreferrer">{new URL(p.source_url).hostname}</a></>}
        </p>
      )}
      <div className="card"><LinkedText text={p.body} /></div>
      {p.status === 'visible' && <ShareButtons url={`${SITE_URL}/community/${p.id}`} title={p.title} />}
      {user && !isAuthor && p.status === 'visible' && <ReportButton type="forum_post" id={p.id} back={`/community/${p.id}`} label="Báo cáo bài viết" />}

      {(isAuthor || isStaff) && (
        <div className="row-actions small">
          {isAuthor && <Link className="btn secondary small-btn" href={`/community/${p.id}/edit`}>Sửa bài</Link>}
          <form action={deletePost}><input type="hidden" name="id" value={p.id} /><button className="btn secondary small-btn" type="submit">Xoá bài</button></form>
          {isStaff && (
            <>
              {p.status !== 'visible' && (
                <form action={moderatePost}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value="visible" /><button className="btn small-btn" type="submit">Duyệt / hiện bài</button></form>
              )}
              {p.status !== 'hidden' && (
                <form action={moderatePost}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value="hidden" /><button className="btn secondary small-btn" type="submit">Ẩn bài</button></form>
              )}
              <form action={setPostFlags}>
                <input type="hidden" name="id" value={p.id} /><input type="hidden" name="pinned" value={String(!p.pinned)} /><input type="hidden" name="locked" value={String(p.locked)} />
                <button className="btn secondary small-btn" type="submit">{p.pinned ? 'Bỏ ghim' : 'Ghim'}</button>
              </form>
              <form action={setPostFlags}>
                <input type="hidden" name="id" value={p.id} /><input type="hidden" name="pinned" value={String(p.pinned)} /><input type="hidden" name="locked" value={String(!p.locked)} />
                <button className="btn secondary small-btn" type="submit">{p.locked ? 'Mở khoá' : 'Khoá trả lời'}</button>
              </form>
            </>
          )}
        </div>
      )}

      <h2 id="tra-loi">{p.reply_count} trả lời</h2>
      {replies.map((x) => (
        <div key={x.id} className={`forum-reply${x.status === 'hidden' ? ' hidden-item' : ''}`}>
          <p className="small muted" style={{ margin: '0 0 0.3rem' }}>
            <strong><UserLink id={x.author_id} name={x.author?.display_name} /></strong> · {fmtTime(x.created_at)}
            {x.status === 'hidden' && <> · <span className="chip danger">Đã ẩn</span></>}
          </p>
          <LinkedText text={x.body} />
          {user && user.id !== x.author_id && x.status === 'visible' && (
            <ReportButton type="forum_reply" id={x.id} back={`/community/${p.id}#tra-loi`} />
          )}
          {(user?.id === x.author_id || isStaff) && (
            <div className="row-actions small">
              <form action={deleteReply}><input type="hidden" name="post_id" value={p.id} /><input type="hidden" name="id" value={x.id} /><button className="linkish" type="submit">Xoá</button></form>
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
      ))}

      {p.locked ? (
        <p className="muted">Bài đã khoá, không nhận thêm trả lời.</p>
      ) : p.status !== 'visible' && !isStaff ? (
        <p className="muted">Có thể trả lời sau khi bài được duyệt.</p>
      ) : user ? (
        <form action={addReply} className="card stack" style={{ marginTop: '0.8rem' }}>
          <input type="hidden" name="post_id" value={p.id} />
          <label>Trả lời<br /><textarea name="body" required maxLength={8000} rows={5} style={{ width: '100%' }} /></label>
          <div><button className="btn" type="submit">Gửi trả lời</button></div>
        </form>
      ) : (
        <p><Link href={`/login?next=/community/${p.id}`}>Đăng nhập</Link> để trả lời.</p>
      )}
    </article>
  )
}
