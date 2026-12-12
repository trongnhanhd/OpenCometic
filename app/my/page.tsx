import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import { RECIPE_STATUS, label } from '@/lib/labels'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Công thức của tôi' }

export default async function MyRecipes() {
  const { supabase, user } = await getViewer()
  if (!user) redirect('/login?next=/my')
  const { data } = await supabase
    .from('recipes')
    .select('id, slug, title_vi, status, version, updated_at')
    .eq('author_id', user.id)
    .order('updated_at', { ascending: false })
  return (
    <>
      <h1>Công thức của tôi</h1>
      <p className="row" style={{ gap: '0.6rem', flexWrap: 'wrap' }}>
        <Link className="btn" href="/recipes/new">+ Đăng công thức mới</Link>
        <Link className="btn secondary" href="/my/skin">Hồ sơ da</Link>
      </p>
      {(data ?? []).length === 0 ? (
        <p className="muted">Bạn chưa có công thức nào.</p>
      ) : (
        <table>
          <thead><tr><th>Công thức</th><th>Trạng thái</th><th>Phiên bản</th><th>Cập nhật</th></tr></thead>
          <tbody>
            {(data ?? []).map((r) => (
              <tr key={r.id}>
                <td><Link href={`/recipes/${r.slug}`}>{r.title_vi}</Link></td>
                <td>{label(RECIPE_STATUS, r.status)}</td>
                <td>{r.version}</td>
                <td>{new Date(r.updated_at).toLocaleString('vi-VN')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}
