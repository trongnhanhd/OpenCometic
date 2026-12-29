import Link from '@/components/Link'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import UserLink from '@/components/UserLink'
import Flash from '@/components/Flash'
import Icon from '@/components/Icon'
import { toggleFollow } from '@/app/collections/actions'
import { CATEGORY, label } from '@/lib/labels'
import { fmtTime, initials } from '@/lib/forum'
import { PHOTO_SELECT, signPhotos, type Photo } from '@/lib/photos'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Đang theo dõi', robots: { index: false } }

type Rec = { id: string; slug: string; title_vi: string; category: string; author_id: string | null; updated_at: string; author: { display_name: string } | null }
type End = { id: number; recipe_id: string; expert_id: string; created_at: string; expert: { display_name: string; expert_title: string | null } | null }
type Item =
  | { kind: 'recipe'; at: string; r: Rec }
  | { kind: 'photo'; at: string; p: Photo; url: string | undefined; recipe: { slug: string; title_vi: string } }
  | { kind: 'endorse'; at: string; e: End; recipe: { slug: string; title_vi: string } }

const DAYS = 60

export default async function FeedPage() {
  const { supabase, user } = await getViewer()
  if (!user) redirect('/login?next=/feed')
  const sinceDate = new Date()
  sinceDate.setDate(sinceDate.getDate() - DAYS)
  const since = sinceDate.toISOString()

  const [{ data: fol }, { data: fav }] = await Promise.all([
    supabase.from('author_follows').select('author_id, author:profiles!author_follows_author_id_fkey(display_name)').order('created_at', { ascending: false }),
    supabase.from('recipe_favorites').select('recipe_id, recipe:recipes(slug, title_vi)').eq('user_id', user.id).limit(500),
  ])
  const follows = (fol ?? []) as unknown as { author_id: string; author: { display_name: string } | null }[]
  const authors = follows.map((f) => f.author_id)
  const favs = (fav ?? []) as unknown as { recipe_id: string; recipe: { slug: string; title_vi: string } | null }[]
  const favRecipe = new Map(favs.filter((f) => f.recipe).map((f) => [f.recipe_id, f.recipe!]))
  const favIds = [...favRecipe.keys()]

  const [{ data: recs }, { data: photoData }, { data: endData }] = await Promise.all([
    authors.length
      ? supabase.from('recipes').select('id, slug, title_vi, category, author_id, updated_at, author:profiles!recipes_author_id_fkey(display_name)')
          .in('author_id', authors).eq('status', 'published').gte('updated_at', since).order('updated_at', { ascending: false }).limit(40)
      : Promise.resolve({ data: [] }),
    favIds.length
      ? supabase.from('recipe_photos').select(PHOTO_SELECT).in('recipe_id', favIds).eq('status', 'visible').gte('created_at', since).order('created_at', { ascending: false }).limit(24)
      : Promise.resolve({ data: [] }),
    favIds.length
      ? supabase.from('recipe_endorsements').select('id, recipe_id, expert_id, created_at, expert:profiles(display_name, expert_title)').in('recipe_id', favIds).gte('created_at', since).order('created_at', { ascending: false }).limit(20)
      : Promise.resolve({ data: [] }),
  ])
  const photos = (photoData ?? []) as unknown as Photo[]
  const urls = await signPhotos(supabase, photos.map((p) => p.path))

  const items: Item[] = [
    ...((recs ?? []) as unknown as Rec[]).map((r) => ({ kind: 'recipe' as const, at: r.updated_at, r })),
    ...photos.filter((p) => p.user_id !== user.id).map((p) => ({ kind: 'photo' as const, at: p.created_at, p, url: urls.get(p.path), recipe: favRecipe.get(p.recipe_id)! })),
    ...((endData ?? []) as unknown as End[]).map((e) => ({ kind: 'endorse' as const, at: e.created_at, e, recipe: favRecipe.get(e.recipe_id)! })),
  ].sort((a, b) => b.at.localeCompare(a.at))

  return (
    <div className="narrow-page">
      <header className="page-head">
        <h1>Đang theo dõi</h1>
        <p className="lead">
          Công thức mới của tác giả bạn theo dõi, ảnh thành phẩm và thẩm định mới trên công thức bạn yêu thích, trong {DAYS} ngày qua.
        </p>
      </header>
      <Flash />
      {follows.length > 0 && (
        <details className="card panel follow-box" id="theo-doi">
          <summary><Icon name="groups" /> Bạn đang theo dõi {follows.length} tác giả</summary>
          <ul className="follow-list">
            {follows.map((f) => (
              <li key={f.author_id} className="follow-item">
                <span className="avatar" aria-hidden="true">{initials(f.author?.display_name)}</span>
                <UserLink id={f.author_id} name={f.author?.display_name} />
                <form action={toggleFollow}>
                  <input type="hidden" name="author_id" value={f.author_id} />
                  <input type="hidden" name="on" value="0" />
                  <input type="hidden" name="back" value="/feed" />
                  <button className="btn secondary pill small-btn" type="submit">Bỏ theo dõi</button>
                </form>
              </li>
            ))}
          </ul>
        </details>
      )}
      {authors.length === 0 && favIds.length === 0 && (
        <div className="empty-state">
          <Icon name="explore" />
          <p>
            Chưa có gì ở đây. Hãy theo dõi tác giả (nút &quot;Theo dõi&quot; trên trang hồ sơ) hoặc lưu công thức yêu thích để thấy cập nhật ở đây.
            Xem <Link href="/#xep-hang">bảng xếp hạng</Link> để tìm tác giả và công thức nổi bật.
          </p>
        </div>
      )}
      {items.length === 0 && (authors.length > 0 || favIds.length > 0) && (
        <div className="empty-state"><Icon name="notifications" /><p>Chưa có cập nhật mới.</p></div>
      )}
      <ul className="notif-list">
        {items.map((it) => {
          if (it.kind === 'recipe') {
            return (
              <li key={`r${it.r.id}`} className="notif">
                <span className="notif-icon" aria-hidden="true"><Icon name="science" /></span>
                <div className="notif-main">
                  <div className="notif-meta"><span>Công thức mới</span><span aria-hidden="true">·</span><span>{fmtTime(it.at)}</span></div>
                  <Link className="notif-title" href={`/recipes/${it.r.slug}`}>{it.r.title_vi}</Link>
                  <div className="small muted notif-body">{label(CATEGORY, it.r.category)}{it.r.author_id && <> · của <UserLink id={it.r.author_id} name={it.r.author?.display_name} /></>}</div>
                </div>
              </li>
            )
          }
          if (it.kind === 'photo') {
            return (
              <li key={`p${it.p.id}`} className="notif">
                <span className="notif-icon" aria-hidden="true"><Icon name="face" /></span>
                <div className="notif-main">
                  <div className="notif-meta"><span>Ảnh thành phẩm</span><span aria-hidden="true">·</span><span>{fmtTime(it.at)}</span></div>
                  <Link className="notif-title" href={`/recipes/${it.recipe.slug}#anh`}>{it.recipe.title_vi}</Link>
                  <div className="small muted notif-body">của <UserLink id={it.p.user_id} name={it.p.author?.display_name} /></div>
                  {it.url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="feed-photo" src={it.url} alt={it.p.caption ?? `Ảnh ${it.recipe.title_vi}`} loading="lazy" />
                  )}
                  {it.p.caption && <div className="small">{it.p.caption}</div>}
                </div>
              </li>
            )
          }
          return (
            <li key={`e${it.e.id}`} className="notif">
              <span className="notif-icon" aria-hidden="true"><Icon name="verified" /></span>
              <div className="notif-main">
                <div className="notif-meta"><span>Thẩm định</span><span aria-hidden="true">·</span><span>{fmtTime(it.at)}</span></div>
                <Link className="notif-title" href={`/recipes/${it.recipe.slug}#tham-dinh`}>{it.recipe.title_vi}</Link>
                <div className="small muted notif-body">
                  được <UserLink id={it.e.expert_id} name={it.e.expert?.display_name} />{it.e.expert?.expert_title ? ` (${it.e.expert.expert_title})` : ''} thẩm định
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
