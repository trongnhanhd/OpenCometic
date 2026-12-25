import Link from 'next/link'
import { IconLink } from '@/components/NavIcon'
import { notFound } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import { loadRecipe } from '@/lib/recipes'
import LabelSheet from './LabelSheet'
import { vnToday, type LabelMake } from '@/lib/bottle-label'
import { CLAIM_RULE_SELECT, checkClaims, claimBlocks, type ClaimRule } from '@/lib/claims'
import { isOpenQs } from '@/lib/qs'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'In nhãn chai', robots: { index: false } }

type SP = { batch?: string; date?: string; n?: string; make?: string }

const validDate = (s: string | undefined) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) ? s : null)

/** Mẻ của người xem cho công thức này, kèm lần kiểm tra gần nhất (theo tuần hoặc theo bộ mẫu). */
async function loadMakes(supabase: Awaited<ReturnType<typeof getViewer>>['supabase'], recipeId: string, userId: string): Promise<LabelMake[]> {
  const { data } = await supabase
    .from('recipe_makes')
    .select('id, made_on, batch_g, make_checks(checked_on), stability_plans(stability_samples(stability_checks(checked_on)))')
    .eq('recipe_id', recipeId).eq('user_id', userId)
    .order('made_on', { ascending: false }).order('id', { ascending: false }).limit(30)
  type D = { checked_on: string }
  type Plan = { stability_samples: { stability_checks: D[] }[] }
  type Row = { id: number; made_on: string; batch_g: number | null; make_checks: D[]; stability_plans: Plan[] | Plan | null }
  return ((data ?? []) as unknown as Row[]).map((m) => {
    const plans = m.stability_plans ? [m.stability_plans].flat() : []
    const days = [...m.make_checks, ...plans.flatMap((p) => p.stability_samples.flatMap((x) => x.stability_checks))].map((c) => c.checked_on).sort()
    return { id: m.id, made_on: m.made_on, batch_g: m.batch_g === null ? null : Number(m.batch_g), checked_on: days.at(-1) ?? null }
  })
}

/** Nhãn dán chai: tên, bảng INCI (thứ tự giảm dần), ngày làm, hạn dùng ước tính, chất gây dị ứng, cảnh báo dùng cá nhân. */
export default async function LabelPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<SP> }) {
  const { slug } = await params
  const sp = await searchParams
  const { supabase, user, isPremium } = await getViewer()
  const r = await loadRecipe(supabase, slug)
  if (!r) notFound()
  if (r.visibility === 'premium' && !isPremium && r.author_id !== user?.id) {
    return <p>Nhãn công thức Pro chỉ dành cho thành viên Pro. <Link href="/nang-cap#goi" data-pro="recipe" aria-haspopup="dialog">Nâng cấp Pro</Link></p>
  }
  // Ngày theo giờ Việt Nam để nhãn in lúc sáng sớm không lùi một ngày
  const today = vnToday()
  const makes = user ? await loadMakes(supabase, r.id, user.id) : []
  const asked = Number(sp.batch) > 0 && Number(sp.batch) <= 100000 ? Number(sp.batch) : null
  const askedDate = validDate(sp.date)
  // Có khối lượng hoặc ngày trên đường dẫn thì theo đó; không thì lấy mẻ được chọn hoặc mẻ mới nhất
  const make = makes.find((m) => String(m.id) === sp.make) ?? (asked || askedDate ? null : makes[0]) ?? null
  const n = Math.round(Number(sp.n))
  const start = {
    make: make?.id ?? null,
    net: asked ?? make?.batch_g ?? Number(r.default_batch_g),
    made: askedDate ?? make?.made_on ?? today,
    count: n >= 1 && n <= 200 ? n : null,
  }
  const claim = r.label_claim_vi?.trim() ?? ''
  let hits: ReturnType<typeof checkClaims> = []
  if (claim) {
    const { data: rules } = await supabase.from('claim_rules').select(CLAIM_RULE_SELECT).eq('active', true).order('position')
    hits = checkClaims(
      claim,
      ((rules ?? []) as ClaimRule[]).map((x) => ({ ...x, min_pct: x.min_pct === null ? null : Number(x.min_pct) })),
      r.phases.flatMap((p) => p.items).map((i) => ({
        name: i.ingredient.inci_name,
        aliases: [i.ingredient.name_vi, i.ingredient.name_en ?? ''].filter(Boolean),
        pct: isOpenQs(i, i.ingredient.id) ? null : Number(i.percentage),
        functions: i.ingredient.functions ?? [],
        ingredientId: i.ingredient.id,
      })),
    )
  }
  const blocked = claimBlocks(hits)
  const inci = r.inci_label.length ? r.inci_label : r.phases.flatMap((p) => p.items).sort((a, b) => b.percentage - a.percentage).map((i) => i.ingredient.inci_name)

  return (
    <article>
      <div className="no-print">
        <div className="title-back"><IconLink href={`/recipes/${r.slug}`} icon="arrow_back" label={`Về ${r.title_vi}`} /><h1>In nhãn chai</h1></div>
        <p className="muted small">
          Thành phần ghi theo tên INCI, tỷ lệ giảm dần. Hạn dùng là ước tính của công thức, không thay cho kiểm nghiệm.
          Sản phẩm tự làm chỉ dùng cá nhân; muốn bán cần công bố mỹ phẩm theo quy định.
        </p>
      </div>
      {hits.some((h) => h.level !== 'ok') && (
        <div className={`no-print card ${blocked ? 'paywall' : 'tonal'} small`}>
          <strong>Lời quảng cáo trên nhãn: “{claim}”</strong>
          <ul className="analyze-checks">
            {hits.filter((h) => h.level !== 'ok').map((h, i) => (
              <li key={i}>
                <span className={`verdict ${h.level === 'error' ? 'fail' : 'warn'}`}>{h.level === 'error' ? 'Không được dùng' : 'Cần xem lại'}</span>{' '}
                <span><strong>“{h.phrase}”</strong>: {h.text}{h.fix && <span className="muted"> Gợi ý: {h.fix}</span>}</span>
              </li>
            ))}
          </ul>
          {r.author_id === user?.id && <Link href={`/recipes/${r.slug}/edit#ed-use`}>Sửa lời quảng cáo</Link>}
        </div>
      )}
      <LabelSheet
        content={{ title: r.title_vi, claim: claim && !blocked ? claim : null, inci, allergens: r.allergen_flags, storage: r.storage_vi, version: r.version }}
        makes={makes} months={r.estimated_shelf_life_months} today={today} start={start} blocked={blocked}
      />
    </article>
  )
}
