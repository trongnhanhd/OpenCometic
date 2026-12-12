import Link from 'next/link'
import UserLink from '@/components/UserLink'
import { getViewer } from '@/lib/supabase/server'
import { plainPattern } from '@/lib/search'
import Flash from '@/components/Flash'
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

  return (
    <>
      <h1>Cộng đồng</h1>
      <p className="muted">
        Nơi trao đổi về công thức, hoạt chất và sản phẩm mỹ phẩm, cập nhật luật và tin tức. Tin luật và tin tức phải dẫn nguồn và được điều hành viên
        đối chiếu trước khi hiện. Thảo luận không thay thế tư vấn của bác sĩ da liễu.
      </p>
      <Flash />
      {isStaff && !!pending && (
        <p className="notice"><Link href="/admin/community">{pending} bài đang chờ duyệt</Link></p>
      )}

      <div className="layout-2">
        <div>
          <form method="get" action="/community" className="forum-search">
            {cat && <input type="hidden" name="c" value={cat} />}
            <input type="search" name="q" defaultValue={q} placeholder="Tìm theo tiêu đề hoặc nội dung" aria-label="Tìm bài viết" />
            <button className="btn secondary" type="submit">Tìm</button>
            {user ? <Link className="btn" href={newHref}>Đăng bài</Link> : <Link className="btn" href="/login?next=/community/new">Đăng nhập để đăng bài</Link>}
          </form>
          {(sp.recipe || sp.ingredient || sp.mine) && (
            <p className="small muted">
              Đang lọc {sp.mine ? 'bài của tôi' : sp.recipe ? 'theo công thức' : 'theo nguyên liệu'} · <Link href={href({ recipe: undefined, ingredient: undefined, mine: undefined, p: undefined })}>Bỏ lọc</Link>
            </p>
          )}
          {error && <p className="error">Không tải được bài viết: {error.message}</p>}
          {!error && posts.length === 0 && <p className="muted">Chưa có bài viết nào{q ? ' khớp với từ khoá' : ''}. Hãy mở đầu cuộc thảo luận.</p>}
          <ul className="forum-list">
            {posts.map((p) => (
              <li key={p.id} className="card">
                <div className="chips" style={{ margin: 0 }}>
                  {p.pinned && <span className="chip">Ghim</span>}
                  <Link className="chip" href={href({ c: p.category, p: undefined })}>{forumLabel(p.category)}</Link>
                  {p.status !== 'visible' && <span className="chip danger">{FORUM_STATUS[p.status]}</span>}
                  {p.locked && <span className="chip">Đã khoá</span>}
                </div>
                <h3><Link className="title" href={`/community/${p.id}`}>{p.title}</Link></h3>
                <p className="small muted" style={{ margin: 0 }}>
                  <UserLink id={p.author_id} name={p.author?.display_name} /> · {fmtTime(p.created_at)} · {p.reply_count} trả lời
                  {p.recipe && <> · công thức: {p.recipe.title_vi}</>}
                  {p.ingredient && <> · {p.ingredient.name_vi}</>}
                </p>
              </li>
            ))}
          </ul>
          {pages > 1 && (
            <p className="small">
              {page > 1 && <Link href={href({ p: String(page - 1) })}>← Trang trước</Link>} Trang {page}/{pages}{' '}
              {page < pages && <Link href={href({ p: String(page + 1) })}>Trang sau →</Link>}
            </p>
          )}
        </div>
        <aside>
          <h2 style={{ marginTop: 0 }}>Chủ đề</h2>
          <ul className="forum-cats">
            <li><Link href={href({ c: undefined, p: undefined })} className={!cat ? 'active' : undefined}>Tất cả</Link></li>
            {FORUM_CATEGORIES.map((c) => (
              <li key={c}>
                <Link href={href({ c, p: undefined })} className={cat === c ? 'active' : undefined}>{FORUM_CATEGORY[c].label}</Link>
                <div className="small muted">{FORUM_CATEGORY[c].hint}</div>
              </li>
            ))}
          </ul>
          {user && <p className="small"><Link href={href({ mine: '1', c: undefined, p: undefined })}>Bài của tôi</Link> (cả bài chờ duyệt)</p>}
          <h2>Quy tắc</h2>
          <ul className="small">
            <li>Tôn trọng nhau, không quảng cáo, không bán hàng trá hình.</li>
            <li>Tin luật, tin tức: dẫn liên kết tới văn bản hoặc nguồn gốc.</li>
            <li>Không khuyên dùng chất bị cấm hoặc vượt giới hạn pháp lý.</li>
            <li>Mỗi thành viên đăng tối đa 5 bài và 30 trả lời mỗi giờ.</li>
          </ul>
        </aside>
      </div>
    </>
  )
}
