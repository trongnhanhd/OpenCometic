import type { Metadata } from 'next'
import Link from '@/components/Link'
import { redirect } from 'next/navigation'
import PrintButton from '@/app/recipes/[slug]/print/PrintButton'
import { IconLink } from '@/components/NavIcon'
import { grams } from '@/lib/basket'
import { DEFAULT_KIT } from '@/lib/costing'
import { indexLimits, OPEN_AREAS } from '@/lib/design'
import { loadDesignData } from '@/lib/design-load'
import { CATEGORY, label } from '@/lib/labels'
import { decodeRows, type ProductType } from '@/lib/lab'
import { calculateBatch } from '@/lib/lab-batch'
import { labToEditor } from '@/lib/lab-draft'
import { loadLabData } from '@/lib/lab-load'
import { loginHref } from '@/lib/login-prompt'
import { getViewer } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Phiếu pha chế: công thức đang thử', robots: { index: false } }

type SP = { f?: string; pt?: string; ph?: string; cat?: string; air?: string; g?: string }
const vn = (x: number, d = 2) => x.toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d })
const pct = (x: number) => x.toLocaleString('vi-VN', { maximumFractionDigits: 3 })

/** Phiếu cân và các bước của công thức đang thử trong Phòng pha chế, để in hoặc lưu PDF. Chưa lưu gì vào tài khoản. */
export default async function LabSheetPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const query = new URLSearchParams(Object.entries(sp).filter((e): e is [string, string] => typeof e[1] === 'string')).toString()
  const [{ user }, data, rules] = await Promise.all([getViewer(), loadLabData(), loadDesignData()])
  if (!user) redirect(loginHref(`/lab/phieu?${query}`))

  const byId = new Map(data.ingredients.map((i) => [i.id, i]))
  const rows = decodeRows(sp.f).filter((r) => byId.has(r.id) && r.pct > 0)
  if (!rows.length) redirect('/lab')
  const pt: ProductType = sp.pt === 'rinse_off' ? 'rinse_off' : 'leave_on'
  const ph = sp.ph && Number.isFinite(Number(sp.ph)) ? Number(sp.ph) : null
  const category = sp.cat && Object.hasOwn(CATEGORY, sp.cat) ? sp.cat : 'face_care'
  const batch = grams(sp.g, 100)
  const draft = labToEditor(rows, data.ingredients, pt, ph)
  const { total, warnings } = calculateBatch(
    { items: rows, batchG: batch, kind: pt, category, title: sp.air === '1' ? 'xịt' : '', ph, kit: { ...DEFAULT_KIT, sets: 1 } },
    {
      ingredients: new Map(data.ingredients.map((i) => [i.id, { id: i.id, name_vi: i.name_vi, inci_name: i.inci, functions: i.functions, allergens: i.allergens, phase_hint: i.phase_hint, typical_use_min: i.typical_min, typical_use_max: i.typical_max }])),
      limits: indexLimits(rules?.limits ?? []), areas: (rules?.areas ?? []).filter((a) => OPEN_AREAS.includes(a.code)), covers: rules?.covers ?? {}, offers: [], owned: new Set(),
    },
  )
  const today = new Date().toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })
  return (
    <article className="sheet">
      <div className="no-print row mb-m sheet-tools">
        <IconLink href={`/lab?${query}`} icon="arrow_back" label="Quay lại Phòng pha chế" />
        <PrintButton />
        <Link className="btn secondary push-end" href={`/recipes/new?lab=${encodeURIComponent(sp.f ?? '')}&pt=${pt}${ph != null ? `&ph=${ph}` : ''}`}>Lưu công thức</Link>
      </div>
      <header className="sheet-head">
        <div>
          <div className="make-eyebrow">Phiếu pha chế</div>
          <h1 className="mt-0">Công thức đang thử</h1>
          <p className="muted small mt-0">Mẻ <strong>{vn(batch, 0)} g</strong> · {label(CATEGORY, category).toLowerCase()}, {pt === 'leave_on' ? 'lưu trên da' : 'rửa trôi'}{ph != null && ` · pH mục tiêu ${pct(ph)}`} · in ngày {today}</p>
        </div>
      </header>

      <section className="sheet-block">
        <h2>1. Cảnh báo an toàn</h2>
        {total.status !== 'ok' && <p className="warning warning">{total.message}</p>}
        {warnings.map((w, i) => <p key={i} className={`warning ${w.level === 'red' ? 'danger' : 'warning'}`}>{w.message}</p>)}
        {!rules && <p className="warning warning">Chưa đối chiếu được giới hạn pháp lý. Tải lại trang trước khi làm.</p>}
        <p className="small">Công thức tự thử, chưa qua kiểm duyệt hay kiểm nghiệm. Thử trên vùng da nhỏ 24–48 giờ trước khi dùng.</p>
      </section>

      <section className="sheet-block">
        <h2>2. Cân nguyên liệu theo pha</h2>
        <p className="small muted mt-0">Mỗi pha một cốc, trừ bì trước mỗi nguyên liệu.</p>
        {draft.phases.map((p, i) => {
          const sum = p.items.reduce((n, it) => n + Number(it.percentage), 0)
          return (
            <div key={p.key} className="sheet-scroll"><table className="sheet-table">
              <caption>Pha {'ABC'[i]} · {p.name_vi}</caption>
              <thead><tr><th>Nguyên liệu</th><th>INCI</th><th className="num">%</th><th className="num">Gam cần</th></tr></thead>
              <tbody>
                {p.items.map((it) => {
                  const ing = byId.get(it.ingredient_id)
                  const g = Number(it.percentage) * batch / 100
                  return <tr key={it.key}><td>{ing?.name_vi}</td><td className="small">{ing?.inci}</td><td className="num">{pct(Number(it.percentage))}</td><td className="num"><strong>{vn(g, g < 1 ? 3 : 2)}</strong></td></tr>
                })}
              </tbody>
              <tfoot><tr><td colSpan={2}>Cộng pha {'ABC'[i]}</td><td className="num">{pct(sum)}</td><td className="num">{vn(sum * batch / 100)}</td></tr></tfoot>
            </table></div>
          )
        })}
      </section>

      <section className="sheet-block">
        <h2>3. Các bước gợi ý</h2>
        <ol className="sheet-steps">
          {draft.steps.map((s) => <li key={s}><span className="sheet-box" aria-hidden="true" /><p className="mt-0 mb-0">{s}</p></li>)}
        </ol>
      </section>
    </article>
  )
}
