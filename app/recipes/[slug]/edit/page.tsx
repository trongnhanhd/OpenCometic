import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import { loadRecipe } from '@/lib/recipes'
import { loadEditorOptions, recipeToEditor } from '@/lib/editor-data'
import RecipeEditor from '@/components/RecipeEditor'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Sửa công thức' }

export default async function EditRecipePage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ ok?: string }> }) {
  const { slug } = await params
  const sp = await searchParams
  const { supabase, user, isStaff } = await getViewer()
  if (!user) redirect(`/login?next=/recipes/${slug}/edit`)
  const r = await loadRecipe(supabase, slug)
  if (!r) notFound()
  const frozen = ['published', 'archived'].includes(r.status)
  const canEdit = !frozen && (isStaff || (r.author_id === user.id && ['draft', 'rejected'].includes(r.status)))
  if (!canEdit) {
    return (
      <>
        <h1>Sửa công thức</h1>
        <p className="error">
          {frozen
            ? 'Công thức đã xuất bản không sửa trực tiếp. Trên trang công thức, tác giả bấm “Tạo phiên bản mới”, người khác bấm “Tạo bản phái sinh”.'
            : 'Bạn chỉ sửa được công thức nháp hoặc bị từ chối của chính mình. Công thức đang chờ duyệt thì hãy rút về nháp trước.'}
        </p>
        <Link href={`/recipes/${slug}`}>← Quay lại</Link>
      </>
    )
  }
  const options = await loadEditorOptions(supabase)
  return (
    <>
      <p className="small"><Link href={`/recipes/${slug}`}>← Quay lại công thức</Link></p>
      {sp.ok && <p className="ok">{sp.ok}</p>}
      <h1>Sửa: {r.title_vi}</h1>
      {r.origin && (
        <p className="muted small">
          {r.is_new_version ? `Phiên bản ${r.version}, thay cho phiên bản ${r.origin.version} khi được duyệt` : 'Bản phái sinh'} của{' '}
          <Link href={`/recipes/${r.origin.slug}`}>{r.origin.title_vi}</Link>.
        </p>
      )}
      <RecipeEditor initial={recipeToEditor(r)} {...options} />
    </>
  )
}
