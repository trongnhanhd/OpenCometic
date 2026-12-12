import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import UserLink from '@/components/UserLink'
import { fmtTime } from '@/lib/forum'
import { PHOTO_SELECT, signPhotos, type Photo } from '@/lib/photos'
import { moderatePhotoAction } from '@/app/recipes/[slug]/photo-actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Duyệt ảnh' }

export default async function AdminPhotosPage() {
  const { supabase, user, isStaff } = await getViewer()
  if (!user) redirect('/login?next=/admin/photos')
  if (!isStaff) return <p className="error">Trang này chỉ dành cho điều hành viên và quản trị viên.</p>
  const { data } = await supabase
    .from('recipe_photos')
    .select(`${PHOTO_SELECT}, recipe:recipes(slug, title_vi)`)
    .eq('status', 'pending')
    .order('created_at')
    .limit(60)
  const items = (data ?? []) as unknown as (Photo & { recipe: { slug: string; title_vi: string } | null })[]
  const urls = await signPhotos(supabase, items.map((p) => p.path))

  return (
    <>
      <header className="page-head">
        <h1>Duyệt ảnh thành phẩm</h1>
      <p className="lead">
        Chỉ duyệt ảnh chụp sản phẩm hoặc quá trình làm, không có khuôn mặt, thông tin cá nhân hay quảng cáo. Ẩn ảnh cần ghi lý do để người đăng biết.
      </p>
      </header>
      <Flash />
      {items.length === 0 && <p className="muted">Không có ảnh nào đang chờ duyệt.</p>}
      <div className="photo-grid">
        {items.map((p) => {
          const url = urls.get(p.path)
          return (
            <figure key={p.id} className="photo pending">
              {url ? (
                <a href={url} target="_blank" rel="noopener noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt={p.caption ?? 'Ảnh chờ duyệt'} loading="lazy" />
                </a>
              ) : (
                <div className="photo-missing">Không tải được ảnh</div>
              )}
              <figcaption className="small">
                {p.recipe ? <Link href={`/recipes/${p.recipe.slug}#anh`}>{p.recipe.title_vi}</Link> : p.recipe_id}
                {p.caption && <> · {p.caption}</>}
                <br />
                <UserLink id={p.user_id} name={p.author?.display_name} /> · {fmtTime(p.created_at)}
                {p.make_id && <> · mẻ #{p.make_id}</>}
              </figcaption>
              <form action={moderatePhotoAction} className="row-actions">
                <input type="hidden" name="id" value={p.id} />
                <input type="hidden" name="back" value="admin" />
                <input name="note" placeholder="Lý do (khi ẩn)" maxLength={500} />
                <button className="btn small-btn" type="submit" name="status" value="visible">Duyệt</button>
                <button className="btn secondary small-btn" type="submit" name="status" value="hidden">Ẩn</button>
              </form>
            </figure>
          )
        })}
      </div>
    </>
  )
}
