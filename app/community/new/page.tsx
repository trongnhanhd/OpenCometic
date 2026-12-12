import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import ForumPostForm from '@/components/ForumPostForm'
import { FORUM_CATEGORIES } from '@/lib/forum'
import { createPost } from '../actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Đăng bài cộng đồng' }

export default async function NewPostPage({ searchParams }: { searchParams: Promise<{ c?: string; recipe?: string; ingredient?: string }> }) {
  const sp = await searchParams
  const { supabase, user } = await getViewer()
  if (!user) redirect('/login?next=/community/new')
  const [{ data: recipes }, { data: ingredients }] = await Promise.all([
    supabase.from('recipes').select('id, title_vi').eq('status', 'published').order('title_vi'),
    supabase.from('ingredients').select('id, name_vi, inci_name').eq('status', 'approved').order('name_vi'),
  ])
  return (
    <>
      <p><Link href="/community">← Cộng đồng</Link></p>
      <h1>Đăng bài</h1>
      <p className="muted">
        Thảo luận và hỏi đáp hiện ngay. Tin luật và tin tức cần liên kết nguồn và hiện sau khi điều hành viên đối chiếu. Không đăng thông tin cá nhân
        của người khác hoặc quảng cáo.
      </p>
      <Flash />
      <ForumPostForm
        action={createPost}
        initial={{ category: sp.c && FORUM_CATEGORIES.includes(sp.c) ? sp.c : sp.recipe ? 'recipe' : sp.ingredient ? 'active' : undefined, recipe_id: sp.recipe, ingredient_id: sp.ingredient }}
        recipes={(recipes ?? []).map((r) => ({ id: r.id, label: r.title_vi }))}
        ingredients={(ingredients ?? []).map((i) => ({ id: i.id, label: `${i.name_vi} (${i.inci_name})` }))}
      />
    </>
  )
}
