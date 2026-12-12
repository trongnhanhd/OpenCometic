import Link from 'next/link'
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
  const { data: p } = await supabase.from('forum_posts').select('id, author_id, title, body, source_url').eq('id', Number(id)).maybeSingle()
  if (!p || p.author_id !== user.id) notFound()
  return (
    <>
      <p><Link href={`/community/${p.id}`}>← Quay lại bài viết</Link></p>
      <h1>Sửa bài</h1>
      <Flash />
      <ForumPostForm action={updatePost} initial={p} editing />
    </>
  )
}
