import Link from '@/components/Link'
import { redirect } from 'next/navigation'
import SubmitRecipeForm from '@/components/recipes/SubmitRecipeForm'
import { emptyRecipe } from '@/lib/editor'
import { recipeToEditor } from '@/lib/editor-data'
import { loadRecipe } from '@/lib/recipes'
import { getViewer } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Đóng góp công thức' }

export default async function ContributePage({ searchParams }: { searchParams: Promise<{ sua?: string; tu?: string }> }) {
  const { sua, tu } = await searchParams
  const { supabase, user } = await getViewer()
  if (!user) {
    const next = sua ? `/recipes/dong-gop?sua=${encodeURIComponent(sua)}` : tu === 'lab' ? '/recipes/dong-gop?tu=lab' : '/recipes/dong-gop'
    redirect(`/login?next=${encodeURIComponent(next)}`)
  }
  const [r, { data: quota }] = await Promise.all([sua ? loadRecipe(supabase, sua) : null, supabase.rpc('my_review_quota').maybeSingle()])
  // Chỉ mở bản nháp hoặc bản bị trả về của chính mình; công thức Pro và độc quyền có tiêu chuẩn riêng trong trình soạn đầy đủ
  if (sua && (!r || r.author_id !== user.id || !['draft', 'rejected'].includes(r.status))) redirect(r ? `/recipes/${r.slug}` : '/my')
  if (r && r.visibility !== 'public') redirect(`/recipes/${r.slug}/edit`)
  let note: string | null = null
  if (r) {
    const { data } = await supabase.from('recipes').select('reviewer_notes').eq('id', r.id).maybeSingle()
    note = (data as { reviewer_notes: string | null } | null)?.reviewer_notes ?? null
  }
  return (
    <>
      <header className="page-head">
        <h1>{r ? 'Sửa và gửi lại công thức' : 'Đóng góp công thức'}</h1>
        <p className="lead">Chia sẻ công thức bạn đã làm thử; điều hành viên xem trước khi công thức lên thư viện.</p>
      </header>
      {note && <p className="notice"><strong>Người duyệt nhắn:</strong> <span className="prewrap">{note}</span></p>}
      <SubmitRecipeForm
        key={r?.id ?? 'moi'} initial={r ? recipeToEditor(r) : emptyRecipe()} slug={r?.slug} fromLab={!r && tu === 'lab'}
        quota={(quota as { used: number; max_per_day: number | null } | null) ?? null}
      />
      <p className="muted small">Cần so sánh nguyên liệu, tính giá vốn hoặc nhập nguyên liệu chưa có trong thư viện? Dùng <Link href={r ? `/recipes/${r.slug}/edit` : '/recipes/new'}>trình soạn đầy đủ</Link>.</p>
    </>
  )
}
