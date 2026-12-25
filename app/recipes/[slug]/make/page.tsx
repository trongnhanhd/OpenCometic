import Link from 'next/link'
import { IconLink, StepNav } from '@/components/NavIcon'
import { notFound } from 'next/navigation'
import ProtectedContent from '@/components/ProtectedContent'
import { viewerMark } from '@/lib/protect'
import { getViewer } from '@/lib/supabase/server'
import { loadRecipe } from '@/lib/recipes'
import { buildFlow, phaseKind } from '@/lib/process'
import { activeDossierId, pifHref, scopeError } from '@/lib/pif-load'
import RecipeJourney from '@/components/journey/RecipeJourney'
import MakeMode from '@/components/make/MakeMode'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const { supabase } = await getViewer()
  const r = await loadRecipe(supabase, slug)
  return { title: r ? `Làm từng bước: ${r.title_vi}` : 'Làm từng bước', robots: { index: false } }
}

export default async function MakePage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ batch?: string }> }) {
  const { slug } = await params
  const { batch: b } = await searchParams
  const { supabase, user, profile, isStaff, isPremium } = await getViewer()
  const r = await loadRecipe(supabase, slug)
  if (!r) notFound()
  if (r.visibility === 'premium' && !isPremium && r.author_id !== user?.id) {
    return (
      <article>
        <h1>{r.title_vi}</h1>
        <p>Chế độ làm từng bước của công thức Pro chỉ dành cho thành viên Pro.</p>
        <StepNav back={<IconLink href={`/recipes/${r.slug}`} icon="arrow_back" label="Quay lại công thức" />}><Link className="btn" href="/nang-cap#goi" data-pro="recipe" aria-haspopup="dialog">Nâng cấp Pro</Link></StepNav>
      </article>
    )
  }
  // Tác giả làm mẻ thử được cả khi công thức chưa xuất bản
  const trial = !!user && r.author_id === user.id && ['draft', 'pending_review', 'rejected'].includes(r.status)
  const batch = Number(b) > 0 && Number(b) <= 100000 ? Number(b) : Number(r.default_batch_g)
  const flow = buildFlow(r)
  const owned = user ? ((await supabase.from('user_equipment').select('equipment_id')).data ?? []).map((x) => x.equipment_id as string) : []
  // Nguồn riêng đang thử hoặc đang dùng cho nguyên liệu của công thức: gắn sẵn vào mẻ khi ghi
  const ingIds = [...new Set(r.phases.flatMap((p) => p.items.map((it) => it.ingredient.id)))]
  const { data: srcData } = user && ingIds.length
    ? await supabase.from('my_ingredient_sources').select('id, name, stage, ingredient_id, updated_at').in('ingredient_id', ingIds).in('stage', ['testing', 'in_use']).order('updated_at', { ascending: false })
    : { data: [] }
  const srcByIng = new Map<string, { id: number; name: string; stage: string }>()
  for (const s of (srcData ?? []) as { id: number; name: string; stage: string; ingredient_id: string }[]) {
    const cur = srcByIng.get(s.ingredient_id)
    if (!cur || (cur.stage !== 'in_use' && s.stage === 'in_use')) srcByIng.set(s.ingredient_id, s)
  }
  // Đích của nút sang hồ sơ khi làm xong: hồ sơ đang có, chưa có thì trang lập hồ sơ; công thức không lập được hồ sơ thì không có nút
  const dossierId = user ? await activeDossierId(supabase, r.id) : null
  const pif = dossierId || !scopeError(r, user?.id ?? null) ? pifHref(dossierId, r.slug) : null
  const nameByIng = new Map(r.phases.flatMap((p) => p.items.map((it) => [it.ingredient.id, it.ingredient.name_vi] as const)))
  const sources = [...srcByIng].map(([ingredientId, s]) => ({ ingredientId, ingredientName: nameByIng.get(ingredientId) ?? ingredientId, sourceId: s.id, sourceName: s.name, testing: s.stage === 'testing' }))
  const phases = r.phases.map((p, i) => ({
    code: p.code,
    name: p.name_vi,
    kind: phaseKind(p, i, r.phases),
    temp: flow.phases[i]?.temp ?? null,
    items: p.items.map((it) => ({
      key: String(it.id), name: it.ingredient.name_vi, pct: Number(it.percentage), is_qs: it.is_qs, is_optional: it.is_optional, note: it.note,
    })),
  }))
  const protect = (r.visibility === 'premium' || r.visibility === 'exclusive') && r.author_id !== user?.id && !isStaff
  const page = (
    <>
      <nav className="crumbs small" aria-label="Đường dẫn">
        <Link href="/">Công thức</Link><span aria-hidden="true">/</span>
        <Link href={`/recipes/${r.slug}`}>{r.title_vi}</Link><span aria-hidden="true">/</span><span>Làm từng bước</span>
      </nav>
      <RecipeJourney slug={r.slug} />
      <header className="page-head">
        <h1>Làm từng bước</h1>
        <p className="lead">{r.title_vi}: mỗi bước hiện dụng cụ cần dùng, lượng cân theo cỡ mẻ, nhiệt độ mục tiêu và hẹn giờ. Đánh dấu khi xong để không bỏ sót.</p>
      </header>
      {trial && <p className="notice"><strong>Mẻ thử, công thức chưa được duyệt.</strong> Chỉ làm mẻ nhỏ để tự thử, chưa tặng hay bán. Mẻ bạn ghi chỉ bạn và điều hành viên thấy cho tới khi công thức xuất bản.</p>}
      {r.steps.length === 0 ? (
        <p className="notice">Công thức này chưa có các bước làm.</p>
      ) : (
        <MakeMode
          slug={r.slug}
          title={r.title_vi}
          batch={batch}
          phases={phases}
          steps={r.steps}
          equipment={r.equipment.map((e) => ({ id: e.id, name: e.name_vi, note: e.note }))}
          containsWater={r.contains_water}
          owned={owned}
          recipeId={r.id}
          canLog={!!user && (r.status === 'published' || trial)}
          phRange={flow.ph}
          sources={sources}
          pifHref={pif}
        />
      )}
    </>
  )
  return protect ? <ProtectedContent owner={viewerMark(user, profile)}>{page}</ProtectedContent> : page
}
