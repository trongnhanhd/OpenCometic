import type { Metadata } from 'next'
import { Fragment } from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Icon from '@/components/Icon'
import { createPublicClient, getViewer } from '@/lib/supabase/server'
import { loadRecipe, loadRecipePreview, type RecipePreviewData } from '@/lib/recipes'
import { CATEGORY_EN, DIFFICULTY_EN, FUNCTION_EN, LICENSE_URL_EN, PRODUCT_TYPE_EN, SEVERITY_EN, SKIN_EN, en, num } from '@/lib/en'

export const dynamic = 'force-dynamic'

type Params = { slug: string }

// Chỉ công thức mở đang xuất bản: premium và độc quyền không có bản tiếng Anh
const open = (r: RecipePreviewData | null) => (r && r.status === 'published' && r.visibility === 'public' ? r : null)

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params
  const r = open(await loadRecipePreview(createPublicClient(), slug))
  if (!r) return { title: 'Not found', robots: { index: false } }
  const title = r.title_en ?? r.title_vi
  const description = r.description_en ?? `${en(CATEGORY_EN, r.category)} formula with ${r.phases.reduce((n, p) => n + p.items.length, 0)} ingredients, INCI names and safety notes. CC BY-SA 4.0.`
  return {
    title,
    description,
    alternates: { canonical: `/en/recipes/${slug}`, languages: { vi: `/recipes/${slug}`, en: `/en/recipes/${slug}` } },
    openGraph: { type: 'article', siteName: 'OpenCosmetic', locale: 'en_US', url: `/en/recipes/${slug}`, title, description, images: ['/opengraph-image'] },
  }
}

