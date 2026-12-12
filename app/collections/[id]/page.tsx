import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import { SITE_URL } from '@/lib/supabase/env'
import Flash from '@/components/Flash'
import UserLink from '@/components/UserLink'
import Icon from '@/components/Icon'
import ShareButtons from '@/components/ShareButtons'
import { CATEGORY, label } from '@/lib/labels'
import { deleteCollection, removeFromCollection, updateCollection } from '../actions'

export const dynamic = 'force-dynamic'

type Col = { id: number; user_id: string; title: string; description: string | null; is_public: boolean; updated_at: string; owner: { display_name: string } | null }
type Item = { recipe_id: string; note: string | null; added_at: string; recipe: { slug: string; title_vi: string; category: string; status: string } | null }

async function load(idStr: string) {
  const id = Number(idStr)
  if (!Number.isInteger(id) || id <= 0) return null
  const v = await getViewer()
  const { data } = await v.supabase.from('collections').select('id, user_id, title, description, is_public, updated_at, owner:profiles(display_name)').eq('id', id).maybeSingle()
  return data ? { ...v, col: data as unknown as Col } : null
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const r = await load((await params).id)
  if (!r) return { title: 'Không tìm thấy' }
  return { title: r.col.title, description: r.col.description ?? `Bộ sưu tập công thức của ${r.col.owner?.display_name ?? 'thành viên'}`, robots: r.col.is_public ? undefined : { index: false } }
}

export default async function CollectionPage({ params }: { params: Promise<{ id: string }> }) {
  const r = await load((await params).id)
  if (!r) notFound()
  const { supabase, user, col } = r
  const mine = user?.id === col.user_id
  const { data } = await supabase
    .from('collection_items')
    .select('recipe_id, note, added_at, recipe:recipes(slug, title_vi, category, status)')
    .eq('collection_id', col.id)
    .order('added_at', { ascending: false })
  // Công thức người xem không xem được (RLS) trả về recipe null: không hiện
  const items = ((data ?? []) as unknown as Item[]).filter((i) => i.recipe && i.recipe.status === 'published')

  return (
    <div className="layout-side">
      <article>
        <nav className="crumbs small" aria-label="Đường dẫn">
          {mine ? <Link href="/my/collections">Bộ sưu tập của tôi</Link> : <UserLink id={col.user_id} name={col.owner?.display_name} />}
          <span aria-hidden="true">/</span><span>{col.title}</span>
        </nav>
        <Flash />
        <header className="page-head">
          <div className="chips">
            <span className={`chip${col.is_public ? ' mint' : ''}`}>{col.is_public ? 'Công khai' : 'Riêng tư'}</span>
            <span className="chip">{items.length} công thức</span>
          </div>
          <h1>{col.title}</h1>
          {col.description && <p className="lead prewrap">{col.description}</p>}
          <p className="small muted" style={{ margin: 0 }}>Bộ sưu tập của <UserLink id={col.user_id} name={col.owner?.display_name} /></p>
        </header>

        {items.length === 0 ? (
          <div className="empty-state"><Icon name="bookmarks" /><p>Chưa có công thức nào. Mở một công thức và chọn &quot;Lưu vào bộ sưu tập&quot;.</p></div>
        ) : (
          <ol className="reply-list">
            {items.map((i, n) => (
              <li key={i.recipe_id} className="reply-card col-item">
                <span className="rank-no">{n + 1}</span>
                <div className="reply-main">
                  <Link className="col-title" href={`/recipes/${i.recipe!.slug}`}>{i.recipe!.title_vi}</Link>
                  <div className="reply-meta small"><span className="chip">{label(CATEGORY, i.recipe!.category)}</span></div>
                  {i.note && <div className="small prewrap">{i.note}</div>}
                </div>
                {mine && (
                  <form action={removeFromCollection}>
                    <input type="hidden" name="collection_id" value={col.id} />
                    <input type="hidden" name="recipe_id" value={i.recipe_id} />
                    <button className="icon-btn" type="submit" aria-label={`Bỏ ${i.recipe!.title_vi} khỏi bộ`} title="Bỏ khỏi bộ"><Icon name="remove_circle" /></button>
                  </form>
                )}
              </li>
            ))}
          </ol>
        )}
      </article>

      <aside className="side-panel">
        {col.is_public && (
          <div className="card panel">
            <h3 className="aside-title"><Icon name="share" /> Chia sẻ</h3>
            <ShareButtons url={`${SITE_URL}/collections/${col.id}`} title={col.title} text={`${col.title} – bộ sưu tập công thức mỹ phẩm tự làm trên OpenCosmetic`} />
          </div>
        )}
        {mine && (
          <div className="card panel review-form">
            <h3 className="aside-title"><Icon name="edit" /> Sửa bộ sưu tập</h3>
            <form action={updateCollection} className="review-form">
              <input type="hidden" name="id" value={col.id} />
              <label className="field"><span>Tên bộ</span><input name="title" required minLength={2} maxLength={100} defaultValue={col.title} /></label>
              <label className="field"><span>Mô tả</span><textarea name="description" maxLength={500} rows={3} defaultValue={col.description ?? ''} /></label>
              <label className="check-line"><input type="checkbox" name="is_public" defaultChecked={col.is_public} /> Công khai (ai có liên kết đều xem được, hiện trên trang hồ sơ)</label>
              <button className="btn pill" type="submit">Lưu</button>
            </form>
            <form action={deleteCollection}>
              <input type="hidden" name="id" value={col.id} />
              <button className="btn secondary pill danger-btn" type="submit" style={{ width: '100%', justifyContent: 'center' }}><Icon name="delete" /> Xoá bộ sưu tập</button>
            </form>
          </div>
        )}
      </aside>
    </div>
  )
}
