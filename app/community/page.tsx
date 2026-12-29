import type { Metadata } from 'next'
import Link from '@/components/Link'
import AutoSubmitSearch from '@/components/AutoSubmitSearch'
import { Pager } from '@/components/NavIcon'
import UserLink from '@/components/UserLink'
import { RULES_POST_ID } from '@/lib/rules'
import { getViewer } from '@/lib/supabase/server'
import { plainPatterns } from '@/lib/search'
import Flash from '@/components/Flash'
import AutoSubmitSelect from '@/components/AutoSubmitSelect'
import Icon from '@/components/Icon'
import {
  FORUM_CATEGORIES, FORUM_CATEGORY, FORUM_POST_SELECT, FORUM_SORT, FORUM_SORTS, FORUM_STATUS, PAGE_SIZE,
  SUBJECT_KIND, forumLabel, initials, reviewStats, starText, type ForumPost,
} from '@/lib/forum'
import { activeMembers, excerpt, hotPosts, isLibraryPost, libraryIntro, libraryTitle, type FeedPost, type FeedReply } from '@/lib/forum-feed'
import { CATEGORY, DIFFICULTY } from '@/lib/labels'
import { categoryIcon, forumIcon } from '@/lib/tile-icons'
import LoginLink from '@/components/auth/LoginLink'
import TimeAgo from '@/components/TimeAgo'
import { ProAside } from '@/components/recipes/ProPicks'
import TabStrip from '@/components/TabStrip'

export const dynamic = 'force-dynamic'
const DESCRIPTION = 'Thảo luận về công thức, hoạt chất, sản phẩm mỹ phẩm; tin luật và tin tức ngành mỹ phẩm có dẫn nguồn.'
export async function generateMetadata({ searchParams }: { searchParams: Promise<SP> }): Promise<Metadata> {
  const sp = await searchParams
  if (sp.q || sp.mine || sp.recipe || sp.ingredient) return { title: 'Cộng đồng', description: DESCRIPTION, robots: { index: false } }
  const cat = sp.c && FORUM_CATEGORIES.includes(sp.c) ? sp.c : null
  const page = Math.max(1, Math.floor(Number(sp.p)) || 1)
  const u = new URLSearchParams()
  if (cat) u.set('c', cat)
  if (page > 1) u.set('p', String(page))
  const name = cat ? `${forumLabel(cat)} · Cộng đồng` : 'Cộng đồng mỹ phẩm tự làm'
  return { title: page > 1 ? `${name}, trang ${page}` : name, description: DESCRIPTION, alternates: { canonical: `/community${u.size ? `?${u}` : ''}` } }
}

type SP = { c?: string; q?: string; p?: string; recipe?: string; ingredient?: string; mine?: string; s?: string }

const vi1 = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',')

/** Năm sao kèm điểm; công thức chưa ai chấm thì hiện sao rỗng và nói rõ là chưa có */
function Stars({ rating, count }: { rating: number | null; count?: number }) {
  const label = rating == null ? 'Chưa có đánh giá' : count == null ? starText(rating) : `${vi1(rating)}/5 sao từ ${count} đánh giá`
  return (
    <span className="stars" role="img" aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => <Icon key={n} name="star" className={rating != null && n <= Math.round(rating) ? 'on' : 'off'} />)}
      <span className="small">{rating == null ? label : count == null ? `${rating}/5` : `${vi1(rating)}/5 (${count})`}</span>
    </span>
  )
}

/** Nhóm sản phẩm, độ khó, thời gian làm và mẻ chuẩn, lấy từ công thức hiện hành chứ không từ chữ trong bài */
function RecipeFacts({ r }: { r: NonNullable<ForumPost['recipe']> }) {
  return (
    <ul className="post-facts" aria-label="Thông tin công thức">
      <li><Icon name={categoryIcon(r.category)} /><span className="sr-only">Nhóm sản phẩm: </span>{CATEGORY[r.category] ?? CATEGORY.other}</li>
      {r.difficulty && <li><Icon name="bar_chart" /><span className="sr-only">Độ khó: </span>{DIFFICULTY[r.difficulty] ?? r.difficulty}</li>}
      {!!r.active_time_min && <li><Icon name="schedule" /><span className="sr-only">Thời gian làm: </span>{r.active_time_min} phút</li>}
      {!!r.default_batch_g && <li><Icon name="balance" />Mẻ chuẩn {String(r.default_batch_g).replace('.', ',')} g</li>}
    </ul>
  )
}

const FEED_POST = 'id, author_id, category, title, recipe_id, reply_count, created_at, last_activity_at, pinned, author:profiles(display_name), recipe:recipes(category)'
/** Khoảng ngày xét chủ đề đang được quan tâm */
const HOT_DAYS = 30

