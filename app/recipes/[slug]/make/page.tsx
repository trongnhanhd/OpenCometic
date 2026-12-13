import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import { loadRecipe } from '@/lib/recipes'
import { buildFlow, phaseKind } from '@/lib/process'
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
  const { supabase, user, isPremium } = await getViewer()
  const r = await loadRecipe(supabase, slug)
  if (!r) notFound()
  if (r.visibility === 'premium' && !isPremium && r.author_id !== user?.id) {
    return (
      <article>
        <h1>{r.title_vi}</h1>
        <p>Chế độ làm từng bước của công thức premium chỉ dành cho thành viên premium.</p>
        <p><Link className="btn" href="/premium#goi">Đăng ký premium</Link> <Link href={`/recipes/${r.slug}`}>← Quay lại công thức</Link></p>
      </article>
    )
  }
  const batch = Number(b) > 0 && Number(b) <= 100000 ? Number(b) : Number(r.default_batch_g)
  const flow = buildFlow(r)
  const owned = user ? ((await supabase.from('user_equipment').select('equipment_id')).data ?? []).map((x) => x.equipment_id as string) : []
  const phases = r.phases.map((p, i) => ({
    code: p.code,
    name: p.name_vi,
    kind: phaseKind(p, i, r.phases),
    temp: flow.phases[i]?.temp ?? null,
    items: p.items.map((it) => ({
      key: String(it.id), name: it.ingredient.name_vi, pct: Number(it.percentage), is_qs: it.is_qs, is_optional: it.is_optional, note: it.note,
    })),
  }))
  return (
    <>
      <nav className="crumbs small" aria-label="Đường dẫn">
        <Link href="/recipes">Công thức</Link><span aria-hidden="true">/</span>
        <Link href={`/recipes/${r.slug}`}>{r.title_vi}</Link><span aria-hidden="true">/</span><span>Làm từng bước</span>
      </nav>
      <header className="page-head">
        <h1>Làm từng bước</h1>
        <p className="lead">{r.title_vi}: mỗi bước hiện dụng cụ cần dùng, lượng cân theo cỡ mẻ, nhiệt độ mục tiêu và hẹn giờ. Đánh dấu khi xong để không bỏ sót.</p>
      </header>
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
          canLog={!!user && r.status === 'published'}
          phRange={flow.ph}
        />
      )}
    </>
  )
}
