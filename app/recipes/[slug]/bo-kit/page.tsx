import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import RecipeJourney from '@/components/journey/RecipeJourney'
import BuyTabs from '@/components/recipes/BuyTabs'
import RecipeKitBuilder from '@/components/kit/RecipeKitBuilder'
import { loadRecipe } from '@/lib/recipes'
import { getViewer } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Mua bộ kit nguyên liệu', robots: { index: false } }

/** Hộp chọn bộ kit dưới dạng trang riêng: nơi quay lại sau khi đăng nhập, và để gửi liên kết */
export default async function RecipeKitPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ g?: string }> }) {
  const { slug } = await params
  const { g } = await searchParams
  const { supabase, user, isPremium, isStaff } = await getViewer()
  const r = await loadRecipe(supabase, slug)
  if (!r || r.status !== 'published') notFound()
  const grams = Number(String(g ?? '').replace(',', '.')) || undefined
  if (!user) redirect(`/login?next=${encodeURIComponent(`/recipes/${r.slug}/bo-kit${grams ? `?g=${grams}` : ''}`)}`)
  const locked = r.visibility === 'premium' && !isPremium && !isStaff && r.author_id !== user.id

  return (
    <article>
      <nav className="crumbs small" aria-label="Đường dẫn">
        <Link href="/">Công thức</Link><span aria-hidden="true">/</span><Link href={`/recipes/${r.slug}`}>{r.title_vi}</Link><span aria-hidden="true">/</span><span>Mua bộ kit</span>
      </nav>
      <RecipeJourney slug={r.slug} />
      <BuyTabs slug={r.slug} grams={grams} here="bo-kit" loggedIn />
      <header className="page-head"><h1>Mua bộ kit nguyên liệu</h1><p className="lead">Nguyên liệu chia sẵn theo gói để làm “{r.title_vi}”.</p></header>
      {locked ? (
        <div className="card paywall">
          <strong>Bộ kit của công thức Pro dành cho thành viên Pro.</strong>
          <p className="small">Lượng từng món trong bộ kit cho biết tỷ lệ của công thức, nên chỉ thành viên Pro xem và đặt được.</p>
          <Link className="btn pill" href="/nang-cap#goi" data-pro="recipe" aria-haspopup="dialog">Nâng cấp Pro</Link>
        </div>
      ) : <div className="card kit-inline"><RecipeKitBuilder source={{ recipeId: r.id }} grams={grams} selfBuyHref={`/recipes/${r.slug}/mua`} /></div>}
    </article>
  )
}
