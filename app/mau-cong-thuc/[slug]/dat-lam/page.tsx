import type { Metadata } from 'next'
import Link from '@/components/Link'
import { notFound, redirect } from 'next/navigation'
import MadeOrder from '@/components/made/MadeOrder'
import { templateBySlug } from '@/lib/formula-templates'
import { loginHref } from '@/lib/login-prompt'
import { getViewer } from '@/lib/supabase/server'
import { isProTemplate } from '@/lib/template-list'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Đặt làm công thức', robots: { index: false } }

/** Đặt làm một mẫu công thức hoặc Công thức Pro */
export default async function TemplateMadePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const t = templateBySlug(slug)
  if (!t || t.notRecommended) notFound()
  if (!(await getViewer()).user) redirect(loginHref(`/mau-cong-thuc/${slug}/dat-lam`))
  const list = isProTemplate(t) ? { href: '/?tab=pro', text: 'Công thức Pro' } : { href: '/mau-cong-thuc', text: 'Mẫu công thức' }
  return (
    <article>
      <nav className="crumbs small" aria-label="Đường dẫn">
        <Link href={list.href}>{list.text}</Link><span aria-hidden="true">/</span><Link href={`/mau-cong-thuc/${t.slug}`}>{t.name}</Link><span aria-hidden="true">/</span><span>Đặt làm</span>
      </nav>
      <MadeOrder source={{ template: t.slug }} back={{ href: `/mau-cong-thuc/${t.slug}`, text: 'Về trang công thức' }} />
    </article>
  )
}
