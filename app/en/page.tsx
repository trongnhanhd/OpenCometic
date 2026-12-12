import Link from 'next/link'
import { createPublicClient } from '@/lib/supabase/server'
import { CATEGORY_EN, PRODUCT_TYPE_EN, en } from '@/lib/en'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Open cosmetic formulas (English)',
  description: 'Free, community-reviewed DIY cosmetic formulas with INCI names, percentages and safety checks. CC BY-SA 4.0.',
  alternates: { canonical: '/en', languages: { vi: '/', en: '/en' } },
}

type Row = { slug: string; title_vi: string; title_en: string | null; category: string; product_type: string; default_batch_g: number }

export default async function EnglishHome() {
  const { data } = await createPublicClient()
    .from('recipes')
    .select('slug, title_vi, title_en, category, product_type, default_batch_g')
    .eq('status', 'published')
    .eq('visibility', 'public')
    .order('category')
    .order('title_vi')
  const rows = (data ?? []) as Row[]
  const groups = [...new Set(rows.map((r) => r.category))]

  return (
    <article lang="en">
      <p className="small"><Link href="/" hrefLang="vi">Tiếng Việt</Link> · English</p>
      <h1>OpenCosmetic: open cosmetic formulas</h1>
      <p>
        OpenCosmetic is a Vietnamese community library of DIY cosmetic formulas. Every published formula is reviewed by moderators,
        checked against EU, ASEAN, US, Chinese and Korean limits, and released under{' '}
        <a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="license">CC BY-SA 4.0</a>.
      </p>
      <p className="muted">
        The site is written in Vietnamese. These English pages show the formula itself (INCI names, percentages, phases and key
        parameters). Step-by-step instructions and safety notes are on the Vietnamese page of each formula. You can also download
        everything as JSON from the <Link href="/developers">open data API</Link>.
      </p>
      {rows.length === 0 && <p className="muted">No published formulas yet.</p>}
      {groups.map((g) => (
        <section key={g}>
          <h2>{en(CATEGORY_EN, g)}</h2>
          <ul>
            {rows.filter((r) => r.category === g).map((r) => (
              <li key={r.slug}>
                <Link href={`/en/recipes/${r.slug}`}>{r.title_en ?? r.title_vi}</Link>{' '}
                <span className="small muted">· {en(PRODUCT_TYPE_EN, r.product_type)}{!r.title_en && ' · Vietnamese title'}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </article>
  )
}
