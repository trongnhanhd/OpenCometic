import Link from '@/components/Link'
import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import { loadApproved } from '@/lib/approved-ingredients'
import Flash from '@/components/Flash'
import Icon from '@/components/Icon'
import ForumPostForm from '@/components/ForumPostForm'
import { FORUM_CATEGORIES } from '@/lib/forum'
import { rulesHref } from '@/lib/rules'
import { createPost } from '../actions'
import { SOURCE_SELECT, loadSourceUsage, sourcePostDraft, type MySource } from '@/lib/sources'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Đăng bài cộng đồng' }

export default async function NewPostPage({ searchParams }: { searchParams: Promise<{ c?: string; recipe?: string; ingredient?: string; src?: string; title?: string; subject?: string; kind?: string }> }) {
  const sp = await searchParams
  const { supabase, user, agreed } = await getViewer()
  if (!user) redirect(`/login?next=${encodeURIComponent(sp.src ? `/community/new?src=${sp.src}` : '/community/new')}`)
  if (!agreed) redirect(rulesHref(`/community/new?${new URLSearchParams(sp)}`))
  const [{ data: recipes }, { data: ingredients }] = await Promise.all([
    supabase.from('recipes').select('id, title_vi').eq('status', 'published').order('title_vi'),
    loadApproved(),
  ])
  // Chia sẻ kết quả tìm hiểu một nguồn trong sổ: dựng sẵn tiêu đề và nội dung, người dùng sửa trước khi đăng
  const srcId = Number(sp.src)
  let draft: { title: string; body: string; ingredient_id: string | null } | null = null
  if (Number.isInteger(srcId) && srcId > 0) {
    const { data: srcRow } = await supabase.from('my_ingredient_sources').select(SOURCE_SELECT).eq('id', srcId).maybeSingle()
    const src = srcRow as MySource | null
    if (src) {
      const usage = await loadSourceUsage(supabase, [src.id], src.ingredient_id ? [src.ingredient_id] : [])
      const ingName = src.ingredient_id ? ingredients.find((i) => i.id === src.ingredient_id)?.name_vi ?? null : null
      draft = { ...sourcePostDraft(src, ingName, usage), ingredient_id: src.ingredient_id }
    }
  }
  const ingId = draft?.ingredient_id ?? sp.ingredient
  const ing = ingId ? ingredients.find((i) => i.id === ingId) : undefined
  return (
    <div className="layout-side">
      <div>
      <nav className="crumbs small" aria-label="Đường dẫn"><Link href="/community">Cộng đồng</Link><span aria-hidden="true">/</span><span>Đăng bài</span></nav>
      <header className="page-head">
        <h1>Đăng bài</h1>
        <p className="lead">Đặt câu hỏi, chia sẻ kết quả làm thử, chấm sao một sản phẩm hay cửa hàng, hoặc đăng tin tức có dẫn nguồn.</p>
      </header>
      {draft && (
        <p className="status-card small">
          <Icon name="spa" />
          <span>Bài viết được dựng sẵn từ sổ nguồn của bạn (cách làm, ghi chú, kết quả các mẻ). Giá vốn và nơi lấy không được đưa vào. Đọc lại và bỏ bớt những gì bạn không muốn công khai trước khi đăng.</span>
        </p>
      )}
      <Flash />
      <ForumPostForm
        action={createPost}
        initial={{
          category: sp.c && FORUM_CATEGORIES.includes(sp.c) ? sp.c : draft ? 'discussion' : sp.recipe ? 'recipe' : sp.ingredient ? 'active' : undefined,
          recipe_id: sp.recipe,
          ingredient_id: ing?.id,
          title: draft?.title ?? ((sp.title ?? '').slice(0, 200) || undefined),
          body: draft?.body,
          subject_kind: sp.kind,
          subject_name: sp.subject?.slice(0, 120),
        }}
        recipes={(recipes ?? []).map((r) => ({ id: r.id, label: r.title_vi }))}
        ingredientName={ing?.name_vi}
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
            <li>Bấm <strong>Chèn dàn ý gợi ý</strong> để có sẵn các mục cần điền.</li>
          </ul>
        </div>
      </aside>
    </div>
  )
}
