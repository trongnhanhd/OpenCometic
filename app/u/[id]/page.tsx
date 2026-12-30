import type { Metadata } from 'next'
import Link from '@/components/Link'
import Icon from '@/components/Icon'
import { notFound } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import { CATEGORY, label } from '@/lib/labels'
import { fmtTime, forumLabel } from '@/lib/forum'
import Flash from '@/components/Flash'
import { toggleFollow } from '@/app/collections/actions'
import TrustBadge from '@/components/TrustBadge'
import { FEEDBACK_KIND, FEEDBACK_SELECT, feedbackLink, type Feedback, type Trust } from '@/lib/trust'
import { hideFeedback } from '@/app/sharing/feedback-actions'
import { categoryIcon } from '@/lib/tile-icons'

export const dynamic = 'force-dynamic'

type Params = { id: string }
type Profile = { id: string; display_name: string; role: string; created_at: string; bio: string | null; expert_title: string | null }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

async function loadProfile(id: string) {
  if (!UUID.test(id)) return null
  const { supabase, user, isStaff } = await getViewer()
  const { data } = await supabase.from('profiles').select('id, display_name, role, created_at, bio, expert_title').eq('id', id).maybeSingle()
  return { supabase, user, isStaff, profile: data as Profile | null }
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const r = await loadProfile((await params).id)
  if (!r?.profile) return { title: 'Không tìm thấy' }
  return { title: r.profile.display_name, description: r.profile.bio ?? `Đóng góp của ${r.profile.display_name} trên OpenCosmetic` }
}

const ROLE: Record<string, string> = { admin: 'Quản trị viên', moderator: 'Điều hành viên' }