export default async function EnglishRecipePage({ params }: { params: Promise<Params> }) {
  const { slug } = await params
  // Khách và máy tìm kiếm chỉ xem bản giới thiệu, không có tỷ lệ và cách làm
  const { supabase, user } = await getViewer()
  const full = !!user
  const r = open(full ? await loadRecipe(supabase, slug) : await loadRecipePreview(supabase, slug))
  if (!r) notFound()
  const total = r.phases.reduce((s, p) => s + p.items.reduce((t, i) => t + (i.is_qs ? 0 : Number(i.percentage)), 0), 0)
  const warnings = r.warnings.filter((w) => w.status === 'approved')
  const stepsEn = r.steps.filter((st) => st.text_en)
  const bySeverity = ['danger', 'warning', 'info'].map((s) => [s, warnings.filter((w) => w.severity === s).length] as const).filter(([, n]) => n > 0)

  const params2 = [
    (r.ph_min != null || r.ph_max != null) && ['Target pH', `${r.ph_min ?? '?'}–${r.ph_max ?? '?'}`],
    r.preservative_system.length > 0 && ['Preservatives', r.preservative_system.join(', ')],
    r.estimated_shelf_life_months != null && ['Shelf life', `${r.estimated_shelf_life_months} months*`],
    r.is_vegan != null && ['Vegan', r.is_vegan ? 'Yes' : 'No'],
    r.requires_heating != null && ['Process', r.requires_heating ? 'Requires heating' : 'Cold process'],
    ['Batch', `${num(r.default_batch_g)} g`],
  ].filter(Boolean) as [string, string][]

  return (
    <article lang="en">
      <nav className="crumbs small" aria-label="Breadcrumb"><Link href="/en">All formulas</Link><span aria-hidden="true">/</span><span>{en(CATEGORY_EN, r.category)}</span><span className="crumbs-end"><Link className="chip" href={`/recipes/${r.slug}`} hrefLang="vi">Tiếng Việt (full instructions)</Link></span></nav>
      <header className="recipe-hero en-hero">
        <div className="hero-title">
          <h1>{r.title_en ?? r.title_vi}</h1>
          <span className="version-pill mono" title={`Version ${r.version}`}>v{r.version}</span>
        </div>
        {r.title_en && <div className="hero-en" lang="vi">{r.title_vi}</div>}
        {r.description_en && <p className="lead">{r.description_en}</p>}
        <div className="chips">
          <span className="chip mint">{en(CATEGORY_EN, r.category)}</span>
          <span className="chip">{en(PRODUCT_TYPE_EN, r.product_type)}</span>
          <span className="chip">{en(DIFFICULTY_EN, r.difficulty)}</span>
          <span className="chip">{r.contains_water ? 'Contains water' : 'Anhydrous'}</span>
          {r.skin_types.map((s) => <span key={s} className="chip">{en(SKIN_EN, s)}</span>)}
        </div>
      </header>

      <div className="layout-side">
        <div className="en-main">
          <section>
            <div className="section-head"><h2>Formula</h2>{full && <span className="count-pill">Total {num(total)}%</span>}</div>
            {full && <p className="small muted">Percentages are w/w. Reference batch: {num(r.default_batch_g)} g. “q.s.” means “add to 100%”.</p>}
            <div className="table-wrap formula-table">
              <table>
                <thead><tr><th className="phase-col">Phase</th><th>INCI name and function</th>{full && <><th className="num">%</th><th className="num">g</th></>}</tr></thead>
                <tbody>
                  {r.phases.map((p) => (
                    <PhaseBlock key={p.code} p={p} batch={r.default_batch_g} full={full} />
                  ))}
                  {full && <tr className="total-row"><td /><td><strong>Listed total (without q.s.)</strong></td><td className="num"><strong>{num(total)}</strong></td><td /></tr>}
                </tbody>
              </table>
            </div>
          </section>

          {!full && (
            <div className="card tonal preview-gate">
              <h2 className="mt-0">Percentages and method</h2>
              <p>Sign in to see the exact percentages, weights per batch and the {r.steps.length}-step method. It is free and needs no password.</p>
              <Link className="btn pill" href={`/login?next=${encodeURIComponent(`/en/recipes/${r.slug}`)}`}>Sign in</Link>
            </div>
          )}
          {full && stepsEn.length > 0 && (
            <section>
              <div className="section-head"><h2>Method</h2><span className="count-pill">{r.steps.length} steps</span></div>
              <ol className="en-steps">
                {r.steps.map((st) => (
                  <li key={st.step_no} value={st.step_no}>
                    <span className="step-no">{st.step_no}</span>
                    <span>{st.text_en ?? <span className="muted" lang="vi">{st.text_vi}</span>}</span>
                  </li>
                ))}
              </ol>
              {stepsEn.length < r.steps.length && <p className="small muted">Some steps are not translated yet and are shown in Vietnamese.</p>}
            </section>
          )}

          <section>
            <div className="section-head"><h2>Safety</h2></div>
            {warnings.some((w) => w.text_en) && (
              <div className="en-warnings">
                {warnings.filter((w) => w.text_en).map((w) => (
                  <p key={w.id} className={`warning ${w.severity}`}><strong>{en(SEVERITY_EN, w.severity)}:</strong> {w.text_en}</p>
                ))}
              </div>
            )}
            <p className="card tonal en-note small">
              <Icon name="warning" />
              <span>
                {bySeverity.length
                  ? <>This formula has {bySeverity.map(([s, n]) => `${n} ${en(SEVERITY_EN, s).toLowerCase()}${n > 1 ? 's' : ''}`).join(', ')} reviewed by moderators. </>
                  : null}
                {warnings.some((w) => !w.text_en) ? 'Read all safety notes' : 'Read the full details'}{stepsEn.length < r.steps.length ? ' and the step-by-step method' : ''} on the <Link href={`/recipes/${r.slug}`} hrefLang="vi">Vietnamese page</Link> before
                making it. Patch-test every new product, work with clean equipment, and check local regulations before selling.
              </span>
            </p>
          </section>
        </div>

        <aside>
          <div className="card side-panel">
            <h3 className="aside-title"><Icon name="tune" /> Key parameters</h3>
            <dl className="kv">
              {params2.map(([k, v]) => <Fragment key={k}><dt>{k}</dt><dd>{v}</dd></Fragment>)}
            </dl>
            {r.estimated_shelf_life_months != null && <p className="small muted en-foot">* Not challenge-tested unless stated.</p>}
            {r.allergen_flags.length > 0 && <p className="small en-foot"><strong>Fragrance allergens to declare:</strong> {r.allergen_flags.join(', ')}</p>}
          </div>
          {r.inci_label.length > 0 && (
            <div className="card side-panel">
              <h3 className="aside-title"><Icon name="content_copy" /> INCI list</h3>
              <p className="small muted en-foot">Descending order, as on the label.</p>
              <p className="inci-label-text">{r.inci_label.join(', ')}</p>
            </div>
          )}
          <div className="card side-panel">
            <h3 className="aside-title"><Icon name="share" /> License</h3>
            <p className="small en-foot">
              By {r.author_display} · version {r.version}. Licensed under <a href={LICENSE_URL_EN} rel="license">CC BY-SA 4.0</a>: you may share and adapt it with attribution, under the same license.
            </p>
          </div>
        </aside>
      </div>
    </article>
  )
}

type FullPhase = RecipePreviewData['phases'][number]

function PhaseBlock({ p, batch, full }: { p: FullPhase; batch: number; full: boolean }) {
  const t = p.temp_min != null || p.temp_max != null ? (p.temp_min != null && p.temp_max != null ? `${p.temp_min}–${p.temp_max}` : p.temp_min ?? p.temp_max) : null
  return (
    <>
      <tr className="phase-title"><td colSpan={full ? 4 : 2}>Phase {p.code}{full && t != null && <span className="mono small muted"> {t} °C</span>}</td></tr>
      {p.items.map((i) => (
        <tr key={i.id}>
          <td className="phase-col"><span className={`phase-badge p-${p.code.toLowerCase()}`}>{p.code}</span></td>
          <td>
            <span className="row-title">{i.ingredient.inci_name}</span>
            {i.is_optional && <span className="small muted"> (optional)</span>}
            <div className="row-sub">
              {i.ingredient.name_en && i.ingredient.name_en !== i.ingredient.inci_name && <>{i.ingredient.name_en} · </>}
              {i.ingredient.functions.map((f) => en(FUNCTION_EN, f)).join(', ')}
            </div>
          </td>
          {full && (
            <>
              <td className="num"><span className="pct-box">{i.is_qs ? 'q.s.' : num(Number(i.percentage))}</span></td>
              <td className="num">{i.is_qs ? '' : num(Math.round(Number(i.percentage) * batch) / 100)}</td>
            </>
          )}
        </tr>
      ))}
    </>
  )
}
