import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import { SITE_URL } from '@/lib/supabase/env'
import Flash from '@/components/Flash'
import UserLink from '@/components/UserLink'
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
    <article>
      <p className="small">{mine ? <Link href="/my/collections">← Bộ sưu tập của tôi</Link> : <UserLink id={col.user_id} name={col.owner?.display_name} />}</p>
      <Flash />
      <h1 style={{ marginBottom: '0.2rem' }}>{col.title}</h1>
      <p className="small muted" style={{ marginTop: 0 }}>
        {col.is_public ? 'Công khai' : 'Riêng tư'} · {items.length} công thức · của <UserLink id={col.user_id} name={col.owner?.display_name} />
      </p>
      {col.description && <p className="prewrap">{col.description}</p>}
      {col.is_public && <ShareButtons url={`${SITE_URL}/collections/${col.id}`} title={col.title} text={`${col.title} – bộ sưu tập công thức mỹ phẩm tự làm trên OpenCosmetic`} />}

      {items.length === 0 ? (
        <p className="muted">Chưa có công thức nào. Mở một công thức và chọn &quot;Lưu vào bộ sưu tập&quot;.</p>
      ) : (
        <ul className="forum-list">
          {items.map((i) => (
            <li key={i.recipe_id} className="card">
              <Link href={`/recipes/${i.recipe!.slug}`}><strong>{i.recipe!.title_vi}</strong></Link>{' '}
              <span className="muted small">· {label(CATEGORY, i.recipe!.category)}</span>
              {i.note && <div className="small prewrap">{i.note}</div>}
              {mine && (
                <form action={removeFromCollection}>
                  <input type="hidden" name="collection_id" value={col.id} />
                  <input type="hidden" name="recipe_id" value={i.recipe_id} />
                  <button className="btn secondary small-btn" type="submit">Bỏ khỏi bộ</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}

      {mine && (
        <details style={{ marginTop: '1rem' }}>
          <summary>Sửa bộ sưu tập</summary>
          <form action={updateCollection} className="card stack small" style={{ maxWidth: '36rem', marginTop: '0.4rem' }}>
            <input type="hidden" name="id" value={col.id} />
            <input name="title" required minLength={2} maxLength={100} defaultValue={col.title} />
            <textarea name="description" maxLength={500} rows={2} defaultValue={col.description ?? ''} placeholder="Mô tả (không bắt buộc)" />
            <label><input type="checkbox" name="is_public" defaultChecked={col.is_public} /> Công khai (ai có liên kết đều xem được, hiện trên trang hồ sơ)</label>
            <button className="btn" type="submit">Lưu</button>
          </form>
          <form action={deleteCollection} style={{ marginTop: '0.6rem' }}>
            <input type="hidden" name="id" value={col.id} />
            <button className="btn secondary small-btn" type="submit">Xoá bộ sưu tập</button>
          </form>
        </details>
      )}
    </article>
  )
}
