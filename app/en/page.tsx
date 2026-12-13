import Link from 'next/link'
import Icon from '@/components/Icon'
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
      <nav className="chips lang-switch" aria-label="Language"><Link className="chip" href="/" hrefLang="vi">Tiếng Việt</Link><span className="chip active" aria-current="true">English</span></nav>
      <header className="page-head">
        <span className="chip mint doc-eyebrow"><Icon name="science" /> Open formulas</span>
        <h1>OpenCosmetic: open cosmetic formulas</h1>
        <p className="lead">
          OpenCosmetic is a Vietnamese community library of DIY cosmetic formulas. Every published formula is reviewed by moderators,
          checked against EU, ASEAN, US, Chinese and Korean limits, and released under{' '}
          <a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="license">CC BY-SA 4.0</a>.
        </p>
        <dl className="hero-stats">
          <div><dt>Formulas</dt><dd>{rows.length}</dd></div>
          <div><dt>Categories</dt><dd>{groups.length}</dd></div>
          <div><dt>Translated titles</dt><dd>{rows.filter((r) => r.title_en).length}</dd></div>
        </dl>
      </header>
      <p className="card tonal en-note small">
        <Icon name="explore" />
        <span>The site is written in Vietnamese. These English pages show the formula itself (INCI names, percentages, phases and key
        parameters). Step-by-step instructions and safety notes are on the Vietnamese page of each formula. You can also download
        everything as JSON from the <Link href="/developers">open data API</Link>.</span>
      </p>
      {rows.length === 0 && <p className="empty-state">No published formulas yet.</p>}
      {groups.map((g) => {
        const list = rows.filter((r) => r.category === g)
        return (
          <section key={g} className="en-group">
            <div className="section-head"><h2>{en(CATEGORY_EN, g)}</h2><span className="count-pill">{list.length} formulas</span></div>
            <div className="en-grid">
              {list.map((r) => (
                <Link key={r.slug} className="card en-card" href={`/en/recipes/${r.slug}`}>
                  <strong className="en-card-title">{r.title_en ?? r.title_vi}</strong>
                  {!r.title_en && <span className="small muted" lang="vi">Vietnamese title</span>}
                  <span className="en-card-meta"><span className="chip">{en(PRODUCT_TYPE_EN, r.product_type)}</span>{r.default_batch_g ? <span className="mono-num small muted">{r.default_batch_g} g batch</span> : null}</span>
                </Link>
              ))}
            </div>
          </section>
        )
      })}
    </article>
  )
}
