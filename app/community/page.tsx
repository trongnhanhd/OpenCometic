import type { Metadata } from 'next'
import Link from 'next/link'
import { Pager } from '@/components/NavIcon'
import UserLink from '@/components/UserLink'
import { getViewer } from '@/lib/supabase/server'
import { plainPatterns } from '@/lib/search'
import Flash from '@/components/Flash'
import Icon from '@/components/Icon'
import {
  FORUM_CATEGORIES, FORUM_CATEGORY, FORUM_POST_SELECT, FORUM_SORT, FORUM_SORTS, FORUM_STATUS, PAGE_SIZE,
  SUBJECT_KIND, fmtTime, forumLabel, initials, reviewStats, starText, type ForumPost,
} from '@/lib/forum'
import { forumIcon } from '@/lib/tile-icons'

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

/** Sao đặc và sao rỗng của một bài đánh giá */
function Stars({ rating }: { rating: number }) {
  return (
    <span className="stars" role="img" aria-label={starText(rating)}>
      {[1, 2, 3, 4, 5].map((n) => <Icon key={n} name="star" className={n <= rating ? 'on' : 'off'} />)}
      <span className="mono small">{rating}/5</span>
    </span>
  )
}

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

  const [{ data, count, error }, { count: pending }, { data: reviewRows }] = await Promise.all([
    query,
    isStaff ? supabase.from('forum_posts').select('id', { count: 'exact', head: true }).eq('status', 'pending') : Promise.resolve({ count: 0 }),
    supabase
      .from('forum_posts')
      .select('id, rating, subject_kind, subject_name')
      .eq('category', 'review')
      .eq('status', 'visible')
      .order('created_at', { ascending: false })
      .limit(300),
  ])
  const stats = reviewStats((reviewRows ?? []) as { id: number; rating: number | null; subject_kind: string | null; subject_name: string | null }[]).slice(0, 6)
  const posts = (data ?? []) as unknown as ForumPost[]
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE))
  const href = (over: Partial<SP>) => {
    const u = new URLSearchParams()
    const m = { c: cat ?? undefined, q: q || undefined, s: sort === 'active' ? undefined : sort, recipe: sp.recipe, ingredient: sp.ingredient, mine: sp.mine, ...over }
    for (const [k, v] of Object.entries(m)) if (v) u.set(k, String(v))
    const s = u.toString()
    return `/community${s ? `?${s}` : ''}`
  }

  const excerpt = (t: string) => {
    const one = t.replace(/\s+/g, ' ').trim()
    return one.length > 220 ? one.slice(0, 217).trimEnd() + '…' : one
  }

  return (
    <div className="layout-side">
      <div>
        <header className="page-head">
          <h1>Cộng đồng bào chế mở</h1>
          <p className="lead">
            Trao đổi về công thức, hoạt chất và sản phẩm, chia sẻ kết quả thử nghiệm và cập nhật luật. Tin luật và tin tức phải dẫn nguồn
            và được điều hành viên đối chiếu trước khi hiện. Thảo luận không thay thế tư vấn của bác sĩ da liễu.
          </p>
        </header>
        <Flash />
        {isStaff && !!pending && (
          <p className="notice"><Link href="/admin/community">{pending} bài đang chờ duyệt</Link></p>
        )}

        {user ? (
          <form method="get" action="/community/new" className="card quick-post">
            <span className="avatar" aria-hidden="true">{initials(null)}</span>
            {sp.recipe && <input type="hidden" name="recipe" value={sp.recipe} />}
            {sp.ingredient && <input type="hidden" name="ingredient" value={sp.ingredient} />}
            <input name="title" maxLength={200} placeholder="Bạn muốn hỏi hay chia sẻ điều gì?" aria-label="Tiêu đề bài mới" />
            <select name="c" defaultValue={cat ?? 'question'} aria-label="Chủ đề">
              {FORUM_CATEGORIES.map((c) => <option key={c} value={c}>{FORUM_CATEGORY[c].label}</option>)}
            </select>
            <button className="btn pill" type="submit"><Icon name="add_circle" /> Viết bài</button>
          </form>
        ) : (
          <p className="notice small"><Icon name="lock" /> <span><Link href="/login?next=/community/new">Đăng nhập</Link> để đăng bài, trả lời và chấm sao đánh giá.</span></p>
        )}

        <div className="filter-panel">
          <form method="get" action="/community" className="filter-top">
            {sort !== 'active' && <input type="hidden" name="s" value={sort} />}
            {cat && <input type="hidden" name="c" value={cat} />}
            <label className="search-pill">
              <Icon name="search" />
              <input type="search" name="q" defaultValue={q} placeholder="Tìm theo tiêu đề hoặc nội dung" aria-label="Tìm bài viết" />
            </label>
            <button className="mini-act big" type="submit" title="Tìm bài" aria-label="Tìm bài"><Icon name="search" /></button>
          </form>
          <div className="chips">
            <Link className={`chip big${!cat ? ' active' : ''}`} href={href({ c: undefined, p: undefined })}>Tất cả</Link>
            {FORUM_CATEGORIES.map((c) => (
              <Link key={c} className={`chip big${cat === c ? ' active' : ''}`} href={href({ c, p: undefined })} title={FORUM_CATEGORY[c].hint}>
                <Icon name={forumIcon(c)} /> {FORUM_CATEGORY[c].label}
              </Link>
            ))}
          </div>
          <div className="chips sort-chips">
            <span className="small muted">Sắp xếp</span>
            {FORUM_SORTS.map((x) => (
              <Link key={x} className={`chip${sort === x ? ' active' : ''}`} href={href({ s: x === 'active' ? undefined : x, p: undefined })} title={FORUM_SORT[x].hint}>{FORUM_SORT[x].label}</Link>
            ))}
          </div>
          {(sp.recipe || sp.ingredient || sp.mine) && (
            <p className="small muted mt-s">
              Đang lọc {sp.mine ? 'bài của tôi' : sp.recipe ? 'theo công thức' : 'theo nguyên liệu'} · <Link href={href({ recipe: undefined, ingredient: undefined, mine: undefined, p: undefined })}>Bỏ lọc</Link>
            </p>
          )}
        </div>

        {error && <p className="error">Không tải được bài viết: {error.message}</p>}
        {!error && posts.length === 0 && (
          <div className="empty-state">
            <Icon name="chat_bubble_outline" />
            <p>Chưa có bài viết nào{q ? ' khớp với từ khoá' : ''}. Hãy mở đầu cuộc thảo luận.</p>
          </div>
        )}
        <h2 className="sr-only">Danh sách bài viết</h2>
        <ul className="forum-list">
          {posts.map((p) => (
            <li key={p.id} className="card post-card">
              <div className="post-head">
                <span className="avatar" aria-hidden="true">{initials(p.author?.display_name)}</span>
                <div className="post-who">
                  <UserLink id={p.author_id} name={p.author?.display_name} />
                  <div className="small muted">
                    {fmtTime(p.created_at)}
                    {p.recipe && <> · {p.recipe.title_vi}</>}
                    {p.ingredient && <> · {p.ingredient.name_vi}</>}
                  </div>
                </div>
                <div className="chips">
                  {p.pinned && <span className="chip mint">Ghim</span>}
                  <Link className="chip" href={href({ c: p.category, p: undefined })}><Icon name={forumIcon(p.category)} /> {forumLabel(p.category)}</Link>
                  {p.status !== 'visible' && <span className="chip danger">{FORUM_STATUS[p.status]}</span>}
                  {p.locked && <span className="chip">Đã khoá</span>}
                </div>
              </div>
              {p.category === 'review' && p.rating && (
                <div className="review-line">
                  <Stars rating={p.rating} />
                  <span className="chip tiny">{SUBJECT_KIND[p.subject_kind ?? '']?.label ?? 'Đánh giá'}</span>
                  <strong className="small">{p.subject_name}</strong>
                </div>
              )}
              <h3><Link className="title" href={`/community/${p.id}`}>{p.title}</Link></h3>
              {p.body && <p className="post-excerpt">{excerpt(p.body)}</p>}
              <div className="post-foot">
                <span className="muted"><Icon name="chat_bubble_outline" /> {p.reply_count} trả lời</span>
                <Link href={`/community/${p.id}`}>Đọc bài</Link>
              </div>
            </li>
          ))}
        </ul>
        {pages > 1 && (
          <Pager prev={page > 1 ? href({ p: String(page - 1) }) : null} next={page < pages ? href({ p: String(page + 1) }) : null}>
            <span className="mono small">Trang {page}/{pages}</span>
          </Pager>
        )}
      </div>

      <aside className="side-panel">
        <div className="panel">
          <div className="panel-head">
            <span className="spark"><Icon name="groups" /></span>
            <div>
              <h2>Chủ đề</h2>
              <p className="small muted">Chọn chủ đề phù hợp khi đăng bài</p>
            </div>
          </div>
          <ul className="topic-list">
            {FORUM_CATEGORIES.map((c) => (
              <li key={c}>
                <Link href={href({ c, p: undefined })} className={cat === c ? 'active' : undefined}>{FORUM_CATEGORY[c].label}</Link>
                <span className="small muted">{FORUM_CATEGORY[c].hint}</span>
              </li>
            ))}
          </ul>
          {user && <p className="small"><Link href={href({ mine: '1', c: undefined, p: undefined })}>Bài của tôi</Link> (cả bài chờ duyệt)</p>}
        </div>
        {stats.length > 0 && (
          <div className="panel">
            <div className="panel-head">
              <span className="spark"><Icon name="star" /></span>
              <div>
                <h2>Đánh giá gần đây</h2>
                <p className="small muted">Điểm trung bình từ bài của thành viên</p>
              </div>
            </div>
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
        <div className="card">
          <h3>Quy tắc</h3>
          <ul className="small rules">
            <li>Tôn trọng nhau, không quảng cáo, không bán hàng trá hình.</li>
            <li>Tin luật, tin tức: dẫn liên kết tới văn bản hoặc nguồn gốc.</li>
            <li>Không khuyên dùng chất bị cấm hoặc vượt giới hạn pháp lý.</li>
            <li>Mỗi thành viên đăng tối đa 5 bài và 30 trả lời mỗi giờ.</li>
          </ul>
        </div>
      </aside>
    </div>
  )
}