export default async function UserPage({ params }: { params: Promise<Params> }) {
  const r = await loadProfile((await params).id)
  if (!r?.profile) notFound()
  const { supabase, user, isStaff, profile: p } = r
  const [{ data: trustRow }, { data: fbData }] = await Promise.all([
    supabase.from('member_trust').select('user_id, positive, negative, people').eq('user_id', p.id).maybeSingle(),
    supabase.from('exchange_feedback').select(FEEDBACK_SELECT).eq('to_user', p.id).order('created_at', { ascending: false }).limit(30),
  ])
  const trust = trustRow as Trust | null
  const feedback = (fbData ?? []) as unknown as Feedback[]

  const [{ data: followers }, { data: following }, { data: pubCols }] = await Promise.all([
    supabase.rpc('follower_count', { p_author: p.id }),
    user && user.id !== p.id ? supabase.from('author_follows').select('author_id').eq('author_id', p.id).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from('collections').select('id, title').eq('user_id', p.id).eq('is_public', true).order('updated_at', { ascending: false }).limit(20),
  ])
  const isFollowing = !!following
  const collections = (pubCols ?? []) as { id: number; title: string }[]
  const [recipes, posts, makes, reviews, ingReviews, comments, endorsed] = await Promise.all([
    supabase.from('recipes').select('id, slug, title_vi, category, updated_at').eq('author_id', p.id).eq('status', 'published').eq('visibility', 'public').order('updated_at', { ascending: false }).limit(50),
    supabase.from('forum_posts').select('id, title, category, created_at, reply_count').eq('author_id', p.id).eq('status', 'visible').order('created_at', { ascending: false }).limit(10),
    supabase.from('recipe_makes').select('id', { count: 'exact', head: true }).eq('user_id', p.id),
    supabase.from('ratings').select('recipe_id', { count: 'exact', head: true }).eq('user_id', p.id).eq('status', 'visible'),
    supabase.from('ingredient_reviews').select('id', { count: 'exact', head: true }).eq('user_id', p.id).eq('status', 'visible'),
    supabase.from('comments').select('id', { count: 'exact', head: true }).eq('user_id', p.id).eq('status', 'visible'),
    p.expert_title
      ? supabase.from('recipe_endorsements').select('id, created_at, recipe:recipes(slug, title_vi, status)').eq('expert_id', p.id).order('created_at', { ascending: false }).limit(50)
      : Promise.resolve({ data: [] }),
  ])
  type End = { id: number; created_at: string; recipe: { slug: string; title_vi: string; status: string } | null }
  const endorsedList = ((endorsed.data ?? []) as unknown as End[]).filter((e) => e.recipe?.status === 'published')
  type Rec = { id: string; slug: string; title_vi: string; category: string; updated_at: string }
  type Post = { id: number; title: string; category: string; created_at: string; reply_count: number }
  const recipeList = (recipes.data ?? []) as Rec[]
  const postList = (posts.data ?? []) as Post[]
  const stats = [
    { n: recipeList.length, l: 'công thức đã xuất bản' },
    { n: makes.count ?? 0, l: 'mẻ đã làm thử' },
    { n: reviews.count ?? 0, l: 'đánh giá công thức' },
    { n: ingReviews.count ?? 0, l: 'đánh giá nguyên liệu' },
    { n: comments.count ?? 0, l: 'bình luận' },
  ]
  const badges = [
    recipeList.length >= 1 && 'Người đóng góp công thức',
    recipeList.length >= 5 && 'Tác giả tích cực',
    (makes.count ?? 0) >= 3 && 'Thợ làm thử',
    (reviews.count ?? 0) + (ingReviews.count ?? 0) >= 5 && 'Người đánh giá',
    postList.length >= 3 && 'Thành viên cộng đồng',
  ].filter(Boolean) as string[]

  const initials = p.display_name.trim().split(/\s+/).slice(0, 2).map((w: string) => w[0]).join('').toUpperCase()

  return (
    <article>
      <header className="profile-hero">
        <span className="avatar huge" aria-hidden="true">{initials}</span>
        <div className="profile-main">
          <h1>{p.display_name}</h1>
          <div className="chips">
            {ROLE[p.role] && <span className="chip mint">{ROLE[p.role]}</span>}
            {p.expert_title && <span className="chip big"><Icon name="verified" /> Chuyên gia: {p.expert_title}</span>}
            {badges.map((b) => <span key={b} className="chip big">{b}</span>)}
          </div>
          <p className="small muted">
            Tham gia {new Date(p.created_at).toLocaleDateString('vi-VN')} · {(followers as number | null) ?? 0} người theo dõi
            {user?.id === p.id && <> · <Link href="/my#gioi-thieu">Sửa giới thiệu</Link></>}
          </p>
          {p.bio && <p className="lead prewrap">{p.bio}</p>}
        </div>
        <div className="profile-actions">
          {user && user.id !== p.id && (
            <form action={toggleFollow}>
              <input type="hidden" name="author_id" value={p.id} />
              <input type="hidden" name="on" value={isFollowing ? '0' : '1'} />
              <input type="hidden" name="back" value={`/u/${p.id}`} />
              <button className={isFollowing ? 'btn secondary' : 'btn'} type="submit">{isFollowing ? <><Icon name="check" /> Đang theo dõi</> : <><Icon name="add" /> Theo dõi</>}</button>
            </form>
          )}
          {user && user.id !== p.id && p.role === 'member' && (
            <Link className="small" href={`/governance?nominee=${p.id}#de-cu`}>Đề cử làm điều hành viên</Link>
          )}
          {!user && <p className="small"><Link href={`/login?next=/u/${p.id}`}>Đăng nhập</Link> để theo dõi và nhận thông báo khi có công thức mới.</p>}
        </div>
      </header>
      <Flash />
      <dl className="hero-stats mb-xl">
        {stats.map((x) => <div key={x.l}><dt>{x.l.charAt(0).toUpperCase() + x.l.slice(1)}</dt><dd className="mono">{x.n}</dd></div>)}
      </dl>

      <section aria-labelledby="uy-tin" className="mb-xl">
        <h2 id="uy-tin">Uy tín trao đổi nguyên liệu <TrustBadge t={trust} /></h2>
        {feedback.length === 0 ? (
          <p className="muted">Chưa có đánh giá sau chia lẻ, mua chung hay tin cần.</p>
        ) : (
          <>
            {trust && <p className="small muted">{trust.positive} lần tốt, {trust.negative} lần chưa tốt, từ {trust.people} thành viên khác nhau.</p>}
            <ul className="feedback-list">
              {feedback.map((f) => (
                <li key={f.id} className={f.positive ? 'pos' : 'neg'}>
                  <div className="small">
                    <strong>{f.positive ? 'Tốt' : 'Chưa tốt'}</strong> · <Link href={`/u/${f.from_user}`}>{f.author?.display_name ?? 'Thành viên'}</Link> · <Link href={feedbackLink(f.kind, f.ref_id)}>{FEEDBACK_KIND[f.kind]}</Link> · <span className="muted">{fmtTime(f.created_at)}</span>
                    {f.status === 'hidden' && <span className="chip danger small-chip"> Bị ẩn{f.hidden_reason ? `: ${f.hidden_reason}` : ''}</span>}
                  </div>
                  {f.comment && <p className="m-0">{f.comment}</p>}
                  {isStaff && (
                    <form action={hideFeedback} className="row-actions mt-s">
                      <input type="hidden" name="id" value={f.id} />
                      <input type="hidden" name="back" value={`/u/${p.id}#uy-tin`} />
                      {f.status === 'hidden' ? (
                        <button className="btn secondary small" type="submit" name="show" value="1">Hiện lại</button>
                      ) : (
                        <>
                          <input name="reason" maxLength={300} placeholder="Lý do ẩn" aria-label="Lý do ẩn" />
                          <button className="btn secondary small" type="submit">Ẩn</button>
                        </>
                      )}
                    </form>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <h2>Công thức đã xuất bản</h2>
      {recipeList.length === 0 ? (
        <p className="muted">Chưa có công thức nào được xuất bản.</p>
      ) : (
        <div className="tile-grid">
          {recipeList.map((x) => (
            <Link key={x.id} className="shortcut" href={`/recipes/${x.slug}`}>
              <Icon name={categoryIcon(x.category)} />
              <span><strong>{x.title_vi}</strong><span className="small muted">{label(CATEGORY, x.category)}</span></span>
            </Link>
          ))}
        </div>
      )}

      {p.expert_title && (
        <>
          <h2>Công thức đã thẩm định</h2>
          {endorsedList.length === 0 ? (
            <p className="muted">Chưa thẩm định công thức nào.</p>
          ) : (
            <ul>
              {endorsedList.map((e) => (
                <li key={e.id}><Link href={`/recipes/${e.recipe!.slug}#tham-dinh`}>{e.recipe!.title_vi}</Link> <span className="muted small">· {fmtTime(e.created_at)}</span></li>
              ))}
            </ul>
          )}
        </>
      )}

      {collections.length > 0 && (
        <>
          <h2>Bộ sưu tập</h2>
          <ul>{collections.map((c) => <li key={c.id}><Link href={`/collections/${c.id}`}>{c.title}</Link></li>)}</ul>
        </>
      )}

      <h2>Bài viết cộng đồng gần đây</h2>
      {postList.length === 0 ? (
        <p className="muted">Chưa có bài viết.</p>
      ) : (
        <ul>
          {postList.map((x) => (
            <li key={x.id}>
              <Link href={`/community/${x.id}`}>{x.title}</Link>{' '}
              <span className="muted small">· {forumLabel(x.category)} · {fmtTime(x.created_at)} · {x.reply_count} trả lời</span>
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}
