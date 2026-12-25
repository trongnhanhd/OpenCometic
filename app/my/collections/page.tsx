import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import Icon from '@/components/Icon'
import { CATEGORY, DIFFICULTY, RECIPE_STATUS, label } from '@/lib/labels'
import { createCollection } from '@/app/collections/actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Đã lưu', robots: { index: false } }

type Col = { id: number; title: string; is_public: boolean; items: { count: number }[] }
type Fav = {
  created_at: string
  recipe: { slug: string; title_vi: string; category: string; difficulty: string; status: string; visibility: string } | null
}

/** Mọi thứ thành viên đã lưu: công thức yêu thích và các bộ sưu tập gom từ chúng */
export default async function SavedPage() {
  const { supabase, user } = await getViewer()
  if (!user) redirect('/login?next=/my/collections')
  const [{ data: colData }, { data: favData, error }] = await Promise.all([
    supabase.from('collections').select('id, title, is_public, items:collection_items(count)').eq('user_id', user.id).order('updated_at', { ascending: false }),
    supabase.from('recipe_favorites').select('created_at, recipe:recipes(slug, title_vi, category, difficulty, status, visibility)').eq('user_id', user.id).order('created_at', { ascending: false }),
  ])
  const cols = (colData ?? []) as unknown as Col[]
  const favs = ((favData ?? []) as unknown as Fav[]).flatMap((f) => (f.recipe ? [{ at: f.created_at, ...f.recipe }] : []))

  return (
    <>
      <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/my">Của tôi</Link><span aria-hidden="true">/</span><span>Đã lưu</span></nav>
      <header className="page-head">
        <h1>Đã lưu</h1>
        <p className="lead">Công thức bạn lưu và các bộ bạn gom theo chủ đề. Chỉ bạn thấy trang này, trừ bộ sưu tập bạn để công khai.</p>
      </header>
      <Flash />

      <section aria-labelledby="bo-suu-tap">
        <div className="section-head"><h2 id="bo-suu-tap">Bộ sưu tập</h2><span className="count-pill">{cols.length}</span></div>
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
        <details className="card panel new-collection" open={cols.length === 0}>
          <summary><Icon name="add_circle" /> Tạo bộ sưu tập mới</summary>
          <form action={createCollection} className="field-grid two mt-s">
            <label className="field"><span>Tên bộ</span><input name="title" required minLength={2} maxLength={100} placeholder="Ví dụ: Quà tặng Tết, Dưỡng da mùa khô" /></label>
            <label className="field"><span>Mô tả <span className="muted">(không bắt buộc)</span></span><input name="description" maxLength={500} /></label>
            <label className="check-line"><input type="checkbox" name="is_public" /> Công khai, hiện trên trang hồ sơ</label>
            <div><button className="btn pill" type="submit">Tạo bộ sưu tập</button></div>
          </form>
        </details>
      </section>

      <section aria-labelledby="yeu-thich">
        <div className="section-head"><h2 id="yeu-thich">Công thức yêu thích</h2><span className="count-pill">{favs.length}</span></div>
        {error && <p className="error">Không tải được danh sách: {error.message}</p>}
        {!error && favs.length === 0 && (
          <div className="empty-state"><Icon name="favorite" /><p>Bạn chưa lưu công thức nào. Bấm “Lưu” trên trang công thức để lưu vào đây. <Link href="/">Xem công thức mở</Link>.</p></div>
        )}
        {favs.length > 0 && (
          <div className="table-wrap data-table">
            <table>
              <thead><tr><th>Công thức</th><th>Nhóm</th><th>Độ khó</th><th className="right">Đã lưu</th></tr></thead>
              <tbody>
                {favs.map((r) => (
                  <tr key={r.slug}>
                    <td>
                      <Link className="title" href={`/recipes/${r.slug}`}><strong>{r.title_vi}</strong></Link>
                      {r.visibility === 'premium' && <span className="chip ai ml-s">Pro</span>}
                      {r.status !== 'published' && <div className="small muted">{label(RECIPE_STATUS, r.status)}</div>}
                    </td>
                    <td><span className="chip">{label(CATEGORY, r.category)}</span></td>
                    <td>{label(DIFFICULTY, r.difficulty)}</td>
                    <td className="right small mono">{new Date(r.at).toLocaleDateString('vi-VN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}
