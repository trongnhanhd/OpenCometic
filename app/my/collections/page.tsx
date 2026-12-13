import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import UserLink from '@/components/UserLink'
import Icon from '@/components/Icon'
import { initials } from '@/lib/forum'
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
    <div className="layout-side">
      <div>
        <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/my">Của tôi</Link><span aria-hidden="true">/</span><span>Bộ sưu tập</span></nav>
        <header className="page-head">
          <h1>Bộ sưu tập</h1>
          <p className="lead">Gom công thức theo chủ đề để làm lại hoặc chia sẻ với bạn bè.</p>
        </header>
        <Flash />
        {cols.length === 0 ? (
          <div className="empty-state"><Icon name="bookmarks" /><p>Chưa có bộ sưu tập nào. Tạo một bộ ở cột bên, hoặc lưu từ trang công thức.</p></div>
        ) : (
          <div className="tile-grid">
            {cols.map((c) => (
              <Link key={c.id} className="shortcut" href={`/collections/${c.id}`}>
                <Icon name="bookmarks" />
                <span>
                  <strong>{c.title}</strong>
                  <span className="small muted">{c.items?.[0]?.count ?? 0} công thức · {c.is_public ? 'công khai' : 'riêng tư'}</span>
                </span>
              </Link>
            ))}
          </div>
        )}

        <div className="section-head"><h2 id="theo-doi">Tác giả đang theo dõi</h2><span className="count-pill">{follows.length}</span></div>
        {follows.length === 0 ? (
          <div className="empty-state"><Icon name="groups" /><p>Bạn chưa theo dõi tác giả nào. Bấm &quot;Theo dõi&quot; trên trang hồ sơ của tác giả để nhận thông báo khi họ xuất bản công thức mới.</p></div>
        ) : (
          <ul className="follow-list">
            {follows.map((f) => (
              <li key={f.author_id} className="follow-item">
                <span className="avatar" aria-hidden="true">{initials(f.author?.display_name)}</span>
                <UserLink id={f.author_id} name={f.author?.display_name} />
                <form action={toggleFollow}>
                  <input type="hidden" name="author_id" value={f.author_id} />
                  <input type="hidden" name="on" value="0" />
                  <input type="hidden" name="back" value="/my/collections#theo-doi" />
                  <button className="btn secondary pill small-btn" type="submit">Bỏ theo dõi</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </div>

      <aside className="side-panel">
        <form action={createCollection} className="card panel review-form">
          <h3 className="aside-title"><Icon name="add_circle" /> Tạo bộ sưu tập mới</h3>
          <label className="field"><span>Tên bộ</span><input name="title" required minLength={2} maxLength={100} placeholder="Ví dụ: Quà tặng Tết, Dưỡng da mùa khô" /></label>
          <label className="field"><span>Mô tả <span className="muted">(không bắt buộc)</span></span><textarea name="description" maxLength={500} rows={3} /></label>
          <label className="check-line"><input type="checkbox" name="is_public" /> Công khai, hiện trên trang hồ sơ</label>
          <button className="btn pill" type="submit">Tạo bộ sưu tập</button>
        </form>
      </aside>
    </div>
  )
}
