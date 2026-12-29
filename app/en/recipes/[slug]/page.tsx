import type { Metadata } from 'next'
import { Fragment } from 'react'
import Link from '@/components/Link'
import { notFound } from 'next/navigation'
import Icon from '@/components/Icon'
import LangSwitch from '@/components/LangSwitch'
import { createPublicClient, getViewer } from '@/lib/supabase/server'
import { loadRecipe, type FullRecipe } from '@/lib/recipes'
import { CATEGORY_EN, DIFFICULTY_EN, FUNCTION_EN, LICENSE_URL_EN, PRODUCT_TYPE_EN, SEVERITY_EN, SKIN_EN, en, num } from '@/lib/en'
import { loginHref } from '@/lib/login-prompt'
import { isOpenQs } from '@/lib/qs'
import { needsRules, rulesHref } from '@/lib/rules'

export const dynamic = 'force-dynamic'

type Params = { slug: string }

// Chỉ công thức mở đang xuất bản: premium và độc quyền không có bản tiếng Anh
const open = (r: FullRecipe | null) => (r && r.status === 'published' && r.visibility === 'public' ? r : null)

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params
  const r = open(await loadRecipe(createPublicClient(), slug))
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
  const { supabase, user, agreed } = await getViewer()
  const r = open(await loadRecipe(supabase, slug))
  if (!r) notFound()
  /** Chưa đồng ý quy tắc cộng đồng: chỉ có tên nguyên liệu, không có tỷ lệ, nhiệt độ và các bước */
  const locked = needsRules(r, { user, agreed })
  const rules = rulesHref(`/en/recipes/${slug}`)
  const total = r.phases.reduce((s, p) => s + p.items.reduce((t, i) => t + (isOpenQs(i, i.ingredient.id) ? 0 : Number(i.percentage)), 0), 0)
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
      <LangSwitch bar />
      <nav className="crumbs small" aria-label="Breadcrumb"><Link href="/en">All formulas</Link><span aria-hidden="true">/</span><span>{en(CATEGORY_EN, r.category)}</span></nav>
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
            <div className="section-head"><h2>Formula</h2>{!locked && <span className="count-pill">Total {num(total)}%</span>}</div>
            {locked ? (
              <p className="card tonal rules-gate">
                <Icon name="lock" />
                <span><Link href={user ? rules : loginHref(rules)}>{user ? 'Read the community rules' : 'Log in for free, read the community rules'}</Link> and comment “I agree” once to see percentages and the method of every open formula.</span>
              </p>
            ) : <p className="small muted">Percentages are w/w. Reference batch: {num(r.default_batch_g)} g. “q.s.” means “add to 100%”.</p>}
            <div className="table-wrap formula-table">
              <table>
                <thead><tr><th className="phase-col">Phase</th><th>INCI name and function</th>{!locked && <><th className="num">%</th><th className="num">g</th></>}</tr></thead>
                <tbody>
                  {r.phases.map((p) => (
                    <PhaseBlock key={p.code} p={p} batch={r.default_batch_g} locked={locked} />
                  ))}
                  {!locked && <tr className="total-row"><td /><td><strong>Listed total (without q.s.)</strong></td><td className="num"><strong>{num(total)}</strong></td><td /></tr>}
                </tbody>
              </table>
            </div>
          </section>

          {!locked && stepsEn.length > 0 && (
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

type FullPhase = FullRecipe['phases'][number]

function PhaseBlock({ p, batch, locked }: { p: FullPhase; batch: number; locked: boolean }) {
  const t = locked ? null : p.temp_min != null || p.temp_max != null ? (p.temp_min != null && p.temp_max != null ? `${p.temp_min}–${p.temp_max}` : p.temp_min ?? p.temp_max) : null
  return (
    <>
      <tr className="phase-title"><td colSpan={4}>Phase {p.code}{t != null && <span className="mono small muted"> {t} °C</span>}</td></tr>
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
          {!locked && <><td className="num"><span className="pct-box">{isOpenQs(i, i.ingredient.id) ? 'q.s.' : num(Number(i.percentage))}</span></td>
          <td className="num">{isOpenQs(i, i.ingredient.id) ? '' : num(Math.round(Number(i.percentage) * batch) / 100)}</td></>}
        </tr>
      ))}
    </>
  )
}
