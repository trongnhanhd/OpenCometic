import Link from 'next/link'
import { IconLink } from '@/components/NavIcon'
import { notFound, redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import { loadRecipe } from '@/lib/recipes'
import { loadDesignPlan, loadEditorOptions, recipeToEditor, usedIds } from '@/lib/editor-data'
import { EDITOR_STOPS } from '@/lib/journey'
import { loadJourneys } from '@/lib/journey-load'
import RecipeEditor from '@/components/RecipeEditor'
import Flash from '@/components/Flash'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Sửa công thức' }

export default async function EditRecipePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const { supabase, user, isStaff, isPremium } = await getViewer()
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
        <IconLink href={`/recipes/${slug}`} icon="arrow_back" label="Quay lại công thức" />
      </>
    )
  }
  const initial = recipeToEditor(r)
  const [options, design, journeys] = await Promise.all([loadEditorOptions(supabase, user.id, usedIds(initial)), loadDesignPlan(supabase, r.id), loadJourneys(supabase, user.id, [r])])
  const done = journeys.get(r.id)?.stops.slice(EDITOR_STOPS).flatMap((x) => (x.done ? [x.key] : [])) ?? []
  return (
    <>
      <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/">Công thức</Link><span aria-hidden="true">/</span><Link href={`/recipes/${slug}`}>{r.title_vi}</Link><span aria-hidden="true">/</span><span>Sửa</span></nav>
      <Flash />
      <header className="page-head">
        <h1>{r.title_vi} <span className="version-pill mono">v{r.version}</span></h1>
        <p className="lead">Sửa tỷ lệ theo từng pha và theo dõi kết quả kiểm tra ở cột bên ngay khi nhập.</p>
      </header>
      {r.origin && (
        <p className="muted small">
          {r.is_new_version ? `Phiên bản ${r.version}, thay cho phiên bản ${r.origin.version} khi được duyệt` : 'Bản phái sinh'} của{' '}
          <Link href={`/recipes/${r.origin.slug}`}>{r.origin.title_vi}</Link>.
        </p>
      )}
      <RecipeEditor initial={design ? { ...initial, design } : initial} {...options} isPro={isPremium} slug={slug} progress={{ rejected: r.status === 'rejected', done }} />
    </>
  )
}
