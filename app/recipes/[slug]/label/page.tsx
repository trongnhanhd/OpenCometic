import Link from 'next/link'
import { IconLink } from '@/components/NavIcon'
import { notFound } from 'next/navigation'
import { getViewer } from '@/lib/supabase/server'
import { loadRecipe } from '@/lib/recipes'
import PrintButton from '../print/PrintButton'
import { CLAIM_RULE_SELECT, checkClaims, claimBlocks, type ClaimRule } from '@/lib/claims'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'In nhãn chai', robots: { index: false } }

type SP = { batch?: string; date?: string; n?: string }

const isoDate = (s: string | undefined) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) ? s : new Date().toISOString().slice(0, 10))
const vnDate = (d: Date) => d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' })

/** Nhãn dán chai: tên, bảng INCI (thứ tự giảm dần), ngày làm, hạn dùng ước tính, chất gây dị ứng, cảnh báo dùng cá nhân. */
export default async function LabelPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<SP> }) {
  const { slug } = await params
  const sp = await searchParams
  const { supabase, user, isPremium } = await getViewer()
  const r = await loadRecipe(supabase, slug)
  if (!r) notFound()
  if (r.visibility === 'premium' && !isPremium && r.author_id !== user?.id) {
    return <p>Nhãn công thức Pro chỉ dành cho thành viên Pro. <Link href="/nang-cap#goi">Nâng cấp Pro</Link></p>
  }
  const batch = Number(sp.batch) > 0 && Number(sp.batch) <= 100000 ? Number(sp.batch) : r.default_batch_g
  const date = isoDate(sp.date)
  const count = Math.min(Math.max(Math.round(Number(sp.n) || 4), 1), 24)
  const made = new Date(`${date}T00:00:00Z`)
  const months = r.estimated_shelf_life_months
  const expiry = months ? new Date(Date.UTC(made.getUTCFullYear(), made.getUTCMonth() + months, made.getUTCDate())) : null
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
        pct: i.is_qs ? null : Number(i.percentage),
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
          Bảng thành phần ghi theo tên INCI, thứ tự giảm dần theo tỷ lệ. Hạn dùng là ước tính của công thức, không thay cho kiểm nghiệm.
          Sản phẩm tự làm chỉ dùng cá nhân; muốn bán cần công bố mỹ phẩm theo quy định.
        </p>
        <form method="get" className="row wrap-row end-row">
          <label className="small">Mẻ (g)<br /><input name="batch" type="number" min={1} max={100000} defaultValue={batch} className="input-m" /></label>
          <label className="small">Ngày làm<br /><input name="date" type="date" defaultValue={date} /></label>
          <label className="small">Số nhãn<br /><input name="n" type="number" min={1} max={24} defaultValue={count} className="input-xs" /></label>
          <button className="btn secondary" type="submit">Cập nhật</button>
          {blocked ? <span className="verdict fail">Sửa lời quảng cáo trước khi in</span> : <PrintButton />}
        </form>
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
      <div className="labels">
        {Array.from({ length: count }, (_, k) => (
          <div key={k} className="bottle-label">
            <div className="bl-title">{r.title_vi}</div>
            {claim && !blocked && <div className="bl-claim">{claim}</div>}
            <div className="bl-meta">{batch} g · làm {vnDate(made)}{expiry && <> · dùng trước {vnDate(expiry)}</>}</div>
            <div className="bl-inci"><strong>Ingredients:</strong> {inci.join(', ')}.</div>
            {r.allergen_flags.length > 0 && <div className="bl-warn">Chứa chất gây dị ứng: {r.allergen_flags.join(', ')}.</div>}
            <div className="bl-warn">Thử trên da trước khi dùng. Ngưng dùng nếu kích ứng. Để xa tầm tay trẻ em.{r.storage_vi ? ` ${r.storage_vi}` : ''}</div>
            <div className="bl-foot">Tự làm, dùng cá nhân · OpenCosmetic v{r.version}</div>
          </div>
        ))}
      </div>
    </article>
  )
}
