import Link from 'next/link'
import UserLink from '@/components/UserLink'
import { getViewer } from '@/lib/supabase/server'
import { plainPattern } from '@/lib/search'
import Flash from '@/components/Flash'
import Icon from '@/components/Icon'
import { FORUM_CATEGORIES, FORUM_CATEGORY, FORUM_POST_SELECT, FORUM_STATUS, PAGE_SIZE, fmtTime, forumLabel, type ForumPost } from '@/lib/forum'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Cộng đồng',
  description: 'Thảo luận về công thức, hoạt chất, sản phẩm mỹ phẩm; tin luật và tin tức ngành mỹ phẩm có dẫn nguồn.',
}

type SP = { c?: string; q?: string; p?: string; recipe?: string; ingredient?: string; mine?: string }

export default async function CommunityPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const { supabase, user, isStaff } = await getViewer()
  const cat = sp.c && FORUM_CATEGORIES.includes(sp.c) ? sp.c : null
  const page = Math.max(1, Number(sp.p) || 1)
  const q = (sp.q ?? '').trim().slice(0, 100)

  let query = supabase
    .from('forum_posts')
    .select(FORUM_POST_SELECT, { count: 'exact' })
    .order('pinned', { ascending: false })
    .order('last_activity_at', { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1)
  if (cat) query = query.eq('category', cat)
  if (q) query = query.ilike('search_plain', plainPattern(q))
  if (sp.recipe) query = query.eq('recipe_id', sp.recipe)
  if (sp.ingredient) query = query.eq('ingredient_id', sp.ingredient)
  if (sp.mine && user) query = query.eq('author_id', user.id)
  // Bài chờ duyệt / bị ẩn chỉ hiện trong danh sách cho tác giả (RLS) và điều hành viên khi lọc "của tôi"
  if (!sp.mine) query = query.eq('status', 'visible')

  const [{ data, count, error }, { count: pending }] = await Promise.all([
    query,
    isStaff ? supabase.from('forum_posts').select('id', { count: 'exact', head: true }).eq('status', 'pending') : Promise.resolve({ count: 0 }),
  ])
  const posts = (data ?? []) as unknown as ForumPost[]
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE))
  const href = (over: Partial<SP>) => {
    const u = new URLSearchParams()
    const m = { c: cat ?? undefined, q: q || undefined, recipe: sp.recipe, ingredient: sp.ingredient, mine: sp.mine, ...over }
    for (const [k, v] of Object.entries(m)) if (v) u.set(k, String(v))
    const s = u.toString()
    return `/community${s ? `?${s}` : ''}`
  }
  const newHref = `/community/new?${new URLSearchParams({ ...(cat ? { c: cat } : {}), ...(sp.recipe ? { recipe: sp.recipe } : {}), ...(sp.ingredient ? { ingredient: sp.ingredient } : {}) })}`

  const initials = (name?: string | null) =>
    (name ?? 'TV').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || 'TV'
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

        <div className="filter-panel">
          <form method="get" action="/community" className="filter-top">
            {cat && <input type="hidden" name="c" value={cat} />}
            <label className="search-pill">
              <Icon name="search" />
              <input type="search" name="q" defaultValue={q} placeholder="Tìm theo tiêu đề hoặc nội dung" aria-label="Tìm bài viết" />
            </label>
            {user ? (
              <Link className="btn pill" href={newHref}><Icon name="add_circle" /> Đăng bài</Link>
            ) : (
              <Link className="btn pill" href="/login?next=/community/new">Đăng nhập để đăng bài</Link>
            )}
          </form>
          <div className="chips">
            <Link className={`chip big${!cat ? ' active' : ''}`} href={href({ c: undefined, p: undefined })}>Tất cả</Link>
            {FORUM_CATEGORIES.map((c) => (
              <Link key={c} className={`chip big${cat === c ? ' active' : ''}`} href={href({ c, p: undefined })} title={FORUM_CATEGORY[c].hint}>{FORUM_CATEGORY[c].label}</Link>
            ))}
          </div>
          {(sp.recipe || sp.ingredient || sp.mine) && (
            <p className="small muted" style={{ margin: '0.6rem 0 0' }}>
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
                  <Link className="chip" href={href({ c: p.category, p: undefined })}>{forumLabel(p.category)}</Link>
                  {p.status !== 'visible' && <span className="chip danger">{FORUM_STATUS[p.status]}</span>}
                  {p.locked && <span className="chip">Đã khoá</span>}
                </div>
              </div>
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
          <nav className="pager" aria-label="Phân trang">
            {page > 1 ? <Link className="btn secondary small" href={href({ p: String(page - 1) })}>← Trang trước</Link> : <span />}
            <span className="mono small">Trang {page}/{pages}</span>
            {page < pages ? <Link className="btn secondary small" href={href({ p: String(page + 1) })}>Trang sau →</Link> : <span />}
          </nav>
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
