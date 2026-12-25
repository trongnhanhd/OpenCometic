import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import RecipeJourney from '@/components/journey/RecipeJourney'
import MadeOrder from '@/components/made/MadeOrder'
import BuyTabs from '@/components/recipes/BuyTabs'
import { grams } from '@/lib/basket'
import { loginHref } from '@/lib/login-prompt'
import { loadRecipe } from '@/lib/recipes'
import { getViewer } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Đặt làm công thức', robots: { index: false } }

/** Nhờ OpenCosmetic làm sẵn. Công thức Pro cũng đặt được khi chưa có gói vì trang không hiện tỷ lệ. */
export default async function RecipeMadePage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ g?: string; chung?: string }> }) {
  const { slug } = await params
  const sp = await searchParams
  const g = grams(sp.g, 50)
  const { supabase, user } = await getViewer()
  if (!user) redirect(loginHref(`/recipes/${slug}/dat-lam?g=${g}${sp.chung ? `&chung=${encodeURIComponent(sp.chung)}` : ''}`))
  const r = await loadRecipe(supabase, slug)
  if (!r) notFound()
  return (
    <article>
      <nav className="crumbs small" aria-label="Đường dẫn">
        <Link href="/">Công thức</Link><span aria-hidden="true">/</span><Link href={`/recipes/${r.slug}`}>{r.title_vi}</Link><span aria-hidden="true">/</span><span>Đặt làm</span>
      </nav>
      <RecipeJourney slug={r.slug} />
      <BuyTabs recipe={r} grams={g} here="dat-lam" />
      <MadeOrder source={{ recipeId: r.id }} grams={g} group={sp.chung} reviewed={r.status === 'published'} back={{ href: `/recipes/${r.slug}/mua?g=${g}`, text: 'Tự đi chợ và làm' }} />
    </article>
  )
}
