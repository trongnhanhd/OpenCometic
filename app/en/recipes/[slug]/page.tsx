import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createPublicClient } from '@/lib/supabase/server'
import { loadRecipe } from '@/lib/recipes'
import { CATEGORY_EN, DIFFICULTY_EN, FUNCTION_EN, LICENSE_URL_EN, PRODUCT_TYPE_EN, SEVERITY_EN, SKIN_EN, en, num } from '@/lib/en'

export const dynamic = 'force-dynamic'

type Params = { slug: string }

// Chỉ công thức mở đang xuất bản (đọc bằng quyền khách): premium và độc quyền không có bản tiếng Anh
async function load(slug: string) {
  const r = await loadRecipe(createPublicClient(), slug)
  return r && r.status === 'published' && r.visibility === 'public' ? r : null
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params
  const r = await load(slug)
  if (!r) return { title: 'Not found', robots: { index: false } }
  const title = r.title_en ?? r.title_vi
  const description = r.description_en ?? `${en(CATEGORY_EN, r.category)} formula with ${r.phases.reduce((n, p) => n + p.items.length, 0)} ingredients, INCI names and percentages. CC BY-SA 4.0.`
  return {
    title,
    description,
    alternates: { canonical: `/en/recipes/${slug}`, languages: { vi: `/recipes/${slug}`, en: `/en/recipes/${slug}` } },
    openGraph: { type: 'article', siteName: 'OpenCosmetic', locale: 'en_US', url: `/en/recipes/${slug}`, title, description },
  }
}

export default async function EnglishRecipePage({ params }: { params: Promise<Params> }) {
  const { slug } = await params
  const r = await load(slug)
  if (!r) notFound()
  const total = r.phases.reduce((s, p) => s + p.items.reduce((t, i) => t + (i.is_qs ? 0 : Number(i.percentage)), 0), 0)
  const warnings = r.warnings.filter((w) => w.status === 'approved')
  const stepsEn = r.steps.filter((st) => st.text_en)
  const bySeverity = ['danger', 'warning', 'info'].map((s) => [s, warnings.filter((w) => w.severity === s).length] as const).filter(([, n]) => n > 0)

  return (
    <article lang="en">
      <p className="small"><Link href="/en">← All formulas</Link> · <Link href={`/recipes/${r.slug}`} hrefLang="vi">Tiếng Việt (full instructions)</Link></p>
      <h1>{r.title_en ?? r.title_vi}</h1>
      {r.title_en && <p className="muted" lang="vi">{r.title_vi}</p>}
      {r.description_en && <p>{r.description_en}</p>}
      <p className="small">
        {en(CATEGORY_EN, r.category)} · {en(PRODUCT_TYPE_EN, r.product_type)} · {en(DIFFICULTY_EN, r.difficulty)}
        {r.contains_water ? ' · contains water' : ' · anhydrous'}
        {r.skin_types.length > 0 && <> · {r.skin_types.map((s) => en(SKIN_EN, s)).join(', ')}</>}
      </p>

      <h2>Formula</h2>
      <p className="small muted">Percentages are w/w. Reference batch: {num(r.default_batch_g)} g. “q.s.” means “add to 100%”.</p>
      {r.phases.map((p) => (
        <section key={p.code}>
          <h3>
            Phase {p.code}
            {(p.temp_min != null || p.temp_max != null) && (
              <span className="small muted"> · {p.temp_min != null && p.temp_max != null ? `${p.temp_min}–${p.temp_max}` : p.temp_min ?? p.temp_max} °C</span>
            )}
          </h3>
          <table>
            <thead><tr><th>INCI name</th><th>Function</th><th style={{ textAlign: 'right' }}>%</th><th style={{ textAlign: 'right' }}>g</th></tr></thead>
            <tbody>
              {p.items.map((i) => (
                <tr key={i.id}>
                  <td>
                    {i.ingredient.inci_name}
                    {i.ingredient.name_en && i.ingredient.name_en !== i.ingredient.inci_name && <div className="small muted">{i.ingredient.name_en}</div>}
                    {i.is_optional && <span className="small muted"> (optional)</span>}
                  </td>
                  <td className="small">{i.ingredient.functions.map((f) => en(FUNCTION_EN, f)).join(', ')}</td>
                  <td style={{ textAlign: 'right' }}>{i.is_qs ? 'q.s.' : num(Number(i.percentage))}</td>
                  <td style={{ textAlign: 'right' }}>{i.is_qs ? '' : num(Math.round(Number(i.percentage) * r.default_batch_g) / 100)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
      <p className="small muted">Listed total (without q.s.): {num(total)}%.</p>

      <h2>Key parameters</h2>
      <ul>
        {(r.ph_min != null || r.ph_max != null) && <li>Target pH: {r.ph_min ?? '?'}–{r.ph_max ?? '?'}</li>}
        {r.preservative_system.length > 0 && <li>Preservative system: {r.preservative_system.join(', ')}</li>}
        {r.estimated_shelf_life_months != null && <li>Estimated shelf life: {r.estimated_shelf_life_months} months (not challenge-tested unless stated)</li>}
        {r.allergen_flags.length > 0 && <li>Fragrance allergens to declare: {r.allergen_flags.join(', ')}</li>}
        {r.is_vegan != null && <li>{r.is_vegan ? 'Vegan' : 'Not vegan'}</li>}
        {r.requires_heating != null && <li>{r.requires_heating ? 'Requires heating' : 'Cold process'}</li>}
      </ul>
      {r.inci_label.length > 0 && (
        <>
          <h2>Ingredient list (INCI, descending order)</h2>
          <p>{r.inci_label.join(', ')}</p>
        </>
      )}

      {stepsEn.length > 0 && (
        <>
          <h2>Method</h2>
          <ol>
            {r.steps.map((st) => (
              <li key={st.step_no} value={st.step_no}>
                {st.text_en ?? <span className="muted" lang="vi">{st.text_vi}</span>}
              </li>
            ))}
          </ol>
          {stepsEn.length < r.steps.length && <p className="small muted">Some steps are not translated yet and are shown in Vietnamese.</p>}
        </>
      )}

      <h2>Safety</h2>
      {warnings.some((w) => w.text_en) && (
        <ul>
          {warnings.filter((w) => w.text_en).map((w) => (
            <li key={w.id}><strong>{en(SEVERITY_EN, w.severity)}:</strong> {w.text_en}</li>
          ))}
        </ul>
      )}
      <p>
        {bySeverity.length
          ? <>This formula has {bySeverity.map(([s, n]) => `${n} ${en(SEVERITY_EN, s).toLowerCase()}${n > 1 ? 's' : ''}`).join(', ')} reviewed by moderators. </>
          : null}
        {warnings.some((w) => !w.text_en) ? 'Read all safety notes' : 'Read the full details'}{stepsEn.length < r.steps.length ? ' and the step-by-step method' : ''} on the <Link href={`/recipes/${r.slug}`} hrefLang="vi">Vietnamese page</Link> before
        making it. Patch-test every new product, work with clean equipment, and check local regulations before selling.
      </p>

      <p className="small muted">
        By {r.author_display} · version {r.version} · licensed under{' '}
        <a href={LICENSE_URL_EN} rel="license">CC BY-SA 4.0</a>: you may share and adapt it with attribution, under the same license.
        Machine-readable: <a href={`/api/recipes/${r.slug}`}>JSON</a>.
      </p>
    </article>
  )
}
