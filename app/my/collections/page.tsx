import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import UserLink from '@/components/UserLink'
import { createCollection, toggleFollow } from '@/app/collections/actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Bộ sưu tập và theo dõi', robots: { index: false } }

type Col = { id: number; title: string; is_public: boolean; updated_at: string; items: { count: number }[] }
type Follow = { author_id: string; author: { display_name: string } | null }

export default async function MyCollectionsPage() {
  const { supabase, user } = await getViewer()
  if (!user) redirect('/login?next=/my/collections')
  const [{ data: colData }, { data: folData }] = await Promise.all([
    supabase.from('collections').select('id, title, is_public, updated_at, items:collection_items(count)').eq('user_id', user.id).order('updated_at', { ascending: false }),
    supabase.from('author_follows').select('author_id, author:profiles!author_follows_author_id_fkey(display_name)').order('created_at', { ascending: false }),
  ])
  const cols = (colData ?? []) as unknown as Col[]
  const follows = (folData ?? []) as unknown as Follow[]

  return (
    <>
      <p><Link href="/my">← Trang của tôi</Link></p>
      <h1>Bộ sưu tập</h1>
      <Flash />
      {cols.length === 0 && <p className="muted">Chưa có bộ sưu tập nào. Tạo một bộ, hoặc lưu từ trang công thức.</p>}
      <ul>
        {cols.map((c) => (
          <li key={c.id}>
            <Link href={`/collections/${c.id}`}>{c.title}</Link>{' '}
            <span className="muted small">· {c.items?.[0]?.count ?? 0} công thức · {c.is_public ? 'công khai' : 'riêng tư'}</span>
          </li>
        ))}
      </ul>
      <details>
        <summary>Tạo bộ sưu tập mới</summary>
        <form action={createCollection} className="card stack small" style={{ maxWidth: '36rem', marginTop: '0.4rem' }}>
          <input name="title" required minLength={2} maxLength={100} placeholder="Ví dụ: Quà tặng Tết, Dưỡng da mùa khô" />
          <textarea name="description" maxLength={500} rows={2} placeholder="Mô tả (không bắt buộc)" />
          <label><input type="checkbox" name="is_public" /> Công khai</label>
          <button className="btn" type="submit">Tạo</button>
        </form>
      </details>

      <h2 id="theo-doi">Tác giả đang theo dõi ({follows.length})</h2>
      {follows.length === 0 ? (
        <p className="muted">Bạn chưa theo dõi tác giả nào. Bấm &quot;Theo dõi&quot; trên trang hồ sơ của tác giả để nhận thông báo khi họ xuất bản công thức mới.</p>
      ) : (
        <ul>
          {follows.map((f) => (
            <li key={f.author_id} className="row">
              <UserLink id={f.author_id} name={f.author?.display_name} />
              <form action={toggleFollow}>
                <input type="hidden" name="author_id" value={f.author_id} />
                <input type="hidden" name="on" value="0" />
                <input type="hidden" name="back" value="/my/collections#theo-doi" />
                <button className="btn secondary small-btn" type="submit">Bỏ theo dõi</button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
