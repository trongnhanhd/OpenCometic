import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import { CATEGORY, DIFFICULTY, RECIPE_STATUS, label } from '@/lib/labels'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Công thức yêu thích', robots: { index: false } }

type Fav = {
  created_at: string
  recipe: { slug: string; title_vi: string; category: string; difficulty: string; status: string; visibility: string } | null
}

export default async function FavoritesPage() {
  const { supabase, user } = await getViewer()
  if (!user) redirect('/login?next=/my/favorites')
  const { data, error } = await supabase
    .from('recipe_favorites')
    .select('created_at, recipe:recipes(slug, title_vi, category, difficulty, status, visibility)')
    .order('created_at', { ascending: false })
  const favs = ((data ?? []) as unknown as Fav[]).filter((f) => f.recipe)

  return (
    <>
      <p className="small"><Link href="/my">← Của tôi</Link></p>
      <h1>Công thức yêu thích</h1>
      <p className="muted">Bấm “Lưu vào yêu thích” trên trang công thức để lưu lại đây. Chỉ bạn thấy danh sách này.</p>
      {error && <p className="error">Không tải được danh sách: {error.message}</p>}
      {!error && favs.length === 0 && <p className="muted">Bạn chưa lưu công thức nào. <Link href="/">Xem công thức mở</Link>.</p>}
      {favs.length > 0 && (
        <table>
          <thead><tr><th>Công thức</th><th>Nhóm</th><th>Độ khó</th><th>Đã lưu</th></tr></thead>
          <tbody>
            {favs.map((f) => (
              <tr key={f.recipe!.slug}>
                <td>
                  <Link href={`/recipes/${f.recipe!.slug}`}>{f.recipe!.title_vi}</Link>
                  {f.recipe!.visibility === 'premium' && <span className="badge premium" style={{ marginLeft: '0.4rem' }}>Premium</span>}
                  {f.recipe!.status !== 'published' && <div className="small muted">{label(RECIPE_STATUS, f.recipe!.status)}</div>}
                </td>
                <td>{label(CATEGORY, f.recipe!.category)}</td>
                <td>{label(DIFFICULTY, f.recipe!.difficulty)}</td>
                <td className="small">{new Date(f.created_at).toLocaleDateString('vi-VN')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}
