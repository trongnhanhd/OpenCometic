import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import Flash from '@/components/Flash'
import Icon from '@/components/Icon'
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
    <div className="layout-side">
      <div>
      <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/community">Cộng đồng</Link><span aria-hidden="true">/</span><span>Đăng bài</span></nav>
      <header className="page-head">
        <h1>Đăng bài</h1>
        <p className="lead">Đặt câu hỏi, chia sẻ kết quả làm thử hoặc tin tức về nguyên liệu và quy định.</p>
      </header>
      <Flash />
      <ForumPostForm
        action={createPost}
        initial={{ category: sp.c && FORUM_CATEGORIES.includes(sp.c) ? sp.c : sp.recipe ? 'recipe' : sp.ingredient ? 'active' : undefined, recipe_id: sp.recipe, ingredient_id: sp.ingredient }}
        recipes={(recipes ?? []).map((r) => ({ id: r.id, label: r.title_vi }))}
        ingredients={(ingredients ?? []).map((i) => ({ id: i.id, label: `${i.name_vi} (${i.inci_name})` }))}
      />
      </div>
      <aside className="side-panel">
        <div className="card panel tonal">
          <h3 className="aside-title"><Icon name="gavel" /> Trước khi đăng</h3>
          <ul className="small rules-list">
            <li>Thảo luận và hỏi đáp hiện ngay.</li>
            <li>Tin luật và tin tức cần liên kết nguồn, hiện sau khi điều hành viên đối chiếu.</li>
            <li>Không đăng thông tin cá nhân của người khác hoặc quảng cáo.</li>
          </ul>
        </div>
        <div className="card panel">
          <h3 className="aside-title"><Icon name="auto_awesome" /> Bài dễ được trả lời</h3>
          <ul className="small rules-list">
            <li>Ghi công thức, nồng độ và pH bạn dùng.</li>
            <li>Nêu loại da và điều bạn quan sát được.</li>
            <li>Gắn công thức hoặc nguyên liệu liên quan.</li>
          </ul>
        </div>
      </aside>
    </div>
  )
}
