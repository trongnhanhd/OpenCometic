import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import { RECIPE_STATUS, SEVERITY, WARNING_CATEGORY, WARNING_STATUS, label } from '@/lib/labels'
import { updateMyWarning, updateProfile } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Công thức của tôi' }

type MyWarning = {
  id: string
  scope: string
  target_id: string | null
  severity: string
  category: string
  text_vi: string
  status: string
  review_note: string | null
  created_at: string
  reviewed_at: string | null
}

export default async function MyRecipes() {
  const { supabase, user } = await getViewer()
  if (!user) redirect('/login?next=/my')
  const [{ data }, { data: warnData }, { data: me }] = await Promise.all([
    supabase
      .from('recipes')
      .select('id, slug, title_vi, status, version, updated_at')
      .eq('author_id', user.id)
      .order('updated_at', { ascending: false }),
    supabase
      .from('safety_warnings')
      .select('id, scope, target_id, severity, category, text_vi, status, review_note, created_at, reviewed_at')
      .eq('created_by', user.id)
      .order('created_at', { ascending: false })
      .limit(50),
    supabase.from('profiles').select('display_name, bio').eq('id', user.id).maybeSingle(),
  ])
  const recipes = data ?? []
  // Ghi chú duyệt mới nhất của các công thức bị trả về
  const rejected = recipes.filter((r) => r.status === 'rejected')
  const notes = new Map<string, string>()
  await Promise.all(
    rejected.map(async (r) => {
      const { data: n } = await supabase.rpc('recipe_review_notes', { p_recipe_id: r.id })
      const first = ((n ?? []) as { note: string | null }[]).find((x) => x.note)
      if (first?.note) notes.set(r.id, first.note)
    }),
  )
  const warnings = (warnData ?? []) as MyWarning[]
  const recipeSlug = new Map(recipes.map((r) => [r.id, r.slug]))
  const needsChanges = warnings.filter((w) => w.status === 'needs_changes').length

  return (
    <>
      <h1>Công thức của tôi</h1>
      <Flash />
      <p className="row" style={{ gap: '0.6rem', flexWrap: 'wrap' }}>
        <Link className="btn" href="/recipes/new">+ Đăng công thức mới</Link>
        <Link className="btn secondary" href="/my/skin">Hồ sơ da</Link>
        <Link className="btn secondary" href="/my/batches">Nhật ký mẻ</Link>
        <Link className="btn secondary" href="/my/favorites">Công thức yêu thích</Link>
        <Link className="btn secondary" href="/my/collections">Bộ sưu tập và theo dõi</Link>
        <Link className="btn secondary" href="/my/pantry">Tủ nguyên liệu</Link>
        <Link className="btn secondary" href="/my/prices">Bảng giá nguyên liệu</Link>
        <Link className="btn secondary" href="/my/appeals">Kháng nghị</Link>
        <Link className="btn secondary" href="/community?mine=1">Bài viết cộng đồng của tôi</Link>
      </p>
      {(rejected.length > 0 || needsChanges > 0) && (
        <p className="notice">
          Bạn có {rejected.length > 0 && <>{rejected.length} công thức bị trả về</>}
          {rejected.length > 0 && needsChanges > 0 && ' và '}
          {needsChanges > 0 && <><a href="#canh-bao">{needsChanges} cảnh báo cần sửa</a></>}. Đọc ghi chú của người duyệt, sửa rồi gửi lại.
        </p>
      )}
      {recipes.length === 0 ? (
        <p className="muted">Bạn chưa có công thức nào.</p>
      ) : (
        <table>
          <thead><tr><th>Công thức</th><th>Trạng thái</th><th>Phiên bản</th><th>Cập nhật</th></tr></thead>
          <tbody>
            {recipes.map((r) => (
              <tr key={r.id}>
                <td>
                  <Link href={`/recipes/${r.slug}`}>{r.title_vi}</Link>
                  {notes.has(r.id) && <div className="small"><span className="muted">Ghi chú duyệt:</span> {notes.get(r.id)}</div>}
                </td>
                <td>
                  {label(RECIPE_STATUS, r.status)}
                  {r.status === 'rejected' && <div className="small"><Link href={`/recipes/${r.slug}/edit`}>Sửa và gửi lại</Link></div>}
                </td>
                <td>{r.version}</td>
                <td>{new Date(r.updated_at).toLocaleString('vi-VN')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h2 id="gioi-thieu">Hồ sơ công khai</h2>
      <p className="small muted">
        Ai cũng xem được <Link href={`/u/${user.id}`}>trang hồ sơ của bạn</Link>: tên hiển thị, giới thiệu, công thức đã xuất bản và số đóng góp.
        Email không bao giờ hiện công khai.
      </p>
      <form action={updateProfile} className="card stack" style={{ maxWidth: '36rem' }}>
        <label>Tên hiển thị<br /><input name="display_name" required maxLength={80} defaultValue={me?.display_name ?? ''} style={{ width: '100%' }} /></label>
        <label>Giới thiệu ngắn<br /><textarea name="bio" maxLength={500} rows={3} defaultValue={me?.bio ?? ''} placeholder="Bạn hay làm loại mỹ phẩm nào, kinh nghiệm bao lâu…" style={{ width: '100%' }} /></label>
        <div><button className="btn small-btn" type="submit">Lưu hồ sơ</button></div>
      </form>

      <h2 id="canh-bao">Cảnh báo tôi đề xuất</h2>
      {warnings.length === 0 ? (
        <p className="muted small">Bạn chưa đề xuất cảnh báo nào. Đề xuất cảnh báo ở cuối trang mỗi công thức.</p>
      ) : (
        warnings.map((w) => {
          const editable = w.status === 'pending_review' || w.status === 'needs_changes'
          const slug = w.scope === 'recipe' && w.target_id ? recipeSlug.get(w.target_id) : undefined
          return (
            <div key={w.id} className={`warning ${w.severity}`} style={{ marginBottom: '0.6rem' }}>
              <div className="meta">
                {label(SEVERITY, w.severity)} · {label(WARNING_CATEGORY, w.category)} · <strong>{label(WARNING_STATUS, w.status)}</strong>
                {slug && <> · <Link href={`/recipes/${slug}`}>xem công thức</Link></>}
                <span className="muted small"> · gửi {new Date(w.created_at).toLocaleString('vi-VN')}</span>
              </div>
              {w.review_note && (
                <div className="small"><strong>Ghi chú của người duyệt:</strong> <span className="prewrap">{w.review_note}</span></div>
              )}
              {editable ? (
                <form action={updateMyWarning} style={{ marginTop: '0.3rem' }}>
                  <input type="hidden" name="id" value={w.id} />
                  <textarea name="text_vi" required minLength={10} defaultValue={w.text_vi} />
                  <button className="btn small" type="submit" style={{ marginTop: '0.3rem' }}>
                    {w.status === 'needs_changes' ? 'Sửa và gửi lại' : 'Lưu thay đổi'}
                  </button>
                </form>
              ) : (
                <div>{w.text_vi}</div>
              )}
            </div>
          )
        })
      )}
    </>
  )
}
