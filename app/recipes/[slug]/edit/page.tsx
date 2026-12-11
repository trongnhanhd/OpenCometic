import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import { loadRecipe } from '@/lib/recipes'
import { loadEditorOptions, recipeToEditor } from '@/lib/editor-data'
import RecipeEditor from '@/components/RecipeEditor'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Sửa công thức' }

export default async function EditRecipePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const { supabase, user, isStaff } = await getViewer()
  if (!user) redirect(`/login?next=/recipes/${slug}/edit`)
  const r = await loadRecipe(supabase, slug)
  if (!r) notFound()
  const canEdit = isStaff || (r.author_id === user.id && ['draft', 'rejected'].includes(r.status))
  if (!canEdit) {
    return (
      <>
        <h1>Sửa công thức</h1>
        <p className="error">
          Bạn chỉ sửa được công thức nháp hoặc bị từ chối của chính mình. Công thức đang chờ duyệt thì hãy rút về nháp trước.
        </p>
        <Link href={`/recipes/${slug}`}>← Quay lại</Link>
      </>
    )
  }
  const options = await loadEditorOptions(supabase)
  return (
    <>
      <p className="small"><Link href={`/recipes/${slug}`}>← Quay lại công thức</Link></p>
      <h1>Sửa: {r.title_vi}</h1>
      <RecipeEditor initial={recipeToEditor(r)} isPublished={r.status === 'published'} {...options} />
    </>
  )
}
