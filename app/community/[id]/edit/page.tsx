import Link from '@/components/Link'
import { notFound, redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import ForumPostForm from '@/components/ForumPostForm'
import { updatePost } from '../../actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Sửa bài cộng đồng' }

export default async function EditPostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^\d+$/.test(id)) notFound()
  const { supabase, user } = await getViewer()
  if (!user) redirect(`/login?next=/community/${id}/edit`)
  const { data: p } = await supabase.from('forum_posts').select('id, author_id, category, title, body, source_url, rating, subject_kind, subject_name, seo_description').eq('id', Number(id)).maybeSingle()
  if (!p || p.author_id !== user.id) notFound()
  return (
    <div className="narrow-page">
      <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/community">Cộng đồng</Link><span aria-hidden="true">/</span><Link href={`/community/${p.id}`}>Bài viết</Link><span aria-hidden="true">/</span><span>Sửa</span></nav>
      <header className="page-head"><h1>Sửa bài</h1></header>
      <Flash />
      <ForumPostForm action={updatePost} initial={p} editing />
    </div>
  )
}