export default async function CommunityPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const { supabase, user, isStaff } = await getViewer()
  const cat = sp.c && FORUM_CATEGORIES.includes(sp.c) ? sp.c : null
  const page = Math.max(1, Number(sp.p) || 1)
  const q = (sp.q ?? '').trim().slice(0, 100)
  const sort = sp.s && FORUM_SORTS.includes(sp.s) ? sp.s : 'active'

  let query = supabase
    .from('forum_posts')
    .select(FORUM_POST_SELECT, { count: 'exact' })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1)
  if (sort === 'new') query = query.order('pinned', { ascending: false }).order('created_at', { ascending: false })
  else if (sort === 'replies') query = query.order('reply_count', { ascending: false }).order('last_activity_at', { ascending: false })
  else if (sort === 'unanswered') query = query.eq('reply_count', 0).order('created_at', { ascending: false })
  else if (sort === 'top') query = query.eq('category', 'review').order('rating', { ascending: false }).order('created_at', { ascending: false })
  else query = query.order('pinned', { ascending: false }).order('last_activity_at', { ascending: false })
  if (cat) query = query.eq('category', cat)
  if (q) query = query.ilikeAnyOf('search_plain', plainPatterns(q))
  if (sp.recipe) query = query.eq('recipe_id', sp.recipe)
  if (sp.ingredient) query = query.eq('ingredient_id', sp.ingredient)
  if (sp.mine && user) query = query.eq('author_id', user.id)
  // Bài chờ duyệt / bị ẩn chỉ hiện trong danh sách cho tác giả (RLS) và điều hành viên khi lọc "của tôi"
  if (!sp.mine) query = query.eq('status', 'visible')

  const hotSince = new Date(new Date().getTime() - HOT_DAYS * 86_400_000).toISOString()
  const [{ data, count, error }, { count: pending }, { data: reviewRows }, { data: feedPosts }, { data: feedReplies }] = await Promise.all([
    query,
    isStaff ? supabase.from('forum_posts').select('id', { count: 'exact', head: true }).eq('status', 'pending') : Promise.resolve({ count: 0 }),
    supabase
      .from('forum_posts')
      .select('id, rating, subject_kind, subject_name')
      .eq('category', 'review')
      .eq('status', 'visible')
      .order('created_at', { ascending: false })
      .limit(300),
    supabase.from('forum_posts').select(FEED_POST).eq('status', 'visible').order('last_activity_at', { ascending: false }).limit(100),
    supabase
      .from('forum_replies')
      .select('post_id, author_id, created_at, author:profiles(display_name), post:forum_posts(author_id)')
      .eq('status', 'visible')
      // Lời đồng ý ở bài quy tắc không phải là tham gia thảo luận
      .neq('post_id', RULES_POST_ID)
      .gte('created_at', hotSince)
      .order('created_at', { ascending: false })
      .limit(500),
  ])
  const stats = reviewStats((reviewRows ?? []) as { id: number; rating: number | null; subject_kind: string | null; subject_name: string | null }[]).slice(0, 4)
  const posts = (data ?? []) as unknown as ForumPost[]
  const recipeIds = [...new Set(posts.filter((p) => p.category === 'recipe' && p.recipe_id).map((p) => p.recipe_id!))]
  const { data: ratingRows } = recipeIds.length
    ? await supabase.from('recipe_stats').select('recipe_id, avg_stars, rating_count').in('recipe_id', recipeIds)
    : { data: [] }
  const ratingOf = new Map((ratingRows ?? []).map((x) => [x.recipe_id as string, { avg: x.rating_count ? Number(x.avg_stars) : null, n: Number(x.rating_count) }]))
  const feed = (feedPosts ?? []) as unknown as FeedPost[]
  const recentReplies = (feedReplies ?? []) as unknown as FeedReply[]
  const hot = hotPosts(feed, recentReplies)
  const members = activeMembers(feed, recentReplies)
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE))
  const href = (over: Partial<SP>) => {
    const u = new URLSearchParams()
    const m = { c: cat ?? undefined, q: q || undefined, s: sort === 'active' ? undefined : sort, recipe: sp.recipe, ingredient: sp.ingredient, mine: sp.mine, ...over }
    for (const [k, v] of Object.entries(m)) if (v) u.set(k, String(v))
    const s = u.toString()
    return `/community${s ? `?${s}` : ''}`
  }

  const draft = new URLSearchParams()
  if (cat) draft.set('c', cat)
  if (sp.recipe) draft.set('recipe', sp.recipe)
  if (sp.ingredient) draft.set('ingredient', sp.ingredient)
  const newHref = `/community/new${draft.size ? `?${draft}` : ''}`
  const ask = (
    <>
      <span className="avatar"><Icon name="edit" /></span>
      <span className="ask-field">Đặt câu hỏi về công thức, chia sẻ mẻ thử nghiệm hoặc hỏi đáp quy định mỹ phẩm...</span>
      <span className="btn pill"><Icon name="add_circle" /> Đăng bài viết</span>
    </>
  )

  return (
    <div className="layout-side">
      <div>
        <header className="page-head">
          <h1>Cộng đồng bào chế mở</h1>
          <p className="lead">Hỏi đáp, chia sẻ kết quả thử nghiệm và cập nhật luật mỹ phẩm.</p>
        </header>
        <Flash />
        {isStaff && !!pending && (
          <p className="notice"><Link href="/admin/community">{pending} bài đang chờ duyệt</Link></p>
        )}

        <div className="forum-filter">
          <form method="get" action="/community" className="forum-find">
            {cat && <input type="hidden" name="c" value={cat} />}
            {sp.recipe && <input type="hidden" name="recipe" value={sp.recipe} />}
            {sp.ingredient && <input type="hidden" name="ingredient" value={sp.ingredient} />}
            {sp.mine && <input type="hidden" name="mine" value={sp.mine} />}
            <div className="search-pill">
              <button type="submit" title="Tìm bài" aria-label="Tìm bài"><Icon name="search" /></button>
              <AutoSubmitSearch name="q" value={q} placeholder="Tìm bài viết" aria-label="Tìm theo tiêu đề hoặc nội dung" />
            </div>
            <AutoSubmitSelect key={sort} name="s" defaultValue={sort} aria-label="Sắp xếp">
              {FORUM_SORTS.map((x) => <option key={x} value={x}>{FORUM_SORT[x].label}</option>)}
            </AutoSubmitSelect>
          </form>
          <TabStrip className="topic-row" label="Chủ đề" current={sp.mine ? 'mine' : cat ?? ''}>
            <Link className={`chip${!cat && !sp.mine ? ' active' : ''}`} href={href({ c: undefined, mine: undefined, p: undefined })} aria-current={!cat && !sp.mine ? 'page' : undefined}>Tất cả</Link>
            {FORUM_CATEGORIES.map((c) => (
              <Link key={c} className={`chip${cat === c ? ' active' : ''}`} href={href({ c, p: undefined })} title={FORUM_CATEGORY[c].hint} aria-current={cat === c ? 'page' : undefined}>
                <Icon name={forumIcon(c)} /> {FORUM_CATEGORY[c].label}
              </Link>
            ))}
            {user && <Link className={`chip${sp.mine ? ' active' : ''}`} href={href({ mine: sp.mine ? undefined : '1', c: undefined, p: undefined })} aria-current={sp.mine ? 'page' : undefined} title="Bài bạn đã đăng, cả bài chờ duyệt"><Icon name="person" /> Bài của tôi</Link>}
          </TabStrip>
          {(sp.recipe || sp.ingredient) && (
            <p className="small muted mt-s">
              Đang lọc {sp.recipe ? 'theo công thức' : 'theo nguyên liệu'} · <Link href={href({ recipe: undefined, ingredient: undefined, p: undefined })}>Bỏ lọc</Link>
            </p>
          )}
        </div>

        {user
          ? <Link className="card ask-box" href={newHref} prefetch={false}>{ask}</Link>
          : <LoginLink className="card ask-box" why="post" next={newHref}>{ask}</LoginLink>}

        {error && <p className="error">Không tải được bài viết: {error.message}</p>}
        {!error && posts.length === 0 && (
          <div className="empty-state">
            <Icon name="chat_bubble_outline" />
            <p>Chưa có bài viết nào{q ? ' khớp với từ khoá' : ''}. Hãy mở đầu cuộc thảo luận.</p>
          </div>
        )}
        <h2 className="sr-only">Danh sách bài viết</h2>
        <ul className="forum-list post-list">
          {posts.map((p) => {
            const library = isLibraryPost(p)
            const recipe = p.category === 'recipe' ? p.recipe : null
            const score = p.recipe_id ? ratingOf.get(p.recipe_id) : undefined
            const text = library ? libraryIntro(p.body) : p.body
            return (
              <li key={p.id} className={`card post-card${recipe ? ' recipe-post' : ''}`}>
                <div className="post-head">
                  <span className="avatar" aria-hidden="true">{library ? <Icon name="science" /> : initials(p.author?.display_name)}</span>
                  <div className="post-who">
                    <UserLink id={p.author_id} name={p.author?.display_name} />
                    <div className="small muted">
                      <TimeAgo at={p.created_at} />
                      {p.recipe && !library && <> · {p.recipe.title_vi}</>}
                      {p.ingredient && <> · {p.ingredient.name_vi}</>}
                    </div>
                  </div>
                  <div className="chips">
                    {p.pinned && <span className="chip mint">Ghim</span>}
                    <Link className={`chip${library ? ' chip-library' : ''}`} href={href({ c: p.category, p: undefined })}><Icon name={forumIcon(p.category)} /> {library ? 'Công thức mở' : forumLabel(p.category)}</Link>
                    {p.status !== 'visible' && <span className="chip danger">{FORUM_STATUS[p.status]}</span>}
                    {p.locked && <span className="chip">Đã khoá</span>}
                  </div>
                </div>
                {p.category === 'review' && p.subject_name && (
                  <div className="review-line">
                    <span className="chip tiny">{SUBJECT_KIND[p.subject_kind ?? '']?.label ?? 'Đánh giá'}</span>
                    <strong className="small">{p.subject_name}</strong>
                  </div>
                )}
                <h3><Link className="title" href={`/community/${p.id}`}>{library ? libraryTitle(p.title) : p.title}</Link></h3>
                {text && <p className="post-excerpt">{excerpt(text)}</p>}
                {recipe && <RecipeFacts r={recipe} />}
                <div className="post-foot">
                  <span className="post-pulse muted">
                    <span><Icon name="chat_bubble_outline" /> {p.reply_count} trả lời</span>
                    {recipe && <Stars rating={score?.avg ?? null} count={score?.n ?? 0} />}
                    {p.category === 'review' && p.rating && <Stars rating={p.rating} />}
                  </span>
                  <span className="post-go">
                    {recipe && <Link className="post-source" href={`/recipes/${recipe.slug}`}><Icon name="science" /> Công thức gốc</Link>}
                    <Link className={recipe ? 'btn pill small' : undefined} href={`/community/${p.id}`}>{recipe ? 'Xem thảo luận & Đánh giá' : 'Đọc bài'}</Link>
                  </span>
                </div>
              </li>
            )
          })}
        </ul>
        {pages > 1 && (
          <Pager prev={page > 1 ? href({ p: String(page - 1) }) : null} next={page < pages ? href({ p: String(page + 1) }) : null}>
            <span className="mono small">Trang {page}/{pages}</span>
          </Pager>
        )}
      </div>

      <aside className="side-panel">
        <div className="card forum-side">
          <h2><Icon name="gavel" /> Quy tắc</h2>
          <ul className="small rules">
            <li>Tôn trọng nhau, không quảng cáo, không bán hàng trá hình.</li>
            <li>Tin luật, tin tức: dẫn liên kết tới nguồn gốc, hiện sau khi điều hành viên đối chiếu.</li>
            <li>Không khuyên dùng chất bị cấm hoặc vượt giới hạn pháp lý.</li>
            <li>Thảo luận không thay thế tư vấn của bác sĩ da liễu.</li>
            <li>Mỗi thành viên đăng tối đa 5 bài và 30 trả lời mỗi giờ.</li>
          </ul>
        </div>
        {hot.length > 0 && (
          <div className="card forum-side">
            <h2><Icon name="forum" /> {hot[0].people ? 'Chủ đề đang được quan tâm' : 'Gợi ý chủ đề để trao đổi'}</h2>
            <ol className="hot-list">
              {hot.map((x) => (
                <li key={x.id}>
                  <Link href={`/community/${x.id}`}>{x.title}</Link>
                  <span className="tiny muted">{forumLabel(x.category)}{x.product && <> · {CATEGORY[x.product] ?? CATEGORY.other}</>}{x.people > 0 && <> · {x.people} người trả lời</>}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
        <ProAside />
        {members.length > 0 && (
          <div className="card forum-side">
            <h2><Icon name="groups" /> Thành viên tích cực tuần này</h2>
            <ul className="member-list">
              {members.map((m) => (
                <li key={m.id}>
                  <span className="avatar" aria-hidden="true">{initials(m.name)}</span>
                  <UserLink id={m.id} name={m.name} />
                  <span className="tiny muted">{[m.posts && `${m.posts} bài`, m.replies && `${m.replies} trả lời`].filter(Boolean).join(' · ')}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {stats.length > 0 && (
          <div className="card forum-side">
            <h2><Icon name="star" /> Đánh giá gần đây</h2>
            <ul className="rev-list">
              {stats.map((x) => (
                <li key={`${x.kind}-${x.name}`}>
                  <Link href={`/community/${x.postId}`}>{x.name}</Link>
                  <span className="small muted">{SUBJECT_KIND[x.kind]?.label} · {x.n} đánh giá</span>
                  <strong className="mono">{String(x.avg).replace('.', ',')}/5</strong>
                </li>
              ))}
            </ul>
            <p className="small"><Link href={href({ c: 'review', p: undefined })}>Xem tất cả đánh giá</Link></p>
          </div>
        )}
      </aside>
    </div>
  )
}
